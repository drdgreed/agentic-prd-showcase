// B81: choose a person from the approver list on the Decision. Choosing fills Name, Role and On the instruction of
// together, so they cannot disagree. What the box shows is worked out from the three fields, not kept apart: when they
// match a person on the list it shows them, and once any is typed over it shows none. Typing stays possible.
import { useId } from 'react'
import type { Approver } from '../../../shared/bridge'
import { approverStatus } from '../../../shared/approvers'

export const NONE_CHOSEN = 'Choose a person, or type below'

export function ApproverChoice({ list, name, role, instructor, onChoose, className = '' }: {
  list: readonly Approver[]; name: string; role: string; instructor: string; onChoose: (a: Approver) => void; className?: string
}) {
  const id = useId()
  const at = list.findIndex((e) => approverStatus([e], `${name.trim()}, ${role.trim()}`, instructor).on_list === 'listed')
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-ui font-bold text-ink">Choose from the approved list</label>
      <select
        id={id} data-bubble-control="decision.approver" value={at < 0 ? '' : String(at)} onChange={(e) => { const a = list[Number(e.target.value)]; if (e.target.value !== '' && a) onChoose(a) }}
        className="mt-2 block min-h-11 w-full rounded-control border border-rule-strong bg-white px-3 py-2 text-ui text-ink"
      >
        <option value="">{NONE_CHOSEN}</option>
        {list.map((e, i) => <option key={`${e.name}|${e.role}|${e.board_id}`} value={i}>{e.name}, {e.role} ({e.board_id})</option>)}
      </select>
    </div>
  )
}
