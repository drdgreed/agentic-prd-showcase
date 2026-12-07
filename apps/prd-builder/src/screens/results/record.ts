// The session record's timeline in plain English: one sentence per event kind.
// Event payloads hold no personal data (D13), so these say what happened, never
// what was said; the answers themselves are shown separately, word for word.
import type { RunProgress, SessionEvent } from '../../../shared/bridge'
import { usd } from './format'

const DOOR: Record<string, string> = {
  interview: 'one question at a time',
  form: 'all on one page',
  document: 'from a document',
  combined: 'from a document and some questions'
}

const LEVELS = ['low', 'medium', 'high', 'xhigh', 'max']
const qn = (qid: unknown) => String(qid ?? '').replace(/^q/, '')
const STOP_NAME: Record<string, string> = { start: 'Start', tell: 'Tell us', brief: 'Brief', decision: 'Decision', draft: 'Draft', files: 'Files' }
const n = (v: unknown, one: string) => (typeof v === 'number' ? `${v} ${one}${v === 1 ? '' : 's'}` : undefined)

export function eventLabel(e: SessionEvent): string {
  const p = e.payload
  switch (e.kind) {
    case 'session_created': return p['door'] ? `Session started, ${DOOR[String(p['door'])] ?? String(p['door'])}` : 'Session started'
    case 'answer_recorded': {
      const flags = Array.isArray(p['flags']) ? (p['flags'] as string[]) : []
      const said = flags.includes('dont_know') ? ': “I don’t know”' : flags.includes('t6') ? ', with the Legal and privacy note'
        : flags.includes('judgment') ? ', with the Assembler’s note that it can’t judge the idea' : ''
      return `Answer to question ${qn(p['qid'])} recorded${said}`
    }
    case 'source_added':
    case 'sources_added': {
      const count = typeof p['count'] === 'number' ? p['count'] : typeof p['added'] === 'number' ? p['added'] : 1
      return count > 1 ? `${count} documents added` : 'Document added'
    }
    case 'source_removed': return 'Document removed'
    // From an interview when a document is added; from a document alone when its first answer is recorded (question 6).
    case 'door_changed': return `Way in changed from ${DOOR[String(p['from'])] ?? String(p['from'])} to ${DOOR[String(p['to'])] ?? String(p['to'])}, because ${p['from'] === 'document' ? 'an answer was recorded' : 'a document was added'}`
    case 'trace_bound': return 'Trace ID given, so the agents’ records of this session link together'
    case 'stop_changed': return `Moved to ${STOP_NAME[String(p['to'])] ?? String(p['to'])}`
    case 'decision_stale': return p['cause'] === 'answer' ? 'The decision no longer covers the brief: an answer changed after it'
      : p['cause'] === 'source' ? 'The decision no longer covers the brief: a document was added or taken out after it'
      : p['cause'] === 'followup' ? 'The decision no longer covers the brief: a follow-up question’s answer changed after it'
        : 'The decision no longer covers the brief: an answer or a document changed after it'
    case 'decision_skipped_rehearsal': return 'Decision skipped, as a practice run may'  // B2
    case 'ingest_previewed': return 'Document read for what it covers'
    // The check for missing information (change sufficiency-threshold): ids and counts only, never what was asked or said.
    case 'review_run': {
      const k = typeof p['followups'] === 'number' ? p['followups'] : undefined
      return `Checked for missing information${p['mode'] === 'live' ? '' : ', as a practice run'}${k === undefined ? '' : k ? `: ${n(k, 'follow-up question')}` : ': no follow-up questions'}`  // B2
    }
    case 'review_failed': return 'The check for missing information did not finish'
    case 'review_dismissed': return 'Gone on without the check for missing information, with a reason, after it failed twice'
    case 'followup_answered': return `Follow-up ${String(p['id'] ?? '')} on question ${qn(p['qid'])} answered${p['dont_know'] ? ': “I don’t know”' : ''}`
    case 'followup_dismissed': return `Follow-up ${String(p['id'] ?? '')} on question ${qn(p['qid'])} dismissed, with a reason`
    case 'request_built': return 'Request for the full draft prepared'
    case 'decision_previewed': return `Decision previewed${p['outcome'] ? `: ${String(p['outcome'])}` : ''}`
    case 'decision_recorded': return `Decision recorded by the Registrar${p['outcome'] ? `: ${String(p['outcome'])}` : ''}`
    case 'decision_refused': return 'The Registrar refused a decision; nothing was written'
    case 'run_started': {
      if (p['mode'] !== 'live') return 'Full draft started as a practice run'  // B2
      // D41: the effort it ran at, and whether the models file set it or Claude Code's own setting did.
      // Only the five levels Claude Code knows, as the adapter's effortOf: anything else reads as not known.
      const level = typeof p['effort'] === 'string' && LEVELS.includes(p['effort']) ? p['effort'] : undefined
      return level ? `Full draft started, live, at ${level} effort${p['effort_from'] === 'claude_code' ? ' (Claude Code’s own setting)' : ''}`
        : 'effort_from' in p ? 'Full draft started, live, at an effort not known here (Claude Code’s own setting)' : 'Full draft started, live'
    }
    case 'run_completed': return 'Full draft finished'
    // A run the Assembler stopped (its checks, a stage without its files, the cost ceiling, an error) failed; one
    // interrupted, by PRD Builder or the Mac closing, stopped (D46). The Draft stop says why.
    case 'run_ended': return p['status'] === 'complete' ? 'Full draft finished' : p['status'] === 'interrupted' ? 'Full draft stopped: interrupted, because PRD Builder or the computer closed while it ran'
      : p['status'] === 'stopped' ? 'Full draft failed: the Assembler stopped it before it finished' : `Full draft ended${p['status'] ? `: ${String(p['status'])}` : ''}`
    case 'run_reattached': return 'PRD Builder opened again and found the full draft still running'
    case 'run_stopped': return p['by'] === 'operator' ? 'Full draft stopped by you'
      : p['by'] === 'watchdog' ? `Full draft stopped by PRD Builder: ${p['limit'] === 'idle' ? 'nothing new happened for too long' : 'it ran for longer than a draft at its effort may'}`
        : 'Full draft stopped'
    case 'run_outputs': return `Drafted files recorded${n(p['files'], 'file') ? `: ${n(p['files'], 'file')}` : ''}, with a fingerprint of each`
    case 'export_bundled': return 'Files saved as one .zip'
    case 'shared_copy_made': return `Copied to the shared folder${n(p['files'], 'file') ? `: ${n(p['files'], 'file')}` : ''}${p['intake_included'] ? ', the intake record included' : ''}`
    case 'session_purged': return 'Session deleted. This line is the tombstone that keeps the record whole'
    default: {
      const words = e.kind.replace(/[_.]+/g, ' ').trim()
      return words.charAt(0).toUpperCase() + words.slice(1)
    }
  }
}

/** The mark a run's end has in the timeline, as on the Draft stop (D46): a stop by a person, the watchdog or an
 *  interruption is the neutral Stopped mark; a run the Assembler stopped is Failed. The label says the word. */
export function eventMark(e: SessionEvent): 'stopped' | 'failed' | undefined {
  if (e.kind === 'run_stopped') return 'stopped'
  if (e.kind === 'run_ended') return e.payload['status'] === 'interrupted' ? 'stopped' : e.payload['status'] === 'stopped' ? 'failed' : undefined
  return undefined
}

export interface TimelineEntry { key: string; ts: string; label: string; events: SessionEvent[]; mark?: 'stopped' | 'failed'; note?: string }

export type RunFigures = Pick<RunProgress, 'attempt' | 'status' | 'elapsed_s' | 'cost_usd' | 'cost_known'>
const END_KINDS = ['run_completed', 'run_ended', 'run_stopped']

/** How long a run took and what it cost, said under the line that ends it, so a past attempt can be read without
 *  opening Files. The run's own figures (runs.status, the latest attempt) when they are for this attempt; else the time
 *  from the start of the same attempt and the cost the Assembler recorded with its end. Cost is at list price; a part
 *  that is not known is left out. */
export function runNote(events: readonly SessionEvent[], end: SessionEvent, run?: RunFigures | null): string | undefined {
  if (!END_KINDS.includes(end.kind)) return undefined
  const mine = run && run.attempt === end.payload['attempt'] && run.status !== 'RUNNING' ? run : undefined
  const starts = events.filter((e) => e.kind === 'run_started' && e.seq < end.seq)
  const start = [...starts].reverse().find((e) => e.payload['attempt'] === end.payload['attempt']) ?? starts[starts.length - 1]
  const seconds = mine ? mine.elapsed_s : start ? (Date.parse(end.ts) - Date.parse(start.ts)) / 1000 : NaN
  const parts: string[] = []
  // An interrupted run's end is written when PRD Builder next started, not when the run stopped, so no time is said for it.
  const interrupted = end.kind === 'run_ended' && end.payload['status'] === 'interrupted'
  if (!interrupted && Number.isFinite(seconds) && seconds >= 0) {
    const m = Math.round(seconds / 60)
    parts.push(seconds < 60 ? 'Ran for under a minute' : m >= 120 ? `Ran for ${Math.floor(m / 60)} hours ${m % 60} minutes` : `Ran for ${m} minute${m === 1 ? '' : 's'}`)
  }
  const cost = mine ? (mine.cost_known === false ? undefined : mine.cost_usd) : end.payload['cost_usd']
  if (mine?.cost_known === false) parts.push('cost unavailable')
  else if (typeof cost === 'number') parts.push(cost === 0 ? 'no charge' : `cost ${usd(cost)} at list price`)
  return parts.length ? `${parts.join(', ')}.` : undefined
}

const flagsOf = (e: SessionEvent): unknown[] => (Array.isArray(e.payload['flags']) ? (e.payload['flags'] as unknown[]) : [])

/** Consecutive answers with nothing to note fold into one line; everything else keeps its own. */
export function timeline(events: readonly SessionEvent[], figures?: RunFigures | null): TimelineEntry[] {
  const groups: SessionEvent[][] = []
  const plain = (e: SessionEvent) => e.kind === 'answer_recorded' && flagsOf(e).length === 0
  for (const e of events) {
    const last = groups[groups.length - 1]
    if (last && plain(e) && plain(last[0]!)) last.push(e)
    else groups.push([e])
  }
  return groups.map((g) => {
    const first = g[0]!
    if (g.length === 1) {
      const mark = eventMark(first)
      const note = runNote(events, first, figures)
      return { key: String(first.seq), ts: first.ts, label: eventLabel(first), events: g, ...(mark ? { mark } : {}), ...(note ? { note } : {}) }
    }
    const nums = g.map((e) => Number(qn(e.payload['qid'])))
    const run = nums.every((n, i) => i === 0 || n === nums[i - 1]! + 1)
    const which = run ? `${nums[0]} to ${nums[nums.length - 1]}` : `${nums.slice(0, -1).join(', ')} and ${nums[nums.length - 1]}`
    return { key: String(first.seq), ts: first.ts, label: `Answers to questions ${which} recorded`, events: g }
  })
}
