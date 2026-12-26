import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion, useSpring } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight, Github } from 'lucide-react'
import { profile, projects, type Project } from '../../data'
import { Bug } from '../ui/Bug'
import { EASE, LineReveal } from '../ui/Reveal'
import { ProjectArt } from './ProjectArt'
import { ProjectModal } from './ProjectModal'

const N = projects.length
/** Shortest way round the orbit: 0 is centre, 1 the next project, -1 the previous one. */
const offsetOf = (i: number, turn: number) => {
  const d = (((i - turn) % N) + N) % N
  return d > N / 2 ? d - N : d
}
const place = (o: number) => {
  if (o === 0) return { x: '0%', z: 0, rotateY: 0, scale: 1, opacity: 1 }
  if (o === 1) return { x: '76%', z: -240, rotateY: -34, scale: 0.86, opacity: 1 }
  if (o === -1) return { x: '-86%', z: -300, rotateY: 40, scale: 0.84, opacity: 1 }
  return { x: o > 0 ? '118%' : '-124%', z: -560, rotateY: o > 0 ? -60 : 60, scale: 0.7, opacity: 0 }
}

/** Ring of light the cards travel on. It turns one stop with every step. */
function Orbit({ turn }: { turn: number }) {
  const ticks = Array.from({ length: 60 }, (_, i) => i)
  return (
    <div className="pointer-events-none absolute left-1/2 top-[62%] aspect-square w-[min(1180px,175vw)] sm:top-[40%]" style={{ transform: 'translate(-50%,-50%) perspective(2600px) rotateX(75deg)' }} aria-hidden="true">
      <motion.svg viewBox="-520 -520 1040 1040" className="h-full w-full overflow-visible" animate={{ rotate: (-360 / N) * turn }} transition={{ duration: 1, ease: EASE }}>
        <circle r="470" fill="none" stroke="#4f74ff" strokeOpacity=".16" strokeWidth="44" />
        <circle r="470" fill="none" stroke="#4f74ff" strokeOpacity=".22" strokeWidth="18" />
        <circle r="470" fill="none" stroke="#a9bcff" strokeWidth="3" />
        <circle r="408" fill="none" stroke="#8fa8ff" strokeOpacity=".3" strokeWidth="1.5" />
        {ticks.map((i) => (
          <line key={i} y1={i % 12 ? 424 : 412} y2="440" stroke="#8fa8ff" strokeOpacity={i % 12 ? 0.4 : 1} strokeWidth={i % 12 ? 2 : 5} transform={`rotate(${i * 6})`} />
        ))}
        {projects.map((p, i) => (
          <circle key={p.id} cy="470" r="11" fill="#dfe6ff" transform={`rotate(${(-360 / N) * -i})`} />
        ))}
      </motion.svg>
    </div>
  )
}

export function Projects() {
  const [turn, setTurn] = useState(0) // keeps counting, so the ring never spins backwards at the wrap
  const [open, setOpen] = useState<Project | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const seen = useInView(stage, { once: true, amount: 0.35 })
  const reduce = useReducedMotion()
  const drag = useRef<{ x: number; y: number } | null>(null)
  const dragged = useRef(false)
  const pull = useSpring(0, { stiffness: 320, damping: 34 }) // the cards give a little under the finger

  const index = ((turn % N) + N) % N
  const project = projects[index]
  const go = useCallback((by: number) => setTurn((t) => t + by), [])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    go(e.key === 'ArrowRight' ? 1 : -1)
  }
  const onPointerDown = (e: PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY }
    dragged.current = false
  }
  const onPointerMove = (e: PointerEvent) => {
    if (drag.current && !reduce) pull.set((e.clientX - drag.current.x) * 0.32)
  }
  const release = () => {
    drag.current = null
    pull.set(0)
  }
  const onPointerUp = (e: PointerEvent) => {
    if (!drag.current) return
    const dx = e.clientX - drag.current.x
    const dy = e.clientY - drag.current.y
    release()
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return
    dragged.current = true
    go(dx < 0 ? 1 : -1)
  }

  return (
    <section id="projects" data-theme="stage" className="relative overflow-hidden bg-paper pb-14 pt-24 text-ink">
      <div className="wrap flex flex-wrap items-end justify-between gap-6">
        <LineReveal lines={['Things I’ve built']} className="display text-[clamp(2.5rem,6.6vw,6rem)]" />
        <p className="title flex items-center gap-1 text-2xl !leading-[1.2] tabular-nums" aria-hidden="true">
          <span className="relative inline-block h-[1.2em] w-[0.85em] overflow-hidden ">
            <AnimatePresence initial={false}>
              <motion.span key={index} className="absolute inset-0" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 0.45, ease: EASE }}>{index + 1}</motion.span>
            </AnimatePresence>
          </span>
          <span className="text-mute">of {N}</span>
        </p>
      </div>

      <div
        ref={stage}
        data-keep-clear
        role="group"
        aria-roledescription="carousel"
        aria-label="Projects"
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerMove={onPointerMove}
        onPointerCancel={release}
        onPointerLeave={release}
        className="relative mt-6 flex h-[clamp(330px,82vw,560px)] touch-pan-y select-none items-center justify-center sm:mt-2"
      >
        <Orbit turn={reduce ? 0 : turn} />
        <motion.div className="absolute inset-0 flex items-center justify-center [perspective:1500px]" style={{ x: pull }}>
        {projects.map((p, i) => {
          const o = offsetOf(i, turn)
          return (
            <motion.button
              key={p.id}
              type="button"
              tabIndex={o === 0 ? 0 : -1}
              aria-hidden={o !== 0}
              aria-label={`${p.name}: open details`}
              onClick={() => !dragged.current && (o === 0 ? setOpen(p) : go(o))}
              className="absolute w-[min(660px,78vw)] overflow-hidden rounded-[14px] bg-sheet text-left shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8)]"
              style={{ zIndex: 10 - Math.abs(o) * 2, pointerEvents: Math.abs(o) > 1 ? 'none' : 'auto' }}
              initial={false}
              animate={place(o)}
              transition={{ duration: reduce ? 0 : 0.85, ease: EASE }}
            >
              <span className="block aspect-[16/10] overflow-hidden"><ProjectArt project={p} active={o === 0 && seen} /></span>
              <span className="flex items-baseline justify-between gap-4 px-5 py-4 sm:px-6">
                <span className="title text-lg sm:text-2xl">{p.name}</span>
                <span className="hidden text-[15px] text-mute sm:block">{p.tagline}</span>
              </span>
              {/* Cards off centre stand outside the light. A veil is far cheaper to animate than a blur. */}
              <span aria-hidden="true" className="absolute inset-0 bg-[#080b14] transition-opacity duration-700 ease-draw" style={{ opacity: o === 0 ? 0 : Math.abs(o) === 1 ? 0.62 : 0.85 }} />
            </motion.button>
          )
        })}
        </motion.div>
      </div>

      <div className="wrap relative z-10 mt-4 grid gap-x-14 gap-y-8 lg:grid-cols-[auto_1fr_auto] lg:items-start">
        <div className="flex justify-center gap-2 lg:order-3">
          <button type="button" onClick={() => go(-1)} className="icon-btn !h-14 !w-14 border border-rule" aria-label="Previous project"><ArrowLeft size={22} strokeWidth={1.75} /></button>
          <button type="button" onClick={() => go(1)} className="icon-btn !h-14 !w-14 bg-ink !text-paper hover:!bg-blue" aria-label="Next project"><ArrowRight size={22} strokeWidth={1.75} /></button>
        </div>
        <div className="min-h-[250px] sm:min-h-[190px] lg:col-span-2" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={project.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }} transition={{ duration: 0.4, ease: EASE }}>
              <h3 className="sr-only">{project.name}, project {index + 1} of {N}</h3>
              <p className="max-w-[60ch] text-lg leading-relaxed sm:text-xl">{project.summary}</p>
              <p className="mt-3 max-w-[70ch] text-[15px] leading-relaxed text-mute">
                {project.status && <span className="text-red">{project.status}. </span>}
                {project.stack.join(', ')}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" onClick={() => setOpen(project)} className="btn btn-solid">View details</button>
                {project.repo && (
                  <a href={project.repo} target="_blank" rel="noopener noreferrer" className="btn btn-line"><Github size={18} strokeWidth={1.75} /> GitHub</a>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="wrap relative mt-12">
        <p className="text-[15px] text-mute">
        More experiments live on{' '}
        <a href={profile.github} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1 text-ink">my GitHub <ArrowUpRight size={15} strokeWidth={1.75} /></a>
        </p>
        <Bug id="projects" className="!absolute -top-[56px] right-[14%] z-20 lg:-top-[22px] lg:right-[40%]" />
      </div>

      <ProjectModal
        project={open}
        next={open ? projects[(projects.indexOf(open) + 1) % N] : null}
        onNext={(p) => {
          setOpen(p)
          go(1) // the carousel keeps up, so closing the case study lands on the same project
        }}
        onClose={useCallback(() => setOpen(null), [])}
      />
    </section>
  )
}
