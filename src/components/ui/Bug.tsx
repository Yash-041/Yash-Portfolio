import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { BUGS, fixBug, useBugHunt, type BugId } from '../../lib/bugHunt'
import { roam } from '../../lib/roam'
import { loadBugSounds, play } from '../../lib/sound'
import { makeSprites } from '../intro/creatures'
import { EASE } from './Reveal'

const DARE = 'Catch me if you can!'
const TEASES = ['Hahaha! You’ll never kill me!', 'Missed me!', 'Too slow!', 'Is that your best shot?', 'Still alive!', 'So close. Not really.', 'I live here now.', 'You’re making me faster!']
const BREATHER = 'Okay, okay. I need a break.'
let dared = false // only the first bug of a visit explains the game

let frames: HTMLCanvasElement[] | null = null

/** One of the bugs on the loose (lib/roam moves it). Clicking it crosses it out in blue pencil, and it stays where it was caught. */
export function Bug({ id, line = false, className = '' }: { id: BugId; line?: boolean; className?: string }) {
  const button = useRef<HTMLButtonElement>(null)
  const body = useRef<HTMLSpanElement>(null)
  const place = useRef({ x: 0, y: 0 })
  const reduce = useReducedMotion()
  const [says, setSays] = useState<string | null>(null)
  const hush = useRef(0)
  const say = useCallback((text: string, ms: number) => {
    window.clearTimeout(hush.current)
    setSays(text)
    hush.current = window.setTimeout(() => setSays(null), ms)
  }, [])
  useEffect(() => () => window.clearTimeout(hush.current), [])
  const sprite = useRef<HTMLCanvasElement>(null)
  const { fixed, last } = useBugHunt()
  const done = fixed.includes(id)
  const stroke = (delay: number) => ({
    initial: last === id ? { pathLength: 0, opacity: 0 } : (false as const),
    animate: { pathLength: 1, opacity: 1 },
    transition: { delay, duration: 0.16, opacity: { delay, duration: 0.01 } },
  })
  useEffect(() => {
    frames ??= makeSprites().runaway
    const ctx = sprite.current?.getContext('2d')
    frames.forEach((frame, i) => ctx?.drawImage(frame, i * 11, 0)) // two steps side by side
  }, [])
  useEffect(() => {
    if (done || reduce || !button.current || !body.current || !sprite.current) return
    return roam({ button: button.current, body: body.current, sprite: sprite.current }, line, place.current, (misses, tired) => {
      play(tired ? 'sigh' : 'giggle')
      say(tired ? BREATHER : TEASES[(misses - 1) % TEASES.length], 2400)
    })
  }, [done, reduce, line, say])
  useEffect(() => {
    if (dared || fixed.length || !button.current) return
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      watch.disconnect()
      if (dared) return
      dared = true
      say(DARE, 7000)
    }, { rootMargin: '-18% 0px -18% 0px' }) // well inside the screen, where it will be noticed
    watch.observe(button.current)
    return () => watch.disconnect()
  }, [fixed.length, say])
  return (
    <button ref={button} type="button" className={`bug ${className}`} data-fixed={done} aria-disabled={done} aria-label={done ? 'Bug, fixed' : 'Fix this bug'} onPointerDown={(e) => e.pointerType === 'mouse' && e.button === 0 && fixBug(id)} // it won't wait for the button to come up again
      onClick={() => fixBug(id)}
    >
      <span ref={body} className="bug-body"><canvas ref={sprite} width={22} height={14} /></span>
      <AnimatePresence>
        {says && !done && (
          <motion.span key={says} aria-hidden="true" className="bug-says hand" initial={{ opacity: 0, y: 6, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ duration: 0.3, ease: EASE }}>{says}</motion.span>
        )}
      </AnimatePresence>
      {done && (
        <svg viewBox="0 0 44 44" className="absolute inset-0 text-blue" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" aria-hidden="true">
          <motion.path d="M7 9C17 18 27 27 38 36" {...stroke(0)} />
          <motion.path d="M37 7C27 18 17 28 6 37" {...stroke(0.14)} />
        </svg>
      )}
    </button>
  )
}

/** Four strokes and a slash: the hunt has exactly five bugs. */
export function Tally({ count, className = '' }: { count: number; className?: string }) {
  const marks = ['M8 5C9 15 7 25 8 36', 'M19 4C18 14 20 26 18 35', 'M30 6C31 16 29 26 30 36', 'M41 4C40 15 42 25 40 35', 'M2 31C16 24 32 15 48 8']
  return (
    <svg viewBox="0 0 50 40" className={className} fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" aria-hidden="true">
      {marks.slice(0, count).map((d, i) => (
        <motion.path key={d} d={d} initial={i === count - 1 ? { pathLength: 0, opacity: 0 } : false} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: 0.35, duration: 0.25, opacity: { delay: 0.35, duration: 0.01 } }} />
      ))}
    </svg>
  )
}

export const showEnding = () =>
  document.getElementById('bug-ending')?.scrollIntoView({ block: 'end', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })

/** A slip of paper with the count, for a few seconds after a bug is fixed. The footer keeps its own count. */
export function BugSlip() {
  const { fixed, last } = useBugHunt()
  const [open, setOpen] = useState(false)
  const all = fixed.length === BUGS.length
  useEffect(() => {
    const id = window.setTimeout(loadBugSounds, 1500) // after the page itself has loaded
    return () => window.clearTimeout(id)
  }, [])
  useEffect(() => {
    if (!last || last === 'footer') return setOpen(false)
    setOpen(true)
    const id = window.setTimeout(() => setOpen(false), all ? 9000 : 4200)
    return () => window.clearTimeout(id)
  }, [last, all])
  return (
    <div role="status" className="pointer-events-none fixed bottom-6 left-5 z-40 sm:left-8">
      <AnimatePresence>
        {open && (
          <motion.div className="pointer-events-auto flex items-center gap-4 rounded-[10px] border border-rule bg-sheet px-4 py-3 text-ink shadow-[0_12px_28px_-16px_rgb(10_12_20/0.5)]" initial={{ opacity: 0, y: 16, rotate: -1.5 }} animate={{ opacity: 1, y: 0, rotate: -1.5 }} exit={{ opacity: 0, y: 8, transition: { duration: 0.2 } }} transition={{ duration: 0.45, ease: EASE }}>
            <Tally count={fixed.length} className="h-8 shrink-0 text-blue" />
            <p className="hand text-[18px]">{all ? 'All five fixed.' : `${fixed.length} of ${BUGS.length} bugs fixed`}</p>
            {all && (
              <button type="button" className="link min-h-11 text-[15px] font-semibold" onClick={() => { setOpen(false); showEnding() }}>See the result</button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
