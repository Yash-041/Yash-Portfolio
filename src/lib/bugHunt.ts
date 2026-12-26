import { useSyncExternalStore } from 'react'
import { play } from './sound'

/** A quiet game: five bugs hide on the page, and clicking one fixes it. The first bug to come into view dares the visitor to catch it. */
export const BUGS = ['about', 'skills', 'projects', 'books', 'footer'] as const
export type BugId = (typeof BUGS)[number]
type State = { fixed: readonly BugId[]; /** Fixed just now, not restored from earlier in the visit */ last: BugId | null }

const KEY = 'ys-bugs' // for this visit only
const read = (): BugId[] => {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? BUGS.filter((b) => saved.includes(b)) : []
  } catch {
    return []
  }
}

let state: State = { fixed: read(), last: null }
const listeners = new Set<() => void>()
const set = (next: State) => {
  state = next
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next.fixed))
  } catch {
    /* private mode: the count lasts until the page is reloaded */
  }
  listeners.forEach((l) => l())
}

export const fixBug = (id: BugId) => {
  if (state.fixed.includes(id)) return
  play('splat')
  set({ fixed: [...state.fixed, id], last: id })
}
export const releaseBugs = () => set({ fixed: [], last: null })

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const useBugHunt = () => useSyncExternalStore(subscribe, () => state)
