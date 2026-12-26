import { useEffect, useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { profile } from '../../data'
import { play } from '../../lib/sound'
import { EASE } from './Reveal'

type Flight = { id: number; x: number; y: number }
const FLIGHT_MS = 2700
const NOTE_MS = 5200
const LINES = ['M14 34H50', 'M14 42H46', 'M14 50H50', 'M14 58H38', 'M14 66H48']

/** A page is written in pencil, folds into a paper plane and leaves by the top right corner. */
function Send({ x, y }: Flight) {
  const w = window.innerWidth
  const h = window.innerHeight
  const path = `M${x} ${y}C${x - w * 0.1} ${y + 46} ${x - w * 0.24} ${y - 30} ${x - w * 0.16} ${y - h * 0.24}S${x + (w - x) * 0.25} ${y - h * 0.5} ${w + 40} -60`
  const fly = { delay: 1.15, duration: 1.35, ease: [0.5, 0, 0.6, 1] as const }
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-0 h-full w-full" fill="none">
        <mask id="resume-trail">
          <motion.path d={path} stroke="#fff" strokeWidth="8" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={fly} />
        </mask>
        <motion.path d={path} mask="url(#resume-trail)" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="2 11" animate={{ opacity: [1, 1, 0] }} transition={{ duration: 2.6, times: [0, 0.82, 1] }} />
      </svg>

      <motion.svg viewBox="0 0 64 84" width="76" height="100" className="absolute drop-shadow-[0_10px_14px_rgb(10_12_20/0.3)]" style={{ left: x - 38, top: y - 50 }} initial={{ opacity: 0, y: 44, rotate: 4, scale: 0.7 }} animate={{ opacity: [0, 1, 1, 0], y: [44, 0, 0, 0], rotate: [4, -3, -3, 24], scaleX: [0.7, 1, 1, 0.5], scaleY: [0.7, 1, 1, 0.2] }} transition={{ duration: 1.2, times: [0, 0.22, 0.8, 1], ease: 'easeOut' }}>
        <path d="M2 2H48L62 16V82H2Z" fill="#fffdf8" stroke="#17181c" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M48 2V16H62" fill="#e6e1d6" stroke="#17181c" strokeWidth="1.6" strokeLinejoin="round" />
        <motion.path d="M14 21C19 17 24 24 29 20S35 19 37 20" stroke="#c92a1c" strokeWidth="4" strokeLinecap="round" fill="none" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.2 }} />
        {LINES.map((d, i) => (
          <motion.path key={d} d={d} stroke="#5c5e66" strokeWidth="2.2" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: 0.4 + i * 0.09, duration: 0.12, opacity: { delay: 0.4 + i * 0.09, duration: 0.01 } }} />
        ))}
      </motion.svg>

      <motion.div className="absolute left-0 top-0 h-11 w-14" style={{ offsetPath: `path("${path}")`, offsetRotate: 'auto' }} initial={{ offsetDistance: '0%', opacity: 0, scale: 0.4 }} animate={{ offsetDistance: '100%', opacity: 1, scale: 1 }} transition={{ offsetDistance: fly, opacity: { delay: 1.02, duration: 0.1 }, scale: { delay: 1.02, duration: 0.22, ease: EASE } }}>
        <svg viewBox="0 0 56 44" className="h-full w-full" stroke="#17181c" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M54 22 3 4 13 20Z" fill="#fffdf8" />
          <path d="M54 22 13 20 17 34 24 25Z" fill="#d5cfc2" />
          <path d="M54 22 24 25 4 41 13 21Z" fill="#fffdf8" />
        </svg>
      </motion.div>
    </div>,
    document.body,
  )
}

/** The browser downloads the file as usual; this shows that the click was heard. */
export function ResumeLink({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion()
  const [flight, setFlight] = useState<Flight | null>(null)
  const [sent, setSent] = useState(0)

  useEffect(() => {
    if (!sent) return
    const land = window.setTimeout(() => setFlight(null), FLIGHT_MS)
    const forget = window.setTimeout(() => setSent(0), NOTE_MS)
    return () => {
      window.clearTimeout(land)
      window.clearTimeout(forget)
    }
  }, [sent])

  const send = (e: MouseEvent<HTMLAnchorElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const id = Date.now()
    setSent(id)
    play('scratch')
    if (!reduce) setFlight({ id, x: box.left + box.width / 2, y: Math.max(70, box.top - 62) })
  }

  return (
    <span className="relative inline-flex items-center">
      <a href={profile.resume} download={profile.resumeDownloadName} onClick={send} className={className}>Download resume</a>
      <span role="status" className="pointer-events-none absolute left-0 top-full whitespace-nowrap pt-1">
        <AnimatePresence>
          {sent > 0 && (
            <motion.span key="sent" className="hand flex items-center gap-2 text-[18px]" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: reduce ? 0 : 0.35, duration: 0.3 }}>
              <svg viewBox="0 0 24 20" className="h-[15px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <motion.path d="M2 11C5 13 7 15 9 18C12 11 16 6 22 2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: reduce ? 0 : 0.5, duration: 0.35 }} />
              </svg>
              On its way
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      {flight && <Send key={flight.id} {...flight} />}
    </span>
  )
}
