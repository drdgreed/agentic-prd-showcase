// The browser mock moves through the route exactly as the real sidecar does: each move and refusal the sidecar
// gave (tests/fixtures/sidecar/replies.json, scripts/capture_sidecar_replies.py) is replayed on the mock.
import { describe, expect, it, vi } from 'vitest'
import type { PrdBuilderBridge, Stop } from '../shared/bridge'
import { createMockBridge } from '../src/bridge/mock'
import replies from './fixtures/sidecar/replies.json'
import { FAST, answerFor, ended, toDecision } from './checked'

type Entry = { label: string; method: string; params: Record<string, any>; result?: any; error?: { code: string; message: string } }
const calls = (replies as { calls: Entry[] }).calls

async function replay(b: PrdBuilderBridge, id: string, entries: Entry[]) {
  for (const e of entries) {
    const p = e.params
    // The check for missing information and its follow-ups (change sufficiency-threshold), as the sidecar was asked.
    // The check runs in the background: the sidecar's reply to it says running, and its state once it ended was recorded
    // as "<label> ended"; the mock's check is waited for the same way.
    const got: Promise<unknown> = e.method === 'sessions.saveAnswer'
      ? b.invoke('sessions.saveAnswer', { id, qid: p['qid'], text: p['text'], mode: 'guided' })
      : e.method === 'sufficiency.review' ? b.invoke('sufficiency.review', { id })
      : e.method === 'sufficiency.state' ? ended(b, id)
        : e.method === 'sufficiency.answerFollowup' ? b.invoke('sufficiency.answerFollowup', { id, followup_id: p['followup_id'], text: p['text'] })
          : e.method === 'sufficiency.dismissFollowup' ? b.invoke('sufficiency.dismissFollowup', { id, followup_id: p['followup_id'], reason: p['reason'] })
            : e.method === 'sufficiency.dismissReview' ? b.invoke('sufficiency.dismissReview', { id, reason: p['reason'] })
              : b.invoke('sessions.advance', { id, to: p['to'] as Stop, ...('skip' in p ? { skip: p['skip'] } : {}) })
    if (e.error) await expect(got, e.label).rejects.toEqual(e.error)
    else if (e.method === 'sessions.advance') expect(((await got) as { stop: Stop }).stop, e.label).toBe(e.result.stop)
    else if (e.method.startsWith('sufficiency.')) {
      // The same state, follow-ups and gate, in the same words.
      const s = (await got) as { review: { state: string; error?: string }; followups: { id: string; status: string }[]; gate: { ok: boolean; code?: string; message?: string } }
      expect(s.review.state, e.label).toBe(e.result.review.state)
      expect(s.review.error, e.label).toBe(e.result.review.error)
      expect(s.followups.map((f) => [f.id, f.status]), e.label).toEqual(e.result.followups.map((f: { id: string; status: string }) => [f.id, f.status]))
      expect([s.gate.ok, s.gate.code, s.gate.message], e.label).toEqual([e.result.gate.ok, e.result.gate.code, e.result.gate.message])
    } else await got
  }
}

const walk = (prefix: string) => calls.filter((c) => c.label.startsWith(prefix + ' ') && c.method !== 'sessions.create' && !c.label.startsWith('rules live ') === (prefix === 'rules'))

describe('the mock’s stops are the sidecar’s', () => {
  for (const [prefix, rehearsal] of [['rules', true], ['rules live', false]] as const) {
    it(`${rehearsal ? 'a rehearsal' : 'a live session'}: every move and refusal, word for word`, async () => {
      const entries = walk(prefix)
      expect(entries.filter((e) => e.error).length).toBeGreaterThanOrEqual(rehearsal ? 13 : 12)
      // Live, the recorded sidecar's claude command was the checks' stand-in, which refuses the call: so is the mock's.
      // The mock answers at once (latencyMs, checkMs 0): the walk is some sixty steps, too many for a slow computer at 120 ms each.
      const b = createMockBridge({ ...FAST, ...(rehearsal ? {} : { liveCall: 'fails' as const }) })
      const s = await b.invoke('sessions.create', { product: 'Stop Rules', requester: 'F', business_line: 'OCS', operator: 'O', door: 'interview', rehearsal })
      await replay(b, s.id, entries)
    })
  }

  it('a returned decision: back to Tell is a move from Decision; recording it moves nothing', async () => {
    const b = createMockBridge(FAST)
    const s = await b.invoke('sessions.create', { product: 'Trap Source', requester: 'C', business_line: 'OCS', operator: 'O', door: 'combined' })
    await b.invoke('sessions.addSources', { id: s.id })
    // The mock's document covers every question but q6, which is always the requester's (change sufficiency-threshold).
    await b.invoke('sessions.saveAnswer', { id: s.id, qid: 'q6', text: 'No.', mode: 'guided' })
    // A decision is previewed and recorded at the Decision stop only (A3: not_at_decision elsewhere).
    await expect(b.invoke('decision.preview', { id: s.id, outcome: 'returned', approver: 'A, Owner', instructor_id: 'B', reason: 'x' })).rejects.toMatchObject({ code: 'not_at_decision' })
    await toDecision(b, s.id)
    const inst = await b.invoke('decision.preview', { id: s.id, outcome: 'returned', approver: 'A, Owner', instructor_id: 'B', reason: 'Name the Eval Owner first.' })
    await b.invoke('decision.record', { id: s.id, instruction: inst })
    const after = await b.invoke('sessions.get', { id: s.id })
    expect(after.stop).toBe('decision')
    expect(after.decision_state).toBe('returned')
    // The recorded walk starts at Decision: back to Tell, then Brief and Decision again.
    await replay(b, s.id, calls.filter((c) => c.label.startsWith('returned ')))
  })

  it('a rehearsal cannot skip once a decision is recorded, as the sidecar', async () => {
    const b = createMockBridge(FAST)
    const s = await b.invoke('sessions.create', { product: 'P', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
    for (let q = 1; q <= 10; q++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${q}`, text: answerFor(q), mode: 'guided' })
    await toDecision(b, s.id)
    const inst = await b.invoke('decision.preview', { id: s.id, outcome: 'returned', approver: 'A, Owner', instructor_id: 'B', reason: 'Name the Eval Owner first.' })
    await b.invoke('decision.record', { id: s.id, instruction: inst })
    await expect(b.invoke('sessions.advance', { id: s.id, to: 'draft', skip: true })).rejects.toEqual({ code: 'decided_already', message: "A decision has been recorded for this session, so it can't be skipped. Record a new decision instead." })
  })

  it('a stale decision names what changed from its cause, as the sidecar: a document added is not "an answer changed"', async () => {
    for (const [change, words] of [['source', 'A document was added or taken out after the decision was recorded'], ['answer', 'An answer changed after the decision was recorded']] as const) {
      // A live session: its check calls claude, here a stand-in that refuses it twice, so it is gone past with a reason.
      const b = createMockBridge({ ...FAST, liveCall: 'fails' })
      const s = await b.invoke('sessions.create', { product: 'P', requester: 'R', business_line: 'B', operator: 'O', door: 'interview', rehearsal: false })
      for (let q = 1; q <= 10; q++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${q}`, text: answerFor(q), mode: 'guided' })
      await toDecision(b, s.id)
      const inst = await b.invoke('decision.preview', { id: s.id, outcome: 'approved', approver: 'A, Owner', instructor_id: 'B' })
      await b.invoke('decision.record', { id: s.id, instruction: inst })
      await b.invoke('sessions.advance', { id: s.id, to: 'draft' })
      if (change === 'source') await b.invoke('sessions.addSources', { id: s.id })
      else await b.invoke('sessions.saveAnswer', { id: s.id, qid: 'q2', text: 'Changed after the approval', mode: 'guided' })
      expect((await b.invoke('sessions.get', { id: s.id })).decision_state).toBe('stale')
      expect((await b.invoke('sessions.get', { id: s.id })).decision_stale_change).toBe(change)
      await expect(b.invoke('runs.start', { id: s.id, mode: 'live' })).rejects.toMatchObject({ code: 'decision_locked', message: expect.stringContaining(words) })
      // Then the other kind of change too: both are named (D48), from one decision_stale event for each cause.
      if (change === 'source') await b.invoke('sessions.saveAnswer', { id: s.id, qid: 'q2', text: 'Changed after the approval', mode: 'guided' })
      else await b.invoke('sessions.addSources', { id: s.id })
      expect((await b.invoke('sessions.get', { id: s.id })).decision_stale_change).toBe('both')
      await expect(b.invoke('runs.start', { id: s.id, mode: 'live' })).rejects.toMatchObject({ message: expect.stringContaining('An answer changed and a document was added or taken out after the decision was recorded') })
      expect((await b.invoke('sessions.events', { id: s.id })).events.filter((e) => e.kind === 'decision_stale')).toHaveLength(2)
    }
  }, 30_000)

  it('the seed’s intake_wording: stale though no answer changed, said as the sidecar says it (D45)', async () => {
    window.history.replaceState(null, '', '/?seed=draft&intake_wording')
    vi.stubEnv('MODE', 'web')
    try {
      const b = createMockBridge(FAST)
      const [s] = await b.invoke('sessions.list')
      const got = await b.invoke('sessions.get', { id: s!.id })
      expect([got.decision_state, got.decision_stale_cause]).toEqual(['stale', 'intake_wording'])
      expect((await b.invoke('sessions.events', { id: s!.id })).events.map((e) => e.kind)).not.toContain('decision_stale')
      await expect(b.invoke('runs.start', { id: s!.id, mode: 'rehearsal' })).rejects.toEqual({ code: 'decision_locked', message:
        "The Assembler's intake record has been worded differently since the decision was recorded, though no answer changed, so the decision is not on the intake record as it is now. Go back to the Decision stop and record the decision again on the new intake record." })
      await b.invoke('sessions.advance', { id: s!.id, to: 'decision' })
      const inst = await b.invoke('decision.preview', { id: s!.id, outcome: 'approved', approver: 'A, Owner', instructor_id: 'B' })
      await b.invoke('decision.record', { id: s!.id, instruction: inst })
      expect((await b.invoke('sessions.get', { id: s!.id })).decision_state).toBe('unlocks')  // decided again, on the new wording
    } finally {
      vi.unstubAllEnvs()
      window.history.replaceState(null, '', '/')
    }
  })

  it('draft → files only once the latest run completed', async () => {
    const b = createMockBridge(FAST)
    const s = await b.invoke('sessions.create', { product: 'P', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
    for (let q = 1; q <= 10; q++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${q}`, text: answerFor(q), mode: 'guided' })
    await toDecision(b, s.id)
    await expect(b.invoke('runs.start', { id: s.id, mode: 'rehearsal' })).rejects.toMatchObject({ code: 'not_at_draft' })
    await b.invoke('sessions.advance', { id: s.id, to: 'draft', skip: true })
    expect((await b.invoke('runs.start', { id: s.id, mode: 'rehearsal' })).status).toBe('RUNNING')
    await expect(b.invoke('sessions.advance', { id: s.id, to: 'files' })).rejects.toEqual({ code: 'draft_running', message: 'The draft is still running. Files opens when it has finished.' })
    await b.invoke('runs.stop', { id: s.id })
    await expect(b.invoke('sessions.advance', { id: s.id, to: 'files' })).rejects.toMatchObject({ code: 'draft_unfinished' })
  })
})
