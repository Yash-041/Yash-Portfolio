/** A character of the name exactly where the page sets it. */
export type Glyph = { char: string; left: number; width: number }
export type Lettering = { glyphs: Glyph[]; font: string; size: number; baseline: number; middle: number; ascender: number; ink: string }
type Pt = { x: number; y: number }

/**
 * How a hand writes each letter: x runs 0-1 over its width, y is 0 on the baseline and 1 at its top
 * (the ascender for tall letters, the x-height for the others).
 */
const HAND: Record<string, { tall?: boolean; strokes: number[][] }> = {
  Y: { tall: true, strokes: [[0.1, 0.97, 0.5, 0.42], [0.9, 0.97, 0.5, 0.42], [0.5, 0.45, 0.5, 0]] },
  S: { tall: true, strokes: [[0.84, 0.72, 0.72, 0.86, 0.5, 0.92, 0.26, 0.86, 0.17, 0.72, 0.26, 0.58, 0.5, 0.5, 0.76, 0.41, 0.85, 0.26, 0.74, 0.11, 0.5, 0.05, 0.25, 0.12, 0.14, 0.28]] },
  h: { tall: true, strokes: [[0.2, 1, 0.2, 0], [0.22, 0.42, 0.34, 0.6, 0.54, 0.66, 0.74, 0.58, 0.8, 0.42, 0.8, 0]] },
  a: { strokes: [[0.16, 0.72, 0.28, 0.88, 0.48, 0.92, 0.7, 0.84, 0.77, 0.62, 0.77, 0], [0.74, 0.54, 0.45, 0.52, 0.2, 0.42, 0.15, 0.24, 0.27, 0.09, 0.48, 0.07, 0.68, 0.18, 0.76, 0.34]] },
  s: { strokes: [[0.82, 0.7, 0.7, 0.86, 0.48, 0.91, 0.26, 0.84, 0.2, 0.69, 0.34, 0.57, 0.55, 0.5, 0.78, 0.4, 0.83, 0.25, 0.7, 0.11, 0.48, 0.07, 0.25, 0.14, 0.15, 0.3]] },
  r: { strokes: [[0.27, 1, 0.27, 0], [0.29, 0.55, 0.42, 0.78, 0.62, 0.88, 0.92, 0.88]] },
  m: { strokes: [[0.13, 1, 0.13, 0], [0.14, 0.6, 0.22, 0.82, 0.34, 0.89, 0.46, 0.8, 0.5, 0.6, 0.5, 0], [0.51, 0.6, 0.59, 0.82, 0.71, 0.89, 0.83, 0.8, 0.87, 0.6, 0.87, 0]] },
}
const ANY = { strokes: [[0.2, 1, 0.2, 0], [0.5, 1, 0.5, 0], [0.8, 1, 0.8, 0]] } // a letter this hand has not practised

const SLANT = { x: 0.82, y: -0.57 }
const random = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

const smooth = (p: Pt[]): Pt[] => {
  if (p.length < 3) return p
  const out: Pt[] = []
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]]
    for (let n = 0; n < 6; n++) {
      const t = n / 6
      const q = (k: 'x' | 'y') => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)
      out.push({ x: q('x'), y: q('y') })
    }
  }
  out.push(p[p.length - 1])
  return out
}

/** Writes the name with the pencil: each letter is hatched along its own strokes, and only the lettering takes the graphite. */
export function createLettering(canvas: HTMLCanvasElement, box: { left: number; top: number; width: number; height: number }, l: Lettering, duration: number) {
  const ctx = canvas.getContext('2d')
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const layer = () => {
    const c = document.createElement('canvas')
    c.width = canvas.width
    c.height = canvas.height
    const x = c.getContext('2d') as CanvasRenderingContext2D
    x.setTransform(dpr, 0, 0, dpr, -box.left * dpr, -box.top * dpr) // window coordinates
    return x
  }
  canvas.width = Math.round(box.width * dpr)
  canvas.height = Math.round(box.height * dpr)
  const text = layer()
  const mask = layer()
  text.font = l.font
  text.fillStyle = l.ink
  for (const g of l.glyphs) text.fillText(g.char, g.left, l.baseline)

  const stem = l.size * 0.17
  type Move = { pts: Pt[]; at: number[]; glyph: number; travel: boolean; from: number; to: number }
  const moves: Move[] = []
  const add = (pts: Pt[], glyph: number, travel: boolean) => {
    const at = [0]
    for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y))
    moves.push({ pts, at, glyph, travel, from: 0, to: 0 })
  }
  l.glyphs.forEach((g, n) => {
    const hand = HAND[g.char] ?? ANY
    const height = l.baseline - (HAND[g.char]?.tall ? l.ascender : l.middle)
    hand.strokes.forEach((flat) => {
      const raw: Pt[] = []
      for (let i = 0; i < flat.length; i += 2) raw.push({ x: g.left + flat[i] * g.width, y: l.baseline - flat[i + 1] * height })
      const pts = smooth(raw)
      const last = moves[moves.length - 1]?.pts
      if (last) add([last[last.length - 1], pts[0]], n, true)
      add(pts, n, false)
    })
  })
  const cost = moves.map((m) => Math.pow(m.at[m.at.length - 1] + 4, 0.75) * (m.travel ? 0.4 : 1))
  const unit = duration / cost.reduce((a, b) => a + b, 0)
  let t = 0
  moves.forEach((m, i) => {
    m.from = t
    t = m.to = t + cost[i] * unit
  })
  const pointAt = (m: Move, d: number) => {
    let i = 1
    while (i < m.at.length - 1 && m.at[i] < d) i++
    const [a, b] = [m.pts[i - 1], m.pts[i]]
    const len = m.at[i] - m.at[i - 1] || 1
    const f = Math.min(1, Math.max(0, (d - m.at[i - 1]) / len))
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, nx: -(b.y - a.y) / len, ny: (b.x - a.x) / len }
  }
  mask.lineCap = 'round'
  mask.lineJoin = 'round'

  let step = 0
  let drawn = 0
  const closed: number[] = [] // when each letter was finished
  const pitch = Math.max(1.4, l.size * 0.0135)
  return {
    start: moves[0].pts[0],
    drawTo(ms: number) {
      let tip: Pt = moves[step].pts[0]
      let lift = 0
      for (;;) {
        const m = moves[step]
        const k = Math.min(1, Math.max(0, (ms - m.from) / (m.to - m.from)))
        const length = m.at[m.at.length - 1]
        const d = k * length
        const p = pointAt(m, d)
        tip = p
        lift = m.travel ? Math.sin(Math.PI * k) * 0.6 : 0
        if (!m.travel) {
          // Soft tone from the side of the lead, then quick slanted hatching over it, no two strokes alike
          for (; drawn + pitch <= d || (k === 1 && drawn < length); drawn += pitch) {
            const a = pointAt(m, drawn)
            const b = pointAt(m, Math.min(length, drawn + pitch))
            mask.globalAlpha = 0.045
            mask.lineWidth = stem * 0.85
            mask.beginPath()
            mask.moveTo(a.x, a.y)
            mask.lineTo(b.x, b.y)
            mask.stroke()
            // The wrist prefers one slant, whatever way the letter runs
            const s = a.nx * SLANT.x + a.ny * SLANT.y < 0 ? -1 : 1
            const vx = a.nx * s * 0.62 + SLANT.x * 0.7
            const vy = a.ny * s * 0.62 + SLANT.y * 0.7
            for (let n = 0; n < 2; n++) {
              const r = random(m.glyph * 71 + drawn * 1.7 + n * 13)
              const q = random(drawn * 3.1 + n * 29 + m.glyph)
              const reach = stem * (0.52 + 0.3 * r)
              const slip = (q - 0.5) * pitch * 2.4
              const cx = a.x + (b.x - a.x) * r + a.ny * slip
              const cy = a.y + (b.y - a.y) * r - a.nx * slip
              mask.globalAlpha = 0.4 + 0.5 * q
              mask.lineWidth = Math.max(0.8, l.size * (0.006 + 0.007 * r))
              mask.beginPath()
              mask.moveTo(cx - vx * reach, cy - vy * reach)
              mask.lineTo(cx + vx * reach * (0.8 + 0.4 * q), cy + vy * reach * (0.8 + 0.4 * q))
              mask.stroke()
            }
          }
          const sway = Math.sin(ms / 13) * stem * 0.32
          tip = { x: p.x + p.nx * sway, y: p.y + p.ny * sway }
        }
        if (k < 1 || step === moves.length - 1) {
          if (k === 1) closed[m.glyph] ??= ms
          break
        }
        if (moves[step + 1].glyph !== m.glyph) closed[m.glyph] ??= ms
        step++
        drawn = 0
      }
      // A finished letter closes up: the last specks of paper fill in behind the pencil
      l.glyphs.forEach((g, n) => {
        const age = closed[n] === undefined ? 0 : (ms - closed[n]) / 340
        if (age <= 0 || age > 1.6) return
        mask.globalAlpha = Math.min(1, age * 0.5)
        mask.fillRect(g.left - l.size * 0.02, box.top, g.width, box.height)
      })
      if (ctx) {
        ctx.globalCompositeOperation = 'copy'
        ctx.drawImage(mask.canvas, 0, 0)
        ctx.globalCompositeOperation = 'source-in'
        ctx.drawImage(text.canvas, 0, 0)
      }
      return { ...tip, lift }
    },
  }
}
