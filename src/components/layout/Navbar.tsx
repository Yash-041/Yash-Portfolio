import { useCallback, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from 'framer-motion'
import { Menu, Moon, Sun, Volume2, VolumeX, X } from 'lucide-react'
import { navItems } from '../../data'
import { useDialog } from '../../hooks/useDialog'
import type { Theme } from '../../hooks/useTheme'
import { handleAnchorClick, scrollToTarget } from '../../lib/scroll'
import { toggleSound, useSound } from '../../lib/sound'
import { Logo } from '../brand/Logo'
import { EASE } from '../ui/Reveal'

type NavbarProps = { active: string; /** Section under the bar */ ground: string; theme: Theme; onToggleTheme: (e: MouseEvent<HTMLElement>) => void; stage: 'intro' | 'open' | 'done' }
const links = navItems.filter((n) => n.id !== 'home')

export function Navbar({ active, ground: under, theme, onToggleTheme, stage }: NavbarProps) {
  // After the opening the menu eases in; the wordmark flies into the logo's place, so that waits until it has landed
  const settle = { initial: false, animate: { opacity: stage === 'intro' ? 0 : 1 }, transition: { duration: 0.8, delay: 0.5 } } as const

  const sound = useSound()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDialog(open, menuRef, close)
  const { scrollY, scrollYProgress } = useScroll()
  const [top, setTop] = useState(true) // nothing has scrolled under the bar yet, so it needs no ground of its own
  useMotionValueEvent(scrollY, 'change', (y) => setTop(y < 6))
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 40 })

  // The bar takes the colour of the room it is in: paper, project stage or red
  const ground = open ? 'paper' : ['projects', 'edge-projects-in', 'edge-books-in'].includes(under) ? 'stage' : ['contact', 'edge-contact-in'].includes(under) ? 'red' : 'paper'

  const go = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (!open) return handleAnchorClick(e, id)
    e.preventDefault()
    setOpen(false)
    window.setTimeout(() => scrollToTarget(id), 60) // after the scroll lock is released
  }

  return (
    <div ref={menuRef}>
      <header
        data-theme={ground === 'stage' ? 'stage' : undefined}
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${ground === 'red' ? 'contact-ground' : top && !open ? 'text-ink' : 'bg-paper text-ink'}`}
      >
        <div className="wrap flex h-[68px] items-center justify-between gap-4 sm:gap-6">
          <a href="#home" onClick={(e) => go(e, 'home')} aria-label="YΛSH, back to the top" data-logo className="block shrink-0" style={{ opacity: stage === 'done' ? 1 : 0 }}>
            <Logo className="h-[27px] w-auto" />
          </a>
          <motion.nav {...settle} aria-label="Primary" className="hidden lg:block">
            <ul className="flex gap-8">
              {links.map((l) => (
                <li key={l.id}>
                  <a href={`#${l.id}`} onClick={(e) => go(e, l.id)} aria-current={active === l.id ? 'true' : undefined} className={`relative block py-3 text-[15px] font-medium transition-opacity ${active === l.id || ground === 'red' ? '' : 'opacity-75 hover:opacity-100'}`}>
                    {l.label}
                    {active === l.id && (
                      // Active section is marked the way you'd mark it by hand
                      <svg viewBox="0 0 60 8" preserveAspectRatio="none" className={`absolute inset-x-0 bottom-1.5 h-[7px] w-full ${ground === 'red' ? 'text-white' : 'text-red'}`} aria-hidden="true">
                        <motion.path d="M2 5C14 2 26 6 38 4S54 3 58 4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4 }} />
                      </svg>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </motion.nav>
          <motion.div {...settle} className="flex items-center gap-1">
            <button type="button" onClick={toggleSound} data-music className="icon-btn !text-current" aria-pressed={sound} aria-label="Music" title={sound ? 'Turn music off' : 'Turn music on'}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={String(sound)} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ duration: 0.13 }}>
                  {sound ? <Volume2 size={20} strokeWidth={1.75} /> : <VolumeX size={20} strokeWidth={1.75} />}
                </motion.span>
              </AnimatePresence>
            </button>
            <button type="button" onClick={onToggleTheme} className="icon-btn !text-current" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={theme} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ duration: 0.13 }}>
                  {theme === 'dark' ? <Sun size={20} strokeWidth={1.75} /> : <Moon size={20} strokeWidth={1.75} />}
                </motion.span>
              </AnimatePresence>
            </button>
            <button type="button" className="icon-btn !text-current lg:hidden" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)}>
              {open ? <X size={22} strokeWidth={1.75} /> : <Menu size={22} strokeWidth={1.75} />}
            </button>
          </motion.div>
        </div>
        <motion.div aria-hidden="true" className={`absolute inset-x-0 bottom-0 h-[2px] origin-left ${ground === 'red' ? 'bg-white' : ground === 'stage' ? 'bg-blue' : 'bg-red'}`} style={{ scaleX: progress }} />
      </header>

      <AnimatePresence>
        {open && (
          <motion.nav id="mobile-menu" aria-label="Mobile" className="fixed inset-0 z-40 flex flex-col justify-center overflow-y-auto bg-paper px-5 pb-10 pt-24 sm:px-8 lg:hidden" initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} exit={{ clipPath: 'inset(0 0 100% 0)', transition: { duration: 0.3, ease: EASE } }} transition={{ duration: 0.5, ease: EASE }}>
            <ul>
              {navItems.map((l, i) => (
                <motion.li key={l.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + i * 0.045, duration: 0.5, ease: EASE }}>
                  <a href={`#${l.id}`} onClick={(e) => go(e, l.id)} aria-current={active === l.id ? 'true' : undefined} className={`display block py-2.5 text-[clamp(2.1rem,10.5vw,3.4rem)] ${active === l.id ? 'text-red' : ''}`}>{l.label}</a>
                </motion.li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  )
}
