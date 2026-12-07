// B82 (David Reed, 2026-11-18): what the receipt and the Session record say about the Board member's approval, which is
// given outside PRD Builder. Not confirmed is loud, as the names-not-checked warning is, and never blocked the decision.
// Confirmed is said calmly and never as proof: PRD Builder cannot check who approved, only keep where the approval is.
import { CircleCheck } from 'lucide-react'
import type { BoardApproval } from '../../../shared/bridge'
import { Band } from '../../components/Band'
import { onDay } from './ApproverMark'

export const NOT_CONFIRMED = 'Board approval not confirmed'
export const CANNOT_CHECK = 'PRD Builder cannot check who approved.'
export const PRACTICE_NO_APPROVAL = 'Practice run: no approval needed.'

export function BoardMark({ board, practice, className = '' }: { board: BoardApproval | undefined; practice: boolean; className?: string }) {
  if (practice) return <p className={`prose-measure text-ui text-ink-quiet ${className}`}>{PRACTICE_NO_APPROVAL}</p>
  if (!board) return null  // a decision recorded before B82: no claim is made about it
  if (board.confirmed)
    return (
      <p className={`prose-measure flex gap-2 text-ui text-ink ${className}`}>
        <CircleCheck aria-hidden size={18} className="mt-[3px] shrink-0 text-success" />
        <span className="min-w-0 wrap-anywhere">Board approval confirmed: {board.ref} ({onDay(board.date)}). {CANNOT_CHECK}</span>
      </p>
    )
  return (
    <Band kind="unchecked" label={NOT_CONFIRMED} className={className}>
      <p><b>{NOT_CONFIRMED}.</b> {board.problem ?? 'No reference to the Board member’s approval was given when this was recorded.'} {CANNOT_CHECK}</p>
    </Band>
  )
}
