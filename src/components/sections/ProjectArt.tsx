import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { Project } from '../../data'

const Sheet = ({ children, label }: { children: ReactNode; label: string }) => (
  <svg viewBox="0 0 640 400" className="block h-full w-full bg-[#1b2f86]" role="img" aria-label={label} preserveAspectRatio="xMidYMid slice">
    <defs>
      <pattern id="bp" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M20 0H0V20" fill="none" stroke="#fff" strokeOpacity=".09" />
      </pattern>
    </defs>
    <rect width="640" height="400" fill="url(#bp)" />
    {children}
  </svg>
)
const text = { fill: '#fff', fontSize: 17, fontWeight: 600 } as const

/** A request traced through a codebase: what CODEREVEAL shows, drawn as a blueprint. */
function Codebase({ active }: { active: boolean }) {
  const col = (x: number, title: string, nodes: string[]) => (
    <g key={title}>
      <text x={x} y={62} {...text} fillOpacity=".7">{title}</text>
      {nodes.map((n, i) => (
        <g key={n}>
          <rect x={x} y={86 + i * 86} width="152" height="54" rx="7" fill="#1b2f86" stroke="#fff" strokeWidth="1.6" />
          <text x={x + 14} y={119 + i * 86} {...text}>{n}</text>
        </g>
      ))}
    </g>
  )
  return (
    <Sheet label="Illustration: a request traced from frontend to backend to data">
      <path d="M192 113H244M192 199H218V113H244M192 285H244M396 113H448M396 199H448M396 285H422V199H448" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="1.6" />
      {col(40, 'Frontend', ['Page', 'Component', 'Client'])}
      {col(244, 'Backend', ['Route', 'Service', 'Parser'])}
      {col(448, 'Data', ['Model', 'PostgreSQL', 'pgvector'])}
      <motion.path
        d="M192 285H244M396 285H422V199H448"
        fill="none"
        stroke="#ff8a78"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: active ? 1 : 0 }}
        transition={{ duration: 1.3, delay: active ? 0.5 : 0, ease: [0.5, 0, 0.2, 1] }}
      />
    </Sheet>
  )
}

function Face({ active }: { active: boolean }) {
  const marks = [[268, 172], [298, 168], [342, 168], [372, 172], [320, 214], [306, 224], [334, 224], [290, 262], [320, 270], [350, 262], [320, 254], [246, 206], [394, 206], [262, 268], [378, 268], [320, 318]]
  return (
    <Sheet label="Illustration: a detected face with landmark points and a bounding box">
      <g fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
        <path d="M244 180C240 112 274 82 320 82S400 112 396 180C394 250 366 318 320 318S246 250 244 180Z" />
        <path d="M262 158Q282 146 302 156M338 156Q358 146 378 158M320 178V208Q320 218 306 222M290 262Q320 278 350 262" />
        <path d="M196 384C206 338 250 330 282 316M444 384C434 338 390 330 358 316" />
      </g>
      {marks.map(([x, y], i) => (
        <motion.circle key={i} cx={x} cy={y} r="5" fill="#ff8a78" initial={{ opacity: 0 }} animate={{ opacity: active ? 1 : 0 }} transition={{ delay: active ? 0.4 + i * 0.05 : 0 }} />
      ))}
      <path d="M206 98V62H242M398 62H434V98M434 302V338H398M242 338H206V302" fill="none" stroke="#ff8a78" strokeWidth="5" />
    </Sheet>
  )
}

/** The two sample rows come from the project's own README. */
function Spam({ active }: { active: boolean }) {
  const rows = [
    { m: 'Hey are we still meeting at 5 today', spam: false },
    { m: 'WIN a FREE iPhone Click now', spam: true },
    { m: 'Please submit your assignment', spam: false },
    { m: 'you have won 1 crore rupees', spam: true },
  ]
  return (
    <Sheet label="Illustration: four sample messages labelled ham or spam">
      {rows.map((r, i) => (
        <g key={r.m} transform={`translate(56 ${52 + i * 78})`}>
          <rect width="410" height="56" rx="7" fill="none" stroke="#fff" strokeOpacity={r.spam ? 0.4 : 0.9} strokeWidth="1.6" />
          <text x="18" y="34" {...text} fillOpacity={r.spam ? 0.6 : 1}>{r.m}</text>
          <motion.g initial={{ opacity: 0, x: -12 }} animate={{ opacity: active ? 1 : 0, x: active ? 0 : -12 }} transition={{ delay: active ? 0.4 + i * 0.14 : 0 }}>
            <text x="434" y="36" {...text} fontSize="22" fill={r.spam ? '#ff8a78' : '#fff'}>{r.spam ? 'spam' : 'ham'}</text>
          </motion.g>
          {r.spam && <motion.path d="M10 30C120 22 280 36 400 26" fill="none" stroke="#ff8a78" strokeWidth="4" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: active ? 1 : 0 }} transition={{ delay: active ? 0.55 + i * 0.14 : 0, duration: 0.4 }} />}
        </g>
      ))}
    </Sheet>
  )
}

function Otp({ active }: { active: boolean }) {
  return (
    <Sheet label="Illustration: a six-digit code filling its boxes">
      <path d="M262 70H378V146H262ZM262 72L320 116 378 72M320 164V204" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      {[...'482615'].map((n, i) => (
        <g key={i}>
          <rect x={74 + i * 84} y="226" width="70" height="88" rx="7" fill="none" stroke={i === 5 ? '#ff8a78' : '#fff'} strokeWidth={i === 5 ? 4 : 1.8} />
          <motion.text x={109 + i * 84} y="286" textAnchor="middle" fill="#fff" fontSize="44" fontWeight="650" initial={{ opacity: 0 }} animate={{ opacity: active ? 1 : 0 }} transition={{ delay: active ? 0.45 + i * 0.13 : 0, duration: 0.15 }}>{n}</motion.text>
        </g>
      ))}
    </Sheet>
  )
}

/** Real screenshot when there is one, otherwise a drawn illustration of what the project does. */
export function ProjectArt({ project, active = true }: { project: Project; active?: boolean }) {
  const shot = project.shots?.[0]
  if (shot) return <img src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} loading="lazy" decoding="async" draggable={false} className="h-full w-full bg-[#eff3f9] object-cover object-[50%_62%]" />
  if (project.id === 'codereveal') return <Codebase active={active} />
  if (project.id === 'face-recognition') return <Face active={active} />
  if (project.id === 'spam-detector') return <Spam active={active} />
  return <Otp active={active} />
}
