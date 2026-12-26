import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { Github } from 'lucide-react'
import { openTab } from '../../lib/openTab'
import { play } from '../../lib/sound'
import { EASE } from './Reveal'

const OPEN_MS = 950 // short enough for browsers to still treat the new tab as the visitor's click
const GONE_MS = 1350
const CARD = { w: 266, h: 150 }
const CELL = 13

/** A contribution graph, seven days high, with one word in it. */
const WORD = [
  '111 111 111 1001',
  '101 101 100 1101',
  '101 111 111 1011',
  '101 100 100 1001',
  '111 100 111 1001',
]
const COLS = WORD[0].length + 2
const CELLS = Array.from({ length: COLS * 7 }, (_, i) => {
  const col = Math.floor(i / 7)
  const row = i % 7
  const noise = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1
  return { col, row, on: WORD[row - 1]?.[col - 1] === '1', noise }
})

function Graph({ x, y, name }: { x: number; y: number; name: string }) {
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
      <motion.div
        className="absolute rounded-[10px] border-[1.5px] border-[#17181c] bg-[#fffdf8] px-4 pt-3 text-[#17181c] shadow-[0_16px_30px_-12px_rgb(5_7_13/0.55)]"
        style={{ left: x - CARD.w / 2, top: y - CARD.h, width: CARD.w, height: CARD.h, transformOrigin: '50% 100%' }}
        initial={{ opacity: 0, y: 22, scale: 0.8, rotate: 3 }}
        animate={{ opacity: [0, 1, 1, 0], y: [22, 0, 0, -90], scale: [0.8, 1, 1, 1.04], rotate: [3, -1.5, -1.5, 3] }}
        transition={{ duration: 1.3, times: [0, 0.17, 0.7, 1], ease: [EASE, 'linear', 'easeIn'] }}
      >
        <p className="flex items-center gap-2 text-[14px] font-semibold"><Github size={16} strokeWidth={1.9} className="shrink-0" /> <span className="truncate">{name}</span></p>
        <svg viewBox={`0 0 ${COLS * CELL - 2} ${7 * CELL - 2}`} className="mt-2.5 w-full">
          {CELLS.map(({ col, row, on, noise }) => (
            <g key={`${col}-${row}`} transform={`translate(${col * CELL} ${row * CELL})`}>
              <rect width="11" height="11" rx="2" fill="#ebe7dd" />
              {(on || noise > 0.86) && (
                <motion.rect width="11" height="11" rx="2" fill={on ? (noise > 0.5 ? '#1f49d6' : '#1a3cb0') : '#c3cff5'} initial={{ opacity: 0, scale: 0.2 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.16 + col * 0.022 + noise * 0.05, duration: 0.14 }} />
              )}
            </g>
          ))}
        </svg>
      </motion.div>
    </div>,
    document.body,
  )
}

/** Link to a repository or a GitHub profile. The card shows the last part of the address. */
export function RepoLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const reduce = useReducedMotion()
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const send = (e: MouseEvent<HTMLAnchorElement>) => {
    if (reduce || e.metaKey || e.ctrlKey || e.shiftKey) return // let the browser do what was asked
    e.preventDefault()
    if (at) return
    const box = e.currentTarget.getBoundingClientRect()
    const edge = CARD.w / 2 + 14
    setAt({ x: Math.min(window.innerWidth - edge, Math.max(edge, box.left + box.width / 2)), y: Math.max(CARD.h + 80, box.top - 12) })
    play('scratch', 160)
    play('scratch', 360)
    timers.current = [window.setTimeout(() => openTab(href), OPEN_MS), window.setTimeout(() => setAt(null), GONE_MS)]
  }
  return (
    <>
      <a href={href} target="_blank" rel="noopener noreferrer" onClick={send} className={className}>{children}</a>
      {at && <Graph {...at} name={href.split('/').pop() ?? ''} />}
    </>
  )
}
