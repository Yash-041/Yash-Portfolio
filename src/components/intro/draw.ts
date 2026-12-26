/** Coordinates run 0-1000 across the portrait's width and height (scripts/portrait-assets.cjs). */
export type Strokes = { lines: number[][]; hatch: number[] }
type Point = { x: number; y: number }
type Move = {
  kind: 'travel' | 'line' | 'hatch'
  pts: Point[]
  at: number[] // distance covered at each point
  from: number // ms
  to: number
  seed: number
}

const GRAPHITE = '#2e2f34'
const random = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}
const make = (kind: Move['kind'], pts: Point[], seed: number): Move => {
  const at = [0]
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y))
  return { kind, pts, at, from: 0, to: 0, seed }
}
const lengthOf = (m: Move) => m.at[m.at.length - 1]
const pointAt = (m: Move, d: number): Point => {
  let i = 1
  while (i < m.at.length - 1 && m.at[i] < d) i++
  const f = Math.min(1, Math.max(0, (d - m.at[i - 1]) / (m.at[i] - m.at[i - 1] || 1)))
  const a = m.pts[i - 1]
  const b = m.pts[i]
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
}
/** A hand slows down at both ends of a stroke. */
const swing = (t: number, k: number) => t * (1 - k) + (0.5 - 0.5 * Math.cos(Math.PI * t)) * k

/**
 * Draws the portrait the way a person would: thin outlines, then shading back and forth over them.
 * Every mark is laid down along the path the tip has just travelled, so nothing appears away from
 * the pencil. The shading lets the original portrait show through strand by strand.
 */
export function createSketch(ctx: CanvasRenderingContext2D, portrait: HTMLImageElement, strokes: Strokes, opt: { scale: number; outline: number; shade: number }) {
  const { width: w, height: h } = ctx.canvas
  const layer = () => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c.getContext('2d') as CanvasRenderingContext2D
  }
  const lines = layer()
  const mask = layer() // where graphite has been shaded in
  const tone = layer() // the portrait, seen through the mask
  const px = opt.scale
  const points = (flat: number[]) => {
    const out: Point[] = []
    for (let i = 0; i < flat.length; i += 2) out.push({ x: (flat[i] / 1000) * w, y: (flat[i + 1] / 1000) * h })
    return out
  }

  // Timeline: outlines joined by short hops, then the zigzag
  const plan: Move[] = []
  const schedule = (moves: Move[], begin: number, total: number) => {
    const cost = moves.map((m) => Math.pow(lengthOf(m) + 6 * px, 0.8) * (m.kind === 'travel' ? 0.45 : 1))
    const unit = total / cost.reduce((a, b) => a + b, 0)
    let t = begin
    moves.forEach((m, i) => {
      m.from = t
      t = m.to = t + cost[i] * unit
      plan.push(m)
    })
  }
  const outline: Move[] = []
  strokes.lines.map(points).forEach((pts, i) => {
    const prev = outline[outline.length - 1]?.pts
    if (prev) outline.push(make('travel', [prev[prev.length - 1], pts[0]], i))
    outline.push(make('line', pts, i))
  })
  const zigzag = points(strokes.hatch)
  // The wrist is a pivot, so each row bows a little, never twice the same
  const arc = (a: Point, b: Point, seed: number) =>
    Array.from({ length: 9 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / 8, y: a.y + ((b.y - a.y) * i) / 8 + Math.sin((Math.PI * i) / 8) * h * 0.022 * (random(seed) * 1.6 - 0.5) }))
  const end = outline[outline.length - 1].pts
  const shading = [make('travel', [end[end.length - 1], zigzag[0]], 0)]
  for (let i = 1; i < zigzag.length; i++) shading.push(make('hatch', arc(zigzag[i - 1], zigzag[i], i), i))
  schedule(outline, 0, opt.outline)
  schedule(shading, opt.outline, opt.shade)

  // Side of the lead: a bundle of fine strands over a soft smudge
  const reach = (h / (zigzag.length / 2)) * 1.25
  const strands = 34
  const soft = document.createElement('canvas')
  soft.width = soft.height = Math.ceil(reach * 2)
  const sctx = soft.getContext('2d') as CanvasRenderingContext2D
  const mid = soft.width / 2
  const fade = sctx.createRadialGradient(mid, mid, 0, mid, mid, mid)
  fade.addColorStop(0, 'rgba(0,0,0,.12)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  sctx.fillStyle = fade
  sctx.fillRect(0, 0, soft.width, soft.width)

  // Underdrawing: a breath of tone that gathers around the outlines, so the figure is never an empty contour
  const halo = document.createElement('canvas')
  halo.width = halo.height = Math.ceil(w * 0.3)
  const hctx = halo.getContext('2d') as CanvasRenderingContext2D
  const hr = halo.width / 2
  const glow = hctx.createRadialGradient(hr, hr, 0, hr, hr, hr)
  glow.addColorStop(0, 'rgba(0,0,0,.05)')
  glow.addColorStop(0.5, 'rgba(0,0,0,.022)')
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  hctx.fillStyle = glow
  hctx.fillRect(0, 0, halo.width, halo.width)
  let sinceHalo = 0

  lines.strokeStyle = GRAPHITE
  lines.lineCap = 'butt' // short see-through pieces would show as beads if they overlapped
  mask.lineCap = 'round'

  const drawLine = (m: Move, a: number, b: number) => {
    const total = lengthOf(m)
    for (let d = a; d < b;) {
      const e = Math.min(b, d + 3 * px)
      const p = pointAt(m, d)
      const q = pointAt(m, e)
      // Pressure: light at the ends, slightly uneven in the middle
      const press = Math.min(1, 0.35 + Math.min(d, total - d) / (22 * px)) * (0.82 + 0.18 * Math.sin(d / (17 * px) + m.seed))
      lines.globalAlpha = 0.8 * press
      lines.lineWidth = (0.9 + 0.9 * press) * px
      lines.beginPath()
      lines.moveTo(p.x, p.y)
      lines.lineTo(q.x, q.y)
      lines.stroke()
      // The hand goes over it once more, a little off
      const off = Math.sin(d / (46 * px) + m.seed * 2) * 2.2 * px
      lines.globalAlpha = 0.26 * press
      lines.lineWidth = 0.8 * px
      lines.beginPath()
      lines.moveTo(p.x + off, p.y - off * 0.7)
      lines.lineTo(q.x + off, q.y - off * 0.7)
      lines.stroke()
      sinceHalo += e - d
      if (sinceHalo > w * 0.022) {
        sinceHalo = 0
        mask.globalAlpha = 1
        mask.drawImage(halo, q.x - hr, q.y - hr)
      }
      d = e
    }
  }
  const drawHatch = (m: Move, a: number, b: number) => {
    for (let d = a; d < b;) {
      const e = Math.min(b, d + 4 * px)
      const p = pointAt(m, d)
      const q = pointAt(m, e)
      mask.globalAlpha = (e - d) / (4 * px)
      mask.drawImage(soft, q.x - mid, q.y - mid)
      for (let s = 0; s < strands; s++) {
        const r = random(m.seed * 31 + s)
        const off = ((s + r) / strands - 0.5) * 2 * reach
        // Strands thin out towards the edge of the lead and skip on the paper's tooth
        const edge = Math.abs(off) / reach
        if (random(m.seed * 53 + s * 7 + Math.floor(d / (34 * px) + r * 5)) < edge * 0.75) continue
        mask.globalAlpha = (1 - edge * 0.6) * (0.4 + 0.6 * random(m.seed * 17 + s * 3))
        mask.lineWidth = (0.8 + 1.3 * r) * px
        mask.beginPath()
        mask.moveTo(p.x, p.y + off)
        mask.lineTo(q.x, q.y + off)
        mask.stroke()
      }
      d = e
    }
  }

  let step = 0
  let drawn = 0 // distance already drawn in the current move
  return {
    /** Advances the drawing to `ms` and returns where the tip is. */
    drawTo(ms: number) {
      let shaded = false
      let tip = plan[step].pts[0]
      let lift = 0
      let sway = 0
      for (;;) {
        const m = plan[step]
        const t = Math.min(1, Math.max(0, (ms - m.from) / (m.to - m.from)))
        const d = swing(t, m.kind === 'line' ? 0.5 : 0.8) * lengthOf(m)
        if (m.kind === 'line') {
          drawLine(m, drawn, d)
          shaded = true
        }
        if (m.kind === 'hatch') {
          drawHatch(m, drawn, d)
          shaded = true
          sway = (m.pts[m.pts.length - 1].x > m.pts[0].x ? 1 : -1) * Math.sin(Math.PI * t)
        }
        drawn = d
        tip = pointAt(m, d)
        lift = m.kind === 'travel' ? Math.sin(Math.PI * t) * Math.min(1, lengthOf(m) / (40 * px)) : 0
        if (t < 1 || step === plan.length - 1) break
        step++
        drawn = 0
      }
      if (shaded) {
        tone.globalCompositeOperation = 'copy'
        tone.drawImage(mask.canvas, 0, 0)
        tone.globalCompositeOperation = 'source-in'
        tone.drawImage(portrait, 0, 0, w, h)
      }
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(lines.canvas, 0, 0)
      ctx.drawImage(tone.canvas, 0, 0)
      const last = plan[plan.length - 1]
      return { x: tip.x, y: tip.y, lift, sway, shading: ms >= opt.outline, done: ms >= last.to }
    },
  }
}
