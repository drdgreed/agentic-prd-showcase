// B81: the browser mock's approver list, kept as the sidecar keeps it (service/settings.py: _approvers). Every entry whole,
// on one line and within the length limits, none twice, at most MAX_APPROVERS; each dated the day it was added or last
// changed, the date coming from here and never from the caller.
import type { Approver } from '../../shared/bridge'
import { MAX_APPROVER_FIELD, MAX_APPROVERS, sameApprover, today } from '../../shared/approvers'

const refuse = (message: string) => ({ code: 'bad_setting', message: `${message} Nothing was saved.` })

export function keepApprovers(before: readonly Approver[], value: unknown): Approver[] {
  if (!Array.isArray(value)) throw refuse('The approvers must be a list of people, each with a name, a role and a Board identifier.')
  if (value.length > MAX_APPROVERS) throw refuse(`The approver list holds up to ${MAX_APPROVERS} people. Remove one before adding another.`)
  const out: Approver[] = []
  value.forEach((e: Partial<Approver> | null, i) => {
    const entry = {} as Approver
    for (const [field, what] of [['name', 'approver’s name'], ['role', 'approver’s role'], ['board_id', 'approver’s Board identifier']] as const) {
      const v = typeof e?.[field] === 'string' ? e[field]!.trim() : ''
      if (!v) throw refuse(`Approver ${i + 1}: Please give the ${what}.`)
      if (/[\u0000-\u001f]/.test(v)) throw refuse(`Approver ${i + 1}: The ${what} must be on one line.`)
      if (v.length > MAX_APPROVER_FIELD) throw refuse(`Approver ${i + 1}: The ${what} is too long; keep it under ${MAX_APPROVER_FIELD} characters.`)
      entry[field] = v
    }
    if (out.some((o) => sameApprover(o, entry))) throw refuse(`${entry.name} is on the list twice, with the same role and Board identifier.`)
    out.push({ ...entry, set_up: before.find((b) => sameApprover(b, entry))?.set_up ?? today() })
  })
  return out
}
