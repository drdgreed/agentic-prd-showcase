// The Decision screen's rules: the Registrar's three outcomes (never reordered,
// never coloured, no default), the checks before a preview, the preview shown as
// ruled rows, and the Registrar's refusals in plain English (design record §10).
import type { BridgeError, GateInstruction, Outcome, StaleCause, StaleChange } from '../../../shared/bridge'

export const OUTCOMES: readonly { value: Outcome; label: string; means: string }[] = [
  { value: 'approved', label: 'Approved', means: 'The full draft can start.' },
  { value: 'approved with conditions', label: 'Approved with conditions', means: 'The full draft can start; the conditions are shown with it on Draft and Files.' },
  { value: 'returned', label: 'Returned', means: 'Returns the draft with the reason, so the answers can be revised with the requester.' }
]

export const unlocksDraft = (o?: Outcome): boolean => o === 'approved' || o === 'approved with conditions'

// What changed, as the sidecar's refusal says it (stops.CHANGED, D48); a reply from before it says either.
const CHANGED: Record<StaleChange, string> = { answer: 'An answer changed', source: 'A document was added or taken out',
  both: 'An answer changed and a document was added or taken out' }

/** Why a decision no longer unlocks the draft (D45), at the Draft stop (`draft`) or at the Decision stop before the
 *  form: an answer, a document or both changed after it (`change`, D48), or, with neither, the Assembler now words the
 *  intake record differently from the one it was recorded on. */
export function staleWords(cause: StaleCause | undefined, at: 'draft' | 'decision', change?: StaleChange): string {
  // D50: a go-ahead recorded before PRD Builder checked for missing information before a decision (sidecar check_added).
  if (cause === 'check_added')
    return at === 'draft'
      ? 'This decision was recorded before PRD Builder checked for missing information before a decision, so it does not unlock the full draft now. Check for missing information on the Brief, settle its follow-up questions, then record the decision again.'
      : 'The last decision was recorded before PRD Builder checked for missing information before a decision. The check has run on the Brief and its follow-up questions are settled: record the decision again.'
  if (cause === 'intake_wording')
    return at === 'draft'
      ? 'The Assembler’s intake record has been worded differently since the decision was recorded, though no answer changed, so the decision no longer covers the intake record as it is now. Record the decision again on the new intake record.'
      : 'The Assembler’s intake record has been worded differently since the last decision was recorded, though no answer changed. Record the decision again on the intake record as it is now.'
  const what = (change && CHANGED[change]) || 'An answer or a document changed'
  return at === 'draft'
    ? `${what} after the decision was recorded, so the decision no longer covers what the draft would be made from. Record a new decision.`
    : `${what} after the last decision was recorded, so it no longer covers the brief as it stands. Record a new decision on the brief as it is now.`
}

// What the draft was made from, by what changed after the decision.
const EARLIER: Record<StaleChange, string> = { answer: 'the earlier answers', source: 'the earlier documents', both: 'the earlier answers and documents' }

/** A draft under way or ended while the decision no longer covers the session (review of D60): the draft keeps its
 *  progress, Stop and files, and this line says what it was made from. `running`: still drafting. */
export function staleRunWords(state: string, cause: StaleCause | undefined, change: StaleChange | undefined, running: boolean): string {
  const from = state !== 'stale' ? 'the earlier decision' : cause === 'intake_wording' ? 'the intake record as it was worded then'
    : (change && EARLIER[change]) || 'the earlier answers and documents'
  const lead = state !== 'stale' ? 'The decision no longer unlocks the full draft'
    : cause === 'intake_wording' ? 'The Assembler’s intake record has been worded differently since the decision was recorded'
    : `${(change && CHANGED[change]) || 'An answer or a document changed'} after the decision was recorded`
  return running
    ? `${lead}: this draft was started on ${from}, and goes on as it began. To draft from the session as it is now, record a new decision once it has ended.`
    : `${lead}: this draft was made from ${from}. To draft from the session as it is now, record a new decision.`
}

export interface DecisionForm {
  name: string
  role: string
  instructor: string
  outcome?: Outcome
  note: string
  /** B82: where the Board member's approval is, and the day they gave it (both may stay blank). */
  boardRef?: string
  boardDate?: string
}

export type FormErrors = Partial<Record<keyof DecisionForm, string>>

export function checkForm(f: DecisionForm): FormErrors {
  const e: FormErrors = {}
  if (!f.name.trim()) e.name = 'Type the name of the person who decided.'
  if (!f.role.trim()) e.role = 'Type their role, for example Business Owner.'
  if (!f.instructor.trim()) e.instructor = 'Type the identifier of the Board member who gave the instruction.'
  if (!f.outcome) e.outcome = 'Choose the outcome the approver gave.'
  if (f.outcome === 'approved with conditions' && !f.note.trim()) e.note = 'Type the conditions, as the approver gave them.'
  if (f.outcome === 'returned' && !f.note.trim()) e.note = 'Type the reason it was returned, so the requester can revise.'
  // The Registrar refuses line breaks (A17); the single-line fields can't take one, but a paste is checked too.
  for (const k of ['name', 'role', 'instructor', 'note'] as const) if (!e[k] && /[\r\n]/.test(f[k])) e[k] = 'Put this on one line: the Registrar refuses line breaks.'
  return e
}

const PAYLOAD_LABELS: Record<string, string> = {
  gate: 'Gate',
  outcome: 'Outcome',
  conditions: 'Conditions',
  reason: 'Reason',
  date: 'Date',
  approver: 'Decided by',
  packet_sha256: 'Fingerprint of the intake record',
  request_sha256: 'Fingerprint of the documents and answers'
}

/** The instruction as ruled rows, values verbatim. Payload keys the app doesn't know are shown too. */
export function instructionRows(inst: GateInstruction): { label: string; value: string }[] {
  const payload = inst.payload as Record<string, unknown>
  const rows: { label: string; value: string }[] = []
  for (const key of ['gate', 'outcome', 'conditions', 'reason', 'approver', 'date']) {
    if (payload[key] !== undefined && payload[key] !== '') rows.push({ label: PAYLOAD_LABELS[key]!, value: String(payload[key]) })
  }
  rows.push({ label: 'Instructed by', value: inst.instructor_id })
  rows.push({ label: 'Their role', value: inst.instructor_role })
  rows.push({ label: 'Product', value: inst.product_id })
  rows.push({ label: 'Record type', value: inst.record_type })
  rows.push({ label: 'Instruction ID', value: inst.instruction_id })
  for (const key of ['packet_sha256', 'request_sha256']) if (payload[key]) rows.push({ label: PAYLOAD_LABELS[key]!, value: String(payload[key]) })
  for (const [key, value] of Object.entries(payload)) {
    if (!(key in PAYLOAD_LABELS) && value !== undefined) rows.push({ label: key.replace(/_/g, ' '), value: typeof value === 'string' ? value : JSON.stringify(value) })
  }
  return rows
}

/**
 * A Registrar refusal as the operator reads it. The app always sends the Board's
 * role, so the refusals it can meet are a reused instruction, a product name the
 * Registrar can't use, and a damaged store (§10); anything else is shown as given.
 */
export function refusalText(err: BridgeError, product: string): { text: string; openRecord: boolean } {
  const code = err.code ?? ''
  const message = err.message ?? ''
  if (code === 'decision_replayed' || /already (used|recorded)|replay/i.test(message))
    return { text: 'The Registrar didn’t record this: this decision was already recorded, and a record is never written twice. Open the session record to see its receipt.', openRecord: true }
  if (code === 'decision_bad_id' || /not a safe identifier|product id/i.test(message))
    return { text: `The Registrar didn’t record this: it can’t use “${product}” as a product name. Product names use letters, numbers, dots, dashes and underscores, up to 64 characters. Start a session with a shorter working name, then record the decision there.`, openRecord: false }
  if (code === 'registrar_store_unreadable' || code === 'registrar_store_error' || /unreadable|could not (read|write)/i.test(message))
    return { text: 'The Registrar didn’t record this: it can’t read its own store, so it can’t prove this decision is new. Nothing was written. Ask the AI Product Owner to check the Registrar store, then record the decision again.', openRecord: false }
  return { text: message || 'The Registrar didn’t record this. Nothing was written. Preview the record again, then record it.', openRecord: false }
}

/** B78 (David, 2026-11-16, Decision edit): who decided and on whose instruction are typed by whoever is at the keyboard,
 *  and PRD Builder cannot check them (the Registrar seals the record and checks its integrity, not identity). This is the
 *  app's own wording: the sealed record is not changed to carry it. */
export const NAMES_NOT_CHECKED = 'These names are not checked. Whoever is at this keyboard can type any name. The receipt and the Session record will say they were typed and not verified.'
export const NAMES_AS_TYPED = 'Names recorded as typed, not verified.'
export const NAMES_AS_TYPED_WHY = 'PRD Builder can’t check who decided or who gave the instruction. The Registrar keeps the record as it was typed.'
