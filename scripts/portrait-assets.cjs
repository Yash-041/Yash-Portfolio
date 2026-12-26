/**
 * Rebuilds every portrait asset from one source drawing (black pencil on white).
 *
 *   npm i --no-save sharp
 *   node scripts/portrait-assets.cjs <drawing.jpg>
 *
 * Writes public/images/yash-portrait*.webp (background removed) and
 * src/assets/portrait-strokes.json: the path the opening pencil follows. Its outlines
 * are traced from the portrait, and the shading reveals the original drawing.
 */
const fs = require('fs')
const path = require('path')
const sharp = require('sharp')

const src = process.argv[2]
if (!src) throw new Error('Usage: node scripts/portrait-assets.cjs <drawing.jpg>')
const root = path.join(__dirname, '..')

async function cutout() {
  const { data, info } = await sharp(src).greyscale().raw().toBuffer({ resolveWithObject: true })
  const { width: W, height: H } = info
  // Silhouette: outermost pencil mark in each row. A mark needs neighbours, so paper grain is ignored.
  const soft = await sharp(src).greyscale().blur(1.6).raw().toBuffer()
  const L = new Float32Array(H).fill(W)
  const R = new Float32Array(H).fill(-1)
  for (let y = 0; y < H; y++) {
    for (let x = 6; x < W - 6; x++) if (soft[y * W + x] < 238) { L[y] = x; break }
    for (let x = W - 7; x > 6; x--) if (soft[y * W + x] < 238) { R[y] = x; break }
  }
  // Close small breaks in faint outlines: take the widest edge nearby, then smooth
  const reach = 5
  const l2 = L.map((_, y) => Math.min(...L.slice(Math.max(0, y - reach), y + reach + 1)))
  const r2 = R.map((_, y) => Math.max(...R.slice(Math.max(0, y - reach), y + reach + 1)))
  const rgba = Buffer.alloc(W * H * 4)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x
    const inside = r2[y] > l2[y] ? Math.min(1, Math.max(0, Math.min(x - l2[y], r2[y] - x) / 2 + 0.5)) : 0
    rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = data[i]
    rgba[i * 4 + 3] = Math.round(inside * 255)
  }
  // Remove the paper left between the outer edge and hair/shoulders: flood in from the edge through blank paper
  const seen = new Uint8Array(W * H)
  const queue = []
  const push = (x, y) => { const i = y * W + x; if (!seen[i] && soft[i] > 244) { seen[i] = 1; queue.push(i) } }
  const neck = Math.round(H * 0.42) // below this the shirt is as white as the paper, so only the hair area floods
  for (let y = 0; y < neck; y++) { push(0, y); push(W - 1, y) }
  for (let x = 0; x < W; x++) push(x, 0)
  while (queue.length) {
    const i = queue.pop(); const x = i % W; const y = (i / W) | 0
    if (x > 0) push(x - 1, y); if (x < W - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < neck - 1) push(x, y + 1)
  }
  for (let i = 0; i < W * neck; i++) if (seen[i]) rgba[i * 4 + 3] = 0
  // Un-mix the remaining light fringe around the hair so it has no white halo on dark or coloured grounds
  for (let y = 1; y < neck; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x
    if (seen[i] || !(seen[i - 1] || seen[i + 1] || seen[i - W] || seen[i + W] || seen[i - 2] || seen[i + 2])) continue
    rgba[i * 4 + 3] = Math.min(rgba[i * 4 + 3], 255 - data[i] + 20)
    rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = Math.min(data[i], 70)
  }
  return { buf: await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer(), W, H }
}

/** Outlines and shading path for the intro pencil, taken from the finished cutout. Coordinates are 0-1000 of width and height. */
async function strokes(cut) {
  const w = 420
  const small = await sharp(cut).resize({ width: w }).png().toBuffer()
  const h = (await sharp(small).metadata()).height
  const grey = async (img, sigma) => sharp(await img.png().toBuffer()).blur(sigma).greyscale().raw().toBuffer()
  const alpha = await grey(sharp(small).ensureAlpha().extractChannel(3), 1.5)
  const tone = (sigma) => grey(sharp(small).flatten({ background: '#fff' }).greyscale(), sigma)

  // Marching squares: the border between lighter and darker than `level`, linked into long lines
  const borders = (a, level) => {
    const seg = new Map()
    const link = (p, q) => { if (!seg.has(p.k)) seg.set(p.k, []); seg.get(p.k).push([p, q]) }
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
      const A = a[y * w + x], B = a[y * w + x + 1], C = a[(y + 1) * w + x + 1], D = a[(y + 1) * w + x]
      const t = (m, n) => (level - m) / (n - m)
      const e = []
      if (A < level !== B < level) e.push({ k: `h${x},${y}`, x: x + t(A, B), y })
      if (B < level !== C < level) e.push({ k: `v${x + 1},${y}`, x: x + 1, y: y + t(B, C) })
      if (D < level !== C < level) e.push({ k: `h${x},${y + 1}`, x: x + t(D, C), y: y + 1 })
      if (A < level !== D < level) e.push({ k: `v${x},${y}`, x, y: y + t(A, D) })
      for (let i = 0; i + 1 < e.length; i += 2) { link(e[i], e[i + 1]); link(e[i + 1], e[i]) }
    }
    const used = new Set()
    const out = []
    const ends = [...seg.keys()].sort((p, q) => seg.get(p).length - seg.get(q).length)
    for (const from of ends) {
      const p = []
      for (let k = from; ;) {
        const n = seg.get(k).find(([c, d]) => !used.has(c.k + d.k))
        if (!n) break
        used.add(n[0].k + n[1].k); used.add(n[1].k + n[0].k)
        if (!p.length) p.push([n[0].x, n[0].y])
        p.push([n[1].x, n[1].y]); k = n[1].k
      }
      if (p.length > 1) out.push(p)
    }
    return out
  }
  const len = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0)
  const smooth = (p, r) => p.map((_, i) => { const n = p.slice(Math.max(0, i - r), i + r + 1); return [n.reduce((s, q) => s + q[0], 0) / n.length, n.reduce((s, q) => s + q[1], 0) / n.length] })

  // Silhouette first, then the dark shapes, then the lighter folds; skip whatever repeats a line already there
  const taken = new Uint8Array(w * h)
  let lines = []
  const take = (list, min) => {
    const fresh = []
    for (const p of list) {
      let run = []
      const flush = () => { if (run.length > 4 && len(run) >= min) fresh.push(run); run = [] }
      for (const q of p) q[1] > h - 3 || taken[(q[1] | 0) * w + (q[0] | 0)] ? flush() : run.push(q)
      flush()
    }
    for (const [x, y] of fresh.flat()) for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) { const X = (x + k) | 0, Y = (y + j) | 0; if (X >= 0 && Y >= 0 && X < w && Y < h) taken[Y * w + X] = 1 }
    lines.push(...fresh)
  }
  take(borders(alpha, 128), 25)
  take(borders(await tone(2.4), 105), 34)
  take(borders(await tone(2), 185), 30)
  // A hand does not draw a very long line in one go
  lines = lines.flatMap((p) => { const n = Math.ceil(len(p) / 190), k = Math.ceil(p.length / n); return Array.from({ length: n }, (_, i) => p.slice(i * k, (i + 1) * k + 1)).filter((q) => q.length > 3) }).map((p) => smooth(p, 3))
  // Top to bottom in three bands, always on to the nearest line
  const ordered = []
  let pos = [w * 0.4, 0]
  const band = (p) => Math.min(2, (Math.min(...p.map((q) => q[1])) / h / 0.32) | 0)
  for (let b = 0; b < 3; b++) for (const rest = lines.filter((p) => band(p) === b); rest.length;) {
    let best = 0, d = 1e9, flip = false
    rest.forEach((p, i) => [p[0], p[p.length - 1]].forEach((q, end) => { const n = Math.hypot(q[0] - pos[0], q[1] - pos[1]); if (n < d) { d = n; best = i; flip = end === 1 } }))
    const [p] = rest.splice(best, 1)
    if (flip) p.reverse()
    ordered.push(p); pos = p[p.length - 1]
  }

  // Shading: one unbroken zigzag down the figure, each row slanted like a right-handed stroke
  const rows = 16, slant = h * 0.045
  const edge = (y, right) => { const Y = Math.min(h - 1, Math.max(0, Math.round(y))); for (let i = 0; i < w; i++) { const x = right ? w - 1 - i : i; if (alpha[Y * w + x] > 128) return x } return w / 2 }
  const hatch = []
  for (let r = 0; r < rows; r++) {
    const y = ((r + 0.5) / rows) * h
    const ends = [[edge(y + slant, false) + 2, y + slant], [edge(y - slant, true) - 2, y - slant]]
    hatch.push(...(r % 2 ? ends.reverse() : ends))
  }
  const pack = (p) => p.flatMap(([x, y]) => [Math.round((x / w) * 1000), Math.round((y / h) * 1000)])
  return { lines: ordered.map((p) => pack(p.filter((_, i) => i % 3 === 0 || i === p.length - 1))), hatch: pack(hatch) }
}

;(async () => {
  const out = path.join(root, 'public/images')
  const { buf } = await cutout()
  for (const [name, width] of [['yash-portrait-1160', 1160], ['yash-portrait-720', 720]]) await sharp(buf).resize({ width, withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 90 }).toFile(path.join(out, `${name}.webp`))
  const s = await strokes(buf)
  fs.mkdirSync(path.join(root, 'src/assets'), { recursive: true })
  fs.writeFileSync(path.join(root, 'src/assets/portrait-strokes.json'), JSON.stringify(s))
  console.log(`strokes: ${s.lines.length} outlines, ${s.hatch.length / 4} rows of shading`)
})()
