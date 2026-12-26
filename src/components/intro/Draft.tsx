import type { RefObject } from 'react'
import { motion } from 'framer-motion'
import { profile } from '../../data'
import type { Glyph, Lettering } from './lettering'

export type Box = { left: number; top: number; width: number; height: number }
/** Where the finished page will put things, measured from the hero itself. */
export type Plan = { portrait: Box; name: Box; words: Box; lettering: Lettering; ink: string }

const INK = '#17181c'

export const boxOf = (selector: string): Box | null => {
  const r = document.querySelector(selector)?.getBoundingClientRect()
  return r && r.width ? { left: r.left, top: r.top, width: r.width, height: r.height } : null
}

export function measurePlan(): Plan | null {
  const portrait = boxOf('[data-portrait]')
  const name = boxOf('.hero-name')
  const word = document.querySelector('.hero-last')
  const ctx = document.createElement('canvas').getContext('2d')
  if (!portrait || !name || !word || !ctx) return null
  const css = getComputedStyle(word)
  const r = word.getBoundingClientRect()
  const size = parseFloat(css.fontSize)
  ctx.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
  const h = ctx.measureText('h')
  const baseline = r.top + r.height / 2 + (h.fontBoundingBoxAscent - h.fontBoundingBoxDescent) / 2
  // Each letter where the browser has set it, kerning and all
  const glyphs: Glyph[] = []
  for (const span of document.querySelectorAll('.hero-first, .hero-last')) {
    const node = span.firstChild
    if (!node?.textContent) continue
    ;[...node.textContent].forEach((char, i) => {
      const range = document.createRange()
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const box = range.getBoundingClientRect()
      glyphs.push({ char, left: box.left, width: box.width - (parseFloat(css.letterSpacing) || 0) })
    })
  }
  if (!glyphs.length) return null
  const ascender = baseline - h.actualBoundingBoxAscent
  const left = glyphs[0].left - size * 0.1
  const right = glyphs[glyphs.length - 1].left + glyphs[glyphs.length - 1].width + size * 0.1
  return {
    portrait,
    name,
    words: { left, top: ascender - size * 0.1, width: right - left, height: baseline - ascender + size * 0.2 },
    lettering: { glyphs, font: ctx.font, size, baseline, ascender, middle: baseline - ctx.measureText('x').actualBoundingBoxAscent, ink: INK },
    ink: getComputedStyle(document.documentElement).getPropertyValue('--ink'),
  }
}

/**
 * The sheet the page is drafted on: faint ruled lines on the real layout, and the name the pencil writes on them.
 * Once written, the drawn name hands over to real type in the same place, so it can follow the page's theme.
 */
export function Draft({ plan, open, written, nameRef }: { plan: Plan; open: boolean; written: boolean; nameRef: RefObject<HTMLCanvasElement> }) {
  const { portrait: p, name, lettering: l } = plan
  const W = document.documentElement.offsetWidth
  const H = window.innerHeight
  const cx = p.left + p.width / 2
  const ground = p.top + p.height + 1.5
  const r = p.width * 0.98 * (190 / 420) + 7
  const cy = p.top + p.height * 0.02 + p.width * 0.49
  const edge = W < 768 ? 10 : W * 0.035
  const guides: [string, number][] = [
    [`M0 ${ground}H${W}`, 0.5],
    [`M${cx} ${p.top - 46}V${Math.min(H, ground + 46)}`, 0.32],
    [`M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}`, 0.34],
    [`M${cx - r - 26} ${cy}H${cx + r + 26}`, 0.24],
    [`M${edge} ${l.baseline}H${W - edge}`, 0.36],
    [`M${edge} ${l.middle}H${W - edge}`, 0.2],
    [`M${edge} ${l.ascender}H${W - edge}`, 0.28],
    [`M${p.left} ${ground - 12}V${ground + 12}M${p.left + p.width} ${ground - 12}V${ground + 12}`, 0.5],
  ]
  const [first, last] = profile.name.split(' ')
  return (
    <div aria-hidden="true" className="absolute inset-0 isolate">
      <motion.svg className="absolute inset-0 h-full w-full" fill="none" stroke="#292929" initial={{ opacity: 0 }} animate={{ opacity: open ? 0 : 1 }} transition={{ duration: 0.7 }}>
        {guides.map(([d, strength]) => <path key={d} d={d} strokeOpacity={strength} />)}
      </motion.svg>
      <canvas ref={nameRef} className="absolute transition-opacity delay-150 duration-150" style={{ ...plan.words, opacity: written ? 0 : 1 }} />
      <div className="hero-stage !absolute" style={{ ...name, color: open ? plan.ink : INK, opacity: written ? 1 : 0, transition: 'color 0.8s ease, opacity 0.15s' }}>
        <div className="hero-name">
          <span className="hero-first">{first}</span>
          <span className="hero-last">{last}</span>
        </div>
      </div>
    </div>
  )
}
