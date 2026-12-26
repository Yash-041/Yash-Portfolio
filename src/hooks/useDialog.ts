import { useEffect, type RefObject } from 'react'
import { lockScroll } from '../lib/scroll'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea, [tabindex="0"]'

/** Modal behaviour: scroll lock, Escape, focus kept inside, and focus returned when it closes. */
export function useDialog(open: boolean, ref: RefObject<HTMLElement>, onClose: () => void, initialFocus?: RefObject<HTMLElement>) {
  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    lockScroll(true)
    ;(initialFocus?.current ?? ref.current?.querySelector<HTMLElement>(FOCUSABLE))?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose()
      if (e.key !== 'Tab' || !ref.current) return
      const f = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (!f.length) return
      const last = f[f.length - 1]
      const outside = !ref.current.contains(document.activeElement)
      if (e.shiftKey && (outside || document.activeElement === f[0])) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (outside || document.activeElement === last)) {
        e.preventDefault()
        f[0].focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      lockScroll(false)
      before?.focus({ preventScroll: true })
    }
  }, [open, ref, onClose, initialFocus])
}
