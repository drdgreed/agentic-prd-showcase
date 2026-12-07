// The Registrar's receipt (design record §7): record ID, time, the seal, and the
// tamper check from `verify`. Shown after recording and on the session record.
import { CircleCheck, CircleX, Lock, Stamp } from 'lucide-react'
import type { Receipt as ReceiptData } from '../../../shared/bridge'
import { Band } from '../../components/Band'
import { ApproverMark } from './ApproverMark'
import { BoardMark } from './BoardMark'
import { NAMES_AS_TYPED, NAMES_AS_TYPED_WHY, OUTCOMES } from './decision'
import { listed, when } from './format'
import { Rows } from './ui'

export function Receipt({ receipt, heading = 'h2', practice = false }: { receipt: ReceiptData; heading?: 'h2' | 'h3'; practice?: boolean }) {
  const H = heading
  const outcome = OUTCOMES.find((o) => o.value === receipt.outcome)?.label ?? receipt.outcome
  const rows = [
    { label: 'Outcome', value: outcome },
    // The Registrar keeps conditions with "approved with conditions" and a reason with "returned".
    ...(receipt.conditions ? [{ label: 'Conditions', value: `“${receipt.conditions}”` }] : []),
    ...(receipt.reason ? [{ label: 'Reason', value: `“${receipt.reason}”` }] : []),
    // As typed, not verified: PRD Builder can't check identities (Registrar sign-in is subtask T10); the band below says so.
    ...(receipt.decided_by ? [{ label: 'Decided by', value: receipt.decided_by }] : []),
    ...(receipt.instructed_by ? [{ label: 'On the instruction of', value: receipt.instructor_role ? `${receipt.instructed_by}, ${receipt.instructor_role}` : receipt.instructed_by }] : []),
    { label: 'Record ID', value: <span className="break-all">{receipt.record_id}</span> },
    { label: 'Recorded', value: <span className="numerals">{when(receipt.written_at)}</span> }
  ]
  return (
    <section aria-label="Receipt" className="border-t-4 border-anchor pt-5">
      <H className="flex items-center gap-3 text-h2 font-bold text-anchor">
        <Stamp aria-hidden size={26} className="shrink-0" />Decision recorded by the Registrar
      </H>
      <Rows rows={rows} className="mt-5" />
      {/* B78: the Registrar seals what was typed; the app says plainly that the names were not verified. */}
      {(receipt.decided_by || receipt.instructed_by) && (
        <Band kind="unchecked" label="Names recorded as typed" className="mt-5"><p><b>{NAMES_AS_TYPED}</b> {NAMES_AS_TYPED_WHY}</p></Band>
      )}
      {/* B81: whether who decided was on the approver list when this was recorded; never as proof of who they are. */}
      <ApproverMark on={receipt.on_list} since={receipt.list_set_up} at="receipt" className="mt-4" />
      {/* B82: whether the Board member's approval, given outside PRD Builder, was confirmed; never as proof of who approved. */}
      <BoardMark board={receipt.board} practice={practice} className="mt-4" />
      <ul className="mt-5 space-y-2 text-ui">
        <li className="flex items-center gap-2 font-bold text-anchor"><Lock aria-hidden size={20} />Sealed</li>
        {receipt.chain_ok ? (
          <li className="flex items-center gap-2"><CircleCheck aria-hidden size={20} className="text-success" />Tamper check: every record intact</li>
        ) : (
          <li className="flex gap-2 text-alert">
            <CircleX aria-hidden size={20} className="mt-0.5 shrink-0" />
            Tamper check: a record in the Registrar store has changed since it was written. Tell the AI Product Owner before recording anything else.
          </li>
        )}
      </ul>
      {receipt.status === 'CONFLICT' && (
        <Band kind="legal" className="mt-5">
          Recorded with a conflict: another Board member recorded a different outcome for this gate within the last day.
          {receipt.notify?.length ? ` The Registrar lists who should be told: ${listed(receipt.notify)}. PRD Builder tells no one, so tell them yourself.` : ''}
          {' '}The full draft stays locked until the Board settles it.
        </Band>
      )}
    </section>
  )
}
