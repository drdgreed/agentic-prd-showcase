// Test and design helper for the browser build only (the mock, MODE "web"; never in the desktop app).
// `/?seed=<stop>` opens the mock with one Project Meridian session already at that stop, so the later screens can be
// reached from the Sessions list — as a user would — and screenshotted without clicking through intake.
// Stops: tell, brief, decision, draft, files. A session at decision or later has had its check for missing information,
// each follow-up answered or dismissed (change sufficiency-threshold). Flags for the seeded session, joined with `&`:
//   below      (with tell) two core answers fall short of the information threshold: q4 "I don't know", q7 "TBD"
//   reviewed   (with brief) the check for missing information has run; its follow-ups are still open
//   reviewfail (with brief) the check has failed twice, so the operator may go on only by recording why
//   unchecked  (with decision) no check yet, so the Decision stop says what to do first
//   live       a session that is not a rehearsal
//   fail       its draft fails the quality checks after two self-repairs
//   stopped    with fail: that draft has already stopped, so its failed checks show at once. Without fail: the watchdog
//              stopped it in W3, as the live draft of 1 October (W1 and W2 finished; W3 had written part of its files)
//   stale      an answer changed after its decision was recorded (with draft or files)
//   intake_wording  no answer changed, but the Assembler now words the intake record differently from the one the
//              decision is on (D45), as after PR #26 (with draft)
//   docs       the session is on the combined door, made from documents and answers (B78: its quote is the documents run's)
//   conflict   its decision was recorded as a CONFLICT with another Board member's (with decision)
// Flags for the whole app, with or without a seed:
//   folder     a shared folder is set in Settings
//   working    Working density (so Details can show)
//   liveready  the claude command is found, so a live draft can run here (on PRD Builder's own models file, D37)
//   down       the helper stops a moment after the app opens (sidecar.down)
//   oldbuild   the desktop app's copy was built before the latest changes to its source (app.build, D44)
//   slowcheck  a check for missing information takes six seconds, as a live one may (it runs in the background)
//   approvers  the approver list in Set up holds the seeded decider (Priya Nair) and one other person (B81);
//              approvers=other: two people, neither the seeded decider, so the Decision marks her "not on the approved list"
// The people and answers below are made up for design work.
import type { Answer, RunMode, RunProgress, Session, SessionEvent, Settings, Stop } from '../../shared/bridge'
import { keepApprovers } from './mockApprovers'
import { CHOSEN_EFFORT, REHEARSAL_EFFORT } from './mockEffort'
import { GATES_STOP } from './mockFiles'
import { stoppedAt } from './mockStages'
import type { MockSufficiency } from './mockSufficiency'

const ANSWERS: [string, string][] = [
  ['q1', 'Pull together the weekly lease-status pack for each portfolio manager: critical dates coming up, open items with landlords, and what changed since last week.'],
  ['q2', 'Our lease administrators do it by hand today, for about forty portfolio managers.'],
  ['q3', 'It would read the lease administration system and the shared drive of lease abstracts. It should not write to either. It sends the pack to the portfolio manager only.'],
  ['q4', 'It must never send anything to a client or a landlord, and never change a lease record.'],
  ['q5', 'The portfolio manager, if a date is wrong. Then the client, if the manager relies on it.'],
  ['q6', 'No.'],
  ['q7', 'The UK and Ireland first, then the EU. Only our clients’ lease data.'],
  ['q8', 'It works in the background; the manager reads the pack.'],
  ['q9', 'Managers stop rebuilding the pack by hand, and no critical date is missed.'],
  ['q10', "I don't know"]
]

export interface SeedTarget {
  sessions: Map<string, Session>
  events: Map<string, SessionEvent[]>
  runs: Map<string, RunProgress>
  failing: Set<string>
  decidedOn: Map<string, string>
  log: (sid: string, kind: string, payload?: Record<string, unknown>) => void
  fingerprint: (s: Session) => string
  productId: (s: Session) => string
  view: (s: Session) => Session
  reword: (sid: string) => void
  sufficiency: MockSufficiency
  patchSettings: (patch: Partial<Settings>) => void
  findClaude: () => void
  oldBuild: () => void
  slowCheck: () => void
  finishedRun: (mode: RunMode) => RunProgress
  helperStops: () => void
}

export function seedFromUrl(search: string, t: SeedTarget): void {
  const q = new URLSearchParams(search)
  if (q.has('folder')) t.patchSettings({ shared_folder: '~/OneDrive - the firm/PRD Builder' })
  if (q.has('working')) t.patchSettings({ density: 'working' })
  if (q.has('liveready')) t.findClaude()
  if (q.has('down')) setTimeout(t.helperStops, 600)
  if (q.has('oldbuild')) t.oldBuild()
  if (q.has('slowcheck')) t.slowCheck()
  // B81: the approver list, set the way Set up sets it (the day each entry was set up is the mock's own).
  if (q.has('approvers')) {
    const other = { name: 'Jordan Ellis', role: 'AI Risk Officer', board_id: 'aigb-mchen' }
    t.patchSettings({ approvers: keepApprovers([], q.get('approvers') === 'other' ? [other, { name: 'Sam Okafor', role: 'Legal Counsel', board_id: 'aigb-sokafor' }] : [{ name: 'Priya Nair', role: 'Business Owner', board_id: 'aigb-dreed' }, other]) })
  }
  // B7: a first run, no operator named yet, so PRD Builder opens on Set up.
  if (q.has('newuser')) t.patchSettings({ operator_name: '', operator_role: '', board_member: '' })
  const stop = q.get('seed') as Stop | null
  const STOPS = ['tell', 'brief', 'decision', 'draft', 'files']
  if (!stop || !STOPS.includes(stop)) return
  const rehearsal = !q.has('live')
  const created = new Date(Date.now() - 50 * 60_000).toISOString()
  const below = stop === 'tell' && q.has('below')
  const said: [string, string][] = below ? ANSWERS.map(([qid, text]) => [qid, qid === 'q4' ? "I don't know" : qid === 'q7' ? 'TBD' : text]) : ANSWERS
  const answers: Answer[] = said.map(([qid, text]) => ({ qid, text, mode: 'guided', flags: text === "I don't know" ? ['dont_know'] : [] }))
  const s: Session = {
    // Like a sidecar session id: 32 hex characters (its first six end the Registrar's product id).
    id: `5eed0${STOPS.indexOf(stop)}a9c4e7b21f6d3085c1e94b7a2d6f`, trace_id: '4f1c2a9be07d4c3fa1d25e6b8c90f7a3', product: 'Project Meridian', requester: 'Maria Alvarez',
    business_line: 'Occupier Services', operator: 'David Reed', decider: 'Priya Nair', decider_role: 'Business Owner', language: 'en', door: q.has('docs') ? 'combined' : 'interview', stop, status: stop === 'files' ? 'complete' : 'open',
    created_at: created, updated_at: created, rehearsal, answers, decision_state: 'none',
    sources: q.has('docs') ? [{ id: 'sources/pulse-request.docx', role: 'source', name: 'pulse-request.docx', bytes: 18_432, sha256: 'c0ffee'.repeat(10) + 'c0ff', personal: true, shareable: false }] : []
  }
  t.sessions.set(s.id, s)
  t.log(s.id, 'session_created', { door: s.door, rehearsal })
  t.log(s.id, 'trace_bound', { trace_id: s.trace_id })
  for (const a of answers) t.log(s.id, 'answer_recorded', { qid: a.qid, chars: a.text.length, flags: a.flags })
  if (STOPS.indexOf(stop) >= STOPS.indexOf('brief')) t.log(s.id, 'stop_changed', { from: 'tell', to: 'brief' })
  // The check for missing information, made at the Brief: settled before any decision; open, or failed, at the Brief.
  if (stop === 'brief' && q.has('reviewed')) t.sufficiency.seed(s, 'open')
  else if (stop === 'brief' && q.has('reviewfail')) t.sufficiency.seed(s, 'failed')
  else if (STOPS.indexOf(stop) >= STOPS.indexOf('decision') && !(stop === 'decision' && q.has('unchecked'))) t.sufficiency.seed(s, 'settled')
  if (STOPS.indexOf(stop) >= STOPS.indexOf('decision')) t.log(s.id, 'stop_changed', { from: 'brief', to: 'decision' })
  if (stop === 'tell' || stop === 'brief') { s.decision_state = t.view(s).decision_state; return }
  const conflict = stop === 'decision' && q.has('conflict')
  if (stop !== 'decision' || conflict) {
    s.decision = {
      record_id: 'a41c09e2f7d35b18', status: conflict ? 'CONFLICT' : 'WRITTEN', outcome: 'approved with conditions', written_at: new Date(Date.now() - 30 * 60_000).toISOString(),
      chain_ok: true, conditions: 'Legal confirms the client-data terms before the set is shared outside the team.',
      decided_by: 'Priya Nair, Business Owner', instructed_by: 'aigb-dreed', instructor_role: 'AI Governance Board',
      notify: conflict ? ['aigb-dreed', 'aigb-mchen', 'AI Risk Officer'] : []
    }
    t.log(s.id, 'decision_previewed', { outcome: s.decision.outcome })
    t.log(s.id, 'decision_recorded', { outcome: s.decision.outcome, record_id: s.decision.record_id, status: s.decision.status })
    t.decidedOn.set(s.id, t.fingerprint(s))
  }
  if (q.has('stale') && stop !== 'decision') {
    // The requester narrowed question 7 after the go-ahead, so the decision no longer covers the brief as it stands.
    s.answers = s.answers.map((a) => (a.qid === 'q7' ? { ...a, text: 'The UK first; Ireland and the EU later. Only our clients’ lease data.' } : a))
    t.log(s.id, 'answer_recorded', { qid: 'q7', chars: 70, flags: [] })
    t.log(s.id, 'decision_stale', { record_id: 'a41c09e2f7d35b18', cause: 'answer' })
  }
  if (q.has('intake_wording') && stop === 'draft') t.reword(s.id)  // stale, though no answer changed: no decision_stale event
  if (stop === 'files') {
    const run = t.finishedRun(rehearsal ? 'rehearsal' : 'live')
    t.runs.set(s.id, run)
    t.log(s.id, 'run_started', { mode: run.mode, attempt: 1 })
    t.log(s.id, 'run_completed')
    t.log(s.id, 'run_outputs', { attempt: 1, run_id: run.run_id, files: 19 })
  }
  if (q.has('fail')) t.failing.add(s.id)
  if (stop === 'draft' && q.has('fail') && q.has('stopped')) {
    const run = t.finishedRun(rehearsal ? 'rehearsal' : 'live')
    run.status = 'STOPPED'
    run.note = undefined
    run.elapsed_s = 18
    run.rows = stoppedAt(s.door, 'GATES', 'checks')  // as the sidecar: the checks failed, the stages after them skipped
    run.ended_by = 'assembler'
    run.stop_reason = { raw: 'gates failed after two repair passes (R-04)', plain: GATES_STOP }
    t.runs.set(s.id, run)
    t.log(s.id, 'run_started', { mode: run.mode, attempt: 1 })
    t.log(s.id, 'run_ended', { attempt: 1, status: 'stopped', by: 'orchestrator' })  // as the sidecar: the Assembler stopped it
  }
  if (stop === 'draft' && q.has('stopped') && !q.has('fail')) {
    // runwatch's words for an idle stop (D42): a live one ran at Claude Code's own xhigh, not pinned, so its idle limit
    // was 30 minutes; a rehearsal at the pinned medium, 20. The rows as the sidecar shows a stopped run: the stage that
    // was working is stopped (the neutral mark, D46), "Stopped before it finished", the ones after it skipped (mockStages.ts).
    const run = t.finishedRun(rehearsal ? 'rehearsal' : 'live')
    const seconds: Record<string, number> = { W1: 698, W2: 836, W3: 1214 }
    run.status = 'STOPPED'
    run.note = undefined
    run.elapsed_s = rehearsal ? 14 : 2748
    run.cost_usd = rehearsal ? 0 : 6.03
    run.effort = rehearsal ? REHEARSAL_EFFORT : CHOSEN_EFFORT
    run.ended_by = 'watchdog'
    run.rows = stoppedAt(s.door, 'W3', 'watchdog').map((r) => (!rehearsal && seconds[r.key] ? { ...r, seconds: seconds[r.key] } : r))
    const idle = rehearsal ? 20 : 30
    run.stop_reason = { raw: `watchdog idle: nothing new for ${idle * 60} s (no ledger line, no file in the attempt folder, no Claude Code transcript)`,
      plain: `PRD Builder stopped the draft because nothing new happened for ${idle} minutes: no stage wrote a file or a line, so it looked stuck. The files it wrote so far are kept below; none has been checked.` }
    t.runs.set(s.id, run)
    t.log(s.id, 'run_started', { mode: run.mode, attempt: 1, effort: run.effort.level ?? null, effort_from: run.effort.from })
    t.log(s.id, 'run_stopped', { by: 'watchdog', attempt: 1, limit: 'idle' })
  }
  s.decision_state = t.view(s).decision_state
}
