// The browser mock keeps the sidecar's review-fix-pass rules (FINDINGS section A), so the browser build refuses what
// the desktop app refuses, in the same words: answers that would break the intake record, stale and conflicting
// decisions, a document added at question 10, removing documents, live readiness, formats, partial files, sharing.
import { describe, expect, it } from 'vitest'
import type { PrdBuilderBridge } from '../shared/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { filesOf, sharePreview } from '../src/bridge/mockFiles'
import { stagesFor } from '../src/bridge/mockStages'
import { summarySentence } from '../src/screens/results/files'
import { FAST, answerFor, checkedIfNeeded, review, toDecision } from './checked'

const person = { requester: 'R', business_line: 'B', operator: 'O' }

async function atDecision(b: PrdBuilderBridge, door: 'interview' | 'combined' = 'interview') {
  const s = await b.invoke('sessions.create', { product: 'Project Meridian', ...person, door })
  if (door === 'combined') await b.invoke('sessions.addSources', { id: s.id })
  for (let i = 1; i <= 10; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
  await toDecision(b, s.id)
  return s.id
}
type Outcome = 'approved' | 'approved with conditions' | 'returned'
const decide = async (b: PrdBuilderBridge, id: string, instructor = 'aigb-a', outcome: Outcome = 'approved') =>
  checkedIfNeeded(b, id).then(async () => b.invoke('decision.record', { id, instruction: await b.invoke('decision.preview', { id, outcome, approver: 'P. Nair, Owner', instructor_id: instructor,
    ...(outcome === 'returned' ? { reason: 'Say who checks it.' } : outcome === 'approved with conditions' ? { conditions: 'Legal first.' } : {}) }) }))

describe('the mock keeps the sidecar’s fix-pass rules', () => {
  it('keeps an answer with "#", "|" and line breaks as typed, with no flag and no refusal (B78)', async () => {
    const b = createMockBridge(FAST)
    const s = await b.invoke('sessions.create', { product: 'P', ...person, door: 'interview' })
    for (const [qid, text] of [['q1', '#1 priority is faster lease abstracts'], ['q3', 'Reads A | writes B\nand C'], ['q5', '# of tenants'], ['q6', 'No | never\n# x'], ['q7', 'UK\nUS']] as const) {
      const c = await b.invoke('interview.check', { qid, text })
      expect(c.messages).toEqual([])
      expect(c).not.toHaveProperty('heading_like')
      expect(c).not.toHaveProperty('breaks_table')
      await b.invoke('sessions.saveAnswer', { id: s.id, qid, text, mode: 'guided' })
    }
    expect((await b.invoke('sessions.get', { id: s.id })).answers.map((a) => [a.qid, a.text])).toEqual([
      ['q1', '#1 priority is faster lease abstracts'], ['q3', 'Reads A | writes B\nand C'], ['q5', '# of tenants'], ['q6', 'No | never\n# x'], ['q7', 'UK\nUS']])
    await expect(b.invoke('sessions.saveAnswer', { id: s.id, qid: 'q1', text: 'x'.repeat(20_001), mode: 'guided' })).rejects.toMatchObject({ code: 'bad_value' })
  })

  it('a changed answer makes a go-ahead stale; it is decided again at Decision, where a different Board member’s outcome is a conflict', async () => {
    const b = createMockBridge(FAST)
    const id = await atDecision(b)
    const r = await decide(b, id)
    expect(r).toMatchObject({ status: 'WRITTEN', decided_by: 'P. Nair, Owner', instructed_by: 'aigb-a', instructor_role: 'AI Governance Board', notify: [] })
    await b.invoke('sessions.advance', { id, to: 'draft' })
    await expect(b.invoke('sessions.advance', { id, to: 'decision' })).rejects.toMatchObject({ code: 'stop_passed' })
    expect((await b.invoke('sessions.saveAnswer', { id, qid: 'q7', text: 'The UK only', mode: 'guided' })).decision_state).toBe('stale')
    await expect(b.invoke('runs.start', { id, mode: 'rehearsal' })).rejects.toMatchObject({ code: 'decision_locked' })
    await expect(b.invoke('decision.preview', { id, outcome: 'approved', approver: 'A', instructor_id: 'B' })).rejects.toMatchObject({ code: 'not_at_decision' })
    expect((await b.invoke('sessions.advance', { id, to: 'decision' })).stop).toBe('decision')
    const again = await decide(b, id, 'aigb-b', 'approved with conditions')
    expect(again).toMatchObject({ status: 'CONFLICT', notify: ['aigb-b', 'aigb-a', 'AI Risk Officer'] })
    expect((await b.invoke('sessions.get', { id })).decision_state).toBe('conflict')
    const kinds = (await b.invoke('sessions.events', { id })).events.map((e) => e.kind)
    expect(kinds).toContain('decision_stale')
  })

  it('a document door records its go-ahead against the documents and answers (request_sha256)', async () => {
    const b = createMockBridge(FAST)
    const id = await atDecision(b, 'combined')
    const pv = await b.invoke('sessions.preview', { id })
    expect(pv.request_sha256).toMatch(/^[0-9a-f]{64}$/)
    expect(pv.packet_sha256).toBeUndefined()
    const inst = await b.invoke('decision.preview', { id, outcome: 'approved', approver: 'A', instructor_id: 'B' })
    expect(inst.payload.request_sha256).toBe(pv.request_sha256)
    expect(inst.product_id).toBe('Project_Meridian_' + id.slice(0, 6))
    await expect(b.invoke('decision.preview', { id, outcome: 'approved with conditions', approver: 'A', instructor_id: 'B', conditions: 'one\ntwo' })).rejects.toMatchObject({ code: 'bad_value' })
  })

  it('“Add the document” (question 10) on the interview door makes it combined; a document can be removed before the draft', async () => {
    const b = createMockBridge(FAST)
    const s = await b.invoke('sessions.create', { product: 'P', ...person, door: 'interview' })
    const added = await b.invoke('sessions.addSources', { id: s.id })
    expect(added.door).toBe('combined')
    expect(added.sources[0]!.id).toMatch(/^inputs\//)
    expect((await b.invoke('sessions.events', { id: s.id })).events.find((e) => e.kind === 'door_changed')?.payload).toEqual({ from: 'interview', to: 'combined' })
    const removed = await b.invoke('sessions.removeSource', { id: s.id, source_id: added.sources[0]!.id })
    expect(removed.sources).toEqual([])
    expect(removed.door).toBe('interview') // its last document gone, back to the interview it started as
    await expect(b.invoke('sessions.removeSource', { id: s.id, source_id: 'inputs/nope.md' })).rejects.toMatchObject({ code: 'not_found' })
  })

  it('a session from a document alone (as before the combined door) takes question 6, and becomes combined, as the sidecar', async () => {
    const b = createMockBridge(FAST)
    const s = await b.invoke('sessions.create', { product: 'Old Doc', ...person, door: 'document' })
    await b.invoke('sessions.addSources', { id: s.id })
    await b.invoke('sessions.advance', { id: s.id, to: 'brief' }).catch(() => undefined)
    expect((await b.invoke('sufficiency.state', { id: s.id })).threshold.blocking).toContain('q6')  // always the requester's
    await b.invoke('sessions.saveAnswer', { id: s.id, qid: 'q6', text: 'No, it decides nothing about people.', mode: 'guided' })
    expect((await b.invoke('sessions.get', { id: s.id })).door).toBe('combined')
    expect((await b.invoke('sessions.events', { id: s.id })).events.find((e) => e.kind === 'door_changed')?.payload).toEqual({ from: 'document', to: 'combined' })
    await toDecision(b, s.id)  // no dead end: the threshold, the check, then the Decision stop
    expect((await b.invoke('sessions.get', { id: s.id })).stop).toBe('decision')
  })

  it('offers live only when it can run, and never on a rehearsal', async () => {
    const b = createMockBridge(FAST)
    // No models file chosen: PRD Builder's own (D37); the mock, like a computer without Claude Code, has no claude.
    expect((await b.invoke('app.preflight')).live).toMatchObject({ ready: false, models: { default: true, ids: ['claude-opus-5-5'] } })
    const id = await atDecision(b)
    await decide(b, id)
    await b.invoke('sessions.advance', { id, to: 'draft' })
    await expect(b.invoke('runs.start', { id, mode: 'live' })).rejects.toMatchObject({ code: 'rehearsal_session' })
    const live = await b.invoke('sessions.create', { product: 'Live Meridian', ...person, door: 'interview', rehearsal: false })
    for (let i = 1; i <= 10; i++) await b.invoke('sessions.saveAnswer', { id: live.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
    await b.invoke('sessions.advance', { id: live.id, to: 'brief' })
    // Without Claude Code a live check makes no call: it says so and what to fix, and it never counts toward going on
    // without the check (review of PR #30: else a computer without Claude Code could skip the AI review), nor the cap.
    for (let i = 0; i < 2; i++) {
      const st = await review(b, live.id)
      expect(st.review).toMatchObject({ state: 'failed', error_kind: 'not_ready', failures: 0, can_dismiss: false, on_material: 0 })
      expect(st.gate.message).toMatch(/^The check could not start here, so no call was made: .* Fix that, then check again\.$/)
    }
    await expect(b.invoke('sufficiency.dismissReview', { id: live.id, reason: 'No Claude Code here.' })).rejects.toBeTruthy()
    await expect(b.invoke('sessions.advance', { id: live.id, to: 'decision' })).rejects.toMatchObject({ code: 'review_failed' })
    await b.invoke('settings.pick', { field: 'models_file' })
    // The file the mock chooses sets no effort, so Claude Code's own setting is named (D41).
    expect((await b.invoke('app.preflight')).live.models).toMatchObject({ file: '~/PRD Builder/models.pinned.yaml', default: false, ids: ['claude-opus-5-5'],
      effort: { level: 'xhigh', from: 'claude_code', expected: { minutes: 70, cost: 'about $19' } } })
    await expect(b.invoke('settings.pick', { field: 'registrar_store' as never })).rejects.toMatchObject({ code: 'bad_params' })
  }, 15_000)

  it('a stopped draft lists what exists, marked partial, with the failed checks; Save offers only a file’s formats', async () => {
    const run = { run_id: 'r', attempt: 1, mode: 'rehearsal' as const, status: 'STOPPED', elapsed_s: 18, cost_usd: 0, tokens: 0, ceiling: 1,
      rows: stagesFor('interview').map((st) => ({ key: st.key, label: st.label, state: (['READER', 'VIEWS'].includes(st.key) ? 'waiting' : st.key === 'GATES' ? 'failed' : 'done') as 'done' })) }
    const f = filesOf(run, true)
    expect(f).toMatchObject({ partial: true, status: 'STOPPED', mode: 'rehearsal' })
    expect(f.files.every((x) => x.partial)).toBe(true)
    // D43: it stopped at the quality gates, so the set is as the checks found it; the gate report has no state.
    expect(f.files.find((x) => x.id === 'hub')?.draft_state).toBe('checks_failed')
    expect(f.files.find((x) => x.id === 'gate_report')?.draft_state).toBeUndefined()
    // Stopped while W3 was working: what W1 and W2 wrote is drafted, not checked; what W3 wrote is cut off.
    // Stopped by hand (the neutral mark, D46) or failed (a stage without its files): either way W3's files are cut off.
    for (const ended of ['stopped', 'failed'] as const) {
      const mid = filesOf({ ...run, rows: run.rows.map((r) => ({ ...r, state: ['W1', 'W2'].includes(r.key) ? 'done' : r.key === 'W3' ? ended : 'skipped' })) as typeof run.rows }, false)
      expect(Object.fromEntries(mid.files.map((x) => [x.id, x.draft_state]))).toEqual({ index: 'drafted', hub: 'drafted', s1: 'drafted', s3: 'drafted', s4: 'drafted',
        s2: 'cut_off', s5: 'cut_off', s6: 'cut_off', machine: 'cut_off', packet: 'from_interview' })
    }
    expect(filesOf({ ...run, rows: run.rows.map((r) => ({ ...r, state: r.key === 'W1' ? 'failed' : 'skipped' })) as unknown as typeof run.rows }, false, false)
      .files.find((x) => x.id === 'packet')?.draft_state).toBe('drafted')  // the document door's intake record is drafted
    expect(f.files.map((x) => x.id)).toContain('gate_report')
    expect(f.files.map((x) => x.id)).not.toContain('memo')
    expect(f.checks.filter((c) => !c.pass).map((c) => c.name)).toEqual(['provenance', 'boundary_audit'])
    // A finished rehearsal takes its own time, under a minute, not a live draft's 21 minutes; a finished live draft does.
    expect(filesOf({ ...run, status: 'COMPLETE', elapsed_s: 22 }, false).summary.minutes).toBeLessThan(1)
    expect(summarySentence(filesOf({ ...run, status: 'COMPLETE', elapsed_s: 22 }, false).summary, true)).toMatch(/^Drafted in under a minute as a practice run/)
    expect(filesOf({ ...run, mode: 'live', status: 'COMPLETE', elapsed_s: 22 }, false).summary.minutes).toBe(21)
    const done = filesOf({ ...run, status: 'COMPLETE' }, false)
    expect(done.files.find((x) => x.id === 'memo')?.formats).toEqual(['md', 'pdf', 'docx'])
    expect(done.files.find((x) => x.id === 'gate_report')?.formats).toEqual(['json'])
    expect(done.files.find((x) => x.id === 'machine')?.formats).toEqual(['zip'])
  })

  it('never shares a rehearsal, and previews exactly what a live copy holds (D22)', async () => {
    const b = createMockBridge(FAST)
    const id = await atDecision(b)
    await decide(b, id)
    await b.invoke('sessions.advance', { id, to: 'draft' })
    await b.invoke('runs.start', { id, mode: 'rehearsal' })
    await b.invoke('runs.stop', { id })
    await expect(b.invoke('exports.sharePreview', { id })).rejects.toMatchObject({ code: 'rehearsal_not_shared' })
    await expect(b.invoke('exports.save', { id, file_id: 'packet', format: 'zip' })).rejects.toMatchObject({ code: 'bad_format' })
    const saved = await b.invoke('exports.save', { id, file_id: 'packet', format: 'md' })
    expect(saved).toEqual({ saved: true, name: 'PRACTICE_RUN_Project_Meridian_W0_Packet.md', folder: '~/Downloads' })
    const run = { run_id: 'r', attempt: 1, mode: 'live' as const, status: 'COMPLETE', elapsed_s: 1, cost_usd: 1, tokens: 0, ceiling: 1, rows: [] }
    const off = sharePreview(filesOf(run, false).files, false, false)
    expect(off.include).not.toContain('Intake record (W0 packet)')
    expect(off.exclude[0]).toBe('The intake record (it quotes the requester)')
    expect(off.warnings[0]).toMatch(/drafted from the requester’s words/)
    const on = sharePreview(filesOf(run, false).files, true, false)
    expect(on.include).toContain('Intake record (W0 packet)')
    expect(on.exclude).not.toContain('The intake record (it quotes the requester)')
  })
})
