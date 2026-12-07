// A modal confirm, on the browser's own <dialog>: focus stays inside, Escape
// closes it, and the page behind is inert. Square, a rule-strong edge with an
// Indigo top rule, over the 50% Charcoal scrim (design record §5). No shadow.
import { useEffect, useId, useRef, type ReactNode } from 'react'

/** The first control in tab order that is not a bubble's own button: where the browser put focus before the bubbles came
 *  (review Z-01). A disabled control is passed over, as the browser does. */
const firstControl = (d: HTMLElement) => [...d.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href], summary, [tabindex]:not([tabindex="-1"])')]
  .find((el) => !el.closest('[data-info-bubble]') && !(el as HTMLButtonElement).disabled)

interface Props {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

export function Dialog({ open, onClose, title, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      if (typeof d.showModal === 'function') d.showModal()
      else d.setAttribute('open', '')
      firstControl(d)?.focus()
    } else if (!open && d.open) d.close?.()
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100vw-2rem))] overflow-y-auto border border-t-4 border-rule-strong border-t-anchor bg-white p-0 text-ink backdrop:bg-scrim"
    >
      {open && (
        <div className="px-5 pt-5 pb-6 sm:px-8 sm:pt-6 sm:pb-8">
          <h2 id={titleId} className="text-h2 font-bold text-anchor">{title}</h2>
          {children}
        </div>
      )}
    </dialog>
  )
}
