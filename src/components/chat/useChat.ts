import { useCallback, useEffect, useRef, useState } from 'react'
import { chatProvider, type ChatMessage } from '../../lib/chatEngine'

const GREETING: ChatMessage = { role: 'assistant', content: 'Hi! I’m PIXEL, Yash’s portfolio assistant. Ask me anything about his work, skills or books.' }

/** Conversation state for the assistant. Answers come from `chatProvider` (live AI, or offline facts). */
export function useChat() {
  const [busy, setBusy] = useState(false) // waiting for the first token
  const [streaming, setStreaming] = useState(false) // an answer is still arriving
  const [live, setLive] = useState<boolean | null>(null) // null until the first answer
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING])
  const typing = useRef(0)
  useEffect(() => () => window.clearInterval(typing.current), [])

  const setLastAssistant = (content: string) =>
    setMessages((m) => {
      const copy = m.slice()
      copy[copy.length - 1] = { role: 'assistant', content }
      return copy
    })

  const ask = useCallback(
    async (text: string) => {
      const q = text.trim()
      if (!q || busy || streaming) return
      const next: ChatMessage[] = [...messages, { role: 'user', content: q }]
      setMessages(next)
      setBusy(true)
      setStreaming(true)

      // Live answers stream in token by token: the first chunk replaces the typing dots
      let started = false
      const reply = await chatProvider.reply(next, (soFar) => {
        if (!started) {
          started = true
          setBusy(false)
          setMessages((m) => [...m, { role: 'assistant', content: soFar }])
        } else {
          setLastAssistant(soFar)
        }
      })
      if (reply.live !== null) setLive(reply.live)
      setBusy(false)

      if (started) {
        setLastAssistant(reply.text)
        setStreaming(false)
        return
      }
      // Offline answers are typed out word by word
      setMessages((m) => [...m, { role: 'assistant', content: '' }])
      const words = reply.text.split(/(\s+)/)
      let i = 0
      typing.current = window.setInterval(() => {
        i += 2
        setLastAssistant(words.slice(0, i).join(''))
        if (i >= words.length) {
          window.clearInterval(typing.current)
          setStreaming(false)
        }
      }, 30)
    },
    [busy, streaming, messages],
  )

  return { messages, ask, busy, streaming, live }
}
