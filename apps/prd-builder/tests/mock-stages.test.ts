// The browser mock's Draft stages are the sidecar's (D44): the same labels, the same states once a draft has ended and the
// same notes, held to what the real sidecar answered (tests/fixtures/sidecar/replies.json, scripts/capture_sidecar_replies.py).
// Fails when either drifts: re-run scripts/make_mock_fixtures.py (and, after a sidecar change, capture_sidecar_replies.py).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PrdBuilderBridge, RunProgress, StageRow } from '../shared/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { endRows, finishedRows, stagesFor, stoppedAt } from '../src/bridge/mockStages'
import table from '../src/bridge/fixtures/stages.json'
import replies from './fixtures/sidecar/replies.json'
import { answerFor, ended } from './checked'

type Entry = { label: string; method: string; result?: { rows?: StageRow[] } }
const recorded = (label: string) => {
  const rows = (replies as { calls: Entry[] }).calls.filter((c) => c.label === label).pop()?.result?.rows
  if (!rows) throw new Error('no recorded rows: ' + label)
  return rows
}
// What the screens read of a row; times differ from run to run.
const shown = (rows: readonly StageRow[], notes = true) => rows.map((r) => ({ key: r.key, label: r.label, state: r.state, ...(notes && r.note ? { note: r.note } : {}) }))

describe('the stages the mock shows are the sidecar’s', () => {
  it('labels each door’s stages as the sidecar does', () => {
    expect(shown(stagesFor('interview'))).toEqual(shown(recorded('runs start')))
    expect(stagesFor('form').map((r) => r.label)).toEqual(stagesFor('interview').map((r) => r.label))
    // The document doors read the documents first and draft the intake record (progress.DOCUMENT_ROWS).
    expect(stagesFor('combined').map((r) => r.key)).toEqual(['INGEST', 'W0', 'W1', 'W2', 'W3', 'W4', 'GATES', 'READER', 'VIEWS'])
    expect(stagesFor('combined').slice(2).map((r) => r.label)).toEqual(stagesFor('interview').slice(1).map((r) => r.label))
    expect(JSON.stringify(table)).not.toMatch(/The main record|One-page summaries|Nine quality checks/)
  })

  it('a draft a person stopped: the stage working stopped (the neutral mark, D46), "Stopped before it finished", the rest skipped, as the sidecar says it', () => {
    expect(shown(stoppedAt('interview', 'W1', 'operator'))).toEqual(shown(recorded('stopped runs stop')))
    expect(recorded('stopped runs stop').map((r) => r.state)).not.toContain('failed')
    expect(stoppedAt('interview', 'W3', 'watchdog').map((r) => r.state)).toEqual(['done', 'done', 'done', 'stopped', 'skipped', 'skipped', 'skipped', 'skipped'])
    expect(stoppedAt('interview', 'W3', 'watchdog').some((r) => r.state === 'waiting')).toBe(false)
  })

  it('a draft whose checks still failed after two self-repairs: failed, as the sidecar says it', () => {
    expect(shown(stoppedAt('interview', 'GATES', 'checks'))).toEqual(shown(recorded('failed runs status end')))
    expect(stoppedAt('interview', 'GATES', 'checks').find((r) => r.key === 'GATES')!.state).toBe('failed')
  })

  it('a finished draft: every stage done, the intake record copied from the interview', () => {
    const real = recorded('runs status end')
    expect(shown(finishedRows('interview'), false)).toEqual(shown(real, false))
    expect(finishedRows('interview')[0]!.note).toBe(real[0]!.note)
  })

  it('a stage not yet started stays waiting until the draft ends, then is skipped', () => {
    const rows = stagesFor('interview').map((r, i) => ({ ...r, state: i === 0 ? 'done' as const : i === 1 ? 'running' as const : 'waiting' as const }))
    expect(rows.filter((r) => r.state === 'waiting')).toHaveLength(6)
    expect(endRows('interview', rows, 'operator').map((r) => r.state)).toEqual(['done', 'stopped', 'skipped', 'skipped', 'skipped', 'skipped', 'skipped', 'skipped'])
  })
})

describe('the mock’s own run', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  const call = async <T,>(p: Promise<T>) => { const out = p; await vi.advanceTimersByTimeAsync(200); return out }
  async function atDraft(b: PrdBuilderBridge) {
    const s = await call(b.invoke('sessions.create', { product: 'Project Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' }))
    for (let i = 1; i <= 10; i++) await call(b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' }))
    await call(b.invoke('sessions.advance', { id: s.id, to: 'brief' }))
    // The check for missing information before the decision (here a rehearsal's skip of it), its follow-ups answered.
    const st = await ended(b, s.id, await call(b.invoke('sufficiency.review', { id: s.id })))  // it runs in the background
    for (const f of st.followups) await call(b.invoke('sufficiency.answerFollowup', { id: s.id, followup_id: f.id, text: null }))
    for (const to of ['decision', 'draft'] as const) await call(b.invoke('sessions.advance', { id: s.id, to, ...(to === 'draft' ? { skip: true } : {}) }))
    return s.id
  }

  it('stopped by hand in W1 ends as the sidecar ends it, not with stages left waiting', async () => {
    const b = createMockBridge()
    const id = await atDraft(b)
    const ended: RunProgress[] = []
    b.on('run.ended', (r) => ended.push(r))
    expect(shown((await call(b.invoke('runs.start', { id, mode: 'rehearsal' }))).rows)).toEqual(shown(recorded('runs start')))
    await vi.advanceTimersByTimeAsync(2_000)  // W0 done, W1 working
    const stopped = await call(b.invoke('runs.stop', { id }))
    expect(shown(stopped.rows)).toEqual(shown(recorded('stopped runs stop')))
    // Who ended it, as the sidecar says it (D46): the heading's mark follows it.
    const said = (replies as { calls: { label: string; result?: { ended_by?: string } }[] }).calls.filter((c) => c.label === 'stopped runs stop').pop()!.result!.ended_by
    expect([stopped.ended_by, said]).toEqual(['operator', 'operator'])
    expect(shown(ended[0]!.rows)).toEqual(shown(recorded('stopped runs stop')))
  })

  it('finished, every stage is done with the sidecar’s notes', async () => {
    const b = createMockBridge()
    const id = await atDraft(b)
    await call(b.invoke('runs.start', { id, mode: 'rehearsal' }))
    await vi.advanceTimersByTimeAsync(40_000)
    const run = (await call(b.invoke('runs.status', { id })))!
    expect(run.status).toBe('COMPLETE')
    expect(shown(run.rows)).toEqual(shown(finishedRows('interview')))
  })
})
