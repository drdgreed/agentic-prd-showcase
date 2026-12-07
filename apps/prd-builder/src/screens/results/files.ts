// The Files screen's rules, kept pure so they are tested: who each file is for,
// how a quality check reads, what Save may offer, and the one summary sentence at
// the top. What a shared copy holds is the sidecar's to say (exports.sharePreview).
import type { CheckRow, Door, DraftState, ExportFormat, FileEntry, RunFiles } from '../../../shared/bridge'
import { plural, usd } from './format'

export interface ReaderGroup { role: string; label: string; files: FileEntry[] }

// files[].role → the reader it is for, in the order they are handed on (design record §6).
export const READERS: readonly { role: string; label: string }[] = [
  { role: 'requester', label: 'For the requester' },
  { role: 'line_owner', label: 'For the line owner' },
  { role: 'risk', label: 'For the Risk Officer and the Board' },
  { role: 'everyone', label: 'For everyone' },
  { role: 'technical', label: 'For the technical team' }
]

export function groupByReader(files: readonly FileEntry[]): ReaderGroup[] {
  const known = new Set(READERS.map((r) => r.role))
  const groups: ReaderGroup[] = READERS.map((r) => ({ ...r, files: files.filter((f) => f.role === r.role) }))
  const other = files.filter((f) => !known.has(f.role))
  if (other.length) groups.push({ role: 'other', label: 'Other files', files: other })
  return groups.filter((g) => g.files.length > 0)
}

// The intake record is recognised by its name, in one place (the sidecar lists it as "Intake record (W0 packet)").
export const isIntake = (f: FileEntry): boolean => f.id === 'packet' || /intake record|_W0_Packet/i.test(f.name)
/** A folder of files, saved as one .zip. */
export const isFolder = (f: FileEntry): boolean => f.kind === 'dir'

/** What Save may offer for a file: exactly the sidecar's formats. None given (a source, some kinds): no Save. */
export const formatsOf = (f: FileEntry): ExportFormat[] => [...(f.formats ?? [])]

export type CheckState = 'pass' | 'fail' | 'advisory' | 'not_run'

/** D18: pass, fail (a must-pass check), advisory (findings on a check that does not block), not run. */
export function checkState(c: CheckRow): CheckState {
  if (c.checked === 0 && !c.pass) return 'not_run'
  if (c.pass) return 'pass'
  return c.blocking ? 'fail' : 'advisory'
}

export const CHECK_WORD: Record<CheckState, string> = { pass: 'Passed', fail: 'Failed', advisory: 'To review', not_run: 'Not run' }

/** "Drafted in 21 minutes, $6.27 at list price. 9 of 9 checks passed after 1 self-repair. …" */
export function summarySentence(s: RunFiles['summary'], rehearsal: boolean): string {
  // The sidecar gives minutes to one decimal; a rehearsal replays in seconds, so under a minute is said so.
  const took = s.minutes < 1 ? 'under a minute' : plural(Math.round(s.minutes), 'minute')
  // The checks for missing information are part of what the session cost (D50): said with the draft's cost, live.
  const checksCost = s.checks_cost_usd ?? 0
  const made = rehearsal
    ? `Drafted in ${took} as a practice run, so no model ran and nothing was charged.`  // B2
    : checksCost >= 0.005
      ? `Drafted in ${took}, ${usd(s.cost_usd)} at list price, and ${usd(checksCost)} for the checks for missing information before the decision: ${usd(s.cost_usd + checksCost)} in all.`
      : `Drafted in ${took}, ${usd(s.cost_usd)} at list price.`
  const checks = `${s.checks_passed} of ${s.checks_total} checks passed ${s.repairs ? `after ${plural(s.repairs, 'self-repair')}` : 'with no self-repairs'}.`
  const reader = `A fresh reader answered ${s.reader_answered} of ${s.reader_total} questions.`
  return `${made} ${checks} ${reader}`
}

// A rehearsal replays a worked example, the Registrar's own PRD set (service/rehearsal/README.md), so its files describe
// that agent whatever idea was named. Only the intake record of the interview doors is made from the session's answers
// (the orchestrator builds it without a model); on the document doors it is a fixed rehearsal text too.
const fromAnswers = (door: Door) => door === 'interview' || door === 'form'

/** Said once on the Files screen of a rehearsal: these are example files, not about the idea. */
export function exampleNote(product: string, door: Door): string {
  return `A practice run replays the PRD set of another agent, the Registrar, so these files describe it, not ${product}${fromAnswers(door) ? '; only the intake record is made from this session’s answers' : ''}.`  // B2
}

/** The viewer's line for one file of a rehearsal: an example file, or the intake record made from the answers. */
export function exampleFile(f: FileEntry, product: string, door: Door): string {
  return isIntake(f) && fromAnswers(door) ? 'From a practice run, made from this session’s answers.'  // B2
    : `An example file from a practice run: it describes another agent, the Registrar, not ${product}.`  // B2
}

/** What happened to a file of a draft that stopped (D43; the sidecar decides which, files.draft_states). `label` names
 *  it, `means` says it under a group of files, `one` in the viewer of one file. In the order the route reads. */
export const DRAFT_STATES: readonly { state: DraftState; label: string; means: string; one: string }[] = [
  { state: 'drafted', label: 'Drafted, not checked', means: 'Written by stages that finished, before the quality checks ran on them.',
    one: 'Written by a stage that finished, before the quality checks ran on it.' },
  { state: 'from_interview', label: 'From the interview, not checked', means: 'The requester’s own words, copied from the interview; the quality checks had not run on them.',
    one: 'The requester’s own words, copied from the interview; the quality checks had not run on it.' },
  { state: 'checks_failed', label: 'Drafted; the checks found problems', means: 'The quality checks ran on these and found problems.',
    one: 'The quality checks ran on it and found problems.' },
  { state: 'checks_passed', label: 'Drafted; the checks passed', means: 'The quality checks passed these; the draft stopped after them.',
    one: 'The quality checks passed it; the draft stopped after them.' },
  { state: 'cut_off', label: 'Cut off mid-stage', means: 'Written by the stage that was still working when the draft stopped, so they may be incomplete.',
    one: 'Written by the stage that was still working when the draft stopped, so it may be incomplete.' }
]

export const draftLabel = (f: FileEntry): string | undefined => DRAFT_STATES.find((d) => d.state === f.draft_state)?.label

export interface StateGroup { state: DraftState | 'records'; label: string; means: string; files: FileEntry[] }

/** After "found problems": how many self-repairs came before the last check (files.list checked_after_repairs, D43). */
export function afterRepairs(n?: number): string {
  if (n === undefined) return ''
  if (n === 0) return '; the draft stopped before a self-repair finished'
  return ` after ${n === 1 ? 'one self-repair' : n === 2 ? 'two self-repairs' : `${n} self-repairs`}`
}

/** A stopped draft's files grouped by what happened to them, in route order; then the records of the steps that ran
 *  (the gate report, the reader test's results, the run summary), which have no state. `repairs`: checked_after_repairs. */
export function groupByState(files: readonly FileEntry[], repairs?: number): StateGroup[] {
  const means = (d: (typeof DRAFT_STATES)[number]) =>
    d.state === 'checks_failed' ? `The quality checks ran on these and ${repairs ? 'still ' : ''}found problems${afterRepairs(repairs)}.` : d.means
  const groups: StateGroup[] = DRAFT_STATES.map((d) => ({ state: d.state, label: d.label, means: means(d), files: files.filter((f) => f.draft_state === d.state) }))
  groups.push({ state: 'records', label: 'Records of the steps that ran', means: 'Each was written whole when its step ended.', files: files.filter((f) => !f.draft_state) })
  return groups.filter((g) => g.files.length > 0)
}
