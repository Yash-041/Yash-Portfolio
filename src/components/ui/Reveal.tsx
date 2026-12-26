import type { ReactNode } from 'react'
import { motion } from 'framer-motion'

export const EASE = [0.22, 1, 0.36, 1] as const

/** The one entrance used across the page: a short rise the first time it is seen. */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

/** Headline whose lines slide up from behind an edge, like a sheet being pulled into view. */
export function LineReveal({ lines, className = '', as: Tag = 'h2' }: { lines: string[]; className?: string; as?: 'h2' | 'p' }) {
  return (
    <Tag className={className}>
      <span className="sr-only">{lines.join(' ')}</span>
      {lines.map((line, i) => (
        <motion.span key={line} aria-hidden="true" className="-mb-[0.14em] block overflow-hidden pb-[0.14em]" initial="hide" whileInView="show" viewport={{ once: true, amount: 0.6 }}>
          <motion.span className="block" variants={{ hide: { y: '108%' }, show: { y: 0 } }} transition={{ duration: 0.85, delay: i * 0.09, ease: EASE }}>
            {line}
          </motion.span>
        </motion.span>
      ))}
    </Tag>
  )
}
