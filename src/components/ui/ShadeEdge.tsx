import { useEffect, useRef } from 'react'
import { useScroll } from 'framer-motion'
import { play } from '../../lib/sound'

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}
const ANGLE = (28 * Math.PI) / 180 // the same slant as the disc behind the portrait
const COS = Math.cos(ANGLE)
const SIN = Math.sin(ANGLE)
const GAP = 17 // px between the roots of two strokes
const WIDTH = 11.5 // of one stroke, so neighbours overlap a little
const STRANDS = 11
const STEP = 8

/**
 * Where paper meets a coloured section, the colour is shaded in by hand instead of cut with a ruler.
 * Strokes grow out of the section while it scrolls into view. Pencil doesn't un-draw, so scrolling back changes nothing,
 * and each frame only adds the new part of every stroke.
 */
export function ShadeEdge({ id, tone, flip = false }: { id: string; tone: 'stage' | 'red'; flip?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.98', 'end 0.6'] })

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let strokes: { x: number; steps: number; at: number; done: number }[] = []
    let height = 0
    let width = 0
    let reached = 0

    const setup = () => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.strokeStyle = getComputedStyle(canvas).color
      ctx.lineWidth = 1.5
      const from = (-height * COS) / SIN - 20
      const n = Math.ceil((width - from + 20) / GAP)
      strokes = Array.from({ length: n }, (_, i) => {
        // Few strokes reach far and most stop early, so the colour thins out towards the paper
        const tall = Math.min(0.96, 0.3 + 0.08 * Math.sin(i * 0.23 + 1) + 0.6 * hash(i) ** 1.7)
        return { x: from + i * GAP + hash(i + 50) * 5, steps: Math.ceil((tall * height) / SIN / STEP), at: (i / n) * 0.45 + hash(i + 9) * 0.12, done: 0 }
      })
    }
    const draw = (k: number) => {
      ctx.beginPath()
      strokes.forEach((s, i) => {
        const goal = Math.round(Math.min(1, Math.max(0, (k - s.at) / 0.43)) * s.steps)
        for (let n = s.done; n < goal; n++) {
          for (let j = 0; j < STRANDS; j++) {
            const side = j / (STRANDS - 1) - 0.5
            // The wax skips on the tooth of the paper, more at the edges of a stroke, and lifts off raggedly at the tip.
            // Next to the section it is pressed solid, so no line shows where the drawing ends.
            if (hash(i * 31 + j * 37 + Math.floor(n / 2 + j * 0.6) * 1.3) < (0.05 + side * side * 1.5) * Math.min(1, (n * STEP * SIN) / 80)) continue
            if (s.steps - n < hash(i * 13 + j * 5.7) * 4) continue
            const x = s.x + side * WIDTH * SIN
            const y = height + 8 + side * WIDTH * COS
            const d = n * STEP
            ctx.moveTo(x + d * COS, y - d * SIN)
            ctx.lineTo(x + (d + STEP + 0.4) * COS, y - (d + STEP + 0.4) * SIN)
          }
        }
        s.done = Math.max(s.done, goal)
      })
      ctx.stroke()
    }
    const update = () => {
      const k = still ? 1 : scrollYProgress.get()
      if (k <= reached) return
      reached = k
      draw(k)
      if (!still) play('scratch')
    }
    const redraw = () => {
      setup()
      draw(reached)
    }
    setup()
    update()
    const off = scrollYProgress.on('change', update)
    const size = new ResizeObserver(() => {
      if (canvas.clientWidth !== width || Math.abs(canvas.clientHeight - height) > 60) redraw()
    })
    size.observe(canvas)
    const theme = new MutationObserver(redraw)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => {
      off()
      size.disconnect()
      theme.disconnect()
    }
  }, [scrollYProgress])

  return (
    <div aria-hidden="true" className={`pointer-events-none relative bg-paper ${flip ? '-mt-px' : '-mb-px'}`}>
      {/* Tell the menu bar which half is under it: still paper, or already shaded (App) */}
      <span id={id} className={`absolute inset-x-0 h-1/2 ${flip ? 'bottom-0' : 'top-0'}`} />
      <span id={`${id}-in`} className={`absolute inset-x-0 h-1/2 ${flip ? 'top-0' : 'bottom-0'}`} />
      <canvas ref={ref} className={`block h-[clamp(130px,26vh,250px)] w-full ${tone === 'red' ? 'text-(--room-red)' : 'text-(--room-stage)'} ${flip ? '-scale-y-100' : ''}`} />
    </div>
  )
}
