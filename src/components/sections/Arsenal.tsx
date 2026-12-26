import { useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { skillGroups } from '../../data'
import { play } from '../../lib/sound'
import { Bug } from '../ui/Bug'
import { EASE, LineReveal } from '../ui/Reveal'

const TABS = ['Everything', ...skillGroups.map((g) => g.title)]
const ALL = skillGroups.flatMap((g) => g.skills.map((s) => ({ ...s, group: g.title })))
type Item = (typeof ALL)[number]
/** Work with enough of these tools behind it to be worth showing as a set. */
const WORK = ['PrepMind AI', 'CODEREVEAL', 'Tridevum Technologies']
const usedBy = (work: string) => ALL.filter((s) => s.usedIn?.includes(work))

const usage = (s: Item) =>
  s.usedIn ? `Used in ${s.usedIn}`.replace('Used in This', 'This') : `Part of my ${s.group.toLowerCase().replace('ai / ml', 'AI / ML')} toolkit`

export function Arsenal() {
  const [tab, setTab] = useState(TABS[0])
  const [picked, setPicked] = useState('Python')
  const [work, setWork] = useState<string | null>(null)
  const visible = ALL.filter((s) => tab === TABS[0] || s.group === tab)
  const current = visible.find((s) => s.name === picked) ?? visible[0]
  const kit = work ? usedBy(work).map((s) => s.name) : []

  return (
    <section id="skills" className="scroll-mt-28 relative bg-paper pb-14 sm:pb-20">
      <div className="wrap">
        <div className="grid items-end gap-x-12 gap-y-8 lg:grid-cols-[1fr_auto]">
          <LineReveal lines={['The tools', 'behind the work']} className="display text-[clamp(2.5rem,6.6vw,6rem)]" />
          <div role="group" aria-labelledby="work-label" className="lg:pb-2">
            <p id="work-label" className="text-[15px] text-mute">Shade in what I used for</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {WORK.map((w) => (
                <button
                  key={w}
                  type="button"
                  aria-pressed={work === w}
                  data-on={work === w}
                  onClick={() => {
                    if (work !== w) usedBy(w).forEach((_, i) => play('scratch', 1 + i * 130)) // one stroke per tool, or nearly
                    setWork(work === w ? null : w)
                    setTab(TABS[0])
                  }}
                  className="cell cell-chip min-h-11 rounded-[10px] px-4 text-[15px] font-semibold"
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div role="group" aria-label="Filter skills by category" className="mt-10 flex flex-wrap gap-x-7 gap-y-1 sm:mt-14">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tab === t}
              onClick={() => {
                setTab(t)
                setWork(null)
              }}
              className={`relative min-h-11 text-[15px] font-semibold transition-colors ${tab === t ? 'text-ink' : 'text-mute hover:text-ink'}`}
            >
              {t}
              {tab === t && <motion.span layoutId="skill-tab" className="absolute inset-x-0 bottom-1 h-[3px] bg-blue" transition={{ duration: 0.35, ease: EASE }} />}
            </button>
          ))}
        </div>

        {/* Says where a skill was actually used, which is worth more than a percentage. Stays in view while the grid scrolls by. */}
        <p className="sticky top-[68px] z-20 flex min-h-[72px] flex-col justify-center bg-paper py-3 text-[15px] leading-snug sm:min-h-[60px] sm:flex-row sm:items-baseline sm:justify-start sm:gap-3 sm:text-[17px]" aria-live="polite">
          <span className="shrink-0 font-semibold text-blue">{work ?? current.name}</span>
          <span className="text-ink-2">{work ? `${kit.length} of the tools below went into this` : usage(current)}</span>
        </p>

        <div className="relative">
        <motion.ul layout className="grid grid-cols-2 overflow-hidden p-px sm:grid-cols-3 lg:grid-cols-5" transition={{ duration: 0.45, ease: EASE }}>
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((s, i) => {
              const inKit = kit.indexOf(s.name)
              const on = work ? inKit >= 0 : current.name === s.name
              return (
                <motion.li
                  key={s.name}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.35, delay: Math.min(i, 12) * 0.018 } }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  transition={{ layout: { duration: 0.45, ease: EASE } }}
                >
                  <button
                    type="button"
                    data-on={on}
                    aria-pressed={on}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && !work && setPicked(s.name)}
                    onFocus={() => !work && setPicked(s.name)}
                    onClick={() => {
                      setPicked(s.name)
                      setWork(null)
                    }}
                    style={{ '--wait': `${Math.max(0, inKit) * 45}ms` } as CSSProperties}
                    className={`cell title flex h-[64px] w-full items-end px-4 py-3 text-left text-[15px] focus-visible:z-10 sm:h-[104px] sm:p-4 sm:text-xl ${work && !on ? 'text-mute' : ''}`}
                  >
                    {s.name}
                  </button>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </motion.ul>
        <Bug id="skills" className="!absolute right-[42%] top-[8px] z-30" />
        </div>
      </div>
    </section>
  )
}
