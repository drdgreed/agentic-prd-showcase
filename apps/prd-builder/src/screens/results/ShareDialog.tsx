// "Copy to shared folder" asks first, and lists exactly what the sidecar says a copy would hold and leave out, with
// its warnings (exports.sharePreview; D14, D22): the intake record only if the operator switches it on (off by
// default), and that the rest of the set is drafted from the requester's words and may quote them.
import { useEffect, useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import type { Result } from '../../../shared/bridge'
import { useApp } from '../../app/context'
import { Band } from '../../components/Band'
import { Button } from '../../components/Button'
import { InfoBubble, WithBubble } from '../../components/InfoBubble'
import type { BubbleId } from '../../help/bubbles'
import { Dialog } from './Dialog'
import { plural } from './format'

interface Props {
  open: boolean
  folder: string
  includeIntake: boolean
  setIncludeIntake: (on: boolean) => void
  busy: boolean
  error?: string
  onCopy: () => void
  onClose: () => void
}

/** The D22 switch, the same wherever the intake record could leave this computer, with the bubble for where it is: its
 *  label holds two lines, so the bubble is after it, at its first line (B7). */
export function IntakeToggle({ checked, onChange, bubble, className = '' }: { checked: boolean; onChange: (on: boolean) => void; bubble: BubbleId; className?: string }) {
  return (
    <div data-bubble={bubble} className={`flex items-start gap-1 ${className}`}>
      <label className="flex cursor-pointer gap-3">
        <input type="checkbox" role="switch" data-bubble-control={bubble} checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-5 shrink-0 accent-anchor" />
        <span>
          <span className="block text-ui font-bold text-ink">Include the intake record</span>
          <span className="prose-measure block text-caption text-ink-quiet">It names the requester, quotes their answers word for word, and lists the follow-up questions with their answers and your reasons for dismissing any. It stays out unless you switch this on.</span>
        </span>
      </label>
      <InfoBubble id={bubble} className="-mt-2.5" />
    </div>
  )
}

export function ShareDialog({ open, folder, includeIntake, setIncludeIntake, busy, error, onCopy, onClose }: Props) {
  const { bridge, session } = useApp()
  const [list, setList] = useState<Result<'exports.sharePreview'>>()
  const [problem, setProblem] = useState<string>()

  useEffect(() => {
    if (!open || !session) return
    let live = true
    setProblem(undefined)
    bridge.invoke('exports.sharePreview', { id: session.id, include_intake: includeIntake }).then(
      (r) => live && setList(r),
      (e: { message?: string }) => live && (setList(undefined), setProblem(e?.message ?? 'PRD Builder couldn’t list what the copy would hold. Close this and try again.')))
    return () => { live = false }
  }, [bridge, session, open, includeIntake])

  return (
    <Dialog open={open} onClose={onClose} title="Copy to the shared folder">
      {problem && <Band kind="error" className="mt-4">{problem}</Band>}
      {!list && !problem && <p aria-busy className="mt-4 text-ink-quiet">Listing what the copy would hold…</p>}
      {list && (
        <>
          <p className="prose-measure mt-4 text-ui">
            This copies {plural(list.include.length, 'file')} to <span className="font-bold break-all">{folder}</span>. Anyone who can open that folder can read them.
          </p>
          {list.warnings.length > 0 && (
            <ul aria-label="Before you copy" className="mt-4 space-y-2">
              {list.warnings.map((w) => (
                <li key={w} className="flex gap-2 text-ui"><TriangleAlert aria-hidden size={18} className="mt-[3px] shrink-0 text-ink" /><span className="prose-measure">{w}</span></li>
              ))}
            </ul>
          )}
          <IntakeToggle className="mt-6" bubble="files.shareIntake" checked={includeIntake} onChange={setIncludeIntake} />
          <h3 className="mt-6 text-ui font-bold text-anchor">Included</h3>
          <ul className="mt-2 border-t border-rule text-ui sm:columns-2 sm:gap-8">
            {list.include.map((name) => <li key={name} className="break-inside-avoid border-b border-rule py-2">{name}</li>)}
          </ul>
          <h3 className="mt-6 text-ui font-bold text-anchor">Left out</h3>
          <ul className="mt-2 border-t border-rule text-ui">
            {list.exclude.map((name) => <li key={name} className="border-b border-rule py-2">{name}</li>)}
          </ul>
        </>
      )}
      {error && <Band kind="error" className="mt-6">{error}</Band>}
      <div className="mt-8 flex flex-wrap gap-3">
        <WithBubble id="files.copyNow"><Button kind="primary" disabled={busy || !list} onClick={onCopy}>{busy ? 'Copying to shared folder…' : 'Copy to shared folder'}</Button></WithBubble>
        <WithBubble id="files.cancel"><Button disabled={busy} onClick={onClose}>Cancel</Button></WithBubble>
      </div>
    </Dialog>
  )
}
