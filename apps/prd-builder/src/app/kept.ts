// What someone typed and PRD Builder could not save yet, kept per session while the app is open (D47): an answer the
// sidecar's checks refused when Tell us was left, and a half-filled decision with its previewed record. It lives in
// the app's memory only, never on disk, so it goes when PRD Builder quits, as typing in a form does; the requester's
// words that are saved go to the sidecar as every answer does.
import type { GateInstruction, Preview } from '../../shared/bridge'
import type { DecisionForm } from '../screens/results/decision'

/** An answer typed but not saved: its words, and why the checks refused them (absent while the save is still going). */
export interface KeptAnswer { text: string; message?: string }

/** A decision being made: the form as typed, and the record previewed from it, not yet recorded. */
export interface KeptDecision { form: DecisionForm; preview?: GateInstruction; intake?: Preview }

const answers = new Map<string, Map<string, KeptAnswer>>()
const decisions = new Map<string, KeptDecision>()

export const keptAnswers = (sid: string): ReadonlyMap<string, KeptAnswer> => answers.get(sid) ?? new Map()
export function keepAnswer(sid: string, qid: string, kept: KeptAnswer): void {
  const m = answers.get(sid) ?? new Map<string, KeptAnswer>()
  m.set(qid, kept)
  answers.set(sid, m)
}
export function forgetAnswer(sid: string, qid: string): void {
  answers.get(sid)?.delete(qid)
}

export const keptDecision = (sid: string): KeptDecision | undefined => decisions.get(sid)
export const keepDecision = (sid: string, kept: KeptDecision): void => { decisions.set(sid, kept) }
export const forgetDecision = (sid: string): void => { decisions.delete(sid) }

/** For the tests: start from nothing kept. */
export function forgetAll(): void {
  answers.clear()
  decisions.clear()
}
