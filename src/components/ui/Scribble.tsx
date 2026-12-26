import { useEffect, useRef } from 'react'

const BOARD = 420 // the disc is laid out on a 420 x 420 board
const TURN = (-28 * Math.PI) / 180
const REDS = ['#c92a1c', '#d43627', '#bb2417']
const hash = (n: number) => {
  const s = Math.sin(n * 91.7 + 4.1) * 43758.5453
  return s - Math.floor(s)
}

/** One continuous back-and-forth stroke, clipped to a rough circle. The same on every visit. */
const ROUTE = (() => {
  const rows = 31
  const wobble = (n: number) => Math.sin(n * 12.9898) * 7
  const pts = Array.from({ length: rows + 1 }, (_, i) => {
    const y = -187 + (374 / rows) * i
    const half = Math.sqrt(Math.max(0, 190 * 190 - y * y))
    return { x: (i % 2 ? 1 : -1) * half + wobble(i), y: y + wobble(i + 9) * 0.5 }
  })
  const at = [0]
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y))
  return { pts, at, length: at[at.length - 1] }
})()

/** Red pencil on a square canvas. Drawn in steps by the intro or all at once by the page, it gives the same picture. */
export function createScribble(canvas: HTMLCanvasElement, size: number) {
  const ctx = canvas.getContext('2d')
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = canvas.height = Math.round(size * dpr)
  let done = 0
  const strands = 11
  const step = 7
  return {
    /** Draws up to `k` (0..1) and returns the point of the pencil, in px on the canvas. */
    drawTo(k: number) {
      const { pts, at, length } = ROUTE
      const goal = Math.floor((Math.min(1, k) * length) / step)
      const seg = (d: number) => {
        let i = 1
        while (i < at.length - 1 && at[i] < d) i++
        return i
      }
      const spot = (d: number, off = 0) => {
        const i = seg(d)
        const [a, b] = [pts[i - 1], pts[i]]
        const f = Math.min(1, (d - at[i - 1]) / (at[i] - at[i - 1]))
        const l = at[i] - at[i - 1]
        // Offsets are always measured downwards, so a strand keeps its side when the hand turns round
        const s = b.x > a.x ? 1 : -1
        return { x: a.x + (b.x - a.x) * f - ((b.y - a.y) / l) * off * s, y: a.y + (b.y - a.y) * f + ((b.x - a.x) / l) * off * s }
      }
      if (ctx && goal > done) {
        const u = (size * dpr) / BOARD
        ctx.setTransform(u, 0, 0, u, (size * dpr) / 2, (size * dpr) / 2)
        ctx.rotate(TURN)
        ctx.lineWidth = 1.35
        for (let s = 0; s < strands; s++) {
          const off = (s / (strands - 1) - 0.5) * 10.6
          const edge = Math.abs(off) / 5.3
          ctx.strokeStyle = REDS[s % 3]
          ctx.beginPath()
          for (let n = done; n < goal; n++) {
            // The wax skips on the tooth of the paper, more so at the edges of the stroke
            if (hash(s * 37 + Math.floor(n / 2 + hash(s) * 9) * 1.3) < 0.07 + edge * edge * 0.4) continue
            // Strokes start and stop raggedly where the hand turns round
            const i = seg(n * step)
            const rim = hash(s * 13 + i * 5.7) * 20
            if (n * step - at[i - 1] < rim || at[i] - n * step < hash(s * 7 + i * 3.1) * 20) continue
            const p = spot(n * step, off)
            const q = spot((n + 1) * step - 0.01, off)
            if (i !== seg((n + 1) * step - 0.01)) continue
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(q.x, q.y)
          }
          ctx.stroke()
        }
        done = goal
      }
      const p = spot(Math.min(1, k) * length)
      const px = size / BOARD
      return { x: size / 2 + (p.x * Math.cos(TURN) - p.y * Math.sin(TURN)) * px, y: size / 2 + (p.x * Math.sin(TURN) + p.y * Math.cos(TURN)) * px }
    },
  }
}

/** The disc behind the portrait. `instant`: the intro has already drawn it here, so it is simply there. */
export function ScribbleDisc({ play, instant = false, className = '' }: { play: boolean; instant?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || (!play && !instant)) return
    let size = canvas.clientWidth
    let raf = 0
    const still = instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scribble = createScribble(canvas, size)
    if (still) scribble.drawTo(1)
    else {
      let start = 0
      const frame = (now: number) => {
        start ||= now
        const k = Math.min(1, (now - start) / 1500)
        scribble.drawTo(k * k * (3 - 2 * k))
        if (k < 1) raf = requestAnimationFrame(frame)
      }
      raf = requestAnimationFrame(frame)
    }
    const watch = new ResizeObserver(() => {
      if (!canvas.clientWidth || Math.abs(canvas.clientWidth - size) < 1) return
      cancelAnimationFrame(raf)
      size = canvas.clientWidth
      createScribble(canvas, size).drawTo(1)
    })
    watch.observe(canvas)
    return () => {
      cancelAnimationFrame(raf)
      watch.disconnect()
    }
  }, [play, instant])
  return <canvas ref={ref} aria-hidden="true" className={`aspect-square ${className}`} style={{ opacity: play ? 1 : 0 }} />
}
