// The browser mock's copy of the sidecar's stop rules (service/stops.py): the same moves, the same refusal codes
// and the same words, so the browser build goes through the route exactly as the desktop app does. Held to the
// real sidecar's recorded replies by tests/mock-stops.test.ts.
import type { DecisionState, RunProgress, Session, SessionEvent, StaleChange, Stop } from '../../shared/bridge'

export const STOP_ORDER: readonly Stop[] = ['start', 'tell', 'brief', 'decision', 'draft', 'files']
const NAMES: Record<Stop, string> = { start: 'Start', tell: 'Tell', brief: 'Brief', decision: 'Decision', draft: 'Draft', files: 'Files' }
const NEXT: Partial<Record<Stop, Stop>> = { tell: 'brief', brief: 'decision', decision: 'draft', draft: 'files' }

export interface Refusal { code: string; message: string }
const refuse = (code: string, message: string): Refusal => ({ code, message })

export interface StopFacts {
  session: Session
  events: SessionEvent[]
  /** The latest run, if any. */
  run?: RunProgress
  /** An answer or a document changed after the decision was recorded (its packet or request fingerprint no longer matches). */
  changed?: boolean
  /** D45: no answer changed, but the Assembler now words the intake record differently, so the packet the decision is on
   *  no longer matches (the seed's intake_wording; the interview doors only). */
  reworded?: boolean
  /** Change sufficiency-threshold: what stops Tell us → Brief (the threshold), and what stops a decision (the gate:
   *  the threshold, the check for missing information, its follow-ups), as the sidecar's threshold.py words them. */
  threshold?: Refusal
  gate?: Refusal
}

/** Whether the recorded decision still unlocks the draft (decision.state). A decision recorded after a skip always wins. */
export function decisionState(f: StopFacts): DecisionState {
  const marks = f.events.filter((e) => e.kind === 'decision_recorded' || e.kind === 'decision_skipped_rehearsal')
  if (!marks.length) return 'none'
  if (marks.at(-1)!.kind === 'decision_skipped_rehearsal') return 'skipped'
  const d = f.session.decision
  if (!d) return 'none'
  if (d.outcome === 'returned') return 'returned'
  if (d.status === 'CONFLICT') return 'conflict'
  if (d.status !== 'WRITTEN') return 'none'
  return f.changed || f.reworded ? 'stale' : 'unlocks'
}

// What made a decision stale, by its decision_stale event's cause (stops.CHANGED, decision.latest's stale_change).
const CHANGED: Record<string, string> = { answer: 'An answer changed', source: 'A document was added or taken out',
  both: 'An answer changed and a document was added or taken out' }

/** What changed after the last decision recorded, from its decision_stale events (one for each cause): 'answer',
 *  'source' or 'both'. */
export function staleChange(events: readonly SessionEvent[]): StaleChange | undefined {
  const at = events.map((e) => e.kind).lastIndexOf('decision_recorded')
  // A follow-up's answer, or its dismissal, is said as an answer that changed (decision.CHANGE_AS).
  const causes = new Set(events.slice(at + 1).filter((e) => e.kind === 'decision_stale').map((e) => (e.payload['cause'] === 'followup' ? 'answer' : e.payload['cause'])))
  return causes.has('answer') && causes.has('source') ? 'both' : causes.has('answer') ? 'answer' : causes.has('source') ? 'source' : undefined
}

/** Why the recorded decision does not unlock the full draft, or undefined when it does (stops.decision_block). */
export function decisionBlock(f: StopFacts): string | undefined {
  const d = f.session.decision
  if (!d) return "No decision has been recorded yet. Record the approver's decision first."
  if (d.outcome === 'returned')
    return 'The decision was "returned", so the full draft stays locked. Go back to Tell to change the answers, then ask for a new decision.'
  if (d.status === 'CONFLICT')
    return "The Registrar recorded this decision as a conflict with another Board member's decision, so it does not unlock the full draft. Ask the Board to settle it, then record the decision again."
  if (d.status !== 'WRITTEN') return 'The Registrar did not write this decision, so it does not unlock the full draft.'
  if (f.reworded && !f.changed)
    return "The Assembler's intake record has been worded differently since the decision was recorded, though no answer changed, so the decision is not on the intake record as it is now. Go back to the Decision stop and record the decision again on the new intake record."
  if (f.changed)
    return `${CHANGED[staleChange(f.events) ?? ''] ?? 'An answer or a document changed'} after the decision was recorded, so the decision is not on what the session holds now. Go back to the Decision stop and record a new decision.`
  return undefined
}

/** stops.skip_block: a rehearsal's skip passed the gate before a decision; once something changed since, it no longer
 *  covers it. */
export function skipBlock(f: StopFacts): string | undefined {
  if (!f.gate) return undefined
  return `${f.gate.message} The decision was skipped before this changed, so the skip no longer covers it: go back to the Decision stop, check again on the Brief, then skip the decision again.`
}

/** None if a full draft may start: the decision unlocks it, or a rehearsal skipped it, no decision was recorded since,
 *  and the gate it passed still holds. */
export function draftBlock(f: StopFacts): string | undefined {
  return decisionState(f) === 'skipped' && f.session.rehearsal ? skipBlock(f) : decisionBlock(f)
}

/** Checks a move to `to` and returns the events it adds before stop_changed; throws a Refusal otherwise. */
export function checkMove(f: StopFacts, to: Stop, skip: unknown = false): { kind: string; payload: Record<string, unknown> }[] {
  const s = f.session
  if (!STOP_ORDER.includes(to)) throw refuse('bad_value', `The stop must be one of: ${STOP_ORDER.join(', ')}.`)
  if (typeof skip !== 'boolean') throw refuse('bad_value', 'Skip must be true or false.')
  const cur = s.stop
  if (to === cur) throw refuse('same_stop', `This session is already at ${NAMES[to]}.`)
  switch (`${cur}>${to}`) {
    case 'tell>brief':
      if (!s.answers.length && !s.sources.length) throw refuse('nothing_yet', 'Record at least one answer, or add a document, before going to the Brief.')
      if (f.threshold) throw f.threshold  // "Block until met"
      return []
    case 'brief>tell':
      return []
    case 'brief>decision':
      if (f.gate) throw f.gate  // the gate before a decision
      return []
    case 'decision>tell':
      if (s.decision?.outcome !== 'returned')
        throw refuse('not_returned', 'A session goes back to Tell from the Decision stop only after a decision that was returned. You can still look at Tell.')
      return []
    case 'decision>draft': {
      const block = decisionBlock(f)
      if (!block) return []
      if (skip && !s.rehearsal) throw refuse('no_skip', 'Only a rehearsal can skip the decision. This session makes a live draft, so it needs a recorded decision.')
      // A rehearsal may skip only while no decision has been recorded (as service/stops.py); skipped before, it skips again.
      const undecided = ['none', 'skipped'].includes(decisionState(f))
      if (skip && !undecided) throw refuse('decided_already', 'A decision has been recorded for this session, so it can\'t be skipped. Record a new decision instead.')
      if (skip && f.gate) throw f.gate  // a skip stands in for the decision, so it passes the same gate first
      if (skip) return [{ kind: 'decision_skipped_rehearsal', payload: {} }]
      throw refuse('decision_locked', block + (s.rehearsal && undecided ? ' Because this is a rehearsal, you can also skip the decision.' : ''))
    }
    case 'draft>decision': {
      // Only so a new decision can be recorded: the last one is stale or a conflict.
      const state = decisionState(f)
      if (state !== 'stale' && state !== 'conflict' && !(state === 'skipped' && skipBlock(f))) break
      if (f.run?.status === 'RUNNING') throw refuse('draft_running', 'The draft is still running. Stop it, or let it finish, before recording a new decision.')
      return []
    }
    case 'draft>files': {
      const status = f.run?.status
      if (!status) throw refuse('no_draft', 'Start the full draft first. Files opens when a draft has finished.')
      if (status === 'RUNNING') throw refuse('draft_running', 'The draft is still running. Files opens when it has finished.')
      if (status !== 'COMPLETE') throw refuse('draft_unfinished', `The last draft did not finish (it was ${status.toLowerCase()}). Start it again; Files opens when a draft has finished.`)
      return []
    }
  }
  if (STOP_ORDER.indexOf(to) < STOP_ORDER.indexOf(cur))
    throw refuse('stop_passed', `${NAMES[to]} is a stop this session has already passed. You can look at it; the session stays at ${NAMES[cur]}.`)
  const next = NEXT[cur]
  throw refuse('stop_out_of_order', next ? `From ${NAMES[cur]} the next stop is ${NAMES[next]}.` : `There is no stop after ${NAMES[cur]}.`)
}
