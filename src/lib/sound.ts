import { useSyncExternalStore } from 'react'
import { profile } from '../data'

/**
 * Two kinds of sound. The bugs are always heard, because they only answer a click. The music, the pencil and the stamp
 * are on until the button in the menu bar turns them off, and that choice is remembered. Most browsers allow no sound before
 * the first click, tap or key, so the music starts with the page where it may and with that first action everywhere else.
 * The music and the bug recordings are optional files, set in data.ts (`profile.music`, `profile.bugSounds`); the rest is generated here.
 */
export type Effect = 'scratch' | 'splat' | 'giggle' | 'sigh' | 'thud'

const LEVEL = { effects: 0.32, music: 0.4 } // the track itself is recorded quietly
const LOUD = { giggle: 0.3, splat: 0.4 } // peak of each bug recording, however loud the file is
const FADE = { in: 0.15, out: 0.35 } // seconds
const SCRATCH_GAP = 110 // ms, so strokes never pile up into noise

type Desk = { ctx: AudioContext; master: GainNode; effects: GainNode; bugs: GainNode; noise: AudioBuffer; music: HTMLAudioElement | null }
let desk: Desk | null = null
const KEY = 'ys-music'
const remembered = () => {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}
let on = remembered()
let quiet = 0
let pending = false // a bug sound was asked for and may still be waiting for permission
const clips: Partial<Record<Effect, { buffer: AudioBuffer; from: number; gain: number }>> = {}
let talking: AudioBufferSourceNode | null = null // the recording being heard; a new one replaces it
let lastScratch = 0
const listeners = new Set<() => void>()

function open(): Desk {
  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const effects = ctx.createGain()
  effects.gain.value = LEVEL.effects
  effects.connect(master)
  const bugs = ctx.createGain()
  bugs.gain.value = LEVEL.effects
  bugs.connect(ctx.destination) // past the switch
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

  let music: HTMLAudioElement | null = null
  if (profile.music) {
    music = new Audio()
    music.preload = 'none' // nothing is downloaded while the browser still says no
    music.src = profile.music
    music.currentTime = profile.musicStart
    music.loop = true
    // Through the desk and not `volume`, which iPhones ignore
    const level = ctx.createGain()
    level.gain.value = LEVEL.music
    ctx.createMediaElementSource(music).connect(level).connect(master)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) rest()
    else if (on) wake()
  })
  // Some browsers don't count pressing the mouse as permission to play, only the finished click
  document.addEventListener('click', () => ctx.state === 'suspended' && pending && void ctx.resume())
  return { ctx, master, effects, bugs, noise, music }
}

/** Gets the bug recordings ready, so the first one isn't late. Until then, or if one fails, the generated sound is used. */
export function loadBugSounds() {
  for (const name of ['giggle', 'splat'] as const) {
    const url = profile.bugSounds[name]
    if (!url || clips[name]) continue
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((file) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(file))
      .then((buffer) => {
        const data = buffer.getChannelData(0)
        const peak = data.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
        if (!peak) return
        const start = data.findIndex((v) => Math.abs(v) > peak * 0.08) // skip the silence at the front
        clips[name] = { buffer, from: Math.max(0, start / buffer.sampleRate - 0.01), gain: LOUD[name] / peak }
      })
      .catch(() => {})
  }
}

const rest = () => {
  pending = false
  desk?.music?.pause()
  void desk?.ctx.suspend()
}
const wake = () => {
  void desk?.ctx.resume()
  desk?.music?.play().catch(() => {}) // no track, or it can't be played: the effects carry on alone
}
const fade = ({ ctx, master }: Desk, to: number, seconds: number) => {
  master.gain.cancelScheduledValues(ctx.currentTime)
  master.gain.setValueAtTime(master.gain.value, ctx.currentTime)
  master.gain.linearRampToValueAtTime(to, ctx.currentTime + seconds)
}

/** Saves battery: everything stops a moment after the last sound, unless the music is on. */
const settle = (ms: number) => {
  window.clearTimeout(quiet)
  quiet = window.setTimeout(rest, ms)
}

/** Is the music really being heard, or only wanted? */
const live = () => desk?.ctx.state === 'running' && !desk.music?.paused

function begin() {
  try {
    desk ??= open()
  } catch {
    return // no Web Audio here
  }
  if (document.hidden) return // starts when the tab is looked at
  if (on) {
    wake()
    if (desk.master.gain.value === 0) fade(desk, 1, desk.music ? FADE.in : 0.05)
  } else {
    void desk.ctx.resume() // so the first bug is heard without a delay
    settle(4000)
  }
}

const ACTIONS = ['pointerdown', 'pointerup', 'click', 'keydown'] // browsers differ in which one counts
let started = false
/** Called once, when the page opens. */
export function startSound() {
  if (started) return
  started = true
  if (on) begin()
  const act = (e: Event) => {
    if ((e.target as Element | null)?.closest?.('[data-music]')) return // the button decides for itself
    if (!(on ? live() : desk?.ctx.state === 'running')) return begin()
    ACTIONS.forEach((a) => document.removeEventListener(a, act, true))
  }
  ACTIONS.forEach((a) => document.addEventListener(a, act, true))
}

export function toggleSound() {
  if (on && !live()) return begin() // shown as on but held back by the browser: this press is the permission
  on = !on
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    /* private mode: remembered until the page is reloaded */
  }
  window.clearTimeout(quiet)
  if (on) {
    try {
      desk ??= open() // browsers allow this because it happens inside the click
    } catch {
      on = false // no Web Audio here
      return
    }
    wake()
    fade(desk, 1, desk.music ? FADE.in : 0.05)
    play('scratch') // answers the click, so it is clear that sound is on
  } else if (desk) {
    fade(desk, 0, FADE.out)
    window.setTimeout(() => !on && desk?.music?.pause(), FADE.out * 1000 + 50)
    settle(4000) // lets a bug finish laughing
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const useSound = () => useSyncExternalStore(subscribe, () => on)

/** Loudness that jumps to `peak` and dies away, starting `at` seconds from now. */
function shape({ ctx, effects }: Desk, at: number, peak: number, length: number, attack = 0.008) {
  const gain = ctx.createGain()
  const t = ctx.currentTime + at
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(peak, t + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  gain.connect(effects)
  return gain
}
function hiss(d: Desk, at: number, length: number, peak: number, type: BiquadFilterType, from: number, to: number, q = 1, attack = 0.008) {
  const source = d.ctx.createBufferSource()
  source.buffer = d.noise
  const filter = d.ctx.createBiquadFilter()
  const t = d.ctx.currentTime + at
  filter.type = type
  filter.Q.value = q
  filter.frequency.setValueAtTime(from, t)
  filter.frequency.exponentialRampToValueAtTime(to, t + length)
  source.connect(filter).connect(shape(d, at, peak, length, attack))
  source.start(t, Math.random() * 0.4, length)
}
function tone(d: Desk, at: number, length: number, peak: number, type: OscillatorType, from: number, to: number, attack = 0.008) {
  const osc = d.ctx.createOscillator()
  const t = d.ctx.currentTime + at
  osc.type = type
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + length)
  osc.connect(shape(d, at, peak, length, attack))
  osc.start(t)
  osc.stop(t + length + 0.02)
}

const effects: Record<Effect, (d: Desk) => void> = {
  // Lead dragged over paper: a dry band of noise that wanders a little
  scratch: (d) => {
    const pitch = 2300 + Math.random() * 1400
    hiss(d, 0, 0.1 + Math.random() * 0.07, 0.28, 'bandpass', pitch, pitch * (0.75 + Math.random() * 0.6), 0.9, 0.025)
  },
  splat: (d) => {
    hiss(d, 0, 0.16, 1, 'lowpass', 2600, 260)
    tone(d, 0, 0.14, 0.9, 'sine', 330, 62)
    hiss(d, 0.05, 0.12, 0.35, 'bandpass', 1300, 420, 4)
  },
  // Five small "ha"s, each a little lower
  giggle: (d) => {
    for (let i = 0; i < 5; i++) {
      const pitch = (760 - i * 48) * (0.97 + Math.random() * 0.06)
      tone(d, i * 0.092, 0.075, 0.34, 'triangle', pitch * 1.14, pitch * 0.86, 0.012)
      hiss(d, i * 0.092, 0.035, 0.09, 'highpass', 3000, 2400)
    }
  },
  sigh: (d) => {
    hiss(d, 0, 0.75, 0.3, 'bandpass', 1500, 420, 1.2, 0.18)
    tone(d, 0.05, 0.6, 0.2, 'triangle', 430, 190, 0.1)
  },
  thud: (d) => {
    tone(d, 0, 0.24, 1, 'sine', 150, 46)
    hiss(d, 0, 0.09, 0.6, 'lowpass', 1500, 240)
  },
}

/** The bugs answer a click directly, so they may play without the button. */
function voice(name: 'giggle' | 'splat' | 'sigh') {
  try {
    desk ??= open()
  } catch {
    return // no Web Audio here
  }
  pending = true
  void desk.ctx.resume()
  if (!on) settle(4000)
  talking?.stop() // a caught bug stops laughing
  talking = null
  const clip = clips[name]
  if (!clip) return effects[name]({ ...desk, effects: desk.bugs })
  const level = desk.ctx.createGain()
  level.gain.value = clip.gain
  level.connect(desk.ctx.destination)
  talking = desk.ctx.createBufferSource()
  talking.buffer = clip.buffer
  talking.connect(level)
  talking.start(0, clip.from, 3) // never longer than three seconds
}

export function play(name: Effect, after = 0) {
  if (document.hidden) return
  if (name === 'giggle' || name === 'splat' || name === 'sigh') return voice(name)
  if (!on || !desk) return
  if (after) return void window.setTimeout(() => play(name), after)
  if (name === 'scratch') {
    const now = performance.now()
    if (now - lastScratch < SCRATCH_GAP) return
    lastScratch = now
  }
  effects[name](desk)
}
