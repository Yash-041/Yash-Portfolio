import { useCallback, useEffect, useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'

export type Theme = 'dark' | 'light'
// v2: the old site saved 'dark' for every visitor, chosen or not, so that value is ignored
const KEY = 'ys-theme-v2'

type Transition = { ready: Promise<void>; finished: Promise<void> }
type WithTransitions = Document & { startViewTransition?: (change: () => void) => Transition }

/** Paper (default) or ink theme. The inline script in index.html applies it pre-paint. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
  )

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#F4F1EA' : '#14161B')
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      /* storage unavailable (private mode) — theme still applies for this visit */
    }
  }, [theme])

  /** The new theme spreads out from the button. Browsers without view transitions simply switch. */
  const toggle = useCallback((e: MouseEvent<HTMLElement>) => {
    const root = document.documentElement
    const flip = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
    const doc = document as WithTransitions
    if (!doc.startViewTransition || root.dataset.wipe || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return flip()

    const box = e.currentTarget.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
    root.dataset.wipe = 'on' // colours change at once underneath; only the circle moves
    const run = doc.startViewTransition(() => flushSync(flip))
    run.ready
      .then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] }, { duration: 700, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }))
      .catch(() => {})
    run.finished.catch(() => {}).finally(() => delete root.dataset.wipe)
  }, [])
  return { theme, toggle }
}
