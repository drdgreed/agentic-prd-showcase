// What the checks said about one answer (design record §7): the Assembler's fixed
// refusal, then "The questions continue."; the Legal/DPO band; the neutral note for
// words that read like an instruction (B78: a loud warning, since it is a prompt-injection attempt). None is styled as an error.
import { FileText, Paperclip } from 'lucide-react'
import type { FileEntry } from '../../../shared/bridge'
import { Band } from '../../components/Band'
import { InstructionWarning } from '../../components/InstructionWarning'
import { Button } from '../../components/Button'
import { InfoBubble } from '../../components/InfoBubble'
import type { Note } from './flow'
import { ADD_LEAD, ADD_MEANS, CONTINUE, curly, LEGAL, MAX_ANSWER, NOT_SAVED } from './words'

export function Notes({ note }: { note?: Note }) {
  // The live region is always there, so a note that appears in it is announced.
  return (
    <div aria-live="polite">
      {note && (
        <div className="mt-6 space-y-3">
          {/* The Assembler's fixed words, in the screens' curly quotes (D60: "I can't judge that … your line's owner"). */}
          {note.refusal && <><Band kind="refusal">{curly(note.refusal)}</Band><p className="font-bold text-anchor">{CONTINUE}</p></>}
          {note.t6 && <Band kind="legal">{LEGAL}</Band>}
          {note.instruction && <InstructionWarning />}
        </div>
      )}
    </div>
  )
}

/** Words the sidecar would not save, and why, in its own words: an error that says how to fix it. */
export function Unsaved({ message, id }: { message?: string; id?: string }) {
  return (
    <div aria-live="polite" id={id} className="max-w-[66ch]">
      {message && <Band kind="error" className="mt-4"><p>{NOT_SAVED} {message}</p></Band>}
    </div>
  )
}

/** How long the answer is, against the sidecar's limit; shown once there is an answer. */
export function Counter({ text }: { text: string }) {
  const n = text.trim().length
  if (!n) return null
  const over = n > MAX_ANSWER
  return (
    <p className={'text-caption numerals ' + (over ? 'font-bold text-alert' : 'text-ink-quiet')}>
      {n.toLocaleString('en-GB')} of {MAX_ANSWER.toLocaleString('en-GB')} characters{over ? ', over the limit' : ''}
    </p>
  )
}

/** Question 10 answered yes (something is written down already): what adding the document does, said before it is done,
 *  then each document added, which can be taken out again before the draft. It was a bare "Add it now" link (D57). On
 *  the interview doors adding one changes how the session starts, to the document and the answers together (the
 *  sidecar's combined door, D15), so that is said first. `changesDoor`: the session starts from the answers alone.
 *  Its controls have their own bubble beside the button (review U-04), inside the question's. */
export function AddItNow({ sources, onAdd, onRemove, busy, added, changesDoor }: { sources: FileEntry[]; onAdd: () => void; onRemove?: (f: FileEntry) => void; busy: boolean; added?: string; changesDoor: boolean }) {
  return (
    <div data-bubble="tell.addAtQ10" className="mt-4 max-w-[66ch]">
      {sources.length === 0 && <p className="font-bold text-anchor">{ADD_LEAD}</p>}
      {changesDoor && <p id="add-document-means" className="mt-1 text-caption text-ink-quiet">{ADD_MEANS}</p>}
      <div className="mt-3 flex items-center gap-1">
        <Button data-bubble-control="tell.addAtQ10" kind="secondary" onClick={onAdd} disabled={busy} aria-describedby={changesDoor ? 'add-document-means' : undefined}>
          <Paperclip aria-hidden size={18} />{sources.length ? 'Add another document' : 'Add the document'}
        </Button>
        <InfoBubble id="tell.addAtQ10" />
      </div>
      {sources.length > 0 && (
        <ul aria-label="Documents added" className="mt-3 border-t border-rule">
          {sources.map((f) => (
            <li key={f.id} className="flex items-center gap-3 border-b border-rule py-1">
              <FileText aria-hidden size={18} className="shrink-0 text-anchor" />
              <span className="min-w-0 break-words text-ui">{f.name}</span>
              {onRemove && <Button data-bubble-control="tell.addAtQ10" kind="tertiary" className="ml-auto shrink-0" aria-label={`Remove ${f.name}`} disabled={busy} onClick={() => onRemove(f)}>Remove</Button>}
            </li>
          ))}
        </ul>
      )}
      <div aria-live="polite">{added && <p className="mt-2 text-caption text-ink-quiet">{added}</p>}</div>
    </div>
  )
}
