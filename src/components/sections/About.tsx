import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { facts, profile } from '../../data'
import { Bug } from '../ui/Bug'
import { Reveal } from '../ui/Reveal'

const STATEMENT = profile.statement

/** Bold and italic marks from data.ts. */
const rich = (text: string) =>
  text.split(/(\*+[^*]+\*+)/).map((t, i) => {
    if (t.startsWith('**')) return <strong key={i} className="font-semibold text-ink">{t.slice(2, -2)}</strong>
    if (t.startsWith('*')) return <em key={i}>{t.slice(1, -1)}</em>
    return t
  })

function Word({ children, progress, range }: { children: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.16, 1])
  return <motion.span style={{ opacity }}>{children} </motion.span>
}

/** The statement is inked in word by word as it is scrolled into reading position. */
function Statement() {
  const ref = useRef<HTMLParagraphElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.88', 'end 0.55'] })
  const words = STATEMENT.split(' ')
  return (
    <p ref={ref} className="title text-[clamp(1.85rem,4.5vw,4rem)] !leading-[1.1] text-balance">
      <span className="sr-only">{STATEMENT}</span>
      <span aria-hidden="true">
        {reduce ? STATEMENT : words.map((w, i) => (
          <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1.5) / words.length]}>{w}</Word>
        ))}
      </span>
    </p>
  )
}

function Arrow({ delay }: { delay: number }) {
  return (
    <svg viewBox="0 0 90 30" className="h-[0.62em] w-auto shrink-0 text-red" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <motion.path d="M3 17C22 11 52 12 84 15" initial={{ pathLength: 0, opacity: 0 }} whileInView={{ pathLength: 1, opacity: 1 }} viewport={{ once: true }} transition={{ delay: delay, duration: 0.35, opacity: { delay: delay, duration: 0.01 } }} />
      <motion.path d="M70 4C75 9 80 13 86 15 79 17 73 21 69 27" initial={{ pathLength: 0, opacity: 0 }} whileInView={{ pathLength: 1, opacity: 1 }} viewport={{ once: true }} transition={{ delay: delay + 0.3, duration: 0.2, opacity: { delay: delay + 0.3, duration: 0.01 } }} />
    </svg>
  )
}

function Mantra() {
  const steps = ['Currently learning', 'Always building', 'Never settling.']
  return (
    <p data-keep-clear className="title mt-16 flex flex-col gap-x-5 gap-y-2 border-y border-rule py-8 text-[clamp(1.4rem,2.55vw,2.25rem)] sm:mt-20 md:flex-row md:flex-wrap md:items-center">
      {steps.map((s, i) => (
        <span key={s} className="flex items-center gap-5">
          <motion.span initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.45, duration: 0.5 }}>{s}</motion.span>
          {i < 2 && <Arrow delay={i * 0.45 + 0.2} />}
        </span>
      ))}
    </p>
  )
}

export function About() {
  return (
    <section id="about" aria-label="About" className="relative bg-paper pb-24 pt-28 sm:pb-32 sm:pt-36">
      <div className="wrap">
        <h2 className="mb-10 text-[15px] font-semibold tracking-[0.02em] text-red sm:mb-14">A LITTLE ABOUT ME</h2>
        <Statement />

        <div className="mt-20 grid gap-x-16 gap-y-14 sm:mt-28 lg:grid-cols-12">
          <Reveal className="lg:col-span-7">
            <div className="gap-12 text-[17px] leading-[1.7] text-ink-2 sm:columns-2">
              {profile.bio.map((p) => <p key={p} className="mb-5 break-inside-avoid">{rich(p)}</p>)}
            </div>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-5">
            <dl>
              {facts.map((f) => (
                <div key={f.label} className="flex items-baseline justify-between gap-6 border-b border-rule py-3.5 first:border-t">
                  <dt className="shrink-0 text-[15px] text-mute">{f.label}</dt>
                  <dd className="text-right font-semibold">{f.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
        <div className="relative">
          <Mantra />
          <Bug id="about" className="!absolute -bottom-[22px] right-[12%] z-20" />
        </div>
      </div>
    </section>
  )
}
