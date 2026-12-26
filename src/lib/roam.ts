/** Moves one bug. Times in seconds, distances in px. */
const SPEEDS = [55, 72, 90, 108, 126, 142, 155] // a little faster with every miss, and never too quick to catch
const TIRED = 9 // misses until it runs out of breath and starts again from the slowest
const HOP = [90, 340] // length of one walk
const REACH = 270 // how far above or below its starting place a bug may stray, so it stays findable
const NEAR = 130 // a click this close that doesn't hit counts as a miss
const GRAZE = 62 // a click this close was meant for the bug, even if it lands on a link
const CLEAR = 34 // how far a bug keeps from links and buttons, so their middle is always safe to press
const STRIDE = 7 // px per step of the legs

const CONTROLS = 'a, button:not(.bug):not(.cell), .cell-chip, input, textarea, label'
const between = (a: number, b: number) => a + Math.random() * (b - a)

/** Every line of text in a section, measured by the words and not by the box around them. */
function linesIn(section: Element) {
  const out: DOMRect[] = []
  const range = document.createRange()
  const walk = document.createTreeWalker(section, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.nodeValue?.trim() || n.parentElement?.closest('.sr-only')) continue
    range.selectNodeContents(n)
    out.push(...range.getClientRects())
  }
  return out
}

type Parts = { button: HTMLElement; body: HTMLElement; sprite: HTMLElement }

/**
 * Walks from place to place in the empty parts of its section, or up and down a line when `line` is set.
 * The pointer doesn't stop it; a near miss makes it bolt and keeps it faster. It holds still for keyboard focus,
 * while it is off screen, and for good when `stop` is called.
 */
export function roam({ button, body, sprite }: Parts, line: boolean, from: { x: number; y: number }, onMiss: (misses: number, tired: boolean) => void) {
  const pos = from // lives in the component, so a bug stays where it was
  let level = 0
  let misses = 0
  let goal: { x: number; y: number } | null = null
  let rest = 0 // only when there is nowhere to go
  let heading = line ? -90 : 0
  let walked = 0
  let raf = 0
  let before = 0

  const paint = () => {
    button.dataset.side = button.getBoundingClientRect().left + 22 > window.innerWidth / 2 ? 'right' : 'left' // which way its speech bubble opens
    button.style.transform = `translate(${pos.x}px, ${pos.y}px)`
    body.style.transform = `rotate(${heading}deg)`
    sprite.style.transform = `translateX(${Math.floor(walked / STRIDE) % 2 ? -22 : 0}px)`
  }

  const next = (away?: { x: number; y: number }) => {
    const box = button.getBoundingClientRect()
    if (line) {
      const end = (button.parentElement?.clientWidth ?? 0) - 110 // the chat button lives past this point
      const right = away ? away.x < box.left + 22 : pos.x < end / 2
      return { x: right ? end : 0, y: 0 }
    }
    const section = button.closest('section')
    if (!section) return null
    const room = section.getBoundingClientRect()
    const home = { x: box.left - pos.x + 22, y: box.top - pos.y + 22 } // centre of the starting place
    const top = Math.max(room.top + 30, home.y - REACH)
    const bottom = Math.min(room.bottom - 30, home.y + REACH)
    const at = { x: box.left + 22, y: box.top + 22 }
    // Prefer a way that crosses no text; failing that, at least none of the controls
    const grow = (r: DOMRect, by: number) => ({ left: r.left - by, right: r.right + by, top: r.top - by, bottom: r.bottom + by })
    const controls = [...section.querySelectorAll(CONTROLS)].map((el) => grow(el.getBoundingClientRect(), CLEAR))
    for (const blocks of [[...controls, ...linesIn(section).map((r) => grow(r, 18))], controls]) {
      const free = (x: number, y: number) => blocks.every((r) => x < r.left || x > r.right || y < r.top || y > r.bottom)
      for (let i = 0; i < 40; i++) {
        const angle = away ? Math.atan2(at.y - away.y, at.x - away.x) + between(-1.1, 1.1) : between(0, Math.PI * 2)
        const far = i < 20 ? between(HOP[0], HOP[1]) : between(36, HOP[0]) // in a tight corner, shorter steps
        const to = { x: at.x + Math.cos(angle) * far, y: at.y + Math.sin(angle) * far }
        if (to.x < room.left + 26 || to.x > room.right - 26 || to.y < top || to.y > bottom) continue
        const steps = Math.ceil(far / 24)
        let clear = true
        // The first stretch is let off, so a bug that ended up beside a word can still leave
        for (let s = 2; s <= steps && clear; s++) clear = free(at.x + ((to.x - at.x) * s) / steps, at.y + ((to.y - at.y) * s) / steps)
        if (clear) return { x: to.x - home.x, y: to.y - home.y }
      }
      if (away) away = undefined // cornered: any way out will do
    }
    return null
  }

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - before) / 1000)
    before = now
    if (button.matches(':focus-visible')) return
    if (rest > 0) {
      rest -= dt
      return
    }
    goal ??= next()
    if (!goal) {
      rest = 0.6
      return
    }
    const dx = goal.x - pos.x
    const dy = goal.y - pos.y
    const left = Math.hypot(dx, dy)
    const go = SPEEDS[level] * dt
    // Turn towards the goal the short way round. The sprite is drawn walking down.
    const want = (Math.atan2(dy, dx) * 180) / Math.PI - 90
    const turn = ((((want - heading) % 360) + 540) % 360) - 180
    if (left > 1) heading += turn * Math.min(1, dt * 12)
    if (left <= go) {
      pos.x = goal.x
      pos.y = goal.y
      goal = null
    } else {
      pos.x += (dx / left) * go
      pos.y += (dy / left) * go
      walked += go
    }
    paint()
  }

  const onClick = (e: MouseEvent) => {
    if (e.detail === 0 || !raf) return // pressed with the keyboard, or off screen
    const target = e.target as Element | null
    if (!target?.closest || target.closest('.bug, header, [role="dialog"]')) return
    const box = button.getBoundingClientRect()
    const off = Math.hypot(e.clientX - box.left - 22, e.clientY - box.top - 22)
    if (off > NEAR) return
    if (target.closest(CONTROLS)) {
      if (off > GRAZE || !button.closest('section, footer')?.contains(target)) return
      e.preventDefault()
      e.stopPropagation()
    }
    misses++
    const tired = misses % TIRED === 0
    onMiss(misses, tired)
    level = tired ? 0 : Math.min(SPEEDS.length - 1, level + 1)
    rest = 0
    goal = next({ x: e.clientX, y: e.clientY })
  }

  const watch = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf)
    raf = 0
    if (!entry.isIntersecting) return
    before = performance.now()
    raf = requestAnimationFrame(frame)
  }, { rootMargin: '120px' })
  watch.observe(button)
  document.addEventListener('click', onClick, true) // before the link under it hears about it
  paint()
  return () => {
    cancelAnimationFrame(raf)
    raf = 0
    watch.disconnect()
    document.removeEventListener('click', onClick, true)
  }
}
