import { plainBio, books, education, experience, profile, projects, skillGroups } from '../data'
import { askYash } from './chatPrompt'

/**
 * PIXEL's answer engine.
 *
 * 1. Live: POST /api/chat (server/chat.ts → Groq), streamed token by token.
 *    The API key stays on the server; the system prompt lives in chatPrompt.ts.
 * 2. Offline fallback: if the endpoint is missing, not configured, rate-limited
 *    or unreachable, a keyword matcher answers from data.ts.
 */

export type ChatMessage = { role: 'user' | 'assistant'; content: string }
/** `live` is null when the answer says nothing about whether the live AI is available. */
export type ChatReply = { text: string; live: boolean | null }
export interface ChatProvider {
  /** `onText` receives the full text so far while a live answer streams in. */
  reply(messages: ChatMessage[], onText?: (textSoFar: string) => void): Promise<ChatReply>
}

const project = (id: string) => projects.find((p) => p.id === id)!
const details = (id: string) => {
  const p = project(id)
  return `${p.name} (${p.tagline}). ${p.summary}\n${p.highlights.map((h) => `• ${h.title}: ${h.text}`).join('\n')}${p.repo ? `\nRepo: ${p.repo}` : ''}`
}

/** "Where has Yash used X?", as the map behind the chat asks it. */
const usage = (question: string) => {
  const name = /where has yash used (.+?)\?*$/i.exec(question.trim())?.[1].toLowerCase()
  const group = skillGroups.find((g) => g.skills.some((s) => s.name.toLowerCase() === name))
  const skill = group?.skills.find((s) => s.name.toLowerCase() === name)
  if (!group || !skill) return null
  if (!skill.usedIn) return `${skill.name} is part of his toolkit (${group.title}). It isn't tied to one of the projects on this site.`
  const places = skill.usedIn.replace(/^(This|Every)/, (w) => w.toLowerCase()).replace(/, ([^,]+)$/, (all, last) => (last.startsWith('which') ? all : ` and ${last}`))
  return `Yash used ${skill.name} in ${places}. Ask about any of them for the details.`.replace(/(every push|project here)\. Ask.*$/, '$1.')
}

/**
 * Requests for keys, passwords and the like get one fixed answer and never reach the model.
 * "Key skills" and "key projects" are ordinary questions, so a bare "key" counts only at the end.
 */
const SECRET =
  /\b(api|secret|private|access|groq|gemini|openai|google|licen[cs]e|ssh|auth)[\s_-]*keys?\b|\bkeys?(\s+(please|pls|do|de|dedo|batao|bata|chahiye))*[\s?.!]*$|\bpass(word|code|phrase)s?\b|\bcredentials?\b|\bclient secret\b|\b(access|auth|bearer|github|api)[\s_-]*tokens?\b|\.env\b|\benv(ironment)? var|\blog[\s-]?in (details|info|id)\b/i
export const asksForSecret = (question: string) => SECRET.test(question)

type Intent = { test: RegExp; answer: () => string }

const intents: Intent[] = [
  {
    test: /^\W*(hi|hello|hey|yo|namaste)( there| pixel)?\W*$/i,
    answer: () => `Hello! I’m PIXEL. I can tell you about ${profile.firstName}'s projects, internship, skills, books or how to contact him.`,
  },
  {
    test: /who are you|your name|what are you|are you (a|an|real|human|yash)\b/i,
    answer: () => `I’m PIXEL, the assistant on ${profile.firstName}'s portfolio. Ask me about his projects, skills, books or how to reach him.`,
  },
  { test: /prepmind|jee|tutor|exam/i, answer: () => details('prepmind') },
  { test: /code\s?reveal|codebase|architecture/i, answer: () => details('codereveal') },
  { test: /^(?!.*projects).*(portfolio|website|this site)/i, answer: () => details('portfolio') },
  { test: /face|recogni[sz]|opencv|vision/i, answer: () => details('face-recognition') },
  { test: /spam|naive|expense/i, answer: () => details('spam-detector') },
  { test: /\botp\b|servlet/i, answer: () => details('otp-verification') },
  {
    test: /who (is|are)|about (yash|him|you)|introduce/i,
    answer: () => `${plainBio.join('\n\n')}\n\nAsk me about his projects, skills or how to reach him.`,
  },
  {
    test: /linked\s?in|gmail|e-?mail|phone|mobile|\bnumber\b|\bcontact|social|github(?!.*project)/i,
    answer: () => `You can reach ${profile.firstName} here:\n• Email: ${profile.email}\n• Phone: ${profile.phone}\n• LinkedIn: ${profile.linkedin}\n• GitHub: ${profile.github}`,
  },
  {
    test: /project|built|build|work on/i,
    answer: () =>
      `His projects:\n${projects.map((p) => `• ${p.name} — ${p.tagline}`).join('\n')}\nAsk about any of them for details.`,
  },
  {
    test: /intern|experience|job|tridevum|work(ed)?\b/i,
    answer: () => {
      const e = experience[0]
      return `${e.role} at ${e.company} (${e.period}, ${e.location}):\n${e.bullets.map((b) => `• ${b.text}`).join('\n')}`
    },
  },
  {
    test: /rag|retriev|vector|langgraph|langchain|llm|genai|ai\b/i,
    answer: () =>
      'RAG is his specialty: ChromaDB + semantic chunking at Tridevum, and a LangGraph tutor with query rewriting, pgvector retrieval and grounding checks over 129 PDFs in PrepMind AI.',
  },
  {
    test: /skill|stack|tech|language|python|java|fastapi|sql|docker/i,
    answer: () => skillGroups.map((g) => `• ${g.title}: ${g.skills.map((s) => s.name).join(', ')}`).join('\n'),
  },
  {
    test: /book|author|write|wrote|amazon|volume/i,
    answer: () =>
      `He co-authored “${books[0].title}” (Vol. 1) with Kripa Shankar Sharma — available on Amazon: ${books[0].link}. Vol. 2, on ML lifecycles, FastAPI serving, RAG and agents, is in progress.`,
  },
  {
    test: /educat|college|degree|cgpa|gpa|study|student|university/i,
    answer: () => `${education[0].degree} at ${education[0].school} — ${education[0].detail}.`,
  },
  {
    test: /hire|reach|call|available|resume|cv/i,
    answer: () =>
      `He's open to opportunities! Email ${profile.email}, call ${profile.phone}, or download the resume from the contact section (${profile.resume}).`,
  },
  {
    test: /where|location|based|live/i,
    answer: () => `${profile.firstName} is based in ${profile.location}.`,
  },
]

/** Offline provider: keyword intents over data.ts, with a short artificial delay. */
export const localProvider: ChatProvider = {
  async reply(messages) {
    const last = messages[messages.length - 1]?.content ?? ''
    await new Promise((r) => setTimeout(r, 450 + Math.random() * 400))
    const hit = intents.find((i) => i.test.test(last))
    const text =
      (asksForSecret(last) ? askYash : null) ??
      usage(last) ??
      hit?.answer() ??
      `I'm in offline mode right now, so I may not know that one. Try asking about projects, RAG, skills, the internship or books — or email ${profile.email}.`
    return { text, live: false }
  },
}

/**
 * Live provider: streams from the serverless chat function.
 * Any failure before the first token falls back to the local provider.
 * After a failure we stay offline for the rest of the visit to avoid repeated slow errors.
 */
export function httpProvider(endpoint: string): ChatProvider {
  let offline = false
  return {
    async reply(messages, onText) {
      if (asksForSecret(messages[messages.length - 1]?.content ?? '')) return { ...(await localProvider.reply(messages)), live: null }
      if (offline) return localProvider.reply(messages)
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages }),
        })
        const type = res.headers.get('content-type') ?? ''
        if (!res.ok || !res.body || !type.startsWith('text/plain')) {
          // 503 = no API key configured; 404 = no function deployed (e.g. static hosting)
          if (res.status === 503 || res.status === 404 || res.status === 405) offline = true
          throw new Error(String(res.status))
        }
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let text = ''
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          text += decoder.decode(value, { stream: true })
          onText?.(text)
        }
        text += decoder.decode()
        if (!text.trim()) throw new Error('empty reply')
        return { text, live: true }
      } catch {
        return localProvider.reply(messages)
      }
    },
  }
}

const endpoint = (import.meta.env.VITE_CHAT_ENDPOINT as string | undefined) || `${import.meta.env.BASE_URL}api/chat`
/** Static hosts (GitHub Pages) have no server, so builds there set VITE_CHAT_OFFLINE=true. */
const offlineOnly = import.meta.env.VITE_CHAT_OFFLINE === 'true'
export const chatProvider: ChatProvider = offlineOnly ? localProvider : httpProvider(endpoint)
