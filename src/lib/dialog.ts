import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * The behaviour every overlay owes a reader: Escape closes it, Tab stays
 * inside it, the page behind it does not scroll, and focus goes back to
 * whatever opened it.
 *
 * The scrim is a button with `tabindex="-1"`, so it is never in the tab order;
 * the trap only has to look at real controls.
 */
export function useDialog(
  open: boolean,
  onClose: () => void,
  ref: RefObject<HTMLElement>,
): void {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return
    const node = ref.current
    if (!node) return

    const previous = document.activeElement as HTMLElement | null
    const body = document.body
    const previousOverflow = body.style.overflow
    const previousPadding = body.style.paddingRight
    const gap = window.innerWidth - document.documentElement.clientWidth
    body.style.overflow = 'hidden'
    if (gap > 0) body.style.paddingRight = `${gap}px`

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.tabIndex !== -1 && el.offsetParent !== null,
      )
      if (!items.length) {
        event.preventDefault()
        node.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement as HTMLElement | null
      const outside = !active || !node.contains(active)
      if (!event.shiftKey && (outside || active === last)) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && (outside || active === first)) {
        event.preventDefault()
        last.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      body.style.overflow = previousOverflow
      body.style.paddingRight = previousPadding
      previous?.focus?.()
    }
  }, [open, ref])
}
