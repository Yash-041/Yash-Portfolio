import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion'
import { education, experience } from '../../data'
import { EASE, LineReveal } from '../ui/Reveal'
import { Stamp } from '../ui/Stamp'
import { makeSprites } from '../intro/creatures'

type Stop = { period: string; title: string; place: string; note: string; body: { title?: string; text: string }[] }
const stops: Stop[] = [
  ...experience.map((e) => ({ period: e.period, title: e.role, place: `${e.company}, ${e.location}`, note: `Worked with ${e.tags.join(', ')}`, body: e.bullets })),
  ...education.map((e) => ({ period: e.period, title: e.degree, place: `${e.school}, ${e.place}`, note: '', body: [{ text: e.detail.replace(' · ', '. ') }] })),
]
// Side notes only repeat facts already on this page
stops[1].note = 'The internship, both projects and the book all happened during this degree'
stops[2].note = 'Science stream'
stops[3].note = 'Where the timeline starts'

const focus = ['Software Engineering', 'AI-powered applications', 'System Design & DSA']

/**
 * One bug got away from the intro. It walks the timeline as you scroll, eats the crumbs of the path ahead
 * and leaves a finished line behind. Scroll back and it turns round.
 */
function Runaway({ progress, track }: { progress: MotionValue<number>; track: React.RefObject<HTMLElement> }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const frames = useRef<HTMLCanvasElement[]>([])
  const pose = useRef({ step: -1, up: false, at: 0 })
  const show = (step: number) => {
    const ctx = ref.current?.getContext('2d')
    const img = frames.current[step]
    if (!ctx || !img || pose.current.step === step) return
    pose.current.step = step
    ctx.clearRect(0, 0, 11, 14)
    ctx.drawImage(img, 0, 0)
  }
  useEffect(() => {
    frames.current = makeSprites().runaway
    show(1)
  }, [])
  useMotionValueEvent(progress, 'change', (v) => {
    const y = v * (track.current?.offsetHeight ?? 0)
    const p = pose.current
    if (Math.abs(y - p.at) > 1.5) {
      p.up = y < p.at
      p.at = y
      if (ref.current) ref.current.style.transform = `scaleY(${p.up ? -1 : 1})`
    }
    show(Math.floor(y / 11) % 2 ? 1 : 0) // a bite and a step for every crumb
  })
  return <canvas ref={ref} width={11} height={14} className="absolute -left-[11px] -top-[14px] h-[28px] w-[22px] max-w-none [image-rendering:pixelated] md:-left-[16.5px] md:-top-[21px] md:h-[42px] md:w-[33px]" />
}

/** What comes after the last stop. Deliberately quieter than the timeline: type, space and one hairline. */
function CurrentFocus() {
  const rise = { hide: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } } }
  return (
    <motion.aside
      data-keep-clear
      aria-labelledby="focus-title"
      className="relative grid gap-x-12 pt-10 md:grid-cols-2 lg:sticky lg:top-32 lg:block lg:self-start lg:pb-2 lg:pl-9 lg:pt-1 xl:pl-12"
      initial="hide"
      whileInView="show"
      viewport={{ once: true, amount: 0.3 }}
      transition={{ staggerChildren: 0.09 }}
    >
      <motion.span aria-hidden="true" className="absolute inset-x-0 top-0 h-px origin-left bg-rule lg:hidden" variants={{ hide: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 1.1, ease: EASE } } }} />
      <motion.span aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-px origin-top bg-rule lg:block" variants={{ hide: { scaleY: 0 }, show: { scaleY: 1, transition: { duration: 1.1, ease: EASE } } }} />
      <motion.div variants={rise}>
        <p className="text-[13px] font-medium tracking-[0.04em] text-mute"><span className="tabular-nums text-red">01</span> / CURRENT FOCUS</p>
        <h3 id="focus-title" className="title mt-4 text-[clamp(1.4rem,1.9vw,1.65rem)]">What’s next?</h3>
      </motion.div>
      <div className="mt-6 md:mt-0 lg:mt-8">
        <ul className="space-y-3.5">
          {focus.map((f) => <motion.li key={f} variants={rise} className="text-[17px] leading-snug text-ink-2">{f}</motion.li>)}
        </ul>
        <motion.p variants={rise} className="mt-8 text-[15px] leading-relaxed text-mute lg:mt-10">Still building.<br />Never standing still.</motion.p>
      </div>
    </motion.aside>
  )
}

export function Journey() {
  const track = useRef<HTMLOListElement>(null)
  const reduce = useReducedMotion()
  const [lit, setLit] = useState(reduce ? stops.length : 0)
  const [hover, setHover] = useState<number | null>(null)
  const { scrollYProgress } = useScroll({ target: track, offset: ['start 0.62', 'end 0.62'] })
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 })
  const tip = useTransform(smooth, (v) => `${v * 100}%`)
  const ahead = useTransform(smooth, (v) => `inset(${v * 100}% 0 0 0)`)
  const behind = useTransform(smooth, (v) => `inset(0 0 ${100 - v * 100}% 0)`)

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const el = track.current
    if (!el || reduce) return
    const y = v * el.offsetHeight
    setLit([...el.children].filter((c) => c instanceof HTMLLIElement && c.offsetTop + 16 <= y).length)
  })

  return (
    <section id="experience" className="scroll-mt-28 relative bg-paper pb-28 sm:pb-36">
      <div className="wrap">
        <LineReveal lines={['THE JOURNEY', 'SO FAR.']} className="display text-[clamp(2.6rem,7.4vw,6.75rem)]" />
        <p className="mt-6 text-lg text-ink-2 sm:text-xl">Still learning. Still building. Still becoming.</p>
        <motion.div className="mt-10 flex gap-4 sm:mt-12 sm:gap-10" initial="hide" whileInView="show" viewport={{ once: true, amount: 0.5 }} transition={{ delayChildren: 0.1, staggerChildren: 0.18 }}>
          <Stamp id="ring-book" ring="CODE IN PYTHON, THINK IN AI · CO-AUTHOR · " big="VOL. 1" small="Published" tilt={-9} />
          <Stamp id="ring-cgpa" ring="R.D. ENGINEERING COLLEGE · B.TECH CSE · " big="8.5" small="CGPA out of 10" tilt={7} />
        </motion.div>

        <div className="mt-24 grid gap-y-16 sm:mt-28 lg:grid-cols-[minmax(0,1fr)_250px] lg:gap-x-12 xl:grid-cols-[minmax(0,1fr)_310px] xl:gap-x-16">
          <ol ref={track} data-keep-clear className="relative [--d:190px] xl:[--d:212px]" style={{ perspective: 1200 }}>
            {/* Crumbs of the path ahead, eaten from the top down; a finished line stays behind */}
            <motion.div aria-hidden="true" className="absolute bottom-0 left-[8px] top-0 w-[4px] text-mute opacity-60 md:left-[calc(var(--d)+8px)]" style={{ clipPath: ahead, backgroundImage: 'linear-gradient(currentColor 4px, transparent 4px)', backgroundSize: '4px 11px' }} />
            <motion.div aria-hidden="true" className="absolute bottom-0 left-[8px] top-0 w-[4px] bg-blue md:left-[calc(var(--d)+8px)]" style={{ clipPath: reduce ? 'none' : behind }} />
            {!reduce && <p aria-hidden="true" className="hand absolute -top-11 left-0 text-[17px] text-mute md:left-[var(--d)]">One bug got away.</p>}
            {!reduce && (
              <motion.div aria-hidden="true" className="pointer-events-none absolute left-[10px] z-10 h-0 w-0 md:left-[calc(var(--d)+10px)]" style={{ top: tip }}>
                <Runaway progress={smooth} track={track} />
              </motion.div>
            )}

            {stops.map((s, i) => {
              const on = i < lit
              const show = hover === i
              return (
                <li key={s.title} className="relative grid gap-x-12 pb-16 pl-12 last:pb-4 md:grid-cols-[var(--d)_1fr] md:grid-rows-[auto_1fr] md:gap-x-0 md:pb-24 md:pl-0" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
                  <span aria-hidden="true" className={`absolute left-0 top-[6px] grid h-5 w-5 place-items-center rounded-full border-[3px] bg-paper transition-[border-color,transform] duration-300 md:left-[var(--d)] ${on ? 'border-blue' : 'border-mute/50'} ${show ? 'scale-150' : ''}`}>
                    <span className={`h-1.5 w-1.5 rounded-full bg-red transition-transform duration-300 ${on ? 'scale-100' : 'scale-0'}`} />
                  </span>
                  <p className={`title pt-[3px] text-[17px] tabular-nums transition-colors duration-500 ${on ? 'text-ink' : 'text-mute'}`}>{s.period}</p>
                  <motion.div
                    className="md:col-start-2 md:row-span-2 md:row-start-1 md:pl-16 lg:pl-14 xl:pl-16"
                    initial={{ opacity: 0, rotateX: -10, y: 26 }}
                    whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.75, ease: EASE }}
                  >
                    <div>
                      <h3 className="title text-[clamp(1.4rem,2.5vw,2.1rem)]">{s.title}</h3>
                      <p className="mt-1.5 text-[17px] text-mute">{s.place}</p>
                      <ul className="mt-5 space-y-3">
                        {s.body.map((b) => (
                          <li key={b.text} className="max-w-[62ch] leading-relaxed text-ink-2">
                            {b.title && <strong className="font-semibold text-ink">{b.title}. </strong>}
                            {b.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                  {/* Margin note under the date: always there on touch screens, pencilled in on hover elsewhere. Space is reserved, so nothing jumps. */}
                  <p className={`hand mt-6 text-[18px] text-blue transition-[opacity,transform] duration-300 md:mt-3 md:pr-9 lg:origin-left lg:-rotate-2 ${show ? 'opacity-100' : 'lg:-translate-x-2 lg:[@media(hover:hover)]:opacity-0'}`}>{s.note}</p>
                </li>
              )
            })}
          </ol>
          <CurrentFocus />
        </div>
      </div>
    </section>
  )
}
