import { useEffect, useRef } from 'react'
import { LINKS, NODES } from './map'

type Props = {
  /** Nodes the conversation is about, the latest one last */
  focus: number[]
  /** A question is on its way, or its answer is coming in */
  phase: 'idle' | 'asking' | 'answering'
  still: boolean
  onPick: (question: string) => void
  onMiss: () => void
}
type Pulse = { link: number; t: number; speed: number; back: boolean }

const BLUE = '143,168,255'
const RED = '255,106,87'
const WHITE = '238,240,246'
const EYE = 2.7 // distance of the viewer, in radii
const DUST = Array.from({ length: 110 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 110
  const r = 1.12 + ((i * 37) % 60) / 100
  return [Math.cos(i * 2.4) * Math.sqrt(1 - y * y) * r, y * r, Math.sin(i * 2.4) * Math.sqrt(1 - y * y) * r]
})
const RINGS = [[0.35, 0], [-0.5, 1.1], [1.25, 0.5]] // tilt of each great circle

/**
 * Yash's work as a map in three dimensions. It turns to face whatever is being asked, lights up what the answer names,
 * and every name on it can be pressed to ask about it. The same questions exist as buttons in the chat, so it is hidden from screen readers.
 */
export default function KnowledgeMap(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const live = useRef(props)
  live.current = props
  const redraw = useRef<() => void>()

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let [w, h, raf, before, clock] = [0, 0, 0, 0, 0]
    let yaw = 0.4
    let pitch = -0.12
    let spin = 0 // left over from a throw
    let hover = -1
    let drag: { x: number; y: number; far: number } | null = null
    let idle = 9 // seconds since the map was last turned by hand
    let target = -1
    let next = 0
    let enter = props.still ? 1 : 0
    const mouse = { x: 0, y: 0, sx: 0, sy: 0 }
    const pulses: Pulse[] = []
    const widths = new Map<string, number>() // measuring text is slow
    const tether: { t: number; inward: boolean }[] = []
    const lit = NODES.map(() => 0)
    const label = NODES.map(() => 0)
    const spot = NODES.map(() => ({ x: 0, y: 0, z: 0, s: 1, left: 0, right: 0 }))

    const place = (x: number, y: number, z: number) => {
      const a = yaw + mouse.sx * 0.12
      const b = pitch + mouse.sy * 0.1
      const x1 = x * Math.cos(a) + z * Math.sin(a)
      const z1 = -x * Math.sin(a) + z * Math.cos(a)
      const y2 = y * Math.cos(b) - z1 * Math.sin(b)
      const z2 = y * Math.sin(b) + z1 * Math.cos(b)
      const s = EYE / (EYE - z2)
      const wide = w > h * 1.25
      const rx = Math.min(w * (wide ? 0.36 : 0.37), h * (wide ? 0.62 : 0.4)) * enter
      const ry = Math.min(h * 0.37, rx * 1.05)
      return { x: w / 2 + x1 * rx * s, y: h / 2 + y2 * ry * s, z: z2, s }
    }
    const curve = (l: (typeof LINKS)[number]) => {
      const from = l.a < 0 ? { x: w / 2, y: h / 2, z: 0 } : spot[l.a]
      const to = spot[l.b]
      const bend = 0.16
      const mx = (from.x + to.x) / 2
      const my = (from.y + to.y) / 2
      return { from, to, cx: mx + (to.y - from.y) * bend, cy: my - (to.x - from.x) * bend }
    }
    const along = (c: { from: { x: number; y: number }; to: { x: number; y: number }; cx: number; cy: number }, t: number) => {
      const u = 1 - t
      return [u * u * c.from.x + 2 * u * t * c.cx + t * t * c.to.x, u * u * c.from.y + 2 * u * t * c.cy + t * t * c.to.y]
    }
    /** Where the map is tied to the conversation: its right side on a wide screen, its foot on a narrow one. */
    const tie = () => {
      const side = window.innerWidth >= 1024
      const to = side ? { x: w, y: h * 0.5 } : { x: w / 2, y: h }
      return { from: { x: w / 2, y: h / 2 }, to, cx: side ? w * 0.76 : w * 0.6, cy: side ? h * 0.62 : h * 0.78 }
    }
    const comet = (c: Parameters<typeof along>[0], t: number, back: boolean, rgb: string, size: number) => {
      for (let i = 0; i < 7; i++) {
        const k = t - i * 0.035
        if (k < 0 || k > 1) continue
        const [x, y] = along(c, back ? 1 - k : k)
        ctx.fillStyle = `rgba(${rgb},${(1 - i / 7) * 0.95})`
        ctx.beginPath()
        ctx.arc(x, y, size * (1 - i / 9), 0, 7)
        ctx.fill()
      }
    }

    const draw = (dt: number) => {
      const { focus, phase, still } = live.current
      clock += dt
      idle += dt
      const ease = (rate: number) => (still ? 1 : 1 - Math.exp(-dt * rate))
      enter += (1 - enter) * ease(3.2)
      mouse.sx += (mouse.x - mouse.sx) * ease(4)
      mouse.sy += (mouse.y - mouse.sy) * ease(4)

      const newest = focus.length ? focus[focus.length - 1] : -1
      if (newest !== target) {
        target = newest
        if (target >= 0 && !still) LINKS.forEach((l, i) => (l.b === target || l.a === target) && pulses.push({ link: i, t: 0, speed: 1.3, back: l.a === target ? false : Math.random() < 0.5 }))
      }
      if (!drag) {
        if (target >= 0 && idle > 1.2) {
          const n = NODES[target]
          const away = Math.atan2(-n.x, n.z) + 0.55 - yaw + /* beside the centre, not behind it */ Math.sin(clock * 0.5) * 0.16
          yaw += (((((away + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI) * ease(2.6)
          pitch += (Math.max(-0.7, Math.min(0.7, Math.atan2(n.y, Math.hypot(n.x, n.z)) * 0.8)) - pitch) * ease(2.6)
        } else if (!still) {
          yaw += (hover >= 0 ? 0.02 : 0.13) * dt + spin * dt
          pitch += (-0.12 - pitch) * ease(0.4)
        }
        spin *= Math.exp(-dt * 2.2)
      }

      ctx.clearRect(0, 0, w, h)
      NODES.forEach((n, i) => {
        Object.assign(spot[i], place(n.x, n.y, n.z))
        lit[i] += ((focus.includes(i) || hover === i ? 1 : 0) - lit[i]) * ease(7)
      })
      const near = (z: number) => Math.max(0, Math.min(1, (z + 1.15) / 2.1)) // 0 at the back, 1 in front
      const quiet = focus.length ? 0.55 : 1

      const small = w < 520
      for (const [x, y, z] of small ? [] : DUST) {
        const p = place(x, y, z)
        ctx.fillStyle = `rgba(${BLUE},${0.08 + near(p.z) * 0.3})`
        ctx.fillRect(p.x, p.y, 1.4 * p.s, 1.4 * p.s)
      }
      ctx.lineWidth = 1
      for (const [tilt, turn] of small ? RINGS.slice(0, 1) : RINGS) {
        ctx.beginPath()
        for (let i = 0; i <= 200; i++) {
          const a = (i / 200) * Math.PI * 2
          const [cx, cz] = [Math.cos(a) * 1.12, Math.sin(a) * 1.12]
          const [ty, tz] = [-cz * Math.sin(tilt), cz * Math.cos(tilt)]
          const p = place(cx * Math.cos(turn) - ty * Math.sin(turn), cx * Math.sin(turn) + ty * Math.cos(turn), tz)
          if (i % 2) ctx.lineTo(p.x, p.y)
          else ctx.moveTo(p.x, p.y) // dashed like a construction line
        }
        ctx.strokeStyle = `rgba(${BLUE},0.26)`
        ctx.stroke()
      }

      LINKS.forEach((l) => {
        const c = curve(l)
        const on = Math.max(lit[l.b], l.a >= 0 ? lit[l.a] : 0)
        ctx.strokeStyle = `rgba(${on > 0.3 ? RED : BLUE},${(0.07 + near((c.from.z + c.to.z) / 2) * 0.25) * quiet * (1 - on) + on * 0.75})`
        ctx.lineWidth = 0.9 + on * 0.9
        ctx.beginPath()
        ctx.moveTo(c.from.x, c.from.y)
        ctx.quadraticCurveTo(c.cx, c.cy, c.to.x, c.to.y)
        ctx.stroke()
      })

      // The question runs in from the chat and out over the map; the answer runs back
      const rope = tie()
      ctx.strokeStyle = `rgba(${phase === 'idle' ? BLUE : RED},${phase === 'idle' ? 0.16 : 0.5})`
      ctx.lineWidth = 1.2
      ctx.setLineDash([2, 7])
      ctx.lineDashOffset = still ? 0 : phase === 'asking' ? clock * 40 : -clock * (phase === 'answering' ? 40 : 6)
      ctx.beginPath()
      ctx.moveTo(rope.from.x, rope.from.y)
      ctx.quadraticCurveTo(rope.cx, rope.cy, rope.to.x, rope.to.y)
      ctx.stroke()
      ctx.setLineDash([])
      if (!still && clock > next) {
        next = clock + (phase === 'asking' ? 0.05 : phase === 'answering' ? 0.16 : 0.5)
        if (pulses.length < (small ? 16 : 46)) pulses.push({ link: Math.floor(Math.random() * LINKS.length), t: 0, speed: phase === 'idle' ? 0.55 : 1.2, back: phase === 'answering' })
        if (phase !== 'idle' && (!tether.length || tether[tether.length - 1].t > 0.22)) tether.push({ t: 0, inward: phase === 'asking' })
      }
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i]
        p.t += dt * p.speed
        if (p.t > 1.25) pulses.splice(i, 1)
        else comet(curve(LINKS[p.link]), p.t, p.back, phase === 'idle' ? BLUE : RED, 1.9)
      }
      for (let i = tether.length - 1; i >= 0; i--) {
        tether[i].t += dt * 1.25
        if (tether[i].t > 1.25) tether.splice(i, 1)
        else comet(rope, tether[i].t, tether[i].inward, WHITE, 3)
      }

      // The mark at the centre, with rings going out while it thinks
      const size = Math.min(w, h) * 0.034 + 5
      if (phase !== 'idle' && !still)
        for (let i = 0; i < 3; i++) {
          const k = (clock * 0.8 + i / 3) % 1
          ctx.strokeStyle = `rgba(${RED},${(1 - k) * 0.5})`
          ctx.lineWidth = 1.4
          ctx.beginPath()
          ctx.arc(w / 2, h / 2, size * (1.3 + k * 3.4), 0, 7)
          ctx.stroke()
        }
      ctx.fillStyle = '#0d1222'
      ctx.strokeStyle = `rgba(${WHITE},0.75)`
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.arc(w / 2, h / 2, size * 1.35, 0, 7)
      ctx.fill()
      ctx.stroke()
      ctx.strokeStyle = `rgb(${RED})`
      ctx.lineWidth = size * 0.3
      ctx.lineCap = ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(w / 2 - size * 0.6, h / 2 + size * 0.52)
      ctx.lineTo(w / 2, h / 2 - size * 0.62)
      ctx.lineTo(w / 2 + size * 0.6, h / 2 + size * 0.52)
      ctx.stroke()

      // Nodes from back to front, then as many names as fit without touching
      const order = NODES.map((_, i) => i).sort((a, b) => spot[a].z - spot[b].z)
      for (const i of order) {
        const p = spot[i]
        const work = NODES[i].kind === 'work'
        const r = (work ? 5 : 2.8) * p.s + lit[i] * 2.5
        ctx.globalAlpha = Math.min(1, (0.25 + near(p.z) * 0.75) * (quiet + lit[i])) * enter
        ctx.fillStyle = lit[i] > 0.3 ? `rgb(${RED})` : work ? `rgb(${WHITE})` : `rgb(${BLUE})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, 7)
        ctx.fill()
        if (lit[i] > 0.05) {
          // ringed by hand, not quite closed
          ctx.strokeStyle = `rgb(${RED})`
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.ellipse(p.x, p.y, r + 7, r + 5.5, 0.5, 0.4, 0.4 + lit[i] * 6.6)
          ctx.stroke()
        }
        ctx.globalAlpha = 1
      }
      const taken = [{ x: w / 2 - size * 1.5, y: h / 2 - size * 1.5, r: w / 2 + size * 1.5, b: h / 2 + size * 1.5 }]
      for (const i of focus) taken.push({ x: spot[i].x - 11, y: spot[i].y - 10, r: spot[i].x + 11, b: spot[i].y + 10 })
      const rank = (i: number) => (hover === i ? 9 : 0) + (i === target ? 6 : 0) + (focus.includes(i) ? 4 : 0) + (NODES[i].kind === 'work' ? 1.6 : 0) + spot[i].z
      ctx.textBaseline = 'middle'
      for (const i of [...order].sort((a, b) => rank(b) - rank(a))) {
        const p = spot[i]
        const work = NODES[i].kind === 'work'
        const strong = lit[i] > 0.3
        const px = (small ? (work ? 13 : 12) : work ? 15 : 13) + (strong ? 1 : 0)
        ctx.font = `${work || strong ? 600 : 500} ${px}px "DM Sans", sans-serif`
        const key = NODES[i].id + ctx.font
        const wide = widths.get(key) ?? ctx.measureText(NODES[i].id).width
        widths.set(key, wide)
        const gap = 13 + lit[i] * 7
        const flip = p.x > w / 2 ? p.x + gap + wide > w - 6 : p.x - gap - wide >= 6 // outwards from the centre when there is room
        const x = flip ? p.x - gap - wide : p.x + gap
        const box = { x: x - 4, y: p.y - px * 0.75, r: x + wide + 5, b: p.y + px * 0.75 }
        const fits = box.x > 0 && box.r < w && (strong || p.z > (small && !work ? 9 : work ? -0.45 : -0.1)) && taken.every((t) => box.r < t.x || box.x > t.r || box.b < t.y || box.y > t.b)
        if (fits) taken.push(box)
        label[i] += ((fits ? 1 : 0) - label[i]) * ease(9)
        p.left = Math.min(p.x - 14, label[i] > 0.4 ? box.x : p.x)
        p.right = Math.max(p.x + 14, label[i] > 0.4 ? box.r : p.x)
        if (label[i] < 0.02) continue
        ctx.globalAlpha = label[i] * enter * (strong ? 1 : (0.35 + near(p.z) * 0.65) * (focus.length ? 0.7 : 1))
        ctx.fillStyle = strong || work ? `rgb(${WHITE})` : '#c3c8d6'
        ctx.fillText(NODES[i].id, x, p.y + 0.5)
        ctx.globalAlpha = 1
      }
    }

    const frame = (now: number) => {
      raf = 0
      if (document.hidden) return
      draw(before ? Math.min(0.05, (now - before) / 1000) : 0.016)
      before = now
      if (!live.current.still) raf = requestAnimationFrame(frame)
    }
    const wake = () => {
      if (raf) return
      before = 0
      raf = requestAnimationFrame(frame)
    }
    redraw.current = wake

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      wake()
    }
    const local = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect()
      return { x: e.clientX - box.left, y: e.clientY - box.top }
    }
    const hit = (x: number, y: number) => {
      let best = -1
      let score = Infinity
      spot.forEach((p, i) => {
        if (x < p.left || x > p.right || Math.abs(y - p.y) > 17) return
        const d = Math.abs(y - p.y) - p.z * 6 - label[i] * 12
        if (d < score) [best, score] = [i, d]
      })
      return best
    }
    const down = (e: PointerEvent) => {
      drag = { ...local(e), far: 0 }
      canvas.setPointerCapture(e.pointerId)
      spin = 0
    }
    const move = (e: PointerEvent) => {
      const at = local(e)
      if (e.pointerType === 'mouse') {
        mouse.x = at.x / w - 0.5
        mouse.y = at.y / h - 0.5
      }
      if (drag) {
        const [dx, dy] = [at.x - drag.x, at.y - drag.y]
        drag = { ...at, far: drag.far + Math.hypot(dx, dy) }
        if (drag.far > 6) {
          yaw += dx * 0.006
          pitch = Math.max(-1, Math.min(1, pitch - dy * 0.005))
          spin = dx * 0.12
          idle = 0
          hover = -1
        }
      } else if (e.pointerType === 'mouse') hover = hit(at.x, at.y)
      canvas.style.cursor = drag && drag.far > 6 ? 'grabbing' : hover >= 0 ? 'pointer' : 'grab'
      wake()
    }
    const up = (e: PointerEvent) => {
      const tap = drag && drag.far <= 6
      drag = null
      if (!tap) return
      const at = local(e)
      const i = hit(at.x, at.y)
      if (i >= 0) live.current.onPick(NODES[i].ask)
      else if (Math.hypot((at.x - w / 2) / (w * 0.44), (at.y - h / 2) / (h * 0.46)) > 1) live.current.onMiss()
    }
    const leave = () => {
      hover = -1
      mouse.x = mouse.y = 0
      wake()
    }
    const cancel = () => (drag = null)
    const stop = new AbortController()
    const { signal } = stop
    const watch = new ResizeObserver(size)
    watch.observe(canvas)
    canvas.addEventListener('pointerdown', down, { signal })
    canvas.addEventListener('pointermove', move, { signal })
    canvas.addEventListener('pointerup', up, { signal })
    canvas.addEventListener('pointercancel', cancel, { signal })
    canvas.addEventListener('pointerleave', leave, { signal })
    document.addEventListener('visibilitychange', wake, { signal })
    return () => {
      cancelAnimationFrame(raf)
      raf = -1
      watch.disconnect()
      stop.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => redraw.current?.(), [props.focus, props.phase, props.still])

  return <canvas ref={ref} className="h-full w-full touch-none select-none" aria-hidden="true" />
}
