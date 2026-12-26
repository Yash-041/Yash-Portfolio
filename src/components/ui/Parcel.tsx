import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { openTab } from '../../lib/openTab'
import { play } from '../../lib/sound'

const OPEN_MS = 950 // short enough for browsers to still treat the new tab as the visitor's click
const GONE_MS = 1500
const COVER = { w: 240, h: 360, packed: 0.13 }

type Trip = { x: number; y: number; /** Where the cover comes from, measured from the box */ from: { x: number; y: number; scale: number } }

const INK = { stroke: '#17181c', strokeWidth: 1.8, strokeLinejoin: 'round' as const }

/** The cover drops into a box, the box is closed, taped and sent off to the right. */
function Box({ x, y, from, cover }: Trip & { cover: string }) {
  const shut = { delay: 0.46, duration: 0.14 }
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      <motion.div className="absolute h-[104px] w-32" style={{ left: x - 64, top: y - 52 }} initial={{ x: 0 }} animate={{ x: [0, -10, window.innerWidth - x + 180], rotate: [0, -3, 2] }} transition={{ delay: 0.78, duration: 0.62, times: [0, 0.22, 1], ease: 'easeIn' }}>
        <motion.div className="absolute inset-0" initial={{ opacity: 0, scale: 0.5, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
          <svg viewBox="0 0 128 104" className="absolute inset-0 h-full w-full overflow-visible" {...INK}>
            <motion.path fill="#c98f55" initial={{ d: 'M22 30L118 30L126 12L14 12Z' }} animate={{ d: 'M22 30L118 30L111 37L15 37Z' }} transition={shut} />
            <path d="M8 44 22 30H118L104 44Z" fill="#7a5230" />
          </svg>
          <motion.img
            src={cover} alt="" width={COVER.w} height={COVER.h} className="absolute max-w-none rounded-[4px]" style={{ left: 60 - COVER.w / 2, top: 74 - COVER.h / 2 }}
            initial={{ x: from.x, y: from.y, scale: from.scale, rotate: 0, opacity: 0 }}
            animate={{ x: [from.x, from.x * 0.25, 0, 0], y: [from.y, Math.min(from.y, 0) - 60, -62, 0], scale: [from.scale, from.scale * 0.55, COVER.packed, COVER.packed], rotate: [0, 14, 4, 0], opacity: 1 }}
            transition={{ delay: 0.04, duration: 0.42, times: [0, 0.4, 0.78, 1], ease: 'easeInOut', opacity: { duration: 0.06 } }}
          />
          <svg viewBox="0 0 128 104" className="absolute inset-0 h-full w-full overflow-visible" {...INK}>
            <path d="M104 44 118 30V86L104 100Z" fill="#b57d47" />
            <path d="M8 44H104V100H8Z" fill="#dba769" />
            <motion.path fill="#e6b87f" initial={{ d: 'M8 44L104 44L98 58L2 58Z' }} animate={{ d: 'M8 44L104 44L111 37L15 37Z' }} transition={shut} />
            <motion.path d="M70 30 56 44V62" fill="none" stroke="#c92a1c" strokeWidth="9" strokeLinejoin="miter" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: 0.6, duration: 0.14, opacity: { delay: 0.6, duration: 0.01 } }} />
            <path d="M16 74H46V93H16Z" fill="#fffdf8" strokeWidth="1.2" />
            <path d="M21 80H40M21 86H34" stroke="#5c5e66" strokeLinecap="round" />
          </svg>
        </motion.div>
        <motion.svg viewBox="0 0 60 50" className="absolute right-full top-10 h-12 w-14 text-ink" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.92, duration: 0.08 }}>
          <path d="M8 8H50M22 25H52M2 42H48" />
        </motion.svg>
      </motion.div>
    </div>,
    document.body,
  )
}

/** Gives a "buy" link its send-off. Put `parcel` anywhere in the component and `send` on the links. */
export function useParcel(href: string | undefined, cover: string | undefined) {
  const reduce = useReducedMotion()
  const [trip, setTrip] = useState<Trip | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const send = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!href || !cover || reduce || e.metaKey || e.ctrlKey || e.shiftKey) return // let the browser do what was asked
    e.preventDefault()
    if (trip) return
    const link = e.currentTarget.getBoundingClientRect()
    const book = e.currentTarget.closest('section')?.querySelector('.book')?.getBoundingClientRect()
    const onBook = !!e.currentTarget.querySelector('.book')
    const x = Math.min(window.innerWidth - 90, Math.max(80, link.left + link.width / 2))
    const y = Math.min(window.innerHeight - 70, Math.max(130, onBook ? link.bottom - 60 : link.top - 62))
    // From the book itself, or from the edge of the screen when it has been scrolled away
    const seen = book && book.bottom > 60 && book.top < window.innerHeight
    const at = seen ? { x: book.left + book.width / 2, y: book.top + book.height / 2, scale: book.width / COVER.w } : { x, y: -60, scale: 0.4 }
    setTrip({ x, y, from: { x: at.x - x + 4, y: at.y - y - 22, scale: at.scale } })
    play('thud', 600)
    timers.current = [window.setTimeout(() => openTab(href), OPEN_MS), window.setTimeout(() => setTrip(null), GONE_MS)]
  }
  return { send, parcel: trip && cover ? <Box {...trip} cover={cover} /> : null }
}
