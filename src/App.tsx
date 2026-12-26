import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { navItems } from './data'
import { RandomThoughts } from './components/thoughts/RandomThoughts'
import { useActiveSection } from './hooks/useActiveSection'
import { useEasterEgg } from './hooks/useEasterEgg'
import { useLenis } from './hooks/useLenis'
import { useTheme } from './hooks/useTheme'
import { startSound } from './lib/sound'
import { ChatWidget } from './components/chat/ChatWidget'
import { Intro } from './components/intro/Intro'
import { Footer } from './components/layout/Footer'
import { Navbar } from './components/layout/Navbar'
import { About } from './components/sections/About'
import { Arsenal } from './components/sections/Arsenal'
import { Books } from './components/sections/Books'
import { Contact } from './components/sections/Contact'
import { GithubActivity } from './components/sections/GithubActivity'
import { Hero } from './components/sections/Hero'
import { Journey } from './components/sections/Journey'
import { Projects } from './components/sections/Projects'
import { BugSlip } from './components/ui/Bug'
import { ShadeEdge } from './components/ui/ShadeEdge'

const MatrixRain = lazy(() => import('./components/effects/MatrixRain'))

const SECTION_IDS = navItems.map((n) => n.id)
const READING_IDS = [...SECTION_IDS, 'github']
// What can be under the menu bar, which takes its colour from it
const GROUND_IDS = [...SECTION_IDS, 'github', ...['edge-projects', 'edge-books', 'edge-contact'].flatMap((id) => [id, `${id}-in`])]
const INTRO_KEY = 'ys-intro'

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Plays once per browser session, and never for reduced motion or a link to a section. */
function shouldPlayIntro() {
  if (prefersReducedMotion() || window.location.hash.length > 1) return false
  try {
    return sessionStorage.getItem(INTRO_KEY) !== '1'
  } catch {
    return true
  }
}

export default function App() {
  const [reduce] = useState(prefersReducedMotion)
  // 'open': the page builds itself around the drawing while the intro is still finishing on top
  const [stage, setStage] = useState<'intro' | 'open' | 'done'>(() => (shouldPlayIntro() ? 'intro' : 'done'))
  const intro = stage !== 'done'
  const openPage = useCallback(() => setStage('open'), [])
  const [matrix, setMatrix] = useState(false)
  const { theme, toggle } = useTheme()
  const middle = useActiveSection(READING_IDS)
  const active = middle === 'github' ? 'experience' : middle // GitHub has no menu entry of its own
  const ground = useActiveSection(GROUND_IDS, '-7% 0px -92% 0px')

  useLenis(!reduce)
  useEffect(startSound, [])
  useEasterEgg(useCallback(() => setMatrix(true), []))

  const finishIntro = useCallback(() => {
    setStage('done')
    try {
      sessionStorage.setItem(INTRO_KEY, '1')
    } catch {
      /* private mode: the intro may play again next time */
    }
  }, [])

  // The intro draws onto the hero portrait, so the page must sit still at the top underneath it
  useEffect(() => {
    if (!intro) return
    history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = ''
      history.scrollRestoration = 'auto'
    }
  }, [intro])

  return (
    // reducedMotion="user": Framer Motion drops transform and layout animation for reduced-motion visitors
    <MotionConfig reducedMotion="user">
      <a href="#main" className="sr-only z-[100] rounded-[10px] bg-ink px-4 py-3 font-semibold text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>

      <Navbar active={active} ground={ground} theme={theme} onToggleTheme={toggle} stage={stage} />
      <main id="main">
        <Hero ready={stage !== 'intro'} drawn={!intro} />
        <About />
        <Arsenal />
        <ShadeEdge id="edge-projects" tone="stage" />
        <Projects />
        <ShadeEdge id="edge-books" tone="stage" flip />
        <Books />
        <Journey />
        <GithubActivity dark={theme === 'dark'} />
        <ShadeEdge id="edge-contact" tone="red" />
        <Contact />
      </main>
      <Footer />
      {!intro && <RandomThoughts />}
      <BugSlip />
      {!intro && <ChatWidget />}

      <AnimatePresence>{intro && <Intro key="intro" onOpen={openPage} onDone={finishIntro} />}</AnimatePresence>
      <Suspense fallback={null}>
        <AnimatePresence>{matrix && <MatrixRain key="matrix" onClose={() => setMatrix(false)} />}</AnimatePresence>
      </Suspense>
    </MotionConfig>
  )
}
