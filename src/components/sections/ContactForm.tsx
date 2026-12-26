import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { profile } from '../../data'

type Status = 'idle' | 'sending' | 'sent' | 'error'
type Errors = Partial<Record<'name' | 'email' | 'message', string>>

const ENDPOINT = import.meta.env.VITE_FORMSPREE_ENDPOINT as string | undefined

function Success({ onReset, viaMail }: { onReset: () => void; viaMail: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex min-h-[430px] flex-col items-start justify-center" role="status">
      <svg width="92" height="70" viewBox="0 0 92 70" aria-hidden="true">
        <motion.path d="M6 38C14 44 24 54 31 64 44 36 62 16 86 5" fill="none" stroke="var(--red)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: 0.15 }} />
      </svg>
      <h3 className="title mt-6 text-3xl">{viaMail ? 'Your draft is ready' : 'Message sent'}</h3>
      <p className="mt-3 max-w-[36ch] text-ink-2">{viaMail ? 'Your email app should have opened with the message filled in. Press send there to finish.' : 'Thanks for reaching out. I’ll reply within a day or two.'}</p>
      <button type="button" onClick={onReset} className="link mt-7 font-semibold">Write another message</button>
    </motion.div>
  )
}

/** Same behaviour as before the redesign: posts to the configured endpoint, or opens an email draft. */
export function ContactForm() {
  const [status, setStatus] = useState<Status>('idle')
  const [errors, setErrors] = useState<Errors>({})

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const name = String(data.get('name') ?? '').trim()
    const email = String(data.get('email') ?? '').trim()
    const message = String(data.get('message') ?? '').trim()
    const next: Errors = {}
    if (!name) next.name = 'Please tell me your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'That email doesn’t look right.'
    if (message.length < 10) next.message = 'A little more detail, please (10+ characters).'
    setErrors(next)
    if (Object.keys(next).length) return

    if (!ENDPOINT) {
      // No form backend configured: open a prefilled email draft instead
      const subject = encodeURIComponent(`Portfolio enquiry from ${name}`)
      const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`)
      window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`
      setStatus('sent')
      form.reset()
      return
    }
    setStatus('sending')
    try {
      const res = await fetch(ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
      if (!res.ok) throw new Error(String(res.status))
      setStatus('sent')
      form.reset()
    } catch {
      setStatus('error')
    }
  }

  const error = (id: keyof Errors) => errors[id] && <p id={`${id}-err`} className="mt-1.5 text-[14px] text-red">{errors[id]}</p>
  return (
    <AnimatePresence mode="wait" initial={false}>
      {status === 'sent' ? (
        <Success key="sent" onReset={() => setStatus('idle')} viaMail={!ENDPOINT} />
      ) : (
        <motion.form key="form" onSubmit={submit} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
          <h3 className="title mb-6 text-2xl">Send a message</h3>
          {([
            { id: 'name', label: 'Your name', type: 'text', auto: 'name' },
            { id: 'email', label: 'Email address', type: 'email', auto: 'email' },
          ] as const).map((f) => (
            <div key={f.id}>
              <div className="field">
                <input id={f.id} name={f.id} type={f.type} autoComplete={f.auto} placeholder=" " required aria-invalid={Boolean(errors[f.id])} aria-describedby={errors[f.id] ? `${f.id}-err` : undefined} />
                <label htmlFor={f.id}>{f.label}</label>
              </div>
              {error(f.id)}
            </div>
          ))}
          <div>
            <div className="field">
              <textarea id="message" name="message" rows={5} placeholder=" " required aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? 'message-err' : undefined} />
              <label htmlFor="message">Your message</label>
            </div>
            {error('message')}
          </div>
          {/* Honeypot for spam filtering */}
          <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          {status === 'error' && <p role="alert" className="text-[15px] text-red">Couldn’t send right now. Please email me directly at {profile.email}.</p>}
          <button type="submit" disabled={status === 'sending'} className="btn btn-solid w-full disabled:opacity-60 sm:w-auto">{status === 'sending' ? 'Sending' : 'Send message'}</button>
        </motion.form>
      )}
    </AnimatePresence>
  )
}
