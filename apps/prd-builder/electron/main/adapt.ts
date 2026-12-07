// Serves every "sidecar" method of the bridge contract (shared/bridge.ts) from the
// Python sidecar (service/README.md): renames params (id → session_id, …), makes the
// calls a screen's one request needs, and reshapes the replies to the bridge types
// exactly — nothing extra reaches the renderer, and nothing is made up. Replies the
// tests hold these to: tests/fixtures/sidecar/replies.json (scripts/capture_sidecar_replies.py).
import type {
  AnswerMode, BoardApproval, CheckResult, Coverage, DecisionState, DraftState, Effort, EffortLevel, ExportFormat, Facts, FileEntry, FollowUp, GateInstruction,
  Method, OwnerStatus, Params, Preflight, Preview, QuestionStatus, Receipt, Result, Review, ReviewState, RunFiles, RunProgress, Session, SessionSummary, Settings,
  Stop, Sufficiency, ThresholdQuestion
} from '../../shared/bridge'
import { needsFrom } from '../../shared/needs'

export type Call = (method: string, params?: Record<string, unknown>) => Promise<unknown>
export interface Ctx {
  call: Call
  log?: (line: string) => void
  /** A path as the screens say it (main: the home folder as ~, or %USERPROFILE% on Windows; log.ts shownPath). */
  shown?: (path: string) => string
  /** Text with paths anywhere in it, the home folder written the same way (log.ts shownText): a stop reason's raw words. */
  shownText?: (text: string) => string
}
export type SidecarMethod = Exclude<Method, 'app.build' | 'settings.pick' | 'sessions.addSources' | 'exports.save' | 'decision.saveRequest'>
type Raw = Record<string, any> // sidecar JSON; its shapes are held by the fixture tests

/** Longer limits for calls that run a subprocess; everything else gets 30 s. */
export const TIMEOUTS: Record<string, number> = {
  'app.preflight': 45_000, 'doors.ingestPreview': 330_000, 'decision.record': 60_000, 'runs.start': 60_000,
  'runs.stop': 45_000, 'exports.bundle': 180_000, 'exports.share': 180_000,
  // The check for missing information may read the documents again first (up to 5 minutes), and its model call has 15
  // (sufficiency.REVIEW_TIMEOUT; threshold.TIMEOUT_S 16): the screens wait a little longer than the sidecar does.
  'sufficiency.state': 330_000, 'sufficiency.review': 1_290_000, 'sufficiency.answerFollowup': 330_000,
  'sufficiency.dismissFollowup': 330_000, 'sufficiency.dismissReview': 330_000, 'sessions.advance': 330_000,
  'decision.preview': 330_000
}

const code = (e: unknown) => (e as { code?: string })?.code
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const iso = (v: unknown) => (typeof v === 'number' ? new Date(v * 1000).toISOString() : str(v))

const modeOf = (m: unknown): AnswerMode => (m === 'form' ? 'form' : 'guided') // the sidecar says interview | form | combined
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

const KINDS = new Set(['md', 'json', 'csv', 'dir', 'zip', 'text'])
const EXPORTS = new Set<string>(['md', 'pdf', 'docx', 'zip', 'json', 'csv'])
// What each kind of file may be saved as (bridge.ts), when a sidecar names the kind but not the formats.
export const FORMATS: Record<string, ExportFormat[]> = { md: ['md', 'pdf', 'docx'], json: ['json'], csv: ['csv'], dir: ['zip'] }

const DRAFT_STATES = new Set<string>(['drafted', 'from_interview', 'cut_off', 'checks_failed', 'checks_passed'])
const LEVELS = new Set<string>(['low', 'medium', 'high', 'xhigh', 'max'])

/** The effort a draft runs at (D41): a level the sidecar names, where it came from, and what to expect at it. A level
 *  the screens do not know is shown as not known, never guessed. */
export function effortOf(e: Raw | undefined): Effort {
  const level = LEVELS.has(e?.['level']) ? (e!['level'] as EffortLevel) : undefined
  const out: Effort = { from: level && (e!['from'] === 'models' || e!['from'] === 'claude_code') ? e!['from'] : 'unknown' }
  if (level) out.level = level
  const x: Raw | undefined = e?.['expected']
  if (level && x && typeof x === 'object' && typeof x['minutes'] === 'number') {
    out.expected = { minutes: x['minutes'], cost: str(x['cost']), basis: str(x['basis']), estimated: x['estimated'] !== false }
    if (typeof x['minutes_to'] === 'number' && x['minutes_to'] > x['minutes']) out.expected.minutes_to = x['minutes_to']
    if (typeof x['cost_usd'] === 'number') out.expected.cost_usd = x['cost_usd']  // B78: what the spending cap is compared with
  }
  // B78: what a draft from uploaded documents takes (one measured run); a part that is not what it should be drops it all.
  const d: Raw | undefined = e?.['documents']
  if (level && d && typeof d === 'object' && LEVELS.has(d['level']) && typeof d['minutes'] === 'number' && typeof d['cost_usd'] === 'number'
    && typeof d['quote_usd'] === 'number' && typeof d['quote'] === 'string' && typeof d['basis'] === 'string')
    out.documents = { level: d['level'] as EffortLevel, minutes: d['minutes'], cost_usd: d['cost_usd'], finished: d['finished'] === true, quote: d['quote'], quote_usd: d['quote_usd'], basis: d['basis'] }
  const c: Raw | undefined = e?.['check']  // the check for missing information, live, at this level (D58)
  if (level && c && typeof c === 'object' && typeof c['seconds'] === 'number')
    out.check = { seconds: c['seconds'], cost: str(c['cost']), basis: str(c['basis']), estimated: c['estimated'] !== false }
  if (LEVELS.has(e?.['ignored'])) out.ignored = e!['ignored'] as EffortLevel
  return out
}

export function fileEntry(f: Raw): FileEntry {
  const out: FileEntry = { id: str(f['id']) || str(f['rel_path']), role: str(f['role']), name: str(f['name']) || str(f['rel_path']).split('/').pop()!,
    bytes: Number(f['bytes']), sha256: str(f['sha256']), personal: !!f['personal'], shareable: !!f['shareable'] }
  if (KINDS.has(f['kind'])) out.kind = f['kind']
  const formats = Array.isArray(f['formats']) ? strings(f['formats']).filter((x) => EXPORTS.has(x)) as ExportFormat[] : out.kind && FORMATS[out.kind]
  if (formats) out.formats = [...formats]
  if (typeof f['partial'] === 'boolean') out.partial = f['partial']
  if (DRAFT_STATES.has(f['draft_state'])) out.draft_state = f['draft_state'] as DraftState
  return out
}

export function summaryOf(s: Raw): SessionSummary {
  return { id: s['session_id'], product: s['product'], door: s['door'], stop: s['stop'] as Stop, status: s['status'],
    created_at: s['created_at'], updated_at: s['updated_at'], rehearsal: s['rehearsal'] === true }
}

/** The Registrar's record (or, without it, the sidecar's summary `fallback`), and who decided, instructed and should be
 *  told: the sidecar's own words in `who` first (decision.record / decision.receipt), else the record's fields. */
export function receiptOf(record: Raw | null | undefined, verifyOk: boolean, fallback: Raw = {}, who: Raw = {}): Receipt {
  const pl: Raw = record?.['payload'] ?? fallback['payload'] ?? {}
  const r: Receipt = { record_id: str(record?.['record_id'] ?? fallback['record_id']), status: str(record?.['status'] ?? fallback['status']),
    outcome: pl['outcome'] ?? fallback['outcome'], written_at: iso(record?.['written_at'] ?? fallback['written_at'] ?? fallback['recorded_at']), chain_ok: verifyOk }
  const first = (...v: unknown[]) => v.find((x) => typeof x === 'string' && x !== '') as string | undefined
  const fields = { conditions: first(pl['conditions'], fallback['conditions']), reason: first(pl['reason'], fallback['reason']),
    decided_by: first(who['decided_by'], fallback['decided_by'], pl['approver']),
    instructed_by: first(who['instructed_by'], fallback['instructed_by'], record?.['instructor_id']),
    instructor_role: first(who['instructor_role'], fallback['instructor_role'], record?.['instructor_role']) }
  for (const [k, v] of Object.entries(fields)) if (v) r[k as keyof typeof fields] = v
  const notify = who['notify'] ?? fallback['notify']
  if (Array.isArray(notify)) r.notify = strings(notify)
  // B81: the approver-list mark the sidecar kept when it recorded the decision; none on one recorded before it existed.
  const on = first(who['on_list'], fallback['on_list'])
  if (on === 'listed' || on === 'unlisted' || on === 'no_list') {
    r.on_list = on
    const since = first(who['list_set_up'], fallback['list_set_up'])
    if (on === 'listed' && since) r.list_set_up = since
  }
  // B82: the Board approval's mark the sidecar kept; none in a practice run or on a decision recorded before it existed.
  const confirmed = who['board_confirmed'] ?? fallback['board_confirmed']
  if (typeof confirmed === 'boolean') {
    const board: BoardApproval = { confirmed }
    const ref = first(who['board_ref'], fallback['board_ref'])
    const date = first(who['board_date'], fallback['board_date'])
    const problem = first(who['board_problem'], fallback['board_problem'])
    const fingerprint = first(who['board_request_sha256'], fallback['board_request_sha256'])
    if (confirmed && ref) board.ref = ref
    if (confirmed && date) board.date = date
    if (!confirmed && problem) board.problem = problem
    if (fingerprint) board.fingerprint = fingerprint
    r.board = board
  }
  return r
}

const STATES = new Set<string>(['none', 'unlocks', 'returned', 'conflict', 'stale', 'skipped'])

export function sessionOf(s: Raw, decision?: Receipt): Session {
  const people: Raw = s['people'] ?? {}
  const out: Session = { ...summaryOf(s), trace_id: s['trace_id'], requester: str(people['requester']), business_line: s['business_line'],
    operator: str(people['operator']), language: s['language'],
    ...(people['decider'] ? { decider: str(people['decider']) } : {}), ...(people['decider_role'] ? { decider_role: str(people['decider_role']) } : {}),
    answers: (s['answers'] as Raw[]).map((a) => ({ qid: a['qid'], text: a['answer'], mode: modeOf(a['mode']), flags: a['flags'] ?? [] })),
    // The sidecar's own list of the documents added (their names without the copy's NN_ prefix), else its file rows.
    sources: (Array.isArray(s['sources']) ? s['sources'] as Raw[] : (s['files'] as Raw[]).filter((f) => f['role'] === 'input')).map(fileEntry),
    decision_state: (STATES.has(s['decision_state']) ? s['decision_state'] : 'none') as DecisionState }
  if (out.decision_state === 'stale') out.decision_stale_cause = ['intake_wording', 'check_added'].includes(s['decision_stale_cause']) ? s['decision_stale_cause'] : 'changed'
  if (out.decision_stale_cause === 'changed' && ['answer', 'source', 'both'].includes(s['decision_stale_change'])) out.decision_stale_change = s['decision_stale_change']
  if (decision) out.decision = decision
  return out
}

async function session(ctx: Ctx, id: string): Promise<Session> {
  const raw = (await ctx.call('sessions.get', { session_id: id })) as Raw
  if (raw['status'] === 'open' || raw['purged_at']) return sessionOf(raw)
  try {
    const r = (await ctx.call('decision.receipt', { session_id: id })) as Raw
    return sessionOf(raw, receiptOf(r['record'], !!r['verify']?.['ok'], r['decision'], r))
  } catch (e) {
    if (code(e) === 'no_decision') return sessionOf(raw)
    throw e
  }
}

/** The settings, their paths as the screens say them (`shown`): the renderer only shows a path, never sends one. */
export function settingsOf(s: Raw, shown: (path: string) => string = (p) => p): Settings {
  return { operator_name: str(s['operator']), operator_role: str(s['operator_role']), registrar_store: shown(str(s['registrar_store'])),
    shared_folder: shown(str(s['shared_folder'])), models_file: shown(str(s['models_file'])), cost_cap_usd: Number(s['cost_cap_usd'] ?? 0), cost_ceiling_tokens: Number(s['cost_ceiling_tokens'] ?? 0),
    density: (s['density'] ?? s['view_mode']) === 'working' ? 'working' : 'sharing', details: s['details'] === true,
    board_member: str(s['board_member']),
    // B81: the approver list, an entry kept only if it has all three (the sidecar refuses one without)
    approvers: (Array.isArray(s['approvers']) ? s['approvers'] as Raw[] : []).filter((a) => a && str(a['name']) && str(a['role']) && str(a['board_id']))
      .map((a) => ({ name: str(a['name']), role: str(a['role']), board_id: str(a['board_id']), ...(str(a['set_up']) ? { set_up: str(a['set_up']) } : {}) })) }
}

/** The paths only a dialog chooses (settings.pick, in main): the renderer may only empty them (D48). */
const PICKED_ONLY: Record<string, string> = { models_file: 'the models file', shared_folder: 'the shared folder' }

/** Every field is checked before any is written, so a setting the sidecar cannot keep is refused, not dropped. The
 *  Registrar store is the app's own (D23): Settings shows it and never changes it. The renderer never sends a path: the
 *  models file and the shared folder are set only from the dialog settings.pick opens, and here only emptied (D48). */
async function setSettings(ctx: Ctx, p: Partial<Settings>): Promise<Settings> {
  const have = (await ctx.call('settings.get')) as Raw
  const writes: [string, unknown][] = []
  for (const [field, value] of Object.entries(p ?? {})) {
    if (field === 'registrar_store') throw { code: 'read_only', message: 'The Registrar store is PRD Builder’s own, so it is not changed in Set up. Nothing was saved.' }
    if (field in PICKED_ONLY && value !== '') throw { code: 'pick_only', message: `PRD Builder sets ${PICKED_ONLY[field]} only from the window that chooses it, so nothing was saved. Choose it in Set up.` }
    const key = field === 'operator_name' ? 'operator' : field === 'density' && !('density' in have) ? 'view_mode' : field
    if (key !== 'operator' && !(key in have)) throw { code: 'bad_setting', message: `PRD Builder cannot keep the setting “${field}”, so nothing was saved.` }
    writes.push([key, value])
  }
  for (const [key, value] of writes) await ctx.call('settings.set', { key, value })
  return settingsOf((await ctx.call('settings.get')) as Raw, ctx.shown)
}

export function preflightOf(p: Raw): Preflight {
  const reads: Raw = p['extractors']?.['reads'] ?? {}
  const problems: string[] = []
  if (!p['python']?.['ok']) problems.push(`PRD Builder needs Python 3.9 or later; this Mac has ${p['python']?.['version']}.`)
  if (!p['yaml']?.['ok']) problems.push('PyYAML is not installed for this Python, so PRD Builder cannot read the agents’ files. Ask for PyYAML to be installed.')
  if (!p['claude']?.['ok']) problems.push(`${p['claude']?.['message'] ?? 'The claude command was not found.'} Rehearsals still work; a live draft needs it.`)
  if (!p['repo']?.['ok']) problems.push(`Some of the agents’ files are missing from ${p['repo']?.['root']}: ${(p['repo']?.['missing'] ?? []).join(', ')}.`)
  if (!reads['.docx']) problems.push('Word documents (.docx) cannot be read on this Mac yet: python-docx or pandoc is needed. Save them as .md meanwhile.')
  if (!reads['.pdf']) problems.push('PDFs cannot be read on this Mac yet: pypdf is needed for PRD Builder’s Python. Save them as .md meanwhile.')
  if (p['data_root'] && !p['data_root']['private']) problems.push('PRD Builder’s own folder can be read by other users of this Mac.')
  const claude: Preflight['claude'] = { ok: !!p['claude']?.['ok'] }
  if (p['claude']?.['version']) claude.version = p['claude']['version']
  if (p['claude']?.['path']) claude.path = p['claude']['path']
  const models: Raw = p['live']?.['models'] ?? {}
  const draft = { ready: p['draft']?.['ready'] === true, problems: strings(p['draft']?.['problems']) }
  problems.push(...draft.problems)
  return { ok: !!p['ready']?.['interview'], python: { ok: !!p['python']?.['ok'], version: str(p['python']?.['version']), executable: str(p['python']?.['executable']) },
    yaml: !!p['yaml']?.['ok'], claude, draft, repo: { ok: !!p['repo']?.['ok'], root: str(p['repo']?.['root']) }, extractors: { md: !!reads['.md'], docx: !!reads['.docx'], pdf: !!reads['.pdf'] },
    live: { ready: p['live']?.['ready'] === true, problems: strings(p['live']?.['problems']),
      models: { file: str(models['file']), default: models['default'] === true, ids: strings(models['ids']), effort: effortOf(models['effort']),
        ...(typeof models['review'] === 'string' && models['review'] ? { review: models['review'] } : {}) } },
    problems }
}

export function coverageOf(i: Raw): Coverage {
  // covered_sections: the required sections covered, so "covers N of 24" is its length; gaps: the required ones missing.
  return { covered: i['covered_sections'] ?? [], missing: i['gaps'] ?? [], total: Number(i['coverage']?.['total']),
    // The ingest report names the stored copy (01_name.md); show the document's own name, as the sources list does.
    anomalies: (i['anomalies'] as Raw[] ?? []).map((a) => ({ source: str(a['source']).replace(/^\d{2}_/, ''), line: str(a['text']) })), ask: strings(i['questions_to_ask']),
    fills: Object.fromEntries(Object.entries((i['fills'] ?? {}) as Raw).map(([k, v]) => [k, strings(v)])) }
}

async function preview(ctx: Ctx, id: string): Promise<Preview> {
  const pv = (await ctx.call('sessions.preview', { session_id: id })) as Raw
  const f: Raw = pv['facts'] ?? {}
  const out: Preview = { needs: needsFrom({ t6: f['t6'] ?? [], dont_know: f['dont_know'] ?? [], sources: Number(f['sources'] ?? 0) }), t6_qids: strings(f['t6']) }
  if (pv['brief']) out.brief_md = pv['brief']['markdown']
  if (pv['packet']) { out.packet_md = pv['packet']['markdown']; out.packet_sha256 = pv['packet']['sha256'] }
  if (typeof pv['request_sha256'] === 'string') out.request_sha256 = pv['request_sha256']
  if (pv['door'] === 'document' || pv['door'] === 'combined') {
    try {
      out.coverage = coverageOf((await ctx.call('doors.ingestPreview', { session_id: id })) as Raw)
    } catch (e) {
      if (code(e) !== 'no_sources') throw e
    }
  }
  return out
}

const QIDS = Array.from({ length: 10 }, (_, i) => `q${i + 1}`)
const STATUSES = new Set<string>(['answered', 'dont_know', 'from_document', 'thin', 'missing'])
const REVIEW_STATES = new Set<string>(['none', 'running', 'current', 'stale', 'failed', 'dismissed'])
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

/** The threshold, the check for missing information and its follow-ups (service/threshold.py): the Assembler's check as
 *  the questions in order, each marked core and blocking from its own lists; the gate's one line and, when the fix is to
 *  answer a question, which one. Nothing is decided here. */
export function sufficiencyOf(r: Raw): Sufficiency {
  const th: Raw = r['threshold'] ?? {}
  const core = strings(th['core'])
  const blocking = strings(th['blocking'])
  const qs: Raw = th['questions'] ?? {}
  const questions: ThresholdQuestion[] = QIDS.filter((q) => qs[q]).map((q) => {
    const x: Raw = qs[q]
    const out: ThresholdQuestion = { qid: q, status: (STATUSES.has(x['status']) ? x['status'] : 'missing') as QuestionStatus, sections: strings(x['sections']),
      why: str(x['why']), core: core.includes(q), blocks: blocking.includes(q) }
    if (x['source'] === 'answer' || x['source'] === 'document') out.source = x['source']
    return out
  })
  const doc: Raw = r['document'] ?? {}
  const rv: Raw = r['review'] ?? {}
  const review: Review = { state: (REVIEW_STATES.has(rv['state']) ? rv['state'] : 'none') as ReviewState, mode: rv['mode'] === 'live' ? 'live' : 'rehearsal',
    failures: Number(rv['failures'] ?? 0), can_dismiss: rv['can_dismiss'] === true, on_material: Number(rv['on_material'] ?? 0), cap: Number(rv['cap'] ?? 3) }
  for (const k of ['review', 'rubric_version', 'seconds', 'cost_usd'] as const) { const v = num(rv[k]); if (v !== undefined) review[k] = v }
  for (const k of ['at', 'model_id', 'error', 'error_kind', 'reason', 'flagged'] as const) if (typeof rv[k] === 'string' && rv[k]) review[k] = rv[k]
  if (rv['running'] && typeof rv['running'] === 'object') review.running = { review: Number(rv['running']['review']), since: str(rv['running']['since']) }
  const item = (f: Raw): FollowUp => {
    const out: FollowUp = { id: str(f['id']), qid: str(f['qid']), question: str(f['question']), why: str(f['why']),
      status: f['status'] === 'answered' || f['status'] === 'dismissed' ? f['status'] : 'open', current: f['current'] === true }
    if (f['kept'] === true) out.kept = true
    if (typeof f['answer'] === 'string') out.answer = f['answer']
    if (typeof f['reason'] === 'string') out.reason = f['reason']
    return out
  }
  const followups: FollowUp[] = (Array.isArray(r['followups']) ? r['followups'] as Raw[] : []).map(item)
  const kept: FollowUp[] = (Array.isArray(r['kept']) ? r['kept'] as Raw[] : []).map(item)
  const g: Raw = r['gate'] ?? {}
  const gate: Sufficiency['gate'] = { ok: g['ok'] === true }
  if (!gate.ok) {
    if (typeof g['code'] === 'string') gate.code = g['code']
    if (typeof g['message'] === 'string') gate.message = g['message']
    if (g['code'] === 'threshold_not_met' && blocking[0]) gate.fix = blocking[0]
  }
  const out: Sufficiency = { threshold: { met: th['threshold_met'] === true, blocking, summary: str(th['summary']), rules_version: Number(th['rules_version'] ?? 0),
    questions, document: { door: doc['door'] === true, sources: doc['sources'] === true, read: doc['read'] === true } }, review, followups, kept, gate }
  const cost = num(r['checks_cost_usd'])
  if (cost !== undefined) out.checks_cost_usd = cost
  const tb: Raw | null = r['threshold_block'] ?? null
  if (tb && typeof tb['message'] === 'string') out.threshold.block = { code: str(tb['code']), message: tb['message'] }
  const c: Raw | undefined = r['check']
  if (c && typeof c === 'object')
    out.notes = { instruction: c['instruction_like'] === true, people: c['mentions_people'] === true, ...(typeof c['refusal'] === 'string' && c['refusal'] ? { refusal: c['refusal'] } : {}) }
  return out
}

/** The instruction exactly as the sidecar built it, every key of it: the preview is the record the Registrar writes. */
export function instructionOf(i: Raw): GateInstruction {
  return structuredClone(i) as GateInstruction
}

const ENDED_BY = new Set<string>(['operator', 'watchdog', 'interruption', 'assembler'])

/** `text`: the raw stop reason may hold the orchestrator's paths (TERM-01 lists files), so the home folder is written as
 *  the screens write it before it reaches them (review of D48). */
export function progressOf(r: Raw, withSession = false, text: (t: string) => string = (t) => t): RunProgress {
  // The sidecar says running | complete | stopped | interrupted; the screens (and the mock) use the orchestrator's
  // upper-case words, so the same word is passed in upper case: RUNNING | COMPLETE | STOPPED | INTERRUPTED.
  const out: RunProgress = { run_id: str(r['run_id']), attempt: Number(r['attempt']), mode: r['mode'], status: str(r['status']).toUpperCase(),
    rows: (r['rows'] as Raw[] ?? []).map((w) => {
      const row: RunProgress['rows'][number] = { key: w['key'], label: w['label'], state: w['state'] }
      if (w['seconds'] !== undefined && w['seconds'] !== null) row.seconds = Number(w['seconds'])
      if (w['note']) row.note = w['note']
      if (typeof w['cost_usd'] === 'number') row.cost_usd = w['cost_usd']
      return row
    }),
    elapsed_s: Number(r['elapsed_s'] ?? 0), cost_usd: Number(r['cost_usd'] ?? 0), tokens: Number(r['tokens'] ?? 0), ceiling: Number(r['ceiling'] ?? 0) }
  if (r['cost_known'] === false) out.cost_known = false
  if (r['stop_reason']) out.stop_reason = { raw: text(str(r['stop_reason']['raw'])), plain: str(r['stop_reason']['plain']) }
  if (ENDED_BY.has(r['ended_by'])) out.ended_by = r['ended_by']  // D46: who ended a draft that did not finish
  if (r['note']) out.note = str(r['note'])
  if (r['effort'] && typeof r['effort'] === 'object') out.effort = effortOf(r['effort'])
  if (withSession && r['session_id']) out.session_id = r['session_id']
  return out
}

/** The decision a draft ran under: a receipt reply ({record, verify, decision}) or the sidecar's flat summary. */
export function decisionOf(d: Raw): Receipt {
  return 'record' in d ? receiptOf(d['record'], !!d['verify']?.['ok'], d['decision'] ?? d, d) : receiptOf(null, !!(d['verify_ok'] ?? d['chain_ok'] ?? d['verify']?.['ok']), d, d)
}

export function filesOf(f: Raw): RunFiles {
  const s: Raw = f['summary'] ?? {}
  const n = (k: string) => Number(s[k] ?? 0)
  // Only a finished draft had files before the sidecar said which attempt they came from; a mode it does not name is
  // treated as a rehearsal, so the watermark errs on the side of showing.
  const out: RunFiles = { run_id: str(f['run_id']), mode: f['mode'] === 'live' ? 'live' : 'rehearsal', status: (str(f['status']) || 'complete').toUpperCase(),
    partial: f['partial'] === true,
    summary: { minutes: n('minutes'), cost_usd: n('cost_usd'), checks_passed: n('checks_passed'), checks_total: n('checks_total'), repairs: n('repairs'), reader_answered: n('reader_answered'), reader_total: n('reader_total'),
      ...(typeof s['checked_after_repairs'] === 'number' ? { checked_after_repairs: s['checked_after_repairs'] } : {}),
      ...(typeof s['checks_cost_usd'] === 'number' ? { checks_cost_usd: s['checks_cost_usd'] } : {}) },
    checks: (f['checks'] as Raw[] ?? []).map((c) => ({ name: c['name'], plain: c['plain'], blocking: !!c['blocking'], pass: !!c['pass'], checked: Number(c['checked']), findings: Number(c['findings']) })),
    files: (f['files'] as Raw[] ?? []).map(fileEntry), owed: (f['owed'] as Raw[] ?? []).map((o) => ({ question: o['question'], owner: o['owner'] })) }
  // The reader questions not answered (B73), when the sidecar names them; an older reply has none.
  if (Array.isArray(f['reader_found']))
    out.reader_found = (f['reader_found'] as Raw[]).filter((q) => q && typeof q === 'object').map((q) => ({
      n: Number(q['n']), question: str(q['question']), section: str(q['section']),
      verdict: q['verdict'] === 'missing' || q['verdict'] === 'uncertain' ? q['verdict'] : 'unreadable' }))
  if (f['decision'] && typeof f['decision'] === 'object') out.decision = decisionOf(f['decision'])
  return out
}

const ownerOf = (r: Raw): OwnerStatus => ({ has_passphrase: r['has_passphrase'] === true, unlocked: r['unlocked'] === true, retry_after: Number(r['retry_after'] ?? 0), ...(r['damaged'] === true ? { damaged: true } : {}) })

type Adapter<M extends SidecarMethod> = (ctx: Ctx, p: Params<M>) => Promise<Result<M>>
const sid = (p: { id: string }) => ({ session_id: p.id })

export const ADAPTERS: { [M in SidecarMethod]: Adapter<M> } = {
  'app.facts': async (ctx) => {
    const f = (await ctx.call('app.facts')) as Raw
    return { questions: f['questions'], reader_questions: f['reader_questions'], gates: f['gates'], blocking_gates: f['blocking_gates'], w0_checks: f['intake_checks'], sections: f['standard_sections'] } satisfies Facts
  },
  'app.preflight': async (ctx) => preflightOf((await ctx.call('app.preflight')) as Raw),
  'settings.get': async (ctx) => settingsOf((await ctx.call('settings.get')) as Raw, ctx.shown),
  'settings.set': setSettings,
  // B70: the sidecar answers in the shape the renderer reads; only these three fields pass.
  'owner.status': async (ctx) => ownerOf((await ctx.call('owner.status')) as Raw),
  'owner.setPassphrase': async (ctx, p) => ownerOf((await ctx.call('owner.setPassphrase', { passphrase: p.passphrase, ...(p.current === undefined ? {} : { current: p.current }) })) as Raw),
  'owner.removePassphrase': async (ctx, p) => ownerOf((await ctx.call('owner.removePassphrase', { current: p.current })) as Raw),
  'owner.unlock': async (ctx, p) => ownerOf((await ctx.call('owner.unlock', { passphrase: p.passphrase })) as Raw),
  'owner.lock': async (ctx) => ownerOf((await ctx.call('owner.lock')) as Raw),
  'interview.script': async (ctx) => {
    const s = (await ctx.call('interview.script')) as Raw
    return { notice: s['notice'], refusal: s['refusal'], questions: (s['questions'] as Raw[]).map((q) => ({ id: q['id'], text: q['text'] })) }
  },
  'interview.check': async (ctx, p) => {
    const c = (await ctx.call('interview.check', { qid: p.qid, text: p.text })) as Raw
    // The refusal travels in `refusal`; the messages are the other flags' words, as the mock gives them.
    const r: CheckResult = { dont_know: !!c['dont_know'], judgment: !!c['judgment'], t6: !!c['t6'], instruction_like: !!c['instruction_like'],
      messages: (c['messages'] as Raw[]).filter((m) => m['flag'] !== 'judgment').map((m) => str(m['text'])) }
    if (c['refusal']) r.refusal = c['refusal']
    if (c['answer']) r.answer = c['answer'] as CheckResult['answer']
    return r
  },
  'sessions.create': async (ctx, p) => {
    // Rehearsal is the default (D12): a live draft is only ever asked for in so many words.
    return sessionOf((await ctx.call('sessions.create', { product: p.product, requester: p.requester, business_line: p.business_line,
      operator: p.operator, door: p.door, language: p.language ?? 'en', rehearsal: p.rehearsal ?? true,
      ...(p.decider ? { decider: p.decider } : {}), ...(p.decider_role ? { decider_role: p.decider_role } : {}) })) as Raw)
  },
  'sessions.list': async (ctx) => ((await ctx.call('sessions.list')) as Raw[]).filter((s) => !s['purged_at']).map(summaryOf),
  'sessions.get': (ctx, p) => session(ctx, p.id),
  'sessions.events': async (ctx, p) => {
    const e = (await ctx.call('sessions.events', sid(p))) as Raw
    return { events: (e['events'] as Raw[]).map((x) => ({ seq: x['seq'], ts: x['ts'], kind: x['kind'], actor_role: x['actor_role'], payload: x['payload'] })), chain_ok: !!e['verify']?.['ok'] }
  },
  'sessions.saveAnswer': async (ctx, p) => {
    await ctx.call('sessions.saveAnswer', { session_id: p.id, qid: p.qid, text: p.text, mode: p.mode === 'form' ? 'form' : 'interview' })
    return session(ctx, p.id)
  },
  'sessions.preview': (ctx, p) => preview(ctx, p.id),
  'sessions.delete': async (ctx, p) => {
    const s = (await ctx.call('sessions.get', sid(p))) as Raw
    if (p.confirm_product !== s['product']) throw { code: 'confirm', message: 'Type the idea’s working name exactly to delete this session.' }
    await ctx.call('sessions.delete', sid(p))
    return { deleted: true }
  },
  'sessions.advance': async (ctx, p) => {
    await ctx.call('sessions.advance', { session_id: p.id, to: p.to, ...(p.skip ? { skip: true } : {}) })
    return session(ctx, p.id)
  },
  'sessions.removeSource': async (ctx, p) => {
    await ctx.call('sessions.removeSource', { session_id: p.id, source_id: p.source_id })
    return session(ctx, p.id)
  },
  'sufficiency.state': async (ctx, p) => sufficiencyOf((await ctx.call('sufficiency.state', sid(p))) as Raw),
  'sufficiency.review': async (ctx, p) => sufficiencyOf((await ctx.call('sufficiency.review', sid(p))) as Raw),
  'sufficiency.answerFollowup': async (ctx, p) => sufficiencyOf((await ctx.call('sufficiency.answerFollowup',
    { session_id: p.id, followup_id: p.followup_id, text: p.text })) as Raw),
  'sufficiency.dismissFollowup': async (ctx, p) => sufficiencyOf((await ctx.call('sufficiency.dismissFollowup',
    { session_id: p.id, followup_id: p.followup_id, reason: p.reason })) as Raw),
  'sufficiency.dismissReview': async (ctx, p) => sufficiencyOf((await ctx.call('sufficiency.dismissReview', { session_id: p.id, reason: p.reason })) as Raw),
  'decision.preview': async (ctx, p) => {
    const params: Record<string, unknown> = { session_id: p.id, outcome: p.outcome, instructor: p.instructor_id }
    for (const [k, v] of [['approver', p.approver], ['conditions', p.conditions], ['reason', p.reason]] as const) if (v) params[k] = v
    return instructionOf(((await ctx.call('decision.preview', params)) as Raw)['instruction'])
  },
  'decision.request': async (ctx, p) => {
    const r = (await ctx.call('decision.request', { session_id: p.id, instruction_id: p.instruction.instruction_id })) as Raw
    return r['practice'] === true ? { practice: true } : { practice: false, fingerprint: str(r['fingerprint']), text: str(r['text']), name: str(r['name']) }
  },
  'decision.record': async (ctx, p) => {
    // The sidecar writes the instruction it showed in decision.preview, found by its id — never one sent back by the page.
    // B82: where the Board member's approval is and the day they gave it, only when the operator gave them.
    const params: Record<string, unknown> = { session_id: p.id, instruction_id: p.instruction.instruction_id }
    for (const [k, v] of [['board_ref', p.board?.ref], ['board_date', p.board?.date]] as const) if (typeof v === 'string' && v.trim()) params[k] = v.trim()
    const r = (await ctx.call('decision.record', params)) as Raw
    return receiptOf(r['record'], !!r['verify']?.['ok'], { record_id: r['record_id'], status: r['status'], outcome: p.instruction.payload.outcome }, r)
  },
  'runs.start': async (ctx, p) => progressOf((await ctx.call('runs.start', { session_id: p.id, mode: p.mode })) as Raw, false, ctx.shownText),
  'runs.stop': async (ctx, p) => progressOf((await ctx.call('runs.stop', sid(p))) as Raw, false, ctx.shownText),
  'runs.status': async (ctx, p) => {
    const r = (await ctx.call('runs.status', sid(p))) as Raw | null
    return r ? progressOf(r, false, ctx.shownText) : null
  },
  'files.list': async (ctx, p) => filesOf((await ctx.call('files.list', sid(p))) as Raw),
  'files.read': async (ctx, p) => {
    const r = (await ctx.call('files.read', { session_id: p.id, file_id: p.file_id })) as Raw
    // A folder (the machine spec) is read as its listing, plain text.
    const kind = ['md', 'json', 'csv'].includes(r['kind']) ? r['kind'] : 'text'
    // The run's own words can carry absolute paths (run_summary.md's Reason lists a TERM-01 stop's files; gates.py writes
    // the set's path into gate_report.json): the viewer shows the home folder as the screens write it, never the name.
    const out: Result<'files.read'> = { text: (ctx.shownText ?? String)(str(r['text'])), kind, truncated: !!r['truncated'] }
    if (typeof r['notice'] === 'string' && r['notice']) out.notice = r['notice']
    return out
  },
  'exports.sharePreview': async (ctx, p) => {
    const r = (await ctx.call('exports.sharePreview', { session_id: p.id, include_intake: p.include_intake === true })) as Raw
    return { include: strings(r['include']), exclude: strings(r['exclude']), warnings: strings(r['warnings']) }
  },
  'exports.share': async (ctx, p) => {
    // include_intake is the operator's D22 toggle; it is sent every time, false unless switched on.
    const r = (await ctx.call('exports.share', { session_id: p.id, include_intake: p.include_intake === true })) as Raw
    return { dest: (ctx.shown ?? String)(str(r['dest'])), count: Number(r['count']), excluded: r['excluded'] ?? [] }
  }
}

export function isSidecarMethod(m: string): m is SidecarMethod {
  return Object.prototype.hasOwnProperty.call(ADAPTERS, m)
}

export function adapt<M extends SidecarMethod>(ctx: Ctx, method: M, params: Params<M>): Promise<Result<M>> {
  return (ADAPTERS[method] as Adapter<M>)(ctx, params)
}

/** Sidecar events the renderer may hear, reshaped; anything else stays in main. */
export function adaptEvent(name: string, data: unknown, text?: (t: string) => string): unknown {
  if (name === 'run.progress' || name === 'run.ended') return progressOf(data as Raw, true, text)
  return undefined
}
