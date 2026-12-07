// "Save", offering only the formats this file can be saved as (FileEntry.formats): a menu where there is a choice
// (Word, PDF, Markdown), a plain Save where there is one (a .json, a .csv, a folder as a .zip). A disclosure, not a
// menu role: Tab moves through the choices, Escape closes, and the choice closes it.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Download } from 'lucide-react'
import type { ExportFormat } from '../../../shared/bridge'
import { Button } from '../../components/Button'
import { InfoBubble } from '../../components/InfoBubble'
import type { BubbleId } from '../../help/bubbles'

export type SaveFormat = ExportFormat

// Word first: the readers of these files mostly open them in Word.
const LABELS: [ExportFormat, string][] = [
  ['docx', 'Word document (.docx)'], ['pdf', 'PDF (.pdf)'], ['md', 'Markdown (.md)'],
  ['json', 'JSON (.json)'], ['csv', 'CSV spreadsheet (.csv)'], ['zip', 'Zip file (.zip)']
]

interface Props {
  /** What Save may offer, from the sidecar. */
  formats: readonly ExportFormat[]
  kind?: 'primary' | 'tertiary'
  label?: string
  /** Names the file for screen readers when several Save buttons share a screen. */
  what?: string
  onSave: (format: SaveFormat) => void
  busy?: boolean
  /** Its own bubble, after it (B7). */
  bubble?: BubbleId
  /** Or the bubble of the list it is in, which Save and its choices name instead (B7). */
  region?: BubbleId
  /** Extra classes for the trigger, e.g. to left-align a label that wraps. */
  className?: string
}

export function SaveMenu({ formats, kind = 'tertiary', label = 'Save', what, onSave, busy = false, bubble, region, className }: Props) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const wrap = useRef<HTMLDivElement>(null)
  // Button doesn't take a ref, so the trigger is found as the wrapper's first button.
  const refocus = () => wrap.current?.querySelector('button')?.focus()
  const offered = LABELS.filter(([f]) => formats.includes(f))

  useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', away)
    return () => document.removeEventListener('mousedown', away)
  }, [open])

  const choose = (f: SaveFormat) => { setOpen(false); onSave(f); refocus() }
  const aria = what ? `${label} ${what}` : undefined
  const names = bubble ?? region
  // With a bubble of its own, Save and its choices are one region beside it (B7): a menu is more than one control.
  const own = (save: ReactNode) => (bubble ? <div data-bubble={bubble} className="flex items-center gap-1">{save}<InfoBubble id={bubble} /></div> : save)

  if (offered.length <= 1) {
    const only = offered[0]?.[0]
    return own(
      <Button data-bubble-control={names} kind={kind} className={className} aria-label={aria && only ? `${aria} as a .${only}` : aria} disabled={busy || !only} onClick={() => only && onSave(only)}>
        <Download aria-hidden size={18} />{label}
      </Button>
    )
  }

  return own(
    <div ref={wrap} className="relative" onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); refocus() } }}>
      <Button data-bubble-control={names} kind={kind} className={className} aria-label={aria} aria-expanded={open} aria-controls={menuId} disabled={busy} onClick={() => setOpen((o) => !o)}>
        <Download aria-hidden size={18} />{label}
      </Button>
      <ul id={menuId} hidden={!open} className="absolute right-0 top-full z-20 mt-1 w-64 max-w-[calc(100vw-2rem)] rounded-menu border border-rule-strong bg-white py-1">
        {offered.map(([f, text]) => (
          <li key={f}>
            <button type="button" data-bubble-control={names} onClick={() => choose(f)} className="block min-h-11 w-full px-4 text-left text-ui text-ink hover:bg-surface-info">{text}</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
