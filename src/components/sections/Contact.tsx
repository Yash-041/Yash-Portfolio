import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { profile } from '../../data'
import { LineReveal, Reveal } from '../ui/Reveal'
import { ContactForm } from './ContactForm'

type Kind = 'github' | 'linkedin' | 'email'
const PLAY_MS = 750 // short enough for browsers to still treat the new tab as the visitor's click

/** GitHub types a command, LinkedIn connects people, email sends an envelope. */
function Act({ kind, value }: { kind: Kind; value: string }) {
  const [typed, setTyped] = useState(0)
  const command = `git open ${profile.githubUser}`
  useEffect(() => {
    if (kind !== 'github') return
    const id = window.setInterval(() => setTyped((n) => n + 1), 32)
    return () => window.clearInterval(id)
  }, [kind])

  if (kind === 'github') return <span className="font-mono">{command.slice(0, typed)}<span className="caret">_</span></span>
  if (kind === 'linkedin') {
    const nodes = [[8, 26], [70, 8], [128, 28], [190, 10], [250, 24]]
    return (
      <svg viewBox="0 0 260 36" className="h-7" aria-hidden="true">
        <motion.path d={`M${nodes.map((n) => n.join(' ')).join('L')}`} fill="none" stroke="#fff" strokeWidth="2.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.55, ease: 'easeInOut' }} />
        {nodes.map(([x, y], i) => <motion.circle key={x} cx={x} cy={y} r="6.5" fill="#fff" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.12, duration: 0.2 }} />)}
      </svg>
    )
  }
  return (
    <span className="flex items-center gap-3 overflow-hidden">
      <motion.svg viewBox="0 0 40 28" className="h-6 shrink-0" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" aria-hidden="true" animate={{ x: [0, -6, 320], y: [0, 0, -16], rotate: [0, 0, -8] }} transition={{ duration: 0.7, times: [0, 0.3, 1], ease: 'easeIn' }}>
        <path d="M2 2H38V26H2Z" />
        <motion.path initial={{ d: 'M2 2L20 -10 38 2' }} animate={{ d: 'M2 2L20 16 38 2' }} transition={{ duration: 0.2 }} />
      </motion.svg>
      <motion.span animate={{ opacity: [1, 0] }} transition={{ duration: 0.3 }}>{value}</motion.span>
    </span>
  )
}

function Channel({ kind, label, value, href }: { kind: Kind; label: string; value: string; href: string }) {
  const [busy, setBusy] = useState(false)
  const timer = useRef(0)
  const reduce = useReducedMotion()
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onClick = (e: MouseEvent) => {
    if (reduce || e.metaKey || e.ctrlKey || e.shiftKey) return // let the browser do what was asked
    e.preventDefault()
    if (busy) return
    setBusy(true)
    timer.current = window.setTimeout(() => {
      setBusy(false)
      if (kind === 'email') {
        window.location.href = href
        return
      }
      const tab = window.open(href, '_blank')
      if (tab) tab.opener = null
      else window.location.href = href // pop-up blocked: open it here instead
    }, PLAY_MS)
  }
  return (
    <li className="border-b border-white/35 first:border-t">
      <a href={href} onClick={onClick} {...(kind === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })} className="group block py-5 focus-visible:outline-white sm:py-6">
        <span className="flex items-center justify-between gap-4">
          <span className="title text-[clamp(1.6rem,3vw,2.5rem)] transition-transform duration-300 ease-draw group-hover:translate-x-2">{label}</span>
          <ArrowUpRight size={28} strokeWidth={1.75} className="shrink-0 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden="true" />
        </span>
        <span className="mt-1 flex h-7 items-center overflow-hidden text-[17px]">{busy ? <Act kind={kind} value={value} /> : <span className="truncate">{value}</span>}</span>
      </a>
    </li>
  )
}

export function Contact() {
  return (
    <section id="contact" className="contact-ground relative pb-24 pt-16 sm:pb-32 sm:pt-24">
      <div className="wrap">
        <LineReveal lines={['LET’S BUILD', 'SOMETHING', 'GREAT.']} className="display text-[clamp(2.7rem,10.6vw,10rem)] !leading-[0.88]" />
        <svg viewBox="0 0 400 26" className="mt-[clamp(0.6rem,1.6vw,1.5rem)] w-[clamp(9.4rem,37vw,35rem)]" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" aria-hidden="true">
          <motion.path d="M4 13C90 5 230 4 394 9 300 10 190 14 118 21" initial={{ pathLength: 0, opacity: 0 }} whileInView={{ pathLength: 1, opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.75, duration: 0.7, ease: 'easeInOut', opacity: { delay: 0.75, duration: 0.01 } }} />
        </svg>
        <div className="mt-14 grid gap-x-20 gap-y-14 sm:mt-20 lg:grid-cols-2">
          <div>
            <p className="max-w-[38ch] text-lg leading-relaxed sm:text-xl">Have a role, a freelance project or just a question about RAG? My inbox is open.</p>
            <ul className="mt-10">
              <Channel kind="github" label="GitHub" value={`github.com/${profile.githubUser}`} href={profile.github} />
              <Channel kind="linkedin" label="LinkedIn" value={profile.linkedinLabel} href={profile.linkedin} />
              <Channel kind="email" label="Email" value={profile.email} href={`mailto:${profile.email}`} />
            </ul>
            <p className="mt-7 flex flex-wrap gap-x-8 gap-y-3 text-[17px]">
              <a href={profile.phoneHref} className="underline decoration-white/50 underline-offset-4 hover:decoration-white">{profile.phone}</a>
              <a href={profile.resume} download={profile.resumeDownloadName} className="underline decoration-white/50 underline-offset-4 hover:decoration-white">Download resume</a>
            </p>
          </div>
          <Reveal><div className="rounded-[18px] bg-sheet p-6 text-ink sm:p-10"><ContactForm /></div></Reveal>
        </div>
      </div>
    </section>
  )
}
