import { experience, projects, skillGroups } from '../../data'

/** What the map behind the chat is made of: the work, the tools, and which tool went into which work (`usedIn` in data.ts). */
export type Node = { id: string; kind: 'work' | 'skill'; ask: string; /** How it is recognised in a question or an answer */ test: RegExp; /** Section of the page that shows it */ section: string; x: number; y: number; z: number }
export type Link = { a: number; b: number } // indexes in NODES; -1 is the centre

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
/** Names that are said differently from how they are written in data.ts. */
const SPOKEN: Record<string, RegExp> = {
  'PrepMind AI': /prepmind/gi,
  CODEREVEAL: /code\s?reveal/gi,
  'This Portfolio': /this (portfolio|website|site)/gi,
  'Face Recognition': /face recognition/gi,
  'Spam Detector': /spam/gi,
  'OTP Verification': /\botp\b/gi,
  'RAG Pipelines': /\brag\b/gi,
  'OpenAI API': /openai/gi,
  'Gemini API': /gemini/gi,
  AsyncIO: /\basync(io)?\b/gi,
  'RESTful Microservices': /restful|microservice/gi,
  'Unit Testing': /unit test/gi,
  'CI/CD Basics': /ci\/cd/gi,
  'Git/GitHub': /\bgit(hub)?\b/gi,
  'Linux Administration': /linux/gi,
}
const spoken = (name: string) => SPOKEN[name] ?? new RegExp(`(?<![\\w-])${escape(name)}(?![\\w-])`, 'gi')

const employer = experience[0].company
const base: Omit<Node, 'x' | 'y' | 'z'>[] = [
  ...projects.map((p) => ({ id: p.name, kind: 'work' as const, ask: `Tell me about ${p.name.replace(/^This/, 'this').replace('this Portfolio', 'this portfolio')}`, test: spoken(p.name), section: 'projects' })),
  { id: employer, kind: 'work', ask: `What did Yash do at ${employer}?`, test: /tridevum|internship/gi, section: 'experience' },
  { id: 'His book', kind: 'work', ask: 'Tell me about his book', test: /\bbooks?\b|think in ai/gi, section: 'books' },
  { id: 'Contact', kind: 'work', ask: 'How can I contact him?', test: /\bcontact|\bhire\b|\bemail\b/gi, section: 'contact' },
  ...skillGroups.flatMap((g) => g.skills.map((s) => ({ id: s.name, kind: 'skill' as const, ask: `Where has Yash used ${s.name}?`, test: spoken(s.name), section: 'skills' }))),
]
const at = new Map(base.map((n, i) => [n.id, i]))

export const LINKS: Link[] = [
  ...base.flatMap((n, i) => (n.kind === 'work' ? [{ a: -1, b: i }] : [])),
  ...skillGroups.flatMap((g) =>
    g.skills.flatMap((s) => {
      const works = base.flatMap((n, i) => (n.kind === 'work' && s.usedIn?.includes(n.id) ? [i] : []))
      const b = at.get(s.name)!
      return works.length ? works.map((a) => ({ a, b })) : [{ a: -1, b }]
    }),
  ),
]

/** Work on an inner sphere, tools on an outer one, each tool drawn towards the work it belongs to. The same on every visit. */
export const NODES: Node[] = (() => {
  const spread = (i: number, n: number, r: number) => {
    const y = 1 - (2 * (i + 0.5)) / n
    const turn = i * 2.399963
    const flat = Math.sqrt(1 - y * y)
    return { x: Math.cos(turn) * flat * r, y: y * r, z: Math.sin(turn) * flat * r }
  }
  const work = base.filter((n) => n.kind === 'work').length
  const nodes: Node[] = base.map((n, i) => ({ ...n, ...(n.kind === 'work' ? spread(i, work, 0.6) : spread(i - work, base.length - work, 1)) }))
  for (let round = 0; round < 140; round++) {
    for (const [i, n] of nodes.entries()) {
      if (n.kind === 'work') continue
      let [fx, fy, fz] = [0, 0, 0]
      for (const l of LINKS) {
        if (l.b !== i || l.a < 0) continue
        const w = nodes[l.a]
        fx += w.x * 0.05
        fy += w.y * 0.05
        fz += w.z * 0.05
      }
      for (const [j, o] of nodes.entries()) {
        if (j === i || o.kind === 'work') continue
        const d = Math.max(0.04, (n.x - o.x) ** 2 + (n.y - o.y) ** 2 + (n.z - o.z) ** 2)
        fx += ((n.x - o.x) / d) * 0.012
        fy += ((n.y - o.y) / d) * 0.012
        fz += ((n.z - o.z) / d) * 0.012
      }
      const [x, y, z] = [n.x + fx, n.y + fy, n.z + fz]
      const r = Math.hypot(x, y, z)
      Object.assign(n, { x: x / r, y: y / r, z: z / r })
    }
  }
  return nodes
})()

/** Everything on the map that a text names, the latest mention last. */
export function mentioned(text: string): number[] {
  const clean = text.replace(/https?:\/\/\S+|\S+@\S+/g, ' ')
  return NODES.map((n, i) => ({ i, last: [...clean.matchAll(n.test)].pop()?.index ?? -1 }))
    .filter((m) => m.last >= 0)
    .sort((a, b) => a.last - b.last)
    .map((m) => m.i)
}

/** What to offer after an answer: neighbours on the map that haven't been asked about, then contact. */
export function followUps(about: number[], asked: string[]): string[] {
  const near = about.flatMap((i) => LINKS.flatMap((l) => (l.b === i && l.a >= 0 ? [l.a] : l.a === i ? [l.b] : [])))
  const pool = [...new Set(near)].filter((i) => !about.includes(i) || about.length > 4)
  // Work says more than a tool does, so it comes first
  pool.sort((a, b) => Number(NODES[a].kind === 'skill') - Number(NODES[b].kind === 'skill'))
  const rest = ['Show me his projects', 'What did Yash do at ' + employer + '?', 'How can I contact him?']
  return [...pool.slice(0, 2).map((i) => NODES[i].ask), ...rest].filter((q, i, all) => !asked.includes(q) && all.indexOf(q) === i).slice(0, 3)
}
