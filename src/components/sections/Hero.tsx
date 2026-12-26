import { useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useTransform, type Variants } from 'framer-motion'
import { profile } from '../../data'
import { handleAnchorClick } from '../../lib/scroll'
import { ScribbleDisc } from '../ui/Scribble'
import { EASE } from '../ui/Reveal'

const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.11, delayChildren: 0.6 } } }
const item: Variants = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } }

/**
 * `ready`: build the page around the portrait. `drawn`: the intro has finished the portrait and hands it over;
 * it never animates here, because it was drawn in this exact spot.
 */
export function Hero({ ready, drawn }: { ready: boolean; drawn: boolean }) {
  const [drafted] = useState(!drawn) // the intro is playing: it also draws the name and the red disc in place
  // Leaving the hero, the name tucks in behind the portrait, which itself never moves. On small screens the name sits above it and stays put.
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const [wide] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  const tuck = reduce || !wide ? 0 : 15
  const left = useTransform(scrollYProgress, [0, 1], ['0vw', `${tuck}vw`])
  const right = useTransform(scrollYProgress, [0, 1], ['0vw', `${-tuck}vw`])
  const state = ready ? 'show' : 'hidden'
  const slide = (from: number) => ({
    initial: { opacity: 0, x: drafted ? 0 : from },
    animate: { opacity: ready ? 1 : 0, x: ready || drafted ? 0 : from },
    transition: drafted ? { duration: 0.6 } : { duration: 1.2, delay: 0.25, ease: EASE },
  })
  return (
    <section ref={ref} id="home" aria-label="Introduction" className="grain relative flex min-h-[100svh] flex-col pt-[72px]">
      <h1 className="sr-only">{profile.name}</h1>

      <div className="hero-stage relative mx-auto mt-auto w-full max-w-[1500px]">
        {/* One font, two widths: a short and a long name end up the same size either side of the portrait */}
        <div aria-hidden="true" className="hero-name">
          <motion.span className="hero-first" {...slide(22)} style={{ translate: left }}>{profile.name.split(' ')[0]}</motion.span>
          <motion.span className="hero-last" {...slide(-22)} style={{ translate: right }}>{profile.name.split(' ')[1]}</motion.span>
        </div>

        <div className="hero-portrait" data-portrait>
          <ScribbleDisc play={drafted ? drawn : ready} instant={drafted} className="absolute left-1/2 top-[2%] w-[98%] -translate-x-1/2" />
          <img
            src={profile.photo.large}
            srcSet={`${profile.photo.small} 720w, ${profile.photo.large} 1160w`}
            sizes="(max-width: 620px) 74vw, 460px"
            width={profile.photo.width}
            height={profile.photo.height}
            alt={profile.photo.alt}
            {...{ fetchpriority: 'high' }}
            className="relative h-full w-full"
            style={{ opacity: drawn ? 1 : 0 }}
          />
        </div>

        <motion.p className="hero-note hero-note-l hand" initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ delay: 0.9, duration: 0.6 }}>
          <span className="text-mute">Currently building</span>
          <br />
          {profile.currentlyBuilding.replace(' · ', ', ')}
        </motion.p>
        <motion.p className="hero-note hero-note-r hand" initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ delay: 1.05, duration: 0.6 }}>
          {profile.lookingFor.map((part, i) => (
            <span key={part} className={i ? '' : 'text-mute'}>
              {part}
              {i === 0 && <br />}
            </span>
          ))}
        </motion.p>
      </div>

      <div data-band className="relative bg-paper pb-24 pt-[27px] md:pb-10">
        {/* The ground line runs outwards from under the portrait */}
        <motion.span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-ink" initial={{ scaleX: 0 }} animate={{ scaleX: ready ? 1 : 0 }} transition={{ duration: 1.1, ease: EASE }} />
        <motion.div variants={container} initial="hidden" animate={state} className="wrap flex flex-col items-center text-center">
          <motion.p variants={item} className="title text-xl sm:text-2xl">{profile.headline}</motion.p>
          <motion.p variants={item} className="mt-3 max-w-[56ch] text-[17px] leading-relaxed text-ink-2">{profile.pitch}</motion.p>
          <motion.div variants={item} className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="#projects" onClick={(e) => handleAnchorClick(e, 'projects')} className="btn btn-solid">My Works</a>
            <a href="#contact" onClick={(e) => handleAnchorClick(e, 'contact')} className="btn btn-line">Let’s Connect</a>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
