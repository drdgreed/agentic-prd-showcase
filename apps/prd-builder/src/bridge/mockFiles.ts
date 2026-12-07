// The browser mock's copy of the sidecar's files rules (service/files.py, service/exports.py): the catalogue the Files
// stop lists, with each file's kind and the formats Save may offer; what a draft that stopped left behind (partial),
// each file of the set with what happened to it (draft_state, D43); the AI notice on the documents in set/ and views/;
// the names saved files get; and what a shared copy would hold.
import type { CheckRow, DraftState, ExportFormat, FileEntry, RunFiles, RunProgress } from '../../shared/bridge'

// runwatch.OPERATOR_STOP: what is kept when the operator stops a draft before the quality checks run; and the
// orchestrator's stop when the checks still fail after two self-repairs, with what it kept (runwatch.plain_for).
export const OPERATOR_STOP = 'You stopped the draft. The files it wrote so far are kept below; none has been checked.'
export const GATES_STOP = 'The draft stopped: the quality gates still found problems after two self-repairs (R-04). The files it wrote so far are kept below, with what the quality checks found.'

// views.py's ART50: the first line of every document view and export.
export const DOC_NOTICE = 'You are reading material assembled by an AI system (the Assembler). Every decision it describes belongs to a named person.'

type Kind = NonNullable<FileEntry['kind']>
const FORMATS: Record<string, ExportFormat[]> = { md: ['md', 'pdf', 'docx'], json: ['json'], csv: ['csv'], dir: ['zip'] }

interface Entry { id: string; role: string; name: string; rel: string; kind: Kind; bytes: number; stage: string; personal?: boolean }

// service/files.py catalogue(), in its order; `stage` is the stage of the draft that writes the file.
export const CATALOGUE: readonly Entry[] = [
  { id: 'brief', role: 'requester', name: 'Brief for the requester', rel: 'views/brief.md', kind: 'md', bytes: 2100, stage: 'VIEWS' },
  { id: 'memo', role: 'line_owner', name: 'Decision memo', rel: 'views/decision_memo.md', kind: 'md', bytes: 2600, stage: 'VIEWS' },
  { id: 'gates_view', role: 'risk', name: 'Gates view', rel: 'views/gates_view.md', kind: 'md', bytes: 1800, stage: 'VIEWS' },
  { id: 'gate_report', role: 'risk', name: 'Gate report (every check in full)', rel: 'gate_report.json', kind: 'json', bytes: 9100, stage: 'GATES' },
  { id: 'catalog', role: 'everyone', name: 'Catalog page', rel: 'views/catalog_page.md', kind: 'md', bytes: 1200, stage: 'VIEWS' },
  { id: 'index', role: 'technical', name: 'Index of the set', rel: 'set/Project_Meridian_00_Index.md', kind: 'md', bytes: 3100, stage: 'W1' },
  { id: 'hub', role: 'technical', name: 'PRD hub (H0–H14)', rel: 'set/Project_Meridian_H_Hub.md', kind: 'md', bytes: 41000, stage: 'W1' },
  { id: 's1', role: 'technical', name: 'Design record (S1)', rel: 'set/Project_Meridian_S1_Design.md', kind: 'md', bytes: 22000, stage: 'W2' },
  { id: 's2', role: 'technical', name: 'Evaluation specification (S2)', rel: 'set/Project_Meridian_S2_Evaluation.md', kind: 'md', bytes: 18000, stage: 'W3' },
  { id: 's3', role: 'technical', name: 'Identity, access and security (S3)', rel: 'set/Project_Meridian_S3_Security.md', kind: 'md', bytes: 16000, stage: 'W2' },
  { id: 's4', role: 'technical', name: 'Risk, jurisdiction and compliance (S4)', rel: 'set/Project_Meridian_S4_Risk.md', kind: 'md', bytes: 15000, stage: 'W2' },
  { id: 's5', role: 'technical', name: 'Operations (S5)', rel: 'set/Project_Meridian_S5_Operations.md', kind: 'md', bytes: 12000, stage: 'W3' },
  { id: 's6', role: 'technical', name: 'Iteration and change record (S6)', rel: 'set/Project_Meridian_S6_Change.md', kind: 'md', bytes: 9000, stage: 'W3' },
  { id: 'machine', role: 'technical', name: 'Machine spec folder (M)', rel: 'set/Project_Meridian_M', kind: 'dir', bytes: 58000, stage: 'W3' },
  { id: 'binding', role: 'technical', name: 'Harness binding', rel: 'set/Project_Meridian_Harness_Binding/binding.md', kind: 'md', bytes: 7000, stage: 'W4' },
  { id: 'reader', role: 'technical', name: 'Reader test results', rel: 'reader_test.json', kind: 'json', bytes: 5200, stage: 'READER' },
  { id: 'reader_answers', role: 'technical', name: 'Reader’s answers', rel: 'reader_answers.md', kind: 'md', bytes: 4100, stage: 'READER' },
  { id: 'summary', role: 'technical', name: 'Run summary', rel: 'run_summary.md', kind: 'md', bytes: 1500, stage: 'VIEWS' },
  { id: 'packet', role: 'technical', name: 'Intake record (W0 packet)', rel: 'set/Project_Meridian_W0_Packet.md', kind: 'md', bytes: 3900, stage: 'W0', personal: true }
]

export const CHECKS: readonly CheckRow[] = [
  { name: 'provenance', plain: 'Every line says where it came from', blocking: true, pass: true, checked: 390, findings: 0 },
  { name: 'id_audit', plain: 'Every ID is on the product’s own list', blocking: true, pass: true, checked: 52, findings: 0 },
  { name: 'number_audit', plain: 'Every number is tagged with its source', blocking: false, pass: true, checked: 14, findings: 2 },
  { name: 'link_audit', plain: 'Every link opens', blocking: true, pass: true, checked: 59, findings: 0 },
  { name: 'claims_audit', plain: '“Defensible” is claimed only where the evidence is', blocking: true, pass: true, checked: 30, findings: 0 },
  { name: 'boundary_audit', plain: 'Every “never” has a test', blocking: true, pass: true, checked: 6, findings: 0 },
  { name: 'invariant_audit', plain: 'Every rule it must never break is tested', blocking: true, pass: true, checked: 3, findings: 0 },
  { name: 'restatement', plain: 'Each point is made in one place', blocking: false, pass: true, checked: 134, findings: 0 },
  { name: 'sections', plain: 'Every section the Standard requires is there', blocking: true, pass: true, checked: 68, findings: 0 }
]
// A rehearsal that fails its checks after two self-repairs (the seed's `fail`): two must-pass checks still find problems.
const FAILED: Record<string, number> = { provenance: 3, boundary_audit: 1 }

const OWED = [
  { question: 'What is the measurable objective?', owner: 'The requester, then the AI Product Owner' },
  { question: 'What does a run cost, and who pays?', owner: 'The Vendor Control Owner' },
  { question: 'Who approves a change to the agent?', owner: 'The AI Risk Officer' },
  { question: 'Which jurisdictions apply?', owner: 'Legal' },
  { question: 'Who is the Eval Owner?', owner: 'The Business Owner' }
]

const entry = (e: Entry, partial: boolean, state?: DraftState): FileEntry => ({
  id: e.id, role: e.role, name: e.name, bytes: e.bytes, sha256: 'mock-' + e.id, personal: !!e.personal, shareable: !e.personal,
  kind: e.kind, formats: [...(FORMATS[e.kind] ?? ['md'])], ...(partial ? { partial: true } : {}), ...(state ? { draft_state: state } : {})
})

/** The files a run has written: all of them once it completed; else those of the stages it finished, and what the stage
 *  still running when it stopped had written (partial). As files.draft_states, only the files of the set have a state. */
export function filesOf(run: RunProgress, failing: boolean, interview = true): Omit<RunFiles, 'decision'> {
  const complete = run.status === 'COMPLETE'
  const done = new Set(['W0', ...run.rows.filter((r) => r.state === 'done' || (failing && r.key === 'GATES' && r.state === 'failed')).map((r) => r.key)])
  const cut = complete ? undefined : run.rows.find((r) => r.state === 'running' || r.state === 'stopped' || (r.state === 'failed' && r.key !== 'GATES'))?.key
  const gated = complete || done.has('GATES')
  const stateOf = (e: Entry): DraftState | undefined =>
    complete || !e.rel.startsWith('set/') ? undefined : e.stage === cut ? 'cut_off' : gated ? (failing ? 'checks_failed' : 'checks_passed')
      : interview && e.id === 'packet' ? 'from_interview' : 'drafted'
  const files = CATALOGUE.filter((e) => complete || done.has(e.stage) || e.stage === cut).map((e) => entry(e, !complete, stateOf(e)))
  const checks = gated ? CHECKS.map((c) => (!complete && failing && FAILED[c.name] ? { ...c, pass: false, findings: FAILED[c.name]! } : { ...c })) : []
  const passed = checks.filter((c) => c.pass).length
  return {
    run_id: run.run_id, mode: run.mode, status: run.status, partial: !complete,
    // A rehearsal replays a recorded run, so it costs nothing and takes its own few seconds, under a minute, never a
    // live draft's time; a finished live draft stands in for a measured one (21 minutes, $6.27).
    summary: { minutes: complete && run.mode === 'live' ? 21 : Math.round(run.elapsed_s / 6) / 10, cost_usd: run.mode === 'rehearsal' ? 0 : complete ? 6.27 : run.cost_usd,
      checks_passed: passed, checks_total: checks.length, repairs: failing ? 2 : complete ? 1 : 0, reader_answered: complete ? 10 : 0, reader_total: complete ? 15 : 0,
      ...(gated ? { checked_after_repairs: failing ? 2 : complete ? 1 : 0 } : {}) },
    checks, files, owed: complete ? OWED.map((o) => ({ ...o })) : []
  }
}

export const find = (id: string): Entry | undefined => CATALOGUE.find((e) => e.id === id)

/** The notice goes with Markdown documents in set/ and views/ (A11). */
export const noticeFor = (e: Entry): string | undefined => (e.kind === 'md' && /^(set|views)\//.test(e.rel) ? DOC_NOTICE : undefined)

/** The listing a folder is read as. */
export const listing = (): string =>
  ['claims.csv', 'invariants.yaml', 'interfaces.yaml', 'requirements.yaml'].map((n, i) => `${n}  (${[4100, 3600, 9800, 40500][i]} bytes)`).join('\n')

// As the Assembler's report (gates.py): the set's folder first, a path with the session's 32-character ID in it (D60),
// and findings as it writes them: the file, sometimes the line, and the words (`finding`).
const SET_DIR = '/Users/someone/Library/Application Support/PRD Builder/sessions/4f0c9a1e2b3d4c5e6f708192a3b4c5d6/runs/attempt-1/20261004-101500-a1b2c3/set'
export const gateReport = (checks: readonly CheckRow[]): string =>
  JSON.stringify({ set: SET_DIR, gates: checks.map((c) => ({ name: c.name, blocking: c.blocking, pass: c.pass, checked: c.checked, findings: Array.from({ length: c.findings }, (_, i) => ({ artifact: 'Project_Meridian_S1.md', line: 10 + i, finding: 'untagged: Mock finding' })) })) }, null, 2)

/** The reader test's results, in the shape the Assembler writes (reader_test.json): 15 questions, each with the section it
 *  maps to, the fresh reader's answer and a verdict (answered, uncertain or missing), and the defects. */
type ReaderQ = { id: number; role: string; question: string; section: string; answer: string; verdict: 'answered' | 'uncertain' | 'missing' }
const READER_Q: readonly ReaderQ[] = [
  { id: 1, role: 'BTL', question: 'What does this product do, in one sentence, and what does it never do?', section: 'H3/H9', answer: 'It reads the contractor bids for one project and drafts a side-by-side comparison. It never awards a contract (INV-1).', verdict: 'answered' },
  { id: 2, role: 'BTL', question: 'What is the measurable objective of this release, and how will we know it was met?', section: 'H3/H11', answer: 'Five drafted objectives, tested by TF-01 to TF-17.', verdict: 'answered' },
  { id: 3, role: 'BTL', question: 'Who owns the product, and who decides when it changes?', section: 'H1/H12', answer: 'The Business Owner owns it; the AI Product Owner decides changes.', verdict: 'answered' },
  { id: 4, role: 'BTL', question: 'What does a run cost, and who pays?', section: 'S5.5/S2.6', answer: '**This can’t be answered.** No cost, token, volume or budget figure exists anywhere in the set (S5.5 "Unit cost: not stated in source"). Cost per task is to be measured alongside accuracy (S2.6).', verdict: 'uncertain' },
  { id: 5, role: 'architect', question: 'How is a change to a prompt, model or threshold approved and rolled back?', section: 'S6.2/S6.3', answer: 'Approval is described (S6.2) but the rollback test is a draft. Mappings are given by name, each "[draft — verify]", and two cells are blank (S6.3).', verdict: 'uncertain' },
  { id: 6, role: 'compliance', question: 'Which jurisdictions apply, and what applies in each?', section: 'S4.2', answer: '**This can’t be answered.** No geography is given anywhere. S4.2 has one row, "Launch geography — not stated".', verdict: 'missing' }
]
export const readerReport = (): string => {
  const questions: ReaderQ[] = [...READER_Q, ...Array.from({ length: 9 }, (_, i) => ({ id: i + 7, role: 'architect', question: `Question ${i + 7} of the reader test`, section: `S${(i % 6) + 1}`, answer: 'Answered from the set.', verdict: 'answered' as const }))]
  const defects = questions.filter((q) => q.verdict !== 'answered').map((q) => ({ question: q.id, section: q.section, verdict: q.verdict }))
  return JSON.stringify({
    model_id: 'claude-opus-5-5', mode: 'claude-code', isolation: 'fresh claude -p process; stdin = set + questions; no tools; empty working directory',
    questions, defects, defect_count: defects.length, usage: { tokens_in: 55200, tokens_out: 11924, cache_read: 7368, cost_usd: 0.68 }
  }, null, 2)
}

const safe = (t: string) => t.replace(/[^A-Za-z0-9.-]+/g, '_').replace(/_+/g, '_').replace(/^[_.-]+|[_.-]+$/g, '')

/** `<Product>_<file>.<ext>`, PRACTICE_RUN_ first when the run was a practice run (electron/main/export-names.ts; B27). */
export function saveName(product: string, file: string, ext: string, rehearsal: boolean): string {
  const p = safe(product) || 'PRD'
  let f = safe(file)
  if (f.toLowerCase().startsWith(p.toLowerCase() + '_')) f = f.slice(p.length + 1)
  return `${rehearsal ? 'PRACTICE_RUN_' : ''}${p}${f ? '_' + f : ''}.${ext}`
}

export const stem = (e: Entry): string => e.rel.split('/').pop()!.replace(/\.[a-z]+$/, '')

// service/exports.py LEFT_OUT, in its order.
const LEFT_OUT = {
  intake: 'The intake record (it quotes the requester)', request: 'The request given to the Assembler',
  ingest: 'The copies of the source documents', w0: 'The interview’s working files',
  prompts: 'The prompt bundles (they hold whole sources)', state: 'The run’s state file', log: 'The run’s log'
}

/** What a shared copy would hold and leave out, before anything is copied (exports.sharePreview). */
export function sharePreview(files: readonly FileEntry[], includeIntake: boolean, fromDocuments: boolean) {
  const intake = (f: FileEntry) => f.id === 'packet'
  const include = [...files.filter((f) => !intake(f) || includeIntake).map((f) => f.name), 'The run’s action log', 'The cost ledger']
  const exclude = [...(includeIntake ? [] : [LEFT_OUT.intake]), LEFT_OUT.request, fromDocuments ? LEFT_OUT.ingest : LEFT_OUT.w0, LEFT_OUT.prompts, LEFT_OUT.state, LEFT_OUT.log]
  const warnings = [
    'Every file in the set is drafted from the requester’s words and may quote them.',
    ...(includeIntake ? ['The intake record names the requester, quotes their answers word for word, and lists the follow-up questions with their answers and your reasons for dismissing any.'] : []),
    'In the copy, the action log gives file locations inside the run folder only, without your user name.'
  ]
  return { include, exclude, warnings }
}
