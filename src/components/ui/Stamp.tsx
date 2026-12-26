import { motion } from 'framer-motion'
import { EASE } from './Reveal'

/** Rubber stamp It rises into place once, slightly crooked; the row around it sets the stagger. */
export function Stamp({ id, ring, big, small, tilt }: { id: string; ring: string; big: string; small: string; tilt: number }) {
  return (
    <motion.svg
      viewBox="-110 -110 220 220"
      className="w-[min(41vw,168px)] text-red sm:w-[196px]"
      role="img"
      aria-label={`${big} ${small}. ${ring}`}
      variants={{
        hide: { opacity: 0, y: 26, scale: 0.95, rotate: tilt },
        show: { opacity: 0.94, y: 0, scale: 1, rotate: tilt, transition: { duration: 0.9, ease: EASE } },
      }}
      whileHover={{ rotate: 0, transition: { duration: 0.4, ease: EASE } }}
    >
      <defs><path id={id} d="M0 78A78 78 0 1 1 .1 78" /></defs>
      <g fill="none" stroke="currentColor"><circle r="104" strokeWidth="4" /><circle r="97" strokeWidth="1.5" /><circle r="66" strokeWidth="1.5" /></g>
      <g fill="currentColor" fontFamily="DM Sans" textAnchor="middle">
        <text fontSize="14.5" fontWeight="650" textAnchor="start"><textPath href={`#${id}`} textLength="482">{ring}</textPath></text>
        <text y="8" fontSize="33" fontWeight="800">{big}</text>
        <text y="31" fontSize="15" fontWeight="600">{small}</text>
      </g>
    </motion.svg>
  )
}
