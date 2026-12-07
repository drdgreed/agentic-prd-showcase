// B81 (David Reed, 2026-11-17): the approver list and how a decider is matched against it. One rule, used by the Decision
// form, the browser mock and the tests; service/settings.py (approver_status) is the sidecar's copy, which decides what the
// receipt says. tests/approver-list.test.tsx and service/tests/test_settings.py hold the same cases.
import type { Approver, OnList } from './bridge'

/** The most people on the list, and the longest a name, role or identifier may be (as the sidecar: service/settings.py). */
export const MAX_APPROVERS = 25
export const MAX_APPROVER_FIELD = 120

/** A name as matched: trimmed and case-folded (upper then lower, so ß matches SS as Python's casefold does). */
const fold = (name: string): string => name.trim().normalize('NFC').toUpperCase().toLowerCase()

/** Two entries are the same person: the name by its folded text, the role and the identifier exactly (trimmed). */
export const sameApprover = (a: Approver, b: Approver): boolean =>
  fold(a.name) === fold(b.name) && a.role.trim() === b.role.trim() && a.board_id.trim() === b.board_id.trim()

export interface ListStatus { on_list: OnList; list_set_up?: string }

/** Whether who decided is on the list. `approver` is "Name, Role" as the form sends it (a comma in the name is allowed:
 *  every ", " is tried as the split), `instructor` the Board identifier. */
export function approverStatus(list: readonly Approver[], approver: string | undefined, instructor: string): ListStatus {
  if (list.length === 0) return { on_list: 'no_list' }
  const text = (approver ?? '').trim()
  const who = instructor.trim()
  const splits: [string, string][] = []
  for (let i = 0; i < text.length; i += 1) if (text.startsWith(', ', i)) splits.push([text.slice(0, i), text.slice(i + 2).trim()])
  const hit = list.find((e) => e.board_id === who && splits.some(([n, r]) => fold(n) === fold(e.name) && r === e.role))
  return hit ? { on_list: 'listed', list_set_up: hit.set_up ?? '' } : { on_list: 'unlisted' }
}

/** Today as YYYY-MM-DD on this computer's clock, as the sidecar's date.today(): the day an entry is set up. */
export function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
