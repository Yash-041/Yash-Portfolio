import { useId } from 'react'
import { LETTERS } from '../brand/letters'

/** Sharpened end: the lacquer stops in scallops where the sharpener cut through the facets. */
const END = (wood: string, lead: string) => (
  <>
    <path d="M15.400 30H28.600L43 93Q36 75 31.500 91 22 69 12.500 91 8 75 1 93Z" fill={wood} />
    <path d="M17.500 38 9 80M20.500 36 18 74M25 40 28 72M27.500 38 37 82" stroke="#8a5a34" strokeOpacity=".28" strokeWidth=".8" fill="none" />
    <path d="M22 0Q23.200 1 23.800 4L28.600 30Q25 33.500 22 31.500 19 33.500 15.400 30L20.200 4Q20.800 1 22 0Z" fill={lead} />
  </>
)

/**
 * An artist's double-ended pencil: graphite at one end, red lead at the other, charcoal lacquer with the name stamped in it.
 * The graphite point is at the middle of the top edge, the red one at the middle of the bottom edge.
 */
export function PencilShape({ className = '' }: { className?: string }) {
  const id = useId()
  const url = (name: string) => `url(#${id}${name})`
  const across = (name: string, stops: [number, string][]) => (
    <linearGradient id={id + name} x1="0" x2="1" y1="0" y2="0">
      {stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
    </linearGradient>
  )
  return (
    <svg viewBox="0 0 44 640" className={className} aria-hidden="true">
      <defs>
        {/* Light comes from the upper left: one bright facet, one plain, one in shade */}
        {across('barrel', [[0, '#3b3a3c'], [0.09, '#5d5b5e'], [0.27, '#4b494c'], [0.275, '#38373a'], [0.4, '#454346'], [0.72, '#2b2a2c'], [0.725, '#1b1a1c'], [0.94, '#121113'], [1, '#262527']])}
        {across('dip', [[0, '#c22a32'], [0.09, '#ee6a68'], [0.27, '#dc4147'], [0.275, '#c9272f'], [0.4, '#d8363d'], [0.72, '#a91e27'], [0.725, '#7d1620'], [0.94, '#5f1019'], [1, '#8a1b25']])}
        {across('band', [[0, '#cfc8bb'], [0.12, '#ffffff'], [0.45, '#e9e3d6'], [0.73, '#aaa396'], [1, '#8d8679']])}
        {across('wood', [[0, '#d9ab78'], [0.22, '#f3d3a6'], [0.5, '#e2b583'], [0.78, '#b98351'], [1, '#93623a']])}
        {across('red', [[0, '#c8322b'], [0.3, '#f0776a'], [0.5, '#c92a1c'], [1, '#7f150d']])}
        {across('lead', [[0, '#55565c'], [0.3, '#8b8d95'], [0.5, '#3c3d42'], [1, '#17171a']])}
      </defs>
      <path d="M1 92Q8 74 12.5 90 22 68 31.500 90 36 74 43 92V445H1Z" fill={url('barrel')} />
      {END(url('wood'), url('lead'))}
      <g transform="matrix(1 0 0 -1 0 640)">
        <path d="M1 92Q8 74 12.5 90 22 68 31.500 90 36 74 43 92V196H1Z" fill={url('dip')} />
        {END(url('wood'), url('red'))}
      </g>
      <path d="M1 440H43V447H1Z" fill={url('band')} />
      {/* Long soft highlight along the lacquer */}
      <path d="M6.500 104V536" stroke="#fff" strokeOpacity=".22" strokeWidth="1.600" strokeLinecap="round" />
      <g transform="translate(28.500 356) rotate(90) scale(.019)" fill="#efe8da" fillOpacity=".86">
        {LETTERS.map((l) => <path key={l.id} d={l.d} transform={`translate(${l.x} 0)`} />)}
      </g>
    </svg>
  )
}
