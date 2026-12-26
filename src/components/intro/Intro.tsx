import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { profile } from '../../data'
import { LETTERS, WORDMARK_RATIO, WORDMARK_VIEWBOX } from '../brand/letters'
import { PencilShape } from '../ui/Pencil'
import { createScribble } from '../ui/Scribble'
import { boxOf, Draft, measurePlan, type Box, type Plan } from './Draft'
import { createSketch, type Strokes } from './draw'
import { createLettering } from './lettering'
import { createScene, SCENE, type SceneState } from './scene'

/** Timeline in ms. The whole opening runs by itself, about 13 s in total. The film behind the tagline: SCENE in scene.ts. */
const T = {
  logic: 1050, // "Powered by logic," is revealed while the system assembles itself
  bugs: SCENE.fail + 60, // "haunted by bugs." comes out of the red flash
  reveal: [850, 420], // time to reveal each half
  sketch: SCENE.end + 120, // clean paper, the bugs left nothing: the pencil comes in and draws the portrait
  arrive: 450,
  outline: 1050, // thin contour lines
  shade: 1400, // back-and-forth shading
  hop: 160, // over to the name
  write: 1350, // "Yash Sharma", letter by letter
  flip: 420, // the pencil turns over to its red end
  red: 1300, // the disc behind the figure, while the page builds itself around it
  settle: 420,
  imageTimeout: 2500, // slow or missing artwork never holds the visitor
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms))

/**
 * Opening sequence: name, a tagline that acts itself out, then a pencil draws the portrait exactly
 * where the hero shows it. The page starts to build around the drawing (`onOpen`) before the last stroke,
 * so there is never an empty sheet or a hard cut.
 *
 * One double-ended pencil makes every mark, always under its point: graphite for the portrait (draw.ts) and
 * the name (lettering.ts), then it turns over and scribbles the red disc (ui/Scribble) behind the figure.
 */
export function Intro({ onOpen, onDone }: { onOpen: () => void; onDone: () => void }) {
  const [phase, setPhase] = useState<'name' | 'sketch' | 'settle'>('name')
  const [loose, setLoose] = useState(false)
  const [eaten, setEaten] = useState(false)
  const [opening, setOpening] = useState(false)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [shaded, setShaded] = useState(false)
  const [written, setWritten] = useState(false)
  const portrait = plan?.portrait ?? null
  const [logo, setLogo] = useState<Box | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLCanvasElement>(null)
  const frontRef = useRef<HTMLCanvasElement>(null)
  const tagRef = useRef<HTMLParagraphElement>(null)
  const filmOver = useRef<() => void>(() => {})
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pencilRef = useRef<HTMLDivElement>(null)
  const shadowRef = useRef<HTMLDivElement>(null)
  const turnRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLCanvasElement>(null)
  const discRef = useRef<HTMLCanvasElement>(null)
  const firstRef = useRef<HTMLSpanElement>(null)
  const secondRef = useRef<HTMLSpanElement>(null)
  const artwork = useRef<{ img: HTMLImageElement; strokes: Strokes } | null>(null)

  useEffect(() => {
    let live = true
    const assets = Promise.all([
      loadImage(profile.photo.large),
      import('../../assets/portrait-strokes.json').then((m) => m.default as Strokes),
    ])
    const film = new Promise<void>((r) => (filmOver.current = r))
    void (async () => {
      const ready = Promise.race([assets.catch(() => null), wait(T.sketch + T.imageTimeout).then(() => null)])
      await film
      if (!live) return
      // The construction lines go down first, so a slow connection never looks at an empty sheet
      const target = measurePlan()
      if (!target) return onDone()
      setPlan(target)
      const loaded = await ready
      if (!live) return
      if (!loaded) return onDone()
      artwork.current = { img: loaded[0], strokes: loaded[1] }
      setLogo(boxOf('[data-logo]'))
      setPhase('sketch')
    })()
    // Silent way out for keyboard users and impatient reloads; nothing on screen asks for it
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone()
    // Rotating or resizing would leave the drawing in the wrong place, so go straight to the page
    const width = document.documentElement.offsetWidth
    const onResize = () => document.documentElement.offsetWidth !== width && onDone()
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      live = false
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [onDone])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (phase !== 'sketch' || !plan || !artwork.current) return
    const portrait = plan.portrait
    if (!canvas || !ctx || !nameRef.current || !discRef.current) return onDone()
    const { img, strokes } = artwork.current
    const scale = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(portrait.width * scale)
    canvas.height = Math.round(portrait.height * scale)
    const sketch = createSketch(ctx, img, strokes, { scale, outline: T.outline, shade: T.shade })

    const name = createLettering(nameRef.current, plan.words, plan.lettering, T.write)
    const disc = discRef.current.getBoundingClientRect()
    const scribble = createScribble(discRef.current, disc.width)
    const discStart = scribble.drawTo(0)
    // Where the figure is, so the pencil can lift over it: the red goes behind
    const body = document.createElement('canvas')
    body.width = 58
    body.height = 68
    const bctx = body.getContext('2d', { willReadFrequently: true })
    bctx?.drawImage(img, 0, 0, 58, 68)
    const alpha = bctx?.getImageData(0, 0, 58, 68).data
    const overFigure = (x: number, y: number) => {
      const u = Math.floor(((x - portrait.left) / portrait.width) * 58)
      const v = Math.floor(((y - portrait.top) / portrait.height) * 68)
      return u >= 0 && v >= 0 && u < 58 && v < 68 && (alpha?.[(v * 58 + u) * 4 + 3] ?? 0) > 120
    }

    // When each job starts, in ms after the pencil has arrived
    const drawn = T.outline + T.shade
    const nameAt = drawn + T.hop
    const flipAt = nameAt + T.write
    const redAt = flipAt + T.flip
    const end = redAt + T.red
    const ease = (k: number) => k * k * (3 - 2 * k)
    type Mark = { x: number; y: number; lift: number; lean: number }
    const between = (a: { x: number; y: number }, b: { x: number; y: number }, k: number, lean: number): Mark => ({ x: a.x + (b.x - a.x) * ease(k), y: a.y + (b.y - a.y) * ease(k), lift: Math.sin(Math.PI * k), lean })
    const redStart = { x: disc.left + discStart.x, y: disc.top + discStart.y }
    let leftOff = { x: 0, y: 0 }

    const markAt = (ms: number): Mark => {
      if (ms < drawn) {
        const m = sketch.drawTo(ms)
        // Upright for outlines, laid on its side for shading
        leftOff = { x: portrait.left + m.x / scale, y: portrait.top + m.y / scale }
        return { ...leftOff, lift: m.lift, lean: (m.shading ? -56 : -38) + m.sway * 5 }
      }
      if (ms < nameAt) {
        sketch.drawTo(drawn)
        return between(leftOff, name.start, (ms - drawn) / T.hop, -44)
      }
      if (ms < flipAt) {
        const m = name.drawTo(ms - nameAt)
        leftOff = { x: m.x, y: m.y }
        return { ...m, lean: -42 }
      }
      if (ms < redAt) {
        name.drawTo(ms - nameAt)
        return between(leftOff, redStart, (ms - flipAt) / T.flip, -46)
      }
      const k = Math.min(1, (ms - redAt) / T.red)
      const m = scribble.drawTo(k * 0.8 + ease(k) * 0.2)
      const x = disc.left + m.x
      const y = disc.top + m.y
      return { x, y, lift: overFigure(x, y) ? 0.7 : 0, lean: -50 }
    }

    let raf = 0
    let start = 0
    let last = 0
    let lean = -38
    let lift = 1
    let did = 0
    const from = { x: portrait.left + portrait.width * 1.25, y: window.innerHeight + 40 }
    const frame = (now: number) => {
      start ||= now + T.arrive
      // A slow frame makes the drawing wait instead of skipping ahead
      if (last && now - last > 80) start += now - last - 80
      last = now
      const ms = Math.max(0, now - start)
      const mark = markAt(ms)
      // Only the angle and the height are eased: the point stays on the mark
      lean += (mark.lean - lean) * 0.14
      lift += ((now < start ? 1 : mark.lift) - lift) * 0.4
      let { x, y } = mark
      if (now < start) {
        // On its way in from below the page
        const k = 0.5 + 0.5 * Math.cos((Math.PI * (start - now)) / T.arrive)
        x = from.x + (x - from.x) * k
        y = from.y + (y - from.y) * k
      }
      // Turning over in the air: the other point comes down on the paper
      const turn = ease(Math.min(1, Math.max(0, (ms - flipAt) / T.flip)))
      const height = Math.sin(Math.PI * turn)
      if (pencilRef.current) pencilRef.current.style.transform = `translate3d(${x}px, ${y - lift * 7}px, 0) rotate(${lean}deg)`
      if (turnRef.current) turnRef.current.style.transform = `rotate(${turn * 180}deg) scale(${1 + height * 0.1})`
      // The shadow meets the pencil at the point and drifts off when it leaves the paper
      if (shadowRef.current) {
        const air = lift + height
        shadowRef.current.style.transform = `translate3d(${x + air * 9}px, ${y + 2 + air * 14}px, 0) rotate(${lean + 9}deg) scaleY(0.94)`
        shadowRef.current.style.opacity = String(Math.max(0, 0.34 - air * 0.14))
      }
      if (did < 1 && ms >= drawn) {
        did = 1
        setShaded(true)
      }
      if (did < 2 && ms >= flipAt + 260) {
        did = 2
        setWritten(true)
      }
      if (did < 3 && ms >= redAt + 200) {
        did = 3
        setOpening(true)
        onOpen()
      }
      if (ms >= end) setPhase('settle')
      else raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [phase, plan, onOpen, onDone])

  useEffect(() => {
    if (phase !== 'settle') return
    const t = window.setTimeout(onDone, T.settle)
    return () => window.clearTimeout(t)
  }, [phase, onDone])

  // The tagline: each half is uncovered by a soft edge, on the same clock as the film behind it
  useEffect(() => {
    if (phase !== 'name') return
    const root = rootRef.current
    const tag = tagRef.current
    const page = document.documentElement
    const W = page.offsetWidth
    const H = window.innerHeight
    const name = boxOf('[data-wordmark]')
    const line = tag?.getBoundingClientRect()
    const half = Math.max(name?.width ?? 0, (secondRef.current?.getBoundingClientRect().right ?? 0) - (firstRef.current?.getBoundingClientRect().left ?? 0)) / 2 + 18
    const scene =
      sceneRef.current && frontRef.current && name && line
        ? createScene(sceneRef.current, frontRef.current, W, H, { left: W / 2 - half, right: W / 2 + half, top: name.top - 22, bottom: line.bottom + 16 })
        : null
    let shown: SceneState = { look: 'paper', jolt: 0, strip: '' }
    const seen = [0, 0]
    let raf = 0
    let start = 0
    const frame = (now: number) => {
      start ||= now
      const t = now - start
      const look = scene?.frame(t)
      if (look && tag && root) {
        // Pale lettering while it is dark, back to charcoal on paper. Set here so it lands on the same frame as the canvas.
        if (look.look !== shown.look) tag.dataset.look = look.look
        if (look.jolt !== shown.jolt) root.style.setProperty('--jolt', String(look.jolt))
        if (look.strip !== shown.strip) page.style.backgroundColor = look.strip
        shown = look
      }
      setLoose(t >= SCENE.peak && t < SCENE.wipe)
      setEaten(t >= SCENE.wipe)
      if (t >= T.sketch) filmOver.current()
      const halves = [[firstRef.current, T.logic, T.reveal[0]], [secondRef.current, T.bugs, T.reveal[1]]] as const
      halves.forEach(([el, from, time], i) => {
        const p = Math.min(1, Math.max(0, (t - from) / time))
        if (!el || p === seen[i]) return
        seen[i] = p
        el.style.setProperty('--shown', String(1 - (1 - p) ** 2))
      })
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      if (tag) tag.dataset.look = 'paper'
      root?.style.removeProperty('--jolt')
      page.style.backgroundColor = ''
    }
  }, [phase])

  const nameWidth = Math.min(document.documentElement.offsetWidth * 0.82, 860)
  const nameHeight = nameWidth / WORDMARK_RATIO
  const nameTop = window.innerHeight * 0.44 - nameHeight / 2
  // Out of sight while the page is drafted, it goes to its place in the menu and comes back with the menu
  const home = phase !== 'name' && logo

  return (
    <motion.div
      ref={rootRef}
      data-theme="light"
      data-intro={opening ? 'open' : 'paper'}
      className="fixed inset-0 z-[90] overflow-hidden text-ink"
      exit={{ opacity: 0, transition: { duration: 0.3, ease: 'easeInOut' } }}
    >
      {/* The sheet of paper. It clears while the pencil is still finishing, and the page is already there. */}
      <motion.div aria-hidden="true" className="grain absolute inset-0 bg-paper" animate={{ opacity: opening ? 0 : 1 }} transition={{ duration: 0.9, ease: 'easeInOut' }} />
      {phase === 'name' && <canvas ref={sceneRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />}
      <p className="sr-only" role="status">
        {profile.name}. {profile.tagline}
      </p>
      <button type="button" onClick={onDone} className="sr-only z-10 rounded-[10px] bg-ink px-4 py-2 text-paper focus:not-sr-only focus:absolute focus:left-4 focus:top-4">
        Skip intro
      </button>

      <motion.svg
        aria-hidden="true"
        data-wordmark
        viewBox={WORDMARK_VIEWBOX}
        className="absolute left-1/2 top-[44%] origin-top-left overflow-visible"
        style={{ width: nameWidth, marginLeft: -nameWidth / 2, marginTop: -nameWidth / WORDMARK_RATIO / 2 }}
        animate={
          home
            ? {
                opacity: opening ? 1 : 0,
                x: logo.left - (document.documentElement.offsetWidth - nameWidth) / 2,
                y: logo.top - nameTop,
                scale: logo.width / nameWidth,
              }
            : { x: 0, y: 0, scale: 1, opacity: eaten ? 0 : 1 }
        }
        transition={{ duration: 0, delay: 0.4, opacity: { duration: opening ? 0.7 : 0 } }}
      >
        {LETTERS.map((l, i) => {
          const delay = 0.15 + i * 0.2
          const filled = i > 1
          return (
            <g key={l.id} transform={`translate(${l.x} 0)`}>
              {/* The big glitch knocks the H off its hinge */}
              <g className={`intro-letter ${i === 3 && loose && phase === 'name' ? 'is-loose' : ''}`}>
              <defs>
                <clipPath id={`rise-${i}`}>
                  <motion.path
                    d="M-60 -60H1100V780H-60Z"
                    initial={{ y: 860 }}
                    animate={{ y: 0 }}
                    transition={{ delay: delay + 0.5, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  />
                </clipPath>
              </defs>
              {/* Colour rises into the letter once its outline is on the paper */}
              <g clipPath={`url(#rise-${i})`}>
                {filled && <path d={l.d} fill="none" stroke="rgb(23 24 28 / 0.2)" strokeWidth="52" strokeLinejoin="round" />}
                <path d={l.d} fill={filled ? '#c92a1c' : '#fff'} stroke="#fff" strokeWidth={filled ? 40 : 0} strokeLinejoin="round" paintOrder="stroke" />
              </g>
              <motion.path
                d={l.d}
                fill="none"
                stroke="#c92a1c"
                strokeWidth={filled ? 10 : 34}
                strokeLinejoin="round"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: filled ? [0, 1, 1, 0] : 1 }}
                transition={{
                  pathLength: { delay, duration: 0.8, ease: [0.6, 0, 0.25, 1] },
                  opacity: filled ? { delay, duration: 1.15, times: [0, 0.02, 0.85, 1] } : { delay, duration: 0.01 },
                }}
              />
              </g>
            </g>
          )
        })}
      </motion.svg>

      <motion.p
        ref={tagRef}
        aria-hidden="true"
        className="intro-tagline absolute inset-x-0 px-6 text-center"
        style={{ top: nameTop + nameHeight + 26 }}
        animate={{ opacity: eaten ? 0 : 1 }}
        transition={{ duration: 0 }}
      >
        <span ref={firstRef} className="intro-half">Powered by logic,</span>
        <span ref={secondRef} className="intro-half intro-bugs">haunted by bugs.</span>
      </motion.p>

      {/* In front of the lettering: the bugs that eat it, and the clean paper that follows */}
      {phase === 'name' && <canvas ref={frontRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />}

      {plan && <Draft plan={plan} open={opening} written={written} nameRef={nameRef} />}
      {portrait && (
        <div className="absolute" style={portrait} aria-hidden="true">
          <canvas ref={discRef} className="absolute left-1/2 top-[2%] aspect-square w-[98%] -translate-x-1/2" />
          {/* The figure is solid paper before it is drawn, so lines and colour stay behind it */}
          <motion.div
            className="grain absolute inset-0 bg-paper"
            style={{ maskImage: `url("${profile.photo.large}")`, WebkitMaskImage: `url("${profile.photo.large}")`, maskSize: '100% 100%', WebkitMaskSize: '100% 100%' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2, delay: 0.32 }}
          />
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
          <motion.img
            src={profile.photo.large}
            alt=""
            className="absolute inset-0 h-full w-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: shaded ? 1 : 0 }}
            transition={{ duration: 0.42, ease: 'easeInOut' }}
          />
        </div>
      )}

      {/* The pencil only exists for the portrait */}
      {phase !== 'name' && (
        <motion.div aria-hidden="true" animate={phase === 'settle' ? { opacity: 0, x: 170, y: 110 } : { opacity: 1, x: 0, y: 0 }} transition={{ duration: 0.36, ease: [0.4, 0, 0.8, 0.6] }}>
          <div ref={shadowRef} className="absolute left-0 top-0 h-0 w-0 opacity-0 will-change-transform">
            <div className="intro-pencil intro-pencil-shadow" />
          </div>
          <div ref={pencilRef} className="absolute left-0 top-0 h-0 w-0 will-change-transform">
            <div ref={turnRef} className="intro-pencil">
              <PencilShape className="block h-full w-full" />
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}
