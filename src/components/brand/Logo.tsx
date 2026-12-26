import { LETTERS, WORDMARK_VIEWBOX } from './letters'

/** YΛSH wordmark: YΛ is outlined in red pencil, SH is filled in. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} className={className} role="img" aria-label="YΛSH">
      {LETTERS.map((l, i) => (
        <g key={l.id} transform={`translate(${l.x} 0)`}>
          {i < 2 ? (
            <path d={l.d} fill="#fff" stroke="#c92a1c" strokeWidth="44" strokeLinejoin="round" />
          ) : (
            <path d={l.d} fill="#c92a1c" stroke="var(--logo-edge)" strokeWidth="40" strokeLinejoin="round" paintOrder="stroke" />
          )}
        </g>
      ))}
    </svg>
  )
}
