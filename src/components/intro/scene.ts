import { drawBlueprint, type Area, type Pt } from './blueprint'
import { makeSprites, type Kind } from './creatures'

/**
 * The film behind the tagline. One canvas lies behind the lettering, a second one in front of it for the moment it is eaten:
 *   logic builds a perfect system, the light goes and it starts to fail, bugs eat it, then the name and the line, and the dark falls away to clean paper.
 * Everything follows the clock passed to `frame`, the same one that writes the tagline.
 */
export const SCENE = {
  build: 900, // the system draws itself
  fail: 2600, // one red flash: the light is gone, sums go wrong, wires snap
  invade: 3150, // creatures come in from the edges
  peak: 4850, // all of them corrupt the picture together, and the biggest go for the name and the tagline
  wipe: 5600, // the lettering is gone; the dark crumbles away from the middle outwards
  end: 6020, // clean paper, nothing left on it
} as const

// Charcoal, crimson and warm off-white. Red belongs to the bugs: nothing is red until they are here.
const CHARCOAL = [41, 41, 41] as const
const OFFWHITE = [243, 238, 228] as const
const CRIMSON = [213, 45, 53] as const
const NIGHT_EDGE = [20, 18, 18] as const
const PAPER = [238, 235, 228] as const
const RED = '#d52d35'
const BLOOD = '#791f2a'
const ALERT = '#ec4a50' // crimson, lifted for small marks on the dark

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ramp = (t: number, a: number, b: number) => {
  const k = clamp((t - a) / (b - a))
  return k * k * (3 - 2 * k)
}
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}
const mix = (a: readonly number[], b: readonly number[], k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(' ')

const lengthOf = (pts: Pt[]) => {
  let l = 0
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  return l
}
const along = (pts: Pt[], distance: number): Pt => {
  let left = distance
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    if (left <= d) {
      const k = d ? Math.max(0, left) / d : 0
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]
    }
    left -= d
  }
  return pts[pts.length - 1]
}
/** Rounds the corners of a route. The result never leaves the area its points span. */
const soften = (pts: Pt[]): Pt[] => {
  let p = pts
  for (let n = 0; n < 2; n++) {
    const q: Pt[] = [p[0]]
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = [p[i], p[i + 1]]
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75])
    }
    q.push(p[p.length - 1])
    p = q
  }
  return p
}

type Creature = { kind: Kind; path: Pt[]; length: number; enter: number; time: number; at: number; flip: boolean; seed: number }
type Bit = { x: number; y: number; vx: number; vy: number; born: number; life: number; size: number; color: string }
/** What the page around the canvas has to know on every frame. */
export type SceneState = { look: 'paper' | 'night' | 'flash'; jolt: number; strip: string }

const layerOf = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

export function createScene(canvas: HTMLCanvasElement, front: HTMLCanvasElement, W: number, H: number, safe: Area) {
  const main = canvas.getContext('2d')
  const top = front.getContext('2d')
  if (!main || !top) return null
  const small = W < 768
  const dpr = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5, Math.sqrt(3.2e6 / (W * H)))
  canvas.width = Math.round(W * dpr)
  canvas.height = Math.round(H * dpr)
  front.width = canvas.width
  front.height = canvas.height
  const layer = layerOf(canvas.width, canvas.height)
  const sys = layer.getContext('2d')
  // One pixel per cell: `eaten` cuts holes in the system, `scars` is what the bugs leave behind
  const cell = small ? 6 : 8
  const cols = Math.ceil(W / cell)
  const rows = Math.ceil(H / cell)
  const eaten = layerOf(cols, rows)
  const scars = layerOf(cols, rows)
  const eatenCtx = eaten.getContext('2d')
  const scarCtx = scars.getContext('2d')
  if (!sys || !eatenCtx || !scarCtx) return null

  const plan = drawBlueprint(W, H, safe)
  const lines = plan.lines.map((l) => ({ ...l, length: lengthOf(l.pts) }))
  const sprites = makeSprites()
  const px = small ? 3 : 4
  const night = main.createRadialGradient(W / 2, H * 0.46, 0, W / 2, H * 0.46, Math.hypot(W, H) * 0.56)
  night.addColorStop(0, '#2b2828')
  night.addColorStop(1, `rgb(${NIGHT_EDGE.join(' ')})`)

  const inSafe = (x: number, y: number, m = 0) => x > safe.left - m && x < safe.right + m && y > safe.top - m && y < safe.bottom + m

  // ── Food: points spread along everything that can be eaten
  const food: { x: number; y: number; gone: boolean }[] = []
  for (const l of lines) for (let d = 0; d <= l.length; d += 16) food.push({ x: along(l.pts, d)[0], y: along(l.pts, d)[1], gone: false })
  for (const l of plan.labels) for (let i = -2; i <= 2; i++) food.push({ x: l.x + i * l.text.length * l.size * 0.09, y: l.y, gone: false })

  // ── Creatures: each clears one stretch of the page, so together they get everything and none crosses the text
  const creatures: Creature[] = []
  const reach = small ? 34 : 50
  const body = px * 7 // half a creature
  const hunt = (zone: Area, start: Pt, kind: Kind) => {
    const n = creatures.length
    const open = food.filter((f) => f.x >= zone.left && f.x <= zone.right && f.y >= zone.top && f.y <= zone.bottom)
    const route: Pt[] = [start]
    let left = open
    while (left.length && route.length < 14) {
      const [x, y] = route[route.length - 1]
      const next = left.reduce((a, b) => (Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? a : b))
      route.push([clamp(next.x, zone.left, zone.right), clamp(next.y, zone.top, zone.bottom)])
      left = left.filter((f) => Math.hypot(f.x - next.x, f.y - next.y) > reach * 1.25)
    }
    if (route.length < 3) route.push([(zone.left + zone.right) / 2, (zone.top + zone.bottom) / 2], [zone.left + (zone.right - zone.left) * 0.8, zone.top + (zone.bottom - zone.top) * 0.3])
    const path = soften(route)
    const enter = SCENE.invade + hash(n + 3) * 380
    creatures.push({ kind, path, length: lengthOf(path), enter, time: SCENE.wipe + 100 - enter, at: 0, flip: false, seed: n * 17.3 })
  }
  const kinds: Kind[] = ['chomper', 'blinker', 'worm', 'brace']
  const lanes = small ? 3 : clamp(Math.round(W / 230), 4, 8)
  for (const upper of [true, false]) {
    for (let i = 0; i < lanes; i++) {
      const zone = { left: (W * i) / lanes, right: (W * (i + 1)) / lanes, top: upper ? 0 : safe.bottom + body, bottom: upper ? safe.top - body : H }
      const x = (W * (i + 0.2 + hash(i + (upper ? 1 : 9)) * 0.6)) / lanes
      const y = upper ? safe.top * 0.4 : H - (H - safe.bottom) * 0.4
      const start: Pt = i === 0 ? [-60, y] : i === lanes - 1 ? [W + 60, y] : [x, upper ? -60 : H + 60]
      hunt(zone, start, kinds[(i + (upper ? 0 : 1)) % kinds.length])
    }
  }
  if (safe.left > 150) {
    const mid = (safe.top + safe.bottom) / 2
    hunt({ left: 0, right: safe.left - body, top: safe.top - 20, bottom: safe.bottom + 20 }, [-60, mid + 40], 'brace')
    hunt({ left: safe.right + body, right: W, top: safe.top - 20, bottom: safe.bottom + 20 }, [W + 60, mid], 'chomper')
  }

  // ── Eating
  const bits: Bit[] = []
  const done = new Uint8Array(cols * rows)
  /** `mess` is the share of cells that keep a stray pixel: most of it lies along the bugs' trails. */
  const eat = (cx: number, cy: number, mess: number) => {
    const i = cy * cols + cx
    if (cx < 0 || cy < 0 || cx >= cols || cy >= rows || done[i]) return
    done[i] = 1
    eatenCtx.fillRect(cx, cy, 1, 1)
    const h = hash(i)
    if (h < mess && !inSafe(cx * cell, cy * cell, 14)) {
      scarCtx.fillStyle = h < mess * 0.45 ? RED : h < mess * 0.85 ? BLOOD : '#cfc8bb'
      scarCtx.fillRect(cx, cy, 1 + Math.floor(hash(i + 5) * 3), 1)
    }
  }
  const bite = (x: number, y: number, t: number) => {
    const r = Math.ceil(reach / cell)
    const [ox, oy] = [Math.floor(x / cell), Math.floor(y / cell)]
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++)
        if (Math.hypot(i, j) * cell < reach * (0.55 + 0.45 * hash((ox + i) * 7.1 + (oy + j) * 31.7))) eat(ox + i, oy + j, 0.042)
    for (const f of food) {
      if (f.gone || Math.hypot(f.x - x, f.y - y) > reach * 0.85) continue
      f.gone = true
      const h = hash(f.x + f.y * 3)
      if (bits.length < 260) bits.push({ x: f.x, y: f.y, vx: (h - 0.5) * 190, vy: -40 - hash(f.x) * 110, born: t, life: 380 + h * 420, size: h > 0.7 ? px * 1.5 : px, color: h > 0.6 ? ALERT : '#f3eee4' })
    }
  }
  // Whatever the bugs miss crumbles by itself, in this order
  const crumble = Array.from({ length: cols * rows }, (_, i) => i).sort((a, b) => hash(a * 1.7) - hash(b * 1.7))
  let crumbled = 0
  let previous = 0

  const drawSystem = (t: number, dark: number, wrong: number) => {
    const ink = mix(CHARCOAL, OFFWHITE, dark)
    const turn = t / 1000
    const tick = Math.floor(t / 80)
    sys.setTransform(dpr, 0, 0, dpr, 0, 0)
    sys.clearRect(0, 0, W, H)
    sys.lineCap = 'round'
    sys.lineJoin = 'round'
    // Calm: the whole drawing breathes. Failing: it bends out of true.
    const bend = ([x, y]: Pt): Pt => [
      x + Math.sin(turn * 1.1 + y * 0.004) * 5 + wrong * (Math.sin(y * 0.045 + turn * 7) * 7 + (hash(Math.round(y / 26) + tick) - 0.5) * 9),
      y + Math.cos(turn * 0.9 + x * 0.003) * 4 + wrong * Math.sin(x * 0.03 + turn * 5) * 6,
    ]
    const scatter = (i: number, k: number): Pt => [(hash(i * 2.1) - 0.5) * 150 * (1 - k), (hash(i * 4.7) - 0.5) * 110 * (1 - k)]
    // Dust that hangs between the drawings, and is eaten with them
    for (let i = 0; i < (small ? 34 : 80); i++) {
      const x = ((hash(i * 1.9) * W + turn * (6 + hash(i) * 12)) % (W + 20)) - 10
      const y = hash(i * 5.3) * H + Math.sin(turn * 0.8 + i) * 8
      if (inSafe(x, y, 10)) continue
      sys.fillStyle = `rgb(${ink} / ${0.32 * ramp(t, SCENE.build + hash(i) * 700, SCENE.build + 900 + hash(i) * 400)})`
      sys.fillRect(x, y, i % 4 ? 2.5 : 4, i % 4 ? 2.5 : 4)
    }
    lines.forEach((l, i) => {
      const drawn = ramp(t, SCENE.build + l.order * 800, SCENE.build + l.order * 800 + 520)
      if (!drawn) return
      // Loose pieces slide in and lock into place
      const [ox, oy] = scatter(i, drawn)
      const pts = (l.live ? l.live(turn, wrong) : l.pts).map(bend).map(([x, y]): Pt => [x + ox, y + oy])
      const length = l.live || wrong ? lengthOf(pts) : l.length
      sys.beginPath()
      pts.forEach(([x, y], n) => (n ? sys.lineTo(x, y) : sys.moveTo(x, y)))
      const flicker = wrong && hash(i * 3.3 + tick) < wrong * 0.3 ? 0.3 : 1
      sys.strokeStyle = `rgb(${ink} / ${(l.width < 1.5 ? 0.28 : 0.6) * flicker})`
      sys.lineWidth = l.width
      const snapAt = SCENE.fail + 250 + hash(i) * 700
      const gap = l.snap && t > snapAt ? Math.min(length * 0.6, 14 + ramp(t, snapAt, snapAt + 500) * 40) : 0
      if (gap && l.snap) {
        const first = Math.max(0, length * l.snap - gap / 2)
        sys.setLineDash([first, gap, length, 0])
      } else sys.setLineDash(drawn < 1 ? [length * drawn, length * 2] : [])
      sys.stroke()
      sys.setLineDash([])
      if (gap && l.snap && previous <= snapAt) {
        const [x, y] = along(pts, length * l.snap)
        for (let n = 0; n < 6; n++) bits.push({ x, y, vx: (hash(i + n) - 0.5) * 220, vy: -hash(i * n + 2) * 150, born: t, life: 420, size: px * 0.8, color: ALERT })
      }
      // A pulse of signal, as long as the wire is whole
      if (l.signal && drawn === 1 && !gap && length > 40) {
        const head = ((t * 0.32 + i * 90) % (length + 60)) - 30
        sys.beginPath()
        for (let n = 0; n <= 4; n++) {
          const [x, y] = along(pts, clamp(head - n * 6, 0, length))
          if (n) sys.lineTo(x, y)
          else sys.moveTo(x, y)
        }
        sys.strokeStyle = `rgb(${ink})`
        sys.lineWidth = 4.5
        sys.stroke()
      }
    })
    plan.dots.forEach((d, i) => {
      const grown = ramp(t, SCENE.build + d.order * 800 + 250, SCENE.build + d.order * 800 + 500)
      const [x, y] = bend([d.x, d.y])
      const off = wrong && hash(i * 9.1 + Math.floor(t / 110)) < wrong * 0.5
      sys.fillStyle = off ? ALERT : `rgb(${ink} / 0.85)`
      sys.beginPath()
      sys.arc(x, y, d.r * grown, 0, 7)
      sys.fill()
    })
    sys.textAlign = 'center'
    sys.textBaseline = 'middle'
    plan.labels.forEach((l, i) => {
      const shown = ramp(t, SCENE.build + l.order * 800 + 250, SCENE.build + l.order * 800 + 650)
      if (!shown) return
      sys.font = `500 ${l.size * 0.86}px 'Space Grotesk', ui-sans-serif, system-ui, sans-serif`
      const [sx, sy] = scatter(i + 60, shown)
      const [x, y] = bend([l.x + sx, l.y + sy])
      if (!wrong) {
        sys.fillStyle = `rgb(${ink} / ${0.8 * shown})`
        sys.fillText(l.text, x, y)
        return
      }
      // Letter by letter the sum turns into nonsense, and the letters stop holding the line
      const failed = clamp((t - SCENE.fail - hash(i) * 350) / 750)
      const from = [...l.text]
      const to = [...l.wrong]
      const count = Math.max(from.length, to.length)
      const chars = Array.from({ length: count }, (_, n) => (failed > (n + 1) / (count + 1) ? to[n] : from[n]) ?? '')
      let cx = x - sys.measureText(chars.join('')).width / 2
      chars.forEach((c, n) => {
        const bad = failed > (n + 1) / (count + 1) && c !== from[n]
        const w = sys.measureText(c).width
        sys.fillStyle = bad ? ALERT : `rgb(${ink} / 0.8)`
        sys.fillText(c, cx + w / 2, y + (hash(n * 5 + i + tick) - 0.5) * 9 * wrong)
        cx += w
      })
    })
    if (t > SCENE.invade) {
      sys.globalCompositeOperation = 'destination-out'
      sys.imageSmoothingEnabled = false
      sys.drawImage(eaten, 0, 0, cols * cell, rows * cell)
      sys.globalCompositeOperation = 'source-over'
    }
  }

  const drawSprite = (name: string, x: number, y: number, step: number, flip: boolean, seed: number, size = px, g = main) => {
    const img = sprites[name][step % 2]
    const w = img.width * size
    const h = img.height * size
    g.save()
    g.translate(Math.round(x), Math.round(y))
    if (flip) g.scale(-1, 1)
    // Now and then a creature loses its own signal: one slice of it slips sideways
    const slip = hash(seed + step) < 0.28 ? Math.floor(1 + hash(seed + step * 3) * (img.height - 3)) : -1
    if (slip < 0) g.drawImage(img, -w / 2, -h / 2, w, h)
    else {
      g.drawImage(img, 0, 0, img.width, slip, -w / 2, -h / 2, w, slip * size)
      g.drawImage(img, 0, slip, img.width, 2, -w / 2 + size * 2, -h / 2 + slip * size, w, 2 * size)
      g.drawImage(img, 0, slip + 2, img.width, img.height - slip - 2, -w / 2, -h / 2 + (slip + 2) * size, w, (img.height - slip - 2) * size)
    }
    g.restore()
  }

  const drawCreatures = (t: number) => {
    for (const c of creatures) {
      if (t < c.enter) continue
      const k = clamp((t - c.enter) / c.time)
      // Scurry, stop to chew, scurry on
      const goal = c.length * clamp(k + Math.sin(k * Math.PI * 14) * 0.018)
      for (let d = c.at; d < goal; d += 14) bite(...along(c.path, d), t)
      const [x, y] = along(c.path, goal)
      const [bx] = along(c.path, Math.max(0, goal - 10))
      if (Math.abs(x - bx) > 2.5) c.flip = x < bx
      c.at = Math.max(c.at, goal)
      const step = Math.floor((t + c.seed * 40) / 95)
      if (c.kind === 'worm')
        for (let n = 5; n > 0; n--) {
          const d = goal - n * px * 5
          if (d > 0) drawSprite('segment', ...along(c.path, d), step + n, c.flip, c.seed + n, px * (1 - n * 0.06))
        }
      drawSprite(c.kind, x, y + (step % 2) * 2, step, c.flip, c.seed)
      // All together at the end: each one drags its row of the screen apart
      const rage = clamp((t - SCENE.peak) / (SCENE.wipe - SCENE.peak))
      for (let n = 0; rage && n < 6; n++) {
        const h = hash(c.seed + n * 3.1 + Math.floor(t / 65))
        const w = rage * W * 0.42 * h
        const bx2 = x - w * hash(c.seed + n)
        const by = y + (n - 3) * px * 3.5
        if (by > safe.top - 16 && by < safe.bottom + 6 && bx2 + w > safe.left && bx2 < safe.right) continue
        main.fillStyle = n % 3 === 0 ? RED : n % 3 === 1 ? BLOOD : 'rgb(243 238 228 / 0.55)'
        main.fillRect(bx2, by, w, px * (n % 2 ? 1 : 2))
      }
    }
  }

  // ── The last meal: the lettering. `holes` is what is gone of it, `clean` is the paper that comes through.
  const meal = { left: safe.left - 24, right: safe.right + 40, top: safe.top - 16, bottom: safe.bottom + 20 }
  const holes = layerOf(cols, rows)
  const block = cell * 3
  const clean = layerOf(Math.ceil(W / block), Math.ceil(H / block))
  const holesCtx = holes.getContext('2d')
  const cleanCtx = clean.getContext('2d')
  const crumbs: Bit[] = []
  const gone = new Uint8Array(cols * rows)
  const letters: number[] = []
  for (let y = Math.floor(meal.top / cell); y <= meal.bottom / cell; y++)
    for (let x = Math.floor(meal.left / cell); x <= meal.right / cell; x++) if (x >= 0 && y >= 0 && x < cols && y < rows) letters.push(y * cols + x)
  letters.sort((a, b) => hash(a * 2.3) - hash(b * 2.3))
  // From where the name was, outwards, with a ragged edge
  const far = Math.hypot(W, H) / 2
  const opening = Array.from({ length: clean.width * clean.height }, (_, i) => {
    const d = Math.hypot(((i % clean.width) + 0.5) * block - W / 2, (Math.floor(i / clean.width) + 0.5) * block - (safe.top + safe.bottom) / 2)
    return { i, key: d / far + hash(i * 1.3) * 0.4 }
  }).sort((a, b) => a.key - b.key)
  const rowsOfBugs = small ? 3 : 4
  const rowHeight = (meal.bottom - meal.top) / rowsOfBugs
  const eaters = Array.from({ length: rowsOfBugs }, (_, i) => ({
    kind: kinds[[0, 3, 1, 0][i]],
    y: meal.top + rowHeight * (i + 0.5),
    left: i % 2 === 0, // which side it comes from
    at: SCENE.peak - 60 + hash(i + 40) * 130,
    done: 0,
  }))
  let nibbled = 0
  let opened = 0
  let frontUsed = false

  const swallow = (i: number, t: number) => {
    if (gone[i]) return
    gone[i] = 1
    const [x, y] = [i % cols, Math.floor(i / cols)]
    holesCtx?.fillRect(x, y, 1, 1)
    const h = hash(i * 3.1)
    if (h < 0.05 && crumbs.length < 160) crumbs.push({ x: x * cell, y: y * cell, vx: (hash(i) - 0.5) * 260, vy: -60 - h * 2600, born: t, life: 300 + hash(i + 2) * 260, size: px * 1.4, color: h < 0.03 ? '#c92a1c' : '#fff' })
  }

  const drawFront = (t: number) => {
    if (t < SCENE.peak - 60 || !holesCtx || !cleanCtx) return
    if (t > SCENE.end + 140 && frontUsed) return
    frontUsed = true
    top.setTransform(1, 0, 0, 1, 0, 0)
    top.clearRect(0, 0, front.width, front.height)
    if (t > SCENE.end + 120) return
    top.setTransform(dpr, 0, 0, dpr, 0, 0)
    top.imageSmoothingEnabled = false
    // The flat paper gives way to the real sheet, which has grain
    top.globalAlpha = 1 - ramp(t, SCENE.end, SCENE.end + 120)
    if (t < SCENE.end) {
      const span = meal.right - meal.left + body * 4
      const spots = eaters.map((e) => {
        const k = clamp((t - e.at) / (SCENE.wipe - 40 - e.at))
        const x = e.left ? meal.left - body * 2 + span * k : meal.right + body * 2 - span * k
        const r = rowHeight * 0.72
        for (; e.done < span * k; e.done += cell) {
          const bx = e.left ? meal.left - body * 2 + e.done : meal.right + body * 2 - e.done
          for (let y = Math.floor((e.y - r) / cell); y <= (e.y + r) / cell; y++) {
            const cx = Math.floor(bx / cell)
            const reachHere = r * (0.7 + 0.3 * hash(cx * 5.3 + y * 17.9))
            if (cx >= 0 && y >= 0 && cx < cols && y < rows && cx * cell > meal.left && cx * cell < meal.right && Math.abs(y * cell - e.y) < reachHere) swallow(y * cols + cx, t)
          }
        }
        return { ...e, x, k }
      })
      // What they miss falls apart by itself
      const goal = Math.floor(letters.length * ramp(t, SCENE.peak + 250, SCENE.wipe - 20))
      for (; nibbled < goal; nibbled++) swallow(letters[nibbled], t)
      top.drawImage(holes, 0, 0, cols * cell, rows * cell)
      top.globalCompositeOperation = 'source-in'
      top.fillStyle = night
      top.fillRect(0, 0, W, H)
      top.globalCompositeOperation = 'source-over'
      for (const b of crumbs) {
        const age = (t - b.born) / b.life
        if (age >= 1) continue
        const s = (t - b.born) / 1000
        const size = b.size * (1 - age * 0.6)
        top.fillStyle = b.color
        top.fillRect(b.x + b.vx * s, b.y + b.vy * s + 420 * s * s, size, size)
      }
      const step = Math.floor(t / 70)
      spots.forEach((e, i) => e.k > 0 && e.k < 1 && drawSprite(e.kind, e.x, e.y + (step % 2) * 3, step + i, !e.left, i * 9.7, px * (small ? 1.15 : 1.5), top))
    }
    if (t >= SCENE.wipe) {
      const k = clamp((t - SCENE.wipe) / (SCENE.end - 30 - SCENE.wipe))
      cleanCtx.fillStyle = `rgb(${PAPER.join(' ')})`
      for (const goal = Math.floor(opening.length * k ** 1.4); opened < goal; opened++) cleanCtx.fillRect(opening[opened].i % clean.width, Math.floor(opening[opened].i / clean.width), 1, 1)
      top.drawImage(clean, 0, 0, clean.width * block, clean.height * block)
    }
    top.globalAlpha = 1
  }

  return {
    frame(t: number): SceneState {
      const dt = Math.min(60, t - previous) / 1000
      // One single flash in the whole film. Never a strobe.
      const pop = (at: number, fade: number) => (t < at ? 0 : t < at + 70 ? (t - at) / 70 : 1 - ramp(t, at + 70, at + fade))
      const flash = pop(SCENE.fail, 380)
      // The light is out before the first flash has faded; then it dips twice more
      const dip = (at: number) => Math.max(0, 1 - Math.abs(t - at) / 90)
      const dark = clamp(ramp(t, SCENE.fail + 30, SCENE.fail + 110) - 0.07 * dip(SCENE.fail + 620) - 0.05 * dip(SCENE.fail + 860))
      const wrong = ramp(t, SCENE.fail, SCENE.fail + 800)

      main.setTransform(1, 0, 0, 1, 0, 0)
      main.clearRect(0, 0, canvas.width, canvas.height)
      drawFront(t)
      if (t >= SCENE.end || t < SCENE.build) {
        previous = t
        return { look: 'paper', jolt: 0, strip: '' }
      }
      main.setTransform(dpr, 0, 0, dpr, 0, 0)
      main.imageSmoothingEnabled = false
      // How broken the picture itself is: two warnings, the big one, and the tear
      const hit = (at: number, len: number, power: number) => (t >= at && t < at + len ? power : 0)
      const glitch = Math.max(hit(SCENE.fail, 260, 0.8), hit(SCENE.fail + 900, 120, 0.4), hit(SCENE.peak, SCENE.end - SCENE.peak, clamp((t - SCENE.peak) / 400, 0.45)))
      const beat = Math.floor(t / 65)

      drawSystem(t, dark, wrong)
      if (glitch) {
        main.globalAlpha = 0.45
        main.drawImage(layer, -9 * glitch, 0, W, H)
        main.globalAlpha = 1
      }
      main.drawImage(layer, 0, 0, W, H)

      if (t > SCENE.invade) {
        const goal = Math.floor(crumble.length * ramp(t, SCENE.peak - 350, SCENE.wipe - 200))
        for (; crumbled < goal; crumbled++) eat(crumble[crumbled] % cols, Math.floor(crumble[crumbled] / cols), 0.007)
        main.globalAlpha = 0.5
        main.drawImage(scars, 0, 0, cols * cell, rows * cell)
        main.globalAlpha = 1
      }

      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]
        const age = (t - b.born) / b.life
        if (age >= 1) {
          bits.splice(i, 1)
          continue
        }
        b.vy += 520 * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        if (inSafe(b.x, b.y, 6)) continue
        const s = b.size * (1 - age * 0.6)
        main.fillStyle = b.color
        main.fillRect(b.x, b.y, s, s)
      }
      drawCreatures(t)

      if (glitch) {
        // Slide strips of the finished picture sideways. The layer is free again, so it holds the copy.
        sys.setTransform(1, 0, 0, 1, 0, 0)
        sys.clearRect(0, 0, canvas.width, canvas.height)
        sys.drawImage(canvas, 0, 0)
        main.setTransform(1, 0, 0, 1, 0, 0)
        const n = Math.round(3 + glitch * 8)
        for (let i = 0; i < n; i++) {
          const y = Math.floor(hash(beat * 3.7 + i) * canvas.height)
          const h = Math.max(2, Math.floor((0.008 + hash(beat + i * 7.7) * 0.06) * canvas.height))
          const dx = Math.round((hash(beat * 1.3 + i * 2.9) - 0.5) * 150 * glitch * dpr)
          main.clearRect(0, y, canvas.width, h)
          main.drawImage(layer, 0, y, canvas.width, h, dx, y, canvas.width, h)
        }
        main.setTransform(dpr, 0, 0, dpr, 0, 0)
        // Loose blocks of bad signal, never over the text
        for (let i = 0; i < n * 2; i++) {
          const x = Math.floor((hash(beat * 5.1 + i * 3) * W) / cell) * cell
          const y = Math.floor((hash(beat * 2.3 + i * 5) * H) / cell) * cell
          const w = cell * Math.ceil(hash(beat + i * 11) * 14)
          if (inSafe(x + w / 2, y, w / 2 + 10)) continue
          main.fillStyle = i % 3 ? 'rgb(121 31 42 / 0.85)' : 'rgb(213 45 53 / 0.85)'
          main.fillRect(x, y, w, cell * (i % 4 ? 0.5 : 1))
        }
      }

      // Night goes in underneath, so a glitch only ever moves the drawing and the light behind the text stays even
      if (dark) {
        main.globalCompositeOperation = 'destination-over'
        main.globalAlpha = dark
        main.fillStyle = night
        main.fillRect(0, 0, W, H)
        main.globalAlpha = 1
        main.globalCompositeOperation = 'source-over'
      }

      // The flash, in uneven bands like a torn signal. Behind the text it is one even tone.
      if (flash) {
        const band = small ? 26 : 34
        for (let y = 0; y < H; y += band) {
          const even = y + band > safe.top && y < safe.bottom
          main.fillStyle = `rgb(${CRIMSON.join(' ')} / ${flash * (even ? 0.92 : 0.7 + 0.3 * hash(y * 0.37 + beat))})`
          main.fillRect(0, y, W, band)
        }
      }

      previous = t
      const base = mix(PAPER, NIGHT_EDGE, dark * (1 - ramp(t, SCENE.wipe + 200, SCENE.end - 40))).split(' ').map(Number)
      return {
        look: flash > 0.3 ? 'flash' : dark > 0.5 ? 'night' : 'paper',
        jolt: glitch ? Math.round((hash(beat * 1.9) - 0.5) * 12 * glitch) : 0,
        strip: `rgb(${mix(base, CRIMSON, flash * 0.85)})`,
      }
    },
  }
}
