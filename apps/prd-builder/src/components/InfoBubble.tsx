// An information bubble (B7): a small "i" button beside a control. Pressed, it opens a panel with three short parts:
// what the control does, the options, and what happens when you choose it. It is a toggletip: the panel is a live
// region, so a screen reader reads it as it opens. Escape, Close, a click outside it, or the button again closes it;
// Escape and Close put focus back on the button, while a click elsewhere leaves focus where you clicked (review G-08).
// Focus moving on to another control, or a side panel opening, closes it too (review F-04). While a side panel is open above it, Escape is the panel's. The words are in src/help/bubbles.ts, one
// entry per control. The button is named "More information" and described as "About <the control>": the control's own
// name is never part of the button's, so a search for the control by its name finds the control alone.
//
// WithBubble puts one control and its bubble side by side and marks the pair (data-bubble, data-bubble-wrap). A bubble
// for a region (a row of Set up, a question, the route) marks the region (data-bubble), and each control in it names
// that bubble (data-bubble-control), so tests/bubbles.test.tsx can check that every control on a finished screen is
// explained, and a control added to a region later is not counted as covered by its neighbours (review G-02). The panel has a 4px Indigo rail and a Grey 75% edge,
// and no shadow (D3); it sits in the window, 16px from its edges, below the button or above it when there is no room.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Info, X } from 'lucide-react'
import { BUBBLES, type Bubble, type BubbleId } from '../help/bubbles'

/** Sent when a side panel opens (SidePanel): every open bubble closes, so none is left behind the panel. */
export const CLOSE_BUBBLES = 'prdb:close-bubbles'

const GUTTER = 16
const GAP = 8
const WIDTH = 384

export const PARTS = [
  { key: 'does', label: 'What it does' },
  { key: 'options', label: 'Your options' },
  { key: 'then', label: 'What happens when you choose it' }
] as const

/** A part's heading: the bubble's own (a question's "How to answer"), else the usual one. */
export const partLabel = (b: Bubble, key: (typeof PARTS)[number]['key']): string => b.labels?.[key] ?? PARTS.find((p) => p.key === key)!.label

export function InfoBubble({ id, className = '' }: { id: BubbleId; className?: string }) {
  const bubble: Bubble = BUBBLES[id]
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState<{ top: number; left: number; width: number }>()
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const titleId = useId()
  const aboutId = useId()

  const place = useCallback(() => {
    const b = button.current?.getBoundingClientRect()
    const p = panel.current
    if (!b || !p) return
    const width = Math.min(WIDTH, window.innerWidth - 2 * GUTTER)
    // The panel's height depends on its width, so the width is set before the height is measured.
    p.style.width = `${width}px`
    const height = p.offsetHeight
    const left = Math.max(GUTTER, Math.min(b.left, window.innerWidth - GUTTER - width))
    const below = b.bottom + GAP
    const above = b.top - GAP - height
    // Below the button if it fits, else above it; in a window too short for either, as low as it fits (it scrolls).
    const top = below + height <= window.innerHeight - GUTTER ? below : above >= GUTTER ? above : Math.max(GUTTER, window.innerHeight - GUTTER - height)
    setAt({ top, left, width })
  }, [])

  const close = useCallback((refocus: boolean) => {
    setOpen(false)
    if (refocus) button.current?.focus()
  }, [])

  useLayoutEffect(() => { if (open) place() }, [open, place])
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // A side panel open above the bubble takes its own Escape (review F-04).
      if ([...document.querySelectorAll('dialog[open]')].some((d) => !d.contains(button.current))) return
      e.preventDefault()
      e.stopPropagation()
      close(true)
    }
    const shut = () => close(false)
    const down = (e: PointerEvent) => {
      const t = e.target as Node
      if (!panel.current?.contains(t) && !button.current?.contains(t)) close(false)
    }
    document.addEventListener('keydown', key, true)
    document.addEventListener('pointerdown', down)
    document.addEventListener(CLOSE_BUBBLES, shut)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      document.removeEventListener('keydown', key, true)
      document.removeEventListener('pointerdown', down)
      document.removeEventListener(CLOSE_BUBBLES, shut)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, place, close])

  return (
    <span
      className={'inline-flex ' + className}
      data-info-bubble={id}
      // Focus moving on, out of the button and the panel, closes it, so it never covers the next control (review F-04).
      onBlur={(e) => { if (open && !e.currentTarget.contains(e.relatedTarget as Node | null)) close(false) }}
    >
      <button
        ref={button}
        type="button"
        data-bubble-exempt
        aria-label="More information"
        aria-describedby={aboutId}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? close(false) : setOpen(true))}
        className={'grid size-11 shrink-0 place-items-center rounded-full text-anchor hover:bg-surface-info ' + (open ? 'bg-surface-info' : '')}
      >
        <Info aria-hidden size={20} strokeWidth={2.25} />
      </button>
      {/* The button's description only: hidden, so a screen reader reading the page does not read it as text (review S-05). */}
      <span id={aboutId} hidden>About {bubble.title}</span>
      <div
        id={panelId}
        ref={panel}
        role="status"
        // Focusable, not in the tab order, so a click on its words keeps focus inside it and does not close it.
        tabIndex={open ? -1 : undefined}
        aria-labelledby={open ? titleId : undefined}
        style={open && at ? { top: at.top, left: at.left, width: at.width } : undefined}
        className={open ? 'fixed z-50 max-h-[calc(100dvh-2rem)] overflow-y-auto border border-rule-strong border-t-4 border-t-anchor bg-white px-5 pt-3 pb-4 text-left text-ink' : ''}
      >
        {open && (
          <>
            <div className="flex items-start justify-between gap-3">
              <p id={titleId} className="pt-2 text-ui font-bold text-anchor">{bubble.title}</p>
              <button type="button" data-bubble-exempt onClick={() => close(true)}
                className="-mr-2 grid size-11 shrink-0 place-items-center text-anchor hover:bg-surface-info" aria-label="Close">
                <X aria-hidden size={18} />
              </button>
            </div>
            <dl className="mt-1">
              {PARTS.map((p) => (
                <div key={p.key} className="border-t border-rule py-2 first:border-t-0">
                  <dt className="text-caption font-bold text-ink-quiet">{partLabel(bubble, p.key)}</dt>
                  <dd className="text-caption text-ink">{bubble[p.key]}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
    </span>
  )
}

/** A control and its bubble, side by side, marked for the coverage test. */
export function WithBubble({ id, children, className = '' }: { id: BubbleId; children: ReactNode; className?: string }) {
  return (
    <span data-bubble={id} data-bubble-wrap className={'inline-flex items-center gap-1 ' + className}>
      {children}
      <InfoBubble id={id} />
    </span>
  )
}
