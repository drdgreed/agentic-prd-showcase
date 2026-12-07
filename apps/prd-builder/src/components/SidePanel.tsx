// A side panel that opens from anywhere: "What is a PRD?" and Help (design record §10; B7). A modal <dialog>: the page
// behind is inert, Escape and Close shut it, focus moves in on open and back to whatever opened it on close. A 50%
// Charcoal scrim and a Grey 75% edge separate it from the page; there are no shadows. On a phone it becomes a
// full-height sheet.
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from './Button'
import { CLOSE_BUBBLES } from './InfoBubble'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  children: (titleId: string) => ReactNode
}

export function SidePanel({ open, onClose, title, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open) {
      document.dispatchEvent(new Event(CLOSE_BUBBLES))  // no bubble is left open behind the panel (review F-04)
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      if (typeof d.showModal === 'function') { if (!d.open) d.showModal() } else d.setAttribute('open', '')
      d.querySelector<HTMLButtonElement>('[data-close]')?.focus()
    } else if (d.hasAttribute('open')) {
      if (typeof d.close === 'function') d.close()
      else d.removeAttribute('open')
      opener.current?.focus()
    }
  }, [open])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onClose() } }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto border-0 bg-white p-0 text-ink backdrop:bg-scrim sm:w-[34rem] sm:border-l sm:border-rule-strong"
    >
      <div className="flex min-h-full flex-col">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-rule bg-white px-6 py-3">
          <h2 id={titleId} className="text-h2 font-bold text-anchor">{title}</h2>
          <Button data-close data-bubble-exempt kind="tertiary" onClick={onClose}><X aria-hidden size={18} />Close</Button>
        </div>
        <div className="px-6 pt-6 pb-12">{open ? children(titleId) : null}</div>
      </div>
    </dialog>
  )
}
