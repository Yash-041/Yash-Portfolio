import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Github, X } from 'lucide-react'
import type { Project } from '../../data'
import { useDialog } from '../../hooks/useDialog'
import { EASE } from '../ui/Reveal'
import { RepoLink } from '../ui/RepoLink'
import { ProjectArt } from './ProjectArt'

/** Case study dialog: screenshots or illustration, what was built, stack and repository. */
export function ProjectModal({ project, next, onNext, onClose }: { project: Project | null; next: Project | null; onNext: (p: Project) => void; onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  useDialog(Boolean(project), dialogRef, onClose)

  // Going on to the next case study starts it from the top, for the eye and for the keyboard
  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    dialogRef.current?.scrollTo(0, 0)
    titleRef.current?.focus({ preventScroll: true })
  }, [project])

  return (
    <AnimatePresence>
      {project && (
        <motion.div key="case-study" className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.18 } }}>
          <div data-scrim="project" className="absolute inset-0 bg-[#05070d]/80" onClick={onClose} aria-hidden="true" />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-title"
            data-lenis-prevent
            className="relative max-h-[92svh] w-full max-w-[960px] overflow-y-auto overscroll-contain rounded-t-[18px] bg-sheet sm:rounded-[18px]"
            initial={{ y: 40, scale: 0.96 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 16, scale: 0.98, transition: { duration: 0.18 } }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-sheet px-5 py-4 sm:px-9">
              <h3 ref={titleRef} tabIndex={-1} id="project-title" className="title outline-none text-2xl sm:text-3xl">{project.name}</h3>
              <button type="button" onClick={onClose} className="icon-btn -mr-2" aria-label="Close project details"><X size={22} strokeWidth={1.75} /></button>
            </div>
            <motion.div key={project.id} className="px-5 pb-10 sm:px-9" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
              <p className="max-w-[62ch] text-lg leading-relaxed text-ink-2">{project.summary}</p>
              {project.status && <p className="mt-2 text-[15px] text-red">{project.status}</p>}

              {project.shots ? (
                <div className="-mx-5 mt-7 flex snap-x gap-4 overflow-x-auto px-5 pb-3 sm:-mx-9 sm:px-9" tabIndex={0} role="group" aria-label="Screenshots, scroll sideways">
                  {project.shots.map((s) => (
                    <figure key={s.src} className="w-[86%] shrink-0 snap-center sm:w-[78%]">
                      <img src={s.src} alt={s.alt} width={s.width} height={s.height} loading="lazy" decoding="async" className="aspect-[16/10] w-full rounded-[10px] bg-[#eff3f9] object-cover object-top" />
                      <figcaption className="mt-3 text-[15px] text-mute">{s.caption}</figcaption>
                    </figure>
                  ))}
                </div>
              ) : (
                <div className="mt-7 aspect-[16/9] overflow-hidden rounded-[10px]"><ProjectArt project={project} /></div>
              )}

              <dl className="mt-9">
                {project.highlights.map((h) => (
                  <div key={h.title} className="grid gap-x-10 gap-y-1.5 border-t border-rule py-5 sm:grid-cols-[220px_1fr]">
                    <dt className="font-semibold">{h.title}</dt>
                    <dd className="leading-relaxed text-ink-2">{h.text}</dd>
                  </div>
                ))}
                <div className="grid gap-x-10 gap-y-1.5 border-y border-rule py-5 sm:grid-cols-[220px_1fr]">
                  <dt className="font-semibold">Built with</dt>
                  <dd className="leading-relaxed text-ink-2">{project.stack.join(', ')}</dd>
                </div>
              </dl>
              {project.repo && (
                <RepoLink key={project.id} href={project.repo} className="btn btn-solid mt-8"><Github size={18} strokeWidth={1.75} /> View on GitHub</RepoLink>
              )}
              {next && (
                <button
                  type="button"
                  onClick={() => {
                    moved.current = true
                    onNext(next)
                  }}
                  className="group mt-12 flex w-full items-center justify-between gap-6 border-t border-rule pt-7 text-left transition-colors hover:text-blue"
                >
                  <span>
                    <span className="block text-[15px] text-mute">Next project</span>
                    <span className="title mt-1 block text-2xl sm:text-3xl">{next.name}</span>
                  </span>
                  <ArrowRight size={28} strokeWidth={1.75} className="shrink-0 transition-transform duration-300 ease-draw group-hover:translate-x-1.5" aria-hidden="true" />
                </button>
              )}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
