// B82: the browser mock's copy of the Board approval (service/decision.py request, board_status): the request to send the
// Board member, its fingerprint, and what the record keeps about where the approval is. A practice run has none.
import { boardCheck, boardRefRefusal, localDay } from '../../shared/board'
import type { BoardApproval, BoardRequest, GateInstruction, Session } from '../../shared/bridge'

type Fingerprint = (text: string) => string

const sorted = (v: unknown): unknown => Array.isArray(v) ? v.map(sorted)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted((v as Record<string, unknown>)[k])])) : v

/** The instruction as the Decision shows it, keys in order, so the same instruction always has the same fingerprint. */
export const instructionJson = (inst: GateInstruction): string => JSON.stringify(sorted(inst), null, 2)

const words = (outcome: string) => outcome.slice(0, 1).toUpperCase() + outcome.slice(1)

/** The request for a previewed decision in a real run; { practice: true } in a practice run. */
export function requestFor(s: Session, inst: GateInstruction, fingerprintOf: Fingerprint): BoardRequest {
  if (s.rehearsal) return { practice: true }
  const p = inst.payload
  const fp = fingerprintOf(instructionJson(inst))
  const lines = ['PRD Builder: decision request', '',
    'Please confirm that you approve exactly the decision below. PRD Builder cannot check who approves, so reply to the',
    'person who sent you this; they will record where your approval is kept.', '',
    `Product:  ${s.product}`, `Outcome:  ${words(p.outcome)}`,
    ...(p.conditions ? [`Conditions:  ${p.conditions}`] : []), ...(p.reason ? [`Reason:  ${p.reason}`] : []),
    p.approver ? `Decided by:  ${p.approver}` : 'Decided by:  (not named)',
    `On the instruction of:  ${inst.instructor_id}, ${inst.instructor_role}`, `Date:  ${p.date}`,
    `Decided on:  ${p.packet_sha256 ? 'the finished W0 packet' : 'a go-ahead to draft, on the documents and answers'}`, '',
    '--- The exact instruction the Registrar will be given ---', instructionJson(inst), '',
    'Fingerprint of the instruction above (SHA-256):', fp, '']
  const stem = s.product.replace(/[^A-Za-z0-9_.-]+/g, '_').replace(/^_+|_+$/g, '') || 'PRD'
  return { practice: false, fingerprint: fp, text: lines.join('\n'), name: `${stem}_Board_approval_request.txt` }
}

/** What the record keeps, from what the operator gave. Throws the sidecar's refusal for a reference too long or on two
 *  lines; undefined in a practice run. */
export function boardFor(s: Session, inst: GateInstruction, given: { ref?: string; date?: string } | undefined, fingerprintOf: Fingerprint,
  refuse: (code: string, message: string) => { code: string; message: string }): BoardApproval | undefined {
  if (s.rehearsal) return undefined
  const ref = given?.ref ?? '', date = given?.date ?? ''
  const refused = boardRefRefusal(ref)
  if (refused) throw refuse('bad_value', refused)
  const fingerprint = fingerprintOf(instructionJson(inst))
  const check = boardCheck(ref, date, localDay(s.created_at), localDay(new Date()))
  return check.confirmed
    ? { confirmed: true, ref: ref.trim(), date: check.day!, fingerprint }  // the day as YYYY-MM-DD, never the text as typed (B84)
    : { confirmed: false, ...(check.problem ? { problem: check.problem } : {}), fingerprint }
}
