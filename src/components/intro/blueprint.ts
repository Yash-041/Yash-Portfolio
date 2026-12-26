/** The perfect system behind "Powered by logic": everything the bugs will later eat. */
export type Pt = [number, number]
export type Area = { left: number; top: number; right: number; bottom: number }
export type Line = {
  pts: Pt[]
  order: number // 0..1, when it is drawn
  width: number
  signal?: boolean // a pulse runs along it
  snap?: number // breaks at this fraction of its length
  live?: (turn: number, wrong: number) => Pt[] // redrawn every frame
}
export type Label = { text: string; wrong: string; x: number; y: number; size: number; order: number }
export type Dot = { x: number; y: number; r: number; order: number }
export type Blueprint = { lines: Line[]; labels: Label[]; dots: Dot[] }

const arc = (cx: number, cy: number, r: number, from = 0, to = Math.PI * 2, steps = 40): Pt[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  })

/** `safe` holds the name and the tagline; nothing is ever placed inside it. */
export function drawBlueprint(W: number, H: number, safe: Area): Blueprint {
  const small = W < 768
  const V = small ? 480 : 1440 // width of the drawing board
  const lines: Line[] = []
  const labels: Label[] = []
  const dots: Dot[] = []

  /** One band of the page (above or below the text), on a V x 280 board. */
  const band = (top: number, height: number) => {
    const kx = W / V
    const ky = height / 280
    const s = Math.min(kx * (small ? 1.05 : 1), ky, 1.3)
    const at = (x: number, y: number): Pt => [x * kx, top + y * ky]
    const order = (x: number) => Math.min(1, Math.max(0, x / V))
    const near = (x: number, y: number, pts: Pt[]) => {
      const [ox, oy] = at(x, y)
      return pts.map(([px, py]): Pt => [ox + px * s, oy + py * s])
    }
    return {
      s,
      at,
      order,
      wire: (list: Pt[], snap?: number) => lines.push({ pts: list.map(([x, y]) => at(x, y)), order: order(list[0][0]), width: 2, signal: true, snap }),
      shape: (x: number, y: number, pts: Pt[], width = 2.4) => lines.push({ pts: near(x, y, pts), order: order(x), width }),
      live: (x: number, y: number, fn: (turn: number, wrong: number) => Pt[], width = 2) => lines.push({ pts: near(x, y, fn(0, 0)), order: order(x), width, live: (a, b) => near(x, y, fn(a, b)) }),
      dot: (x: number, y: number, r = 5) => {
        const [px, py] = at(x, y)
        dots.push({ x: px, y: py, r: r * Math.max(0.75, s), order: order(x) })
      },
      text: (x: number, y: number, text: string, wrong: string, size = 25) => {
        const [px, py] = at(x, y)
        labels.push({ text, wrong, x: px, y: py, size: Math.max(small ? 14 : 15, size * s), order: order(x) })
      },
    }
  }
  type Band = ReturnType<typeof band>

  const and: Pt[] = [[0, -28], [32, -28], ...arc(32, 0, 28, -Math.PI / 2, Math.PI / 2, 14), [0, 28], [0, -28]]
  const diamond: Pt[] = [[-42, 0], [0, -32], [42, 0], [0, 32], [-42, 0]]

  const network = (b: Band, nodes: Pt[], edges: [number, number][]) => {
    edges.forEach(([i, j], n) => b.wire([nodes[i], nodes[j]], n % 3 === 1 ? 0.5 : undefined))
    nodes.forEach(([x, y], i) => b.dot(x, y, i % 3 ? 5 : 8))
  }
  /** Circle with a triangle turning inside it. */
  const compass = (b: Band, x: number, y: number, r: number) => {
    b.shape(x, y, arc(0, 0, r))
    b.shape(x, y, [[-r - 16, 0], [r + 16, 0]], 1.2)
    b.shape(x, y, [[0, -r - 16], [0, r + 16]], 1.2)
    b.live(x, y, (turn, wrong) => {
      const p = [0, 1, 2, 3].map((i): Pt => {
        const a = turn * 0.7 + (i * Math.PI * 2) / 3
        const k = r * (1 + (i % 3 === 1 ? wrong * 0.45 : 0))
        return [Math.cos(a) * k, Math.sin(a) * k]
      })
      return p
    })
    b.dot(x, y, 4)
  }
  /** A radius turning in a circle and the sine wave it writes. */
  const wave = (b: Band, x: number, y: number, r: number, length: number) => {
    b.shape(x, y, arc(0, 0, r))
    b.live(x, y, (turn) => [[0, 0], [Math.cos(turn * 3) * r, -Math.sin(turn * 3) * r], [r + 24, -Math.sin(turn * 3) * r]], 1.6)
    b.shape(x, y, [[r + 24, 0], [r + 34 + length, 0]], 1.2)
    b.live(x, y, (turn, wrong) =>
      Array.from({ length: 49 }, (_, i): Pt => {
        const u = i / 48
        const off = wrong * Math.sin(i * 2.4 + turn * 9) * 0.55
        return [r + 24 + u * length, -(Math.sin(turn * 3 - u * 9) + off) * r]
      }), 2.4)
  }
  const tree = (b: Band, x: number, y: number, k: number) => {
    const n: [number, number, string, string][] = [[0, 0, '8', '?'], [-70, 72, '3', '9'], [70, 72, '12', '0'], [-105, 146, '1', '8'], [-35, 146, '5', '!'], [35, 146, '9', '1'], [105, 146, '14', '-1']]
    const p = n.map(([dx, dy]): Pt => [x + dx * k, y + dy * k])
    ;[[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].forEach(([i, j], e) => {
      const [ax, ay] = p[i]
      const [bx, by] = p[j]
      const cut = 0.27
      b.wire([[ax + (bx - ax) * cut, ay + (by - ay) * cut], [bx - (bx - ax) * cut, by - (by - ay) * cut]], e === 1 || e === 3 ? 0.5 : undefined)
    })
    n.forEach(([, , t, wrong], i) => {
      b.shape(p[i][0], p[i][1], arc(0, 0, 18, 0, Math.PI * 2, 20), 2)
      b.text(p[i][0], p[i][1], t, wrong, 20)
    })
  }

  const top = band(small ? 60 : 12, safe.top - (small ? 60 : 12))
  const low = band(safe.bottom, H - safe.bottom - (small ? 40 : 10))
  if (small) {
    network(top, [[40, 60], [130, 25], [110, 125], [205, 90], [45, 190], [175, 185]], [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [2, 5], [3, 5]])
    top.wire([[205, 90], [255, 90], [255, 75], [292, 75]], 0.5)
    compass(top, 360, 75, 58)
    top.wire([[175, 185], [330, 185], [330, 215], [500, 215]], 0.6)
    top.text(400, 180, '1 + 1 = 2', '1 + 1 = 3', 24)
    top.text(115, 245, 'a² + b² = c²', 'a² + b² = ??', 24)
    wave(low, 75, 80, 42, 250)
    low.text(400, 25, 'y = sin x', 'y = s!n ?', 24)
    tree(low, 350, 140, 0.85)
    low.wire([[-10, 190], [60, 190], [60, 230], [220, 230]], 0.5)
    low.text(130, 180, 'if p then q', 'if p then ;', 24)
    low.dot(60, 190)
    return { lines, labels, dots }
  }

  network(top, [[60, 70], [165, 150], [205, 40], [315, 105], [95, 235], [285, 215], [405, 40]], [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [1, 4], [1, 5], [3, 5], [2, 6], [3, 6], [0, 4]])
  top.wire([[315, 105], [430, 105], [430, 96], [520, 96]], 0.6)
  top.wire([[285, 215], [450, 215], [450, 126], [520, 126]], 0.4)
  top.shape(520, 111, and)
  top.wire([[582, 111], [738, 111]], 0.45)
  top.shape(780, 111, diamond)
  top.text(780, 111, 'if', '??', 23)
  top.wire([[822, 111], [1062, 111]], 0.5)
  top.wire([[780, 145], [780, 225], [1040, 225]], 0.7)
  top.text(860, 88, 'yes', 'no', 22)
  top.text(815, 200, 'no', 'yes', 22)
  top.text(640, 40, '¬(p & q) = ¬p | ¬q', '¬(p # q) = !? | ;;')
  top.text(970, 55, '1 + 1 = 2', '1 + 1 = 3', 27)
  top.text(945, 200, '0 1 1 0', '0 1 2 #', 23)
  compass(top, 1165, 125, 86)
  top.wire([[1268, 125], [1390, 125], [1390, 280]], 0.35)
  top.wire([[1390, 125], [1450, 125]])
  top.dot(1390, 125)
  top.text(1330, 60, 'x² + y² = r²', 'x² + y² = r.i.p')

  wave(low, 120, 140, 66, 330)
  low.text(400, 40, 'y = sin x', 'y = s!n ?')
  low.wire([[560, 140], [660, 140], [660, 126], [690, 126]], 0.5)
  low.wire([[560, 225], [670, 225], [670, 154], [690, 154]], 0.5)
  low.text(600, 205, 'true', 'fa1se', 22)
  low.shape(690, 140, and)
  low.wire([[752, 140], [815, 140]], 0.5)
  const roomy = H - safe.bottom > 170 // a phone on its side only has a sliver down here
  if (roomy) tree(low, 930, 52, 1)
  low.wire([[1050, 125], [1130, 125], [1130, 165], [1390, 165], [1390, 0]], 0.5)
  low.dot(1130, 125)
  low.text(1235, 100, 'P(A|B) = P(B|A)·P(A) / P(B)', 'P(A|B) = P(oops) / 0', 21)
  if (roomy) low.text(1250, 215, 'a² + b² = c²', 'a² + b² = ??')
  // Beside the name, where there is room for it
  if (safe.left > 210) {
    const mid = (safe.top + safe.bottom) / 2
    const size = Math.min(24, safe.left * 0.085)
    labels.push({ text: 'T(n) = 2T(n/2) + n', wrong: 'T(n) = 2T(n/0) + ∞', x: safe.left / 2, y: mid, size, order: 0.1 })
    labels.push({ text: 'f(n) = f(n−1) + f(n−2)', wrong: 'f(n) = f(n) + f(n) + f', x: W - safe.left / 2 - 10, y: mid - 30, size, order: 0.92 })
  }
  return { lines, labels, dots }
}
