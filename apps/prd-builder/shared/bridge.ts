// The contract between the screens and everything behind them.
//
// The renderer calls `window.prdBuilder.invoke(method, params)` and listens with
// `window.prdBuilder.on(event, cb)`. In the desktop app the preload forwards these
// to the main process, which answers "main" methods itself (dialogs, saving,
// printing) and answers "sidecar" methods by asking the Python sidecar, mapping
// params and reshaping replies to these types (electron/main/adapt.ts). In the
// browser build (`npm run dev:web`) a mock answers from fixtures.
//
// Field names are snake_case, like the sidecar's JSON. The renderer never sends a
// filesystem path: anything that needs one is a "main" method that opens a dialog
// itself.

export type Door = 'interview' | 'form' | 'document' | 'combined'
export type Stop = 'start' | 'tell' | 'brief' | 'decision' | 'draft' | 'files'
export type RunMode = 'rehearsal' | 'live'
export type Outcome = 'approved' | 'approved with conditions' | 'returned'
export type AnswerMode = 'guided' | 'form'
// What a file can be saved as. md → md, pdf, docx; json → json; csv → csv; a folder → zip.
export type ExportFormat = 'md' | 'pdf' | 'docx' | 'zip' | 'json' | 'csv'
// Whether the recorded decision still unlocks the draft. 'stale': an answer or document changed after it, or (D45) the
// Assembler now words the intake record differently from the one it was recorded on; StaleCause says which.
export type DecisionState = 'none' | 'unlocks' | 'returned' | 'conflict' | 'stale' | 'skipped'
// check_added: a go-ahead recorded before PRD Builder checked for missing information before a decision (D50).
export type StaleCause = 'changed' | 'intake_wording' | 'check_added'
// What changed, when an answer or a document did (D48): the session's own decision_stale events, one for each cause. A
// follow-up's answer, or the reason it was dismissed, is said as an answer.
export type StaleChange = 'answer' | 'source' | 'both'
// How hard Claude Code thinks at each stage (D41), as a models file's `effort:` names it.
export type EffortLevel = 'low' | 'medium' | 'high' | 'xhigh' | 'max'
// A file of a draft that stopped or was interrupted, by what happened to it (D43): written by a step that ended and not
// checked since (on the interview door the intake record is the requester's words: from_interview); written by the
// stage still running when it stopped; checked as it is by the last quality-gates pass.
export type DraftState = 'drafted' | 'from_interview' | 'cut_off' | 'checks_failed' | 'checks_passed'

// The effort a live draft runs at: pinned in the models file, else Claude Code's own setting where it can be read, else
// not known (level absent). expected: what a live draft takes at that level (the sidecar's one table, effort.py),
// `estimated` when no measured run is behind it; absent when it has not been measured; minutes_to: the top of a range.
// check: what the check for missing information takes live at that level (D58), absent while not measured. ignored: the
// level the models file sets that this copy of the Assembler cannot pass on (one from before its effort pin).
// expected.cost_usd: the top of the cost in dollars, which the confirm screen compares with the spending cap (B78).
// documents: what a draft from uploaded documents (the document and combined doors) takes: one measured run at
// `documents.level`, `quote` in words and `quote_usd` in dollars; it is said at every level, nothing is measured at high.
export interface Effort {
  level?: EffortLevel
  from: 'models' | 'claude_code' | 'unknown'
  expected?: { minutes: number; minutes_to?: number; cost: string; cost_usd?: number; basis: string; estimated: boolean }
  check?: { seconds: number; cost: string; basis: string; estimated: boolean }
  documents?: { level: EffortLevel; minutes: number; cost_usd: number; finished: boolean; quote: string; quote_usd: number; basis: string }
  ignored?: EffortLevel
}

export interface Facts {
  questions: number
  reader_questions: number
  gates: number
  blocking_gates: number
  w0_checks: number
  sections: number
}

export interface Preflight {
  ok: boolean
  python: { ok: boolean; version: string; executable: string }
  yaml: boolean
  claude: { ok: boolean; version?: string; path?: string }
  repo: { ok: boolean; root: string }
  extractors: { md: boolean; docx: boolean; pdf: boolean }
  // Whether a live draft can run here (a models file with every stage pinned, the real claude); why not, in plain words;
  // and the models file it would use: the one chosen in Settings, else PRD Builder's own (default, D37), and its model ids.
  // review: the model the check for missing information is pinned to (the file's `review` line), absent if none.
  // Whether any draft, live or rehearsal, can start here: the Assembler's boundaries file is present (change boundaries-path).
  draft: { ready: boolean; problems: string[] }
  live: { ready: boolean; problems: string[]; models: { file: string; default: boolean; ids: string[]; effort: Effort; review?: string } }
  problems: string[]
}

export interface ScriptQuestion { id: string; text: string }
export interface Script { notice: string; refusal: string; questions: ScriptQuestion[] }

/** What the information threshold will make of one answer, as the sidecar's rule reads it (adapter.check). `ok` is false
 *  only for a core question whose answer is open or too thin: the brief will not be made until it has a real answer. */
export interface AnswerStatus { status: 'answered' | 'dont_know' | 'thin' | 'missing'; why: string; core: boolean; ok: boolean }

export interface CheckResult {
  dont_know: boolean
  judgment: boolean
  refusal?: string
  t6: boolean
  instruction_like: boolean
  messages: string[]
  answer?: AnswerStatus
}

export interface Answer { qid: string; text: string; mode: AnswerMode; flags: string[] }

export interface FileEntry {
  id: string
  role: string
  name: string
  bytes: number
  sha256: string
  personal: boolean
  shareable: boolean
  kind?: 'md' | 'json' | 'csv' | 'dir' | 'zip' | 'text'
  formats?: ExportFormat[]  // what Save may offer; absent on sources
  partial?: boolean         // from a draft that stopped before it finished
  draft_state?: DraftState  // a file of the set of such a draft; absent on its other files and on a finished draft's
}

export interface SessionSummary {
  id: string
  product: string
  door: Door
  stop: Stop
  status: string
  created_at: string
  updated_at: string
  rehearsal: boolean
}

export interface Session extends SessionSummary {
  trace_id: string
  requester: string
  business_line: string
  operator: string
  /** B46: who is expected to decide, if said at Start; filled in at the Decision. */
  decider?: string
  decider_role?: string
  language: string
  answers: Answer[]
  sources: FileEntry[]
  decision?: Receipt
  decision_state: DecisionState
  decision_stale_cause?: StaleCause  // when stale: from the session's own events (the sidecar's decision.latest)
  decision_stale_change?: StaleChange  // when stale because something changed: an answer, a document, or both
}

export interface SessionEvent { seq: number; ts: string; kind: string; actor_role: string; payload: Record<string, unknown> }

export interface Coverage {
  covered: string[]
  missing: string[]
  total: number
  anomalies: { source: string; line: string }[]
  ask: string[]
  // For every missing section, the scripted questions that fill it (empty: none does). One map, in the sidecar.
  fills: Record<string, string[]>
}

// One row of "What the full draft will need" (shared/needs.ts words them).
export interface Need { kind: 'fact' | 'conditional' | 'always'; text: string; because?: string }

export interface Preview {
  brief_md?: string
  packet_md?: string
  packet_sha256?: string
  request_sha256?: string  // document and combined doors: the fingerprint a go-ahead is recorded against
  coverage?: Coverage
  t6_qids: string[]        // the answers whose words the decisions-about-people screen matched
  needs: Need[]
}

// The information threshold and the check for missing information before a decision (change sufficiency-threshold).
// The rules are the Assembler's own (sufficiency.check), and alone decide whether the threshold is met; the check is one
// AI model call that only asks follow-up questions. The sidecar (service/threshold.py) says everything here.
export type QuestionStatus = 'answered' | 'dont_know' | 'from_document' | 'thin' | 'missing'
export interface ThresholdQuestion {
  qid: string
  status: QuestionStatus
  source?: 'answer' | 'document'
  sections: string[]  // where the document covers it
  why: string         // the Assembler's own plain words
  core: boolean       // q1, q2, q4, q6, q7: "I don't know" is not enough
  blocks: boolean
}
export interface Threshold {
  met: boolean
  blocking: string[]
  summary: string
  rules_version: number
  questions: ThresholdQuestion[]  // q1..q10
  // On the document doors: whether a document is added, and read as it is now.
  document: { door: boolean; sources: boolean; read: boolean }
  // What stops the brief, as Tell us → Brief refuses it, in one plain line with the fix; absent when nothing does.
  block?: { code: string; message: string }
}
// none: not run on this session yet; running: running now, in the background (the sidecar answers other calls; poll
// sufficiency.state); current: run on the answers and documents as they are now; stale: run, but an answer or a document
// changed since; failed: the last try on them did not finish; dismissed: it failed twice and the operator went on with a
// reason.
export type ReviewState = 'none' | 'running' | 'current' | 'stale' | 'failed' | 'dismissed'
export interface Review {
  state: ReviewState
  mode: RunMode            // a rehearsal's stand-in, or the live model
  review?: number          // which check the questions below are from
  at?: string
  model_id?: string
  rubric_version?: number
  seconds?: number         // measured, when it ran
  cost_usd?: number        // estimate at list price, when it ran; 0 in a rehearsal
  failures: number         // failed tries on the answers and documents as they are now, in which a call was made
  can_dismiss: boolean     // after two such failures, the operator may go on with a reason
  on_material: number      // checks made on them (at most `cap`)
  cap: number
  error?: string           // plain words, the last failure
  error_kind?: string      // e.g. not_ready: no call was made (fix the setup, then check again)
  reason?: string          // the operator's reason, when dismissed
  running?: { review: number; since: string }  // while one runs
  flagged?: string         // plain words: the material reads like an instruction to the model (review.json material_flagged)
}
export interface FollowUp {
  id: string               // F1, F2, …
  qid: string              // the question it follows up
  question: string
  why: string
  status: 'open' | 'answered' | 'dismissed'
  current: boolean         // from the check on the session as it is now (else shown, out of date)
  kept?: boolean           // settled in an earlier check and kept (its id R<check>.<id>): it goes into the record too
  answer?: string          // the requester's words ("I don't know" settles it)
  reason?: string          // the operator's reason for dismissing it
}
// What an answer to a follow-up said, by the same checks as the other answers.
export interface FollowUpNotes { refusal?: string; instruction: boolean; people: boolean }
export interface Sufficiency {
  threshold: Threshold
  review: Review
  followups: FollowUp[]
  kept: FollowUp[]         // settled in earlier checks and not asked again: never dropped
  checks_cost_usd?: number // what the session's checks cost, at list price (0 in a rehearsal); absent if none ran
  // What stops a decision now, in one plain line with the fix; fix: the question to answer, when that is the fix.
  gate: { ok: boolean; code?: string; message?: string; fix?: string }
  notes?: FollowUpNotes    // sufficiency.answerFollowup only
}

export interface GateInstruction {
  instruction_id: string
  instructor_id: string
  instructor_role: string
  record_type: 'GATE'
  product_id: string
  payload: { gate: string; outcome: Outcome; date: string; conditions?: string; reason?: string; approver?: string; packet_sha256?: string; request_sha256?: string; [key: string]: unknown }
}

export interface Receipt {
  record_id: string
  status: string
  outcome: Outcome
  written_at: string
  chain_ok: boolean
  conditions?: string
  reason?: string
  decided_by?: string      // as typed: PRD Builder cannot check identities (Registrar sign-in is subtask T10)
  instructed_by?: string
  instructor_role?: string
  notify?: string[]        // who the Registrar says should be told; PRD Builder tells no one
  /** B81: whether who decided was on the approver list in Set up when it was recorded. The app's own mark, kept in the
   *  session's event, not in the sealed record. Absent on a decision recorded before the list existed. */
  on_list?: OnList
  /** When listed: the day that entry was set up (YYYY-MM-DD). */
  list_set_up?: string
  /** B82: the Board member's approval, given outside PRD Builder: kept in the session's event, not in the sealed record.
   *  Absent in a practice run (no real Board) and on a decision recorded before B82. */
  board?: BoardApproval
}

/** B82: whether the Board member's approval was confirmed when the decision was recorded. Confirmed has where the approval
 *  is and the day it was given; not confirmed may say what was wrong (`problem`). `fingerprint` is the SHA-256 of the exact
 *  instruction the request named. PRD Builder cannot check who approved. */
export interface BoardApproval { confirmed: boolean; ref?: string; date?: string; problem?: string; fingerprint?: string }

/** B82: the request to send the Board member: its text, the fingerprint of the exact instruction, and a file name. A
 *  practice run has none (`practice: true`). */
export interface BoardRequest { practice: boolean; fingerprint?: string; text?: string; name?: string }

/** B81: listed (on the approver list), unlisted (a list is set up and they are not on it), no_list (none is set up). */
export type OnList = 'listed' | 'unlisted' | 'no_list'

/** B81: one authorised approver: who they are, their role, and the identifier the AI Governance Board uses for them
 *  (what the Decision records as "On the instruction of"). `set_up` is the day the entry was added or last changed;
 *  the sidecar assigns it, so Set up sends entries without one. */
export interface Approver { name: string; role: string; board_id: string; set_up?: string }

// A stage of the full draft. Once a draft has ended, the stage that was working is 'failed' when the Assembler stopped it
// (its checks, a stage without its files, the cost ceiling, an error) and 'stopped', the neutral mark, when a person,
// PRD Builder's watchdog or an interruption did (D46).
export interface StageRow { key: string; label: string; state: 'waiting' | 'running' | 'done' | 'stopped' | 'failed' | 'skipped'; seconds?: number; note?: string; cost_usd?: number }  // cost_usd: what the step cost at list price (C-0088)

export interface RunProgress {
  session_id?: string  // on run.progress / run.ended events, so a screen can ignore another session's run
  run_id: string       // '' until the orchestrator has made its run folder
  attempt: number
  mode: RunMode
  status: string       // RUNNING | COMPLETE | STOPPED | INTERRUPTED, in the desktop app and the browser mock alike
  rows: StageRow[]
  elapsed_s: number
  cost_usd: number
  /** False when a step has tokens but no list price in the pricing table: the total is then "cost unavailable" (C-0088). */
  cost_known?: boolean
  tokens: number
  ceiling: number
  stop_reason?: { raw: string; plain: string }  // raw: the home folder as ~ (%USERPROFILE%), never the user's name
  ended_by?: 'operator' | 'watchdog' | 'interruption' | 'assembler'  // who ended a draft that did not finish (D46)
  note?: string  // e.g. "Complete — nothing submitted" (the orchestrator's PUSHED, without --repo)
  effort?: Effort  // what the run was started with
}

export interface CheckRow { name: string; plain: string; blocking: boolean; pass: boolean; checked: number; findings: number }

export interface RunFiles {
  run_id: string
  mode: RunMode
  status: string       // COMPLETE, or STOPPED / INTERRUPTED with partial files
  partial: boolean
  decision?: Receipt   // the decision the draft ran under, conditions included
  summary: { minutes: number; cost_usd: number; checks_passed: number; checks_total: number; repairs: number; reader_answered: number; reader_total: number
    checked_after_repairs?: number  // the self-repairs made before the last quality-gates pass; absent when none ran
    checks_cost_usd?: number }      // what the session's checks for missing information cost, at list price (D50)
  checks: CheckRow[]
  files: FileEntry[]
  owed: { question: string; owner: string }[]
  /** The reader questions not answered, with the section each draws on and the verdict (missing or unreadable stops a run; uncertain is owed). */
  reader_found?: { n: number; question: string; section: string; verdict: 'missing' | 'uncertain' | 'unreadable' }[]
}

// The paths (registrar_store, shared_folder, models_file) are as the screens say them, the home folder as ~ (on Windows
// %USERPROFILE%), so a shared screen shows no user name; the renderer never sends one back. models_file '' is PRD
// Builder's own (D37), and settings.set { models_file: '' } goes back to it.
export interface Settings {
  operator_name: string
  operator_role: string
  registrar_store: string
  shared_folder: string
  models_file: string
  /** The spending cap in US dollars, at list price: a draft is stopped once its cost reaches it (C-0088). */
  cost_cap_usd: number
  cost_ceiling_tokens: number
  density: 'sharing' | 'working'
  details: boolean
  /** B46: the AI Governance Board member who usually instructs this operator's decisions, filled in at the Decision. */
  board_member: string
  /** B81: the authorised approvers the Decision checks who decided against. Saved as a whole list. */
  approvers: Approver[]
}

// B70: whether an owner passphrase is set, whether the owner has unlocked in this run of the app, and the seconds left
// before another unlock try is allowed (0 when one is). Neither the passphrase nor its hash ever crosses the bridge.
export interface OwnerStatus { has_passphrase: boolean; unlocked: boolean; retry_after: number; /** Only when true: the stored record can't be read, so nothing unlocks until it is reset (owner_corrupt). */ damaged?: boolean }

// Every method, its parameters and its result. `via` says who answers it.
export interface Methods {
  'app.facts': { params: void; result: Facts; via: 'sidecar' }
  'app.preflight': { params: void; result: Preflight; via: 'sidecar' }
  // stale: an unpackaged app whose build is older than its source (`npx electron .` runs the last build); never packaged.
  'app.build': { params: void; result: { stale: boolean }; via: 'main' }
  'settings.get': { params: void; result: Settings; via: 'sidecar' }
  'settings.set': { params: Partial<Settings>; result: Settings; via: 'sidecar' }
  // picked: false when the dialog was cancelled, so nothing changed and nothing is said to have been chosen.
  'settings.pick': { params: { field: 'shared_folder' | 'models_file' }; result: Settings & { picked: boolean }; via: 'main' }
  // B70: only the owner can delete a session. Unlocking lasts until Lock or until the app closes; the sidecar refuses
  // sessions.delete with code owner_only otherwise. setPassphrase needs `current` when one is already set.
  'owner.status': { params: void; result: OwnerStatus; via: 'sidecar' }
  'owner.setPassphrase': { params: { passphrase: string; current?: string }; result: OwnerStatus; via: 'sidecar' }
  'owner.removePassphrase': { params: { current: string }; result: OwnerStatus; via: 'sidecar' }
  'owner.unlock': { params: { passphrase: string }; result: OwnerStatus; via: 'sidecar' }
  'owner.lock': { params: void; result: OwnerStatus; via: 'sidecar' }
  'interview.script': { params: void; result: Script; via: 'sidecar' }
  'interview.check': { params: { qid: string; text: string }; result: CheckResult; via: 'sidecar' }
  'sessions.create': { params: { product: string; requester: string; business_line: string; operator: string; door: Door; language?: string; rehearsal?: boolean; decider?: string; decider_role?: string }; result: Session; via: 'sidecar' }
  'sessions.list': { params: void; result: SessionSummary[]; via: 'sidecar' }
  'sessions.get': { params: { id: string }; result: Session; via: 'sidecar' }
  'sessions.events': { params: { id: string }; result: { events: SessionEvent[]; chain_ok: boolean }; via: 'sidecar' }
  'sessions.saveAnswer': { params: { id: string; qid: string; text: string | null; mode: AnswerMode }; result: Session; via: 'sidecar' }
  'sessions.addSources': { params: { id: string }; result: Session; via: 'main' }
  'sessions.preview': { params: { id: string }; result: Preview; via: 'sidecar' }
  'sessions.delete': { params: { id: string; confirm_product: string }; result: { deleted: boolean }; via: 'sidecar' }
  'sessions.advance': { params: { id: string; to: Stop; skip?: boolean }; result: Session; via: 'sidecar' }
  'sessions.removeSource': { params: { id: string; source_id: string }; result: Session; via: 'sidecar' }
  // The information threshold, the check for missing information and its follow-ups (change sufficiency-threshold).
  'sufficiency.state': { params: { id: string }; result: Sufficiency; via: 'sidecar' }
  'sufficiency.review': { params: { id: string }; result: Sufficiency; via: 'sidecar' }
  // text null or blank: "I don't know", which settles it.
  'sufficiency.answerFollowup': { params: { id: string; followup_id: string; text: string | null }; result: Sufficiency; via: 'sidecar' }
  'sufficiency.dismissFollowup': { params: { id: string; followup_id: string; reason: string }; result: Sufficiency; via: 'sidecar' }
  // After the check failed twice on the session as it is now: go on without it, only with a reason.
  'sufficiency.dismissReview': { params: { id: string; reason: string }; result: Sufficiency; via: 'sidecar' }
  'decision.preview': { params: { id: string; outcome: Outcome; approver: string; instructor_id: string; conditions?: string; reason?: string }; result: GateInstruction; via: 'sidecar' }
  // B82: `board` is where the Board member's approval is and the day they gave it, as the operator typed them; both may be blank.
  'decision.record': { params: { id: string; instruction: GateInstruction; board?: { ref?: string; date?: string } }; result: Receipt; via: 'sidecar' }
  'decision.request': { params: { id: string; instruction: GateInstruction }; result: BoardRequest; via: 'sidecar' }
  'decision.saveRequest': { params: { id: string; instruction: GateInstruction }; result: { saved: boolean; name?: string; folder?: string }; via: 'main' }
  'runs.start': { params: { id: string; mode: RunMode }; result: RunProgress; via: 'sidecar' }
  'runs.stop': { params: { id: string }; result: RunProgress; via: 'sidecar' }
  'runs.status': { params: { id: string }; result: RunProgress | null; via: 'sidecar' }
  'files.list': { params: { id: string }; result: RunFiles; via: 'sidecar' }
  // notice: views.py's AI notice line, shown at the top of every document view and export.
  'files.read': { params: { id: string; file_id: string }; result: { text: string; kind: 'md' | 'json' | 'csv' | 'text'; truncated: boolean; notice?: string }; via: 'sidecar' }
  'exports.save': { params: { id: string; file_id?: string; bundle?: 'set' | 'all'; format: ExportFormat; include_intake?: boolean }; result: { saved: boolean; name?: string; folder?: string; left_out?: string[] }; via: 'main' }
  // What a shared copy would include and leave out, before anything is copied.
  'exports.sharePreview': { params: { id: string; include_intake?: boolean }; result: { include: string[]; exclude: string[]; warnings: string[] }; via: 'sidecar' }
  // include_intake: the operator's D22 toggle, off by default; the intake record is copied only when it is true.
  'exports.share': { params: { id: string; include_intake?: boolean }; result: { dest: string; count: number; excluded: string[] }; via: 'sidecar' }
}

export type Method = keyof Methods
export type Params<M extends Method> = Methods[M]['params']
export type Result<M extends Method> = Methods[M]['result']

export interface Events {
  'run.progress': RunProgress
  'run.ended': RunProgress
  'sidecar.down': { message: string }
}
export type EventName = keyof Events

// The allowlists the preload and main enforce. Kept as values so they can be checked at runtime.
export const METHODS: readonly Method[] = [
  'app.facts', 'app.preflight', 'app.build', 'settings.get', 'settings.set', 'settings.pick',
  'owner.status', 'owner.setPassphrase', 'owner.removePassphrase', 'owner.unlock', 'owner.lock',
  'interview.script', 'interview.check',
  'sessions.create', 'sessions.list', 'sessions.get', 'sessions.events', 'sessions.saveAnswer',
  'sessions.addSources', 'sessions.preview', 'sessions.delete', 'sessions.advance', 'sessions.removeSource',
  'sufficiency.state', 'sufficiency.review', 'sufficiency.answerFollowup', 'sufficiency.dismissFollowup', 'sufficiency.dismissReview',
  'decision.preview', 'decision.record', 'decision.request', 'decision.saveRequest',
  'runs.start', 'runs.stop', 'runs.status',
  'files.list', 'files.read', 'exports.save', 'exports.sharePreview', 'exports.share'
] as const

export const MAIN_METHODS: readonly Method[] = ['app.build', 'settings.pick', 'sessions.addSources', 'exports.save', 'decision.saveRequest'] as const

export const EVENTS: readonly EventName[] = ['run.progress', 'run.ended', 'sidecar.down'] as const

export interface PrdBuilderBridge {
  invoke<M extends Method>(method: M, ...params: Params<M> extends void ? [] : [Params<M>]): Promise<Result<M>>
  on<E extends EventName>(event: E, cb: (data: Events[E]) => void): () => void
}

// Errors cross the bridge as { code, message }; message is already plain English.
export interface BridgeError { code: string; message: string }

// What main sends back over IPC for every invoke.
export type Envelope = { ok: true; result: unknown } | { ok: false; error: BridgeError }
