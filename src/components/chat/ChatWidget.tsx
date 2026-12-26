import { lazy, Suspense, useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowUp, X } from 'lucide-react'
import { useDialog } from '../../hooks/useDialog'
import { EASE } from '../ui/Reveal'
import { useChat } from './useChat'

// WebGL lines load only when the chat is first opened
const Threads = lazy(() => import('./Threads'))

const SUGGESTIONS = ['Tell me about Yash', 'Show me his projects', 'What is PrepMind AI?', 'What is CODEREVEAL?', 'How can I contact him?']
const ORIGIN = 'calc(100% - 52px) calc(100% - 52px)' // centre of the launcher

/** Turns bare URLs and email addresses in an answer into links. */
function linkify(text: string): ReactNode[] {
  const parts = text.split(/(https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[\w.]+)/g)
  return parts.map((part, i) => {
    if (i % 2 === 0) return part
    const url = part.replace(/[.,;:!?]+$/, '')
    const href = url.includes('@') && !url.startsWith('http') ? `mailto:${url}` : url
    return (
      <span key={i}>
        <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="text-blue underline underline-offset-2 [overflow-wrap:anywhere]">{url}</a>
        {part.slice(url.length)}
      </span>
    )
  })
}

/** Speech mark with the Λ from the logo inside. */
const Mark = ({ size = 30 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M5 4H27A2 2 0 0 1 29 6V22A2 2 0 0 1 27 24H14L7 30V24H5A2 2 0 0 1 3 22V6A2 2 0 0 1 5 4Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M10.5 19.5 16 8.5 21.5 19.5" stroke="#ff6a57" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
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
        aria-label="Ask about Yash"
        className="group fixed bottom-6 right-6 z-[60] grid h-14 w-14 place-items-center rounded-full bg-[#17181c] text-white shadow-[0_0_0_2px_rgb(255_255_255/0.85),0_10px_24px_-8px_rgb(0_0_0/0.5)] transition-transform duration-300 hover:scale-105 active:scale-95"
      >
        <Mark />
        <span className="pointer-events-none absolute right-[68px] hidden whitespace-nowrap rounded-[8px] bg-[#17181c] px-3 py-2 text-[14px] font-medium opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">Ask about Yash</span>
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
            <div data-scrim="chat" className="absolute inset-0 bg-[#0a0d18]/75 backdrop-blur-[14px]" onClick={close} aria-hidden="true" />
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <Suspense fallback={null}>
                <Threads color="#6d8bff" accentColor="#ff6a57" lineCount={70} thickness={0.7} amplitude={1.5} speed={0.45} brightness={1.2} paused={Boolean(reduce)} />
              </Suspense>
            </div>

            <div className="pointer-events-none absolute inset-0 grid place-items-end p-3 sm:place-items-center sm:p-6">
              <motion.div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label="Ask about Yash"
                className="pointer-events-auto flex h-[min(720px,calc(100svh-24px))] w-full max-w-[640px] flex-col overflow-hidden rounded-[20px] border border-white/15 bg-[#121829]/80 shadow-[0_40px_100px_-30px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.12)] backdrop-blur-xl"
                initial={{ opacity: 0, y: 36, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.55, delay: reduce ? 0 : 0.28, ease: EASE } }}
                exit={{ opacity: 0, y: 20, scale: 0.97, transition: { duration: 0.18 } }}
              >
                <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
                  <Mark size={28} />
                  <div className="flex-1">
                    <p className="title text-lg">Ask about Yash</p>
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
                          <button type="button" onClick={() => send(s)} className="min-h-11 rounded-[10px] border border-white/20 px-4 text-[15px] transition-colors hover:border-blue hover:text-blue">{s}</button>
                        </motion.li>
                      ))}
                    </ul>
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
