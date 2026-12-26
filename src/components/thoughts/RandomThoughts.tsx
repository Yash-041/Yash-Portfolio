import { useEffect } from 'react'
import { THOUGHTS } from './thoughts'

/** Everything that sets the pace and the look of a thought. Times in ms. */
const T = {
  first: 1200, // after the page settles
  fadeIn: 900,
  hold: [3000, 3500], // short lines get the lower end, long lines the upper
  fadeOut: 700,
  gap: [2000, 4000],
  retry: 800, // no empty spot right now, or the visitor is scrolling
  opacity: 0.62,
  rise: 10, // px
} as const

/** Parts of the screen a thought may appear in, as fractions of the viewport: [left, right, top, bottom]. */
const REGIONS = [
  [0.04, 0.3, 0.12, 0.4],
  [0.04, 0.3, 0.4, 0.68],
  [0.04, 0.3, 0.68, 0.96],
  [0.36, 0.64, 0.12, 0.5],
  [0.36, 0.64, 0.5, 0.96],
  [0.66, 0.94, 0.12, 0.4],
  [0.66, 0.94, 0.4, 0.68],
  [0.66, 0.94, 0.68, 0.96],
] as const
const TRIES = 10 // random points per region
const HEADER = 76
const CHAT = 104 // column on the right that belongs to the chat button
const SMALL = 768

type Rect = { left: number; top: number; right: number; bottom: number }

const between = (a: number, b: number) => a + Math.random() * (b - a)
const shuffle = <V,>(list: readonly V[]) => {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Everything in a section that a thought must stay clear of. Text is measured by its lines, not its box. */
function obstaclesIn(section: HTMLElement): Rect[] {
  const out: Rect[] = []
  const add = (r: Rect) => r.right - r.left > 2 && r.bottom > 0 && r.top < window.innerHeight && out.push(r)
  section.querySelectorAll('a, button, img, svg, canvas, form, dl, [data-keep-clear]').forEach((el) => add(el.getBoundingClientRect()))
  // Panels and rules: anything with its own background or border, except full-width bands you can write on
  section.querySelectorAll('*').forEach((el) => {
    const r = el.getBoundingClientRect()
    if (r.bottom <= 0 || r.top >= window.innerHeight) return
    const css = getComputedStyle(el)
    const { left, right, top, bottom } = r
    if (css.backgroundColor !== 'rgba(0, 0, 0, 0)' && !el.hasAttribute('data-band')) add(r)
    if (parseFloat(css.borderTopWidth)) add({ left, right, top, bottom: top + 4 })
    if (parseFloat(css.borderBottomWidth)) add({ left, right, top: bottom - 4, bottom })
  })
  const range = document.createRange()
  const walk = document.createTreeWalker(section, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.nodeValue?.trim()) continue
    range.selectNodeContents(n)
    for (const r of range.getClientRects()) add(r)
  }
  return out
}

/** Finds an empty place for a w by h box in one of the visible sections, in viewport coordinates. */
function findSpot(sections: HTMLElement[], w: number, h: number) {
  const vw = document.documentElement.clientWidth
  const vh = window.innerHeight
  const small = vw < SMALL
  const pad = small ? 14 : 30

  for (const section of shuffle(sections)) {
    const box = section.getBoundingClientRect()
    if (box.bottom < HEADER + h || box.top > vh - h) continue
    const blocked = obstaclesIn(section)
    const free = (x: number, y: number) =>
      x >= 16 && x + w <= vw - (small ? CHAT - 12 : CHAT) &&
      y >= Math.max(HEADER, box.top) + pad && y + h <= Math.min(vh, box.bottom) - pad &&
      blocked.every((r) => x + w + pad < r.left || x - pad > r.right || y + h + pad < r.top || y - pad > r.bottom)

    if (small) {
      // Phones have no side margins, so only the breathing space at a section's ends is used
      const css = getComputedStyle(section)
      const ys = [box.bottom - (parseFloat(css.paddingBottom) + h) / 2, box.top + (parseFloat(css.paddingTop) - h) / 2, box.bottom - h - pad - 2]
      for (const y of shuffle(ys)) for (const x of shuffle([20, 34, 52])) if (free(x, y)) return { section, x, y, box }
      continue
    }
    for (const [l, r, t, b] of shuffle(REGIONS)) {
      for (let i = 0; i < TRIES; i++) {
        const x = between(l * vw, Math.max(l * vw, r * vw - w))
        const y = between(t * vh, Math.max(t * vh, b * vh - h))
        if (free(x, y)) return { section, x, y, box }
      }
    }
  }
  return null
}

/**
 * Ambient thoughts, one at a time, pencilled into an empty part of the page.
 *
 * A thought is placed inside a section, so it scrolls with the page, picks up that section's colours
 * and can never slide over content. It is decoration: hidden from screen readers, ignores the pointer.
 * Runs outside React state, so nothing re-renders.
 */
export function RandomThoughts() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const sections = [...document.querySelectorAll<HTMLElement>('main > section')]
    let deck: string[] = []
    let previous = ''
    let timer = 0
    let lastScroll = 0
    let current: { el: HTMLElement; run?: Animation } | null = null

    /** Works through the whole list in random order, and never repeats across a reshuffle. */
    const draw = () => {
      if (!deck.length) {
        deck = shuffle(THOUGHTS)
        if (deck[deck.length - 1] === previous) deck.unshift(deck.pop() as string)
      }
      return deck[deck.length - 1]
    }
    const clear = () => {
      window.clearTimeout(timer)
      current?.run?.cancel()
      current?.el.remove()
      current = null
    }
    const later = (ms: number) => {
      window.clearTimeout(timer)
      timer = window.setTimeout(show, ms)
    }

    function show() {
      if (document.hidden) return // resumes on visibilitychange
      if (performance.now() - lastScroll < 350 || document.querySelector('[role="dialog"]')) return later(T.retry)

      const text = draw()
      const el = document.createElement('p')
      el.className = 'thought hand'
      el.setAttribute('aria-hidden', 'true')
      // Keep words such as "problem-solving" on one line
      for (const part of text.split(/(\S+-\S+)/)) {
        const word = document.createElement('span')
        word.textContent = part
        if (part.includes('-')) word.style.whiteSpace = 'nowrap'
        el.append(word)
      }
      sections[0].append(el) // measured before it is placed
      const spot = findSpot(sections, el.offsetWidth, el.offsetHeight)
      if (!spot) {
        el.remove()
        return later(T.retry)
      }
      deck.pop()
      previous = text
      el.style.left = `${spot.x - spot.box.left}px`
      el.style.top = `${spot.y - spot.box.top}px`
      el.style.rotate = `${between(-1.6, 1.6).toFixed(2)}deg`
      spot.section.append(el)

      const hold = T.hold[0] + Math.min(1, Math.max(0, (text.length - 28) / 26)) * (T.hold[1] - T.hold[0])
      const total = T.fadeIn + hold + T.fadeOut
      const at = (o: number, y: number) => ({ opacity: o, transform: `translateY(${reduce ? 0 : y}px)` })
      const run = el.animate(
        [
          { ...at(0, T.rise), easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          { ...at(T.opacity, 0), offset: T.fadeIn / total, easing: 'linear' },
          { ...at(T.opacity, 0), offset: (total - T.fadeOut) / total, easing: 'ease-in' },
          at(0, -T.rise / 2),
        ],
        { duration: total, fill: 'both' },
      )
      current = { el, run }
      run.onfinish = () => {
        clear()
        later(between(T.gap[0], T.gap[1]) * (reduce ? 2 : 1))
      }
    }

    const onScroll = () => (lastScroll = performance.now())
    const onVisibility = () => {
      clear()
      if (!document.hidden) later(T.first)
    }
    // A new width reflows the text around a thought, so take it away and start again
    let width = window.innerWidth
    const onResize = () => {
      if (window.innerWidth === width) return
      width = window.innerWidth
      clear()
      later(T.first)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)
    later(T.first)
    return () => {
      clear()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])
  return null
}
