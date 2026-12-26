import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, ArrowUp, X } from 'lucide-react'
import { useDialog } from '../../hooks/useDialog'
import { scrollToTarget } from '../../lib/scroll'
import { EASE } from '../ui/Reveal'
import { followUps, mentioned, NODES } from './map'
import { useChat } from './useChat'

// Both load only when the chat is first opened
const KnowledgeMap = lazy(() => import('./KnowledgeMap'))
const Threads = lazy(() => import('./Threads'))

const SUGGESTIONS = ['Tell me about Yash', 'Show me his projects', 'What is PrepMind AI?', 'What is CODEREVEAL?', 'How can I contact him?']
const SECTION_NAME: Record<string, string> = { projects: 'See it in Projects', experience: 'See it in Journey', books: 'See the book', contact: 'Go to Contact', skills: 'See all skills' }
const chip = 'min-h-11 rounded-[10px] border border-white/20 px-4 text-left text-[15px] transition-colors hover:border-blue hover:text-blue'
const ORIGIN = 'calc(100% - 52px) calc(100% - 52px)' // centre of the launcher

/** Turns bare URLs, email addresses and phone numbers in an answer into links. */
function linkify(text: string): ReactNode[] {
  // The model sometimes writes non-breaking hyphens, which would break a link or number
  const parts = text.replace(/[\u2010\u2011]/g, '-').split(/(https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[\w.]+|\+\d[\d-]{8,}\d)/g)
  return parts.map((part, i) => {
    if (i % 2 === 0) return part
    const url = part.replace(/[.,;:!?]+$/, '')
    const href = url.startsWith('+') ? `tel:${url.replace(/-/g, '')}` : url.includes('@') && !url.startsWith('http') ? `mailto:${url}` : url
    return (
      <span key={i}>
        <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="text-blue underline underline-offset-2 [overflow-wrap:anywhere]">{url}</a>
        {part.slice(url.length)}
      </span>
    )
  })
}

/** Speech mark with the Λ from the logo inside. While it thinks, the Λ is written over and over. */
const Mark = ({ size = 30, thinking = false }: { size?: number; thinking?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M5 4H27A2 2 0 0 1 29 6V22A2 2 0 0 1 27 24H14L7 30V24H5A2 2 0 0 1 3 22V6A2 2 0 0 1 5 4Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
    <motion.path key={String(thinking)} d="M10.5 19.5 16 8.5 21.5 19.5" stroke="#ff6a57" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" initial={false} animate={thinking ? { pathLength: [0.05, 1, 1], opacity: [1, 1, 0] } : { pathLength: 1, opacity: 1 }} transition={thinking ? { duration: 0.9, times: [0, 0.7, 1], repeat: Infinity } : { duration: 0 }} />
  </svg>
)

export function ChatWidget() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const { messages, ask, busy, streaming, live } = useChat()
  const reduce = useReducedMotion()
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDialog(open, panelRef, close, inputRef)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: streaming ? 'auto' : 'smooth' })
  }, [messages, busy, streaming, open])


  // The map follows what is being typed, and otherwise the latest question and its answer
  const asked = messages.filter((m) => m.role === 'user').map((m) => m.content)
  const about = messages.length > 1 ? messages.slice(messages.map((m) => m.role).lastIndexOf('user')).map((m) => m.content).join('\n') : ''
  const topic = input.trim() ? input : about
  const focusKey = mentioned(topic).join()
  const focus = useMemo(() => (focusKey ? focusKey.split(',').map(Number) : []), [focusKey])
  const answered = messages.length > 1 && !busy && !streaming
  const named = answered ? mentioned(asked[asked.length - 1]) : []
  const subject = named.length ? named : focus
  const section = answered && subject.length ? NODES[subject[0]].section : null

  const visit = (id: string) => {
    close()
    window.setTimeout(() => scrollToTarget(id), 120) // once the page may scroll again
  }
  const pick = (question: string) => {
    if (!busy && !streaming) send(question)
  }
  const send = (text: string) => {
    void ask(text)
    setInput('')
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (input.trim() && !busy && !streaming) send(input)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Ask PIXEL about Yash"
        className="group fixed bottom-6 right-6 z-[60] grid h-14 w-14 place-items-center rounded-full bg-[#17181c] text-white shadow-[0_0_0_2px_rgb(255_255_255/0.85),0_10px_24px_-8px_rgb(0_0_0/0.5)] transition-transform duration-300 hover:scale-105 active:scale-95"
      >
        <Mark />
        <span className="pointer-events-none absolute right-[68px] hidden whitespace-nowrap rounded-[8px] bg-[#17181c] px-3 py-2 text-[14px] font-medium opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">Ask PIXEL</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            data-theme="stage"
            className="fixed inset-0 z-[85] text-ink"
            // The dark room opens out of the button and folds back into it
            initial={reduce ? { opacity: 0 } : { clipPath: `circle(28px at ${ORIGIN})` }}
            animate={reduce ? { opacity: 1 } : { clipPath: `circle(150% at ${ORIGIN})` }}
            exit={reduce ? { opacity: 0 } : { clipPath: `circle(0px at ${ORIGIN})`, transition: { duration: 0.5, ease: [0.5, 0, 0.2, 1] } }}
            transition={{ duration: 0.8, ease: [0.5, 0, 0.15, 1] }}
          >
            <div data-scrim="chat" className="absolute inset-0 bg-[radial-gradient(90%_110%_at_30%_50%,#131a33,#0a0d18_70%)]" onClick={close} aria-hidden="true" />
            <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden="true">
              <Suspense fallback={null}>
                <Threads color="#4c67d8" accentColor="#c9493a" lineCount={60} thickness={0.6} amplitude={1.7} speed={busy ? 1.6 : streaming ? 0.9 : 0.4} brightness={1} opacity={0.55} enableMouseInteraction parting={0.5} paused={Boolean(reduce)} />
              </Suspense>
            </div>
            {/* Beside the conversation on a wide screen, above it on a narrow one, and left out where there is no room */}
            <motion.div className="chat-map absolute" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: reduce ? 0 : 0.25 }} aria-hidden="true">
              <Suspense fallback={null}>
                <KnowledgeMap focus={focus} phase={busy ? 'asking' : streaming ? 'answering' : 'idle'} still={Boolean(reduce)} onPick={pick} onMiss={close} />
              </Suspense>
              <p className="hand pointer-events-none absolute bottom-7 left-8 hidden text-[19px] text-ink-2 lg:block">Everything I’ve worked with, and how it connects.<br />Tap a name to ask about it, drag to turn.</p>
            </motion.div>

            <div className="pointer-events-none absolute inset-0 chat-place grid p-3 sm:p-6">
              <motion.div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label="PIXEL, Yash’s portfolio assistant"
                className="pointer-events-auto chat-panel flex w-full max-w-[640px] flex-col overflow-hidden rounded-[20px] border border-white/15 bg-[#121829] shadow-[0_40px_100px_-30px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.12)]"
                initial={{ opacity: 0, y: 36, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.55, delay: reduce ? 0 : 0.28, ease: EASE } }}
                exit={{ opacity: 0, y: 20, scale: 0.97, transition: { duration: 0.18 } }}
              >
                <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
                  <Mark size={28} thinking={!reduce && (busy || streaming)} />
                  <div className="flex-1">
                    <p className="title text-lg">PIXEL</p>
                    <p className="text-[14px] text-mute">{live === null ? 'Answers from his resume and projects' : live ? 'Live AI answers' : 'Quick answers from his resume and projects'}</p>
                  </div>
                  <button type="button" onClick={close} className="icon-btn" aria-label="Close chat"><X size={21} strokeWidth={1.75} /></button>
                </div>

                <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-6" aria-live="polite" data-lenis-prevent>
                  {messages.map((m, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: EASE }}
                      className={`w-fit max-w-[88%] whitespace-pre-line rounded-[14px] px-4 py-3 text-[16px] leading-relaxed ${m.role === 'user' ? 'ml-auto rounded-br-[4px] bg-[#3158e8] text-white' : 'rounded-bl-[4px] bg-white/[0.08]'}`}
                    >
                      {linkify(m.content)}
                    </motion.div>
                  ))}
                  {busy && (
                    <div className="flex w-fit gap-1.5 rounded-[14px] rounded-bl-[4px] bg-white/[0.08] px-4 py-4" role="status" aria-label="Writing an answer">
                      {[0, 1, 2].map((d) => <span key={d} className="typing-dot h-2 w-2 rounded-full bg-blue" style={{ animationDelay: `${d * 0.14}s` }} />)}
                    </div>
                  )}
                  {messages.length === 1 && (
                    <ul className="flex flex-wrap gap-2 pt-2">
                      {SUGGESTIONS.map((s, i) => (
                        <motion.li key={s} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 + i * 0.05 }}>
                          <button type="button" onClick={() => send(s)} className={chip}>{s}</button>
                        </motion.li>
                      ))}
                    </ul>
                  )}
                  {answered && (
                    <motion.div key={messages.length} className="flex flex-wrap gap-2 pt-1" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}>
                      {section && <button type="button" onClick={() => visit(section)} className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-ink px-4 text-[15px] font-semibold text-paper transition-colors hover:bg-blue">{SECTION_NAME[section]} <ArrowRight size={16} strokeWidth={2} /></button>}
                      {followUps(subject, asked).map((q) => <button key={q} type="button" onClick={() => send(q)} className={chip}>{q}</button>)}
                    </motion.div>
                  )}
                </div>

                <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-white/10 p-3 sm:p-4">
                  <label htmlFor="chat-input" className="sr-only">Your question</label>
                  <input ref={inputRef} id="chat-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about projects or skills" autoComplete="off" className="h-12 min-w-0 flex-1 rounded-[10px] border border-white/15 bg-black/25 px-4 text-base outline-none transition-colors placeholder:text-mute focus:border-blue" />
                  <button type="submit" disabled={!input.trim() || busy || streaming} className="grid h-12 w-12 shrink-0 place-items-center rounded-[10px] bg-ink text-paper transition-[opacity,background-color] hover:bg-blue disabled:opacity-35" aria-label="Send"><ArrowUp size={21} strokeWidth={2} /></button>
                </form>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
