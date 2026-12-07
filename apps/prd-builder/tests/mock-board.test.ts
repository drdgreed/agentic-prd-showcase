// B82: the browser mock keeps the Board approval as the sidecar does (service/decision.py): a request to send, a
// fingerprint of the exact instruction, where the approval is and when, and nothing at all in a practice run. Its
// refusals and problems are the sidecar's own words (tests/fixtures/sidecar/replies.json).
import { describe, expect, it } from 'vitest'
import { localDay } from '../shared/board'
import type { GateInstruction, PrdBuilderBridge } from '../shared/bridge'
import { createMockBridge } from '../src/bridge/mock'
import replies from './fixtures/sidecar/replies.json'
import { FAST, answerFor, toDecision } from './checked'

const calls = (replies as { calls: { label: string; result?: Record<string, unknown> }[] }).calls
const real = (label: string) => calls.filter((c) => c.label === label).pop()!.result!
const today = () => localDay(new Date())

async function atDecision(rehearsal: boolean) {
  const b = createMockBridge({ ...FAST, ...(rehearsal ? {} : { liveCall: 'fails' as const }) })
  const s = await b.invoke('sessions.create', { product: 'Board Approval', requester: 'F. Requester', business_line: 'OCS', operator: 'O. Operator', door: 'interview', rehearsal })
  for (let i = 1; i <= 10; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
  await toDecision(b, s.id)
  return { b, id: s.id }
}
const preview = (b: PrdBuilderBridge, id: string, outcome: 'approved' | 'returned' = 'approved') =>
  b.invoke('decision.preview', { id, outcome, approver: 'C. Approver, Line Owner', instructor_id: 'B. Board-Member', ...(outcome === 'returned' ? { reason: 'Name the owner first.' } : {}) })

describe('the mock’s Board approval is the sidecar’s', () => {
  it('builds the request: the text, a 64-character fingerprint, and a text file name', async () => {
    const { b, id } = await atDecision(false)
    const inst = await preview(b, id)
    const r = await b.invoke('decision.request', { id, instruction: inst })
    expect(r.practice).toBe(false)
    expect(r.fingerprint).toMatch(/^[0-9a-f]{64}$/)
    expect(r.name).toMatch(/^[A-Za-z0-9_.-]+\.txt$/)
    for (const words of ['Board Approval', 'Approved', 'C. Approver, Line Owner', 'B. Board-Member', 'AI Governance Board', r.fingerprint!]) expect(r.text).toContain(words)
    expect(await b.invoke('decision.request', { id, instruction: inst })).toEqual(r)  // the same twice
    const other = await b.invoke('decision.request', { id, instruction: await preview(b, id, 'returned') })
    expect(other.fingerprint).not.toBe(r.fingerprint)  // another outcome, another instruction, another fingerprint
  })

  it('has no request in a practice run, and nothing to save', async () => {
    const { b, id } = await atDecision(true)
    const inst = await preview(b, id)
    expect(await b.invoke('decision.request', { id, instruction: inst })).toEqual({ practice: true })
    await expect(b.invoke('decision.saveRequest', { id, instruction: inst })).rejects.toMatchObject({ code: 'practice_run' })
  })

  it('saves the request under the same name', async () => {
    const { b, id } = await atDecision(false)
    const inst = await preview(b, id)
    const r = await b.invoke('decision.request', { id, instruction: inst })
    expect(await b.invoke('decision.saveRequest', { id, instruction: inst })).toEqual({ saved: true, name: r.name })
  })

  it('records a confirmed approval with its reference, day and fingerprint, on the receipt and on the session', async () => {
    const { b, id } = await atDecision(false)
    const inst = await preview(b, id)
    const fp = (await b.invoke('decision.request', { id, instruction: inst })).fingerprint
    const r = await b.invoke('decision.record', { id, instruction: inst, board: { ref: 'Email from the Board member', date: today() } })
    expect(r.board).toEqual({ confirmed: true, ref: 'Email from the Board member', date: today(), fingerprint: fp })
    expect((await b.invoke('sessions.get', { id })).decision?.board).toEqual(r.board)
  })

  it('records with no reference as not confirmed, and says nothing more', async () => {
    const { b, id } = await atDecision(false)
    const inst = await preview(b, id)
    const fp = (await b.invoke('decision.request', { id, instruction: inst })).fingerprint
    const r = await b.invoke('decision.record', { id, instruction: inst })
    expect(r.board).toEqual({ confirmed: false, fingerprint: fp })
    expect(r.status).toBe('WRITTEN')
  })

  it('says what is wrong with the day in the sidecar’s words, and keeps no reference or day', async () => {
    const { b, id } = await atDecision(false)
    const future = await b.invoke('decision.record', { id, instruction: await preview(b, id), board: { ref: 'Email', date: '2999-01-01' } })
    expect(future.board).toMatchObject({ confirmed: false, problem: real('board: decision record problem')['board_problem'] })
    expect(future.board).not.toHaveProperty('ref')
    expect(future.board).not.toHaveProperty('date')
    const half = await b.invoke('decision.record', { id, instruction: await preview(b, id), board: { ref: 'Email', date: '' } })
    expect(half.board).toMatchObject({ confirmed: false, problem: 'Add the date they approved.' })
  })

  it('refuses a reference over 128 characters or on two lines, and writes nothing', async () => {
    const { b, id } = await atDecision(false)
    const inst = await preview(b, id)
    for (const n of [129, 150, 201]) {
      await expect(b.invoke('decision.record', { id, instruction: inst, board: { ref: 'x'.repeat(n), date: today() } }))
        .rejects.toMatchObject({ code: 'bad_value', message: 'The reference to where the approval is is too long; keep it under 128 characters.' })
    }
    await expect(b.invoke('decision.record', { id, instruction: inst, board: { ref: 'one\ntwo', date: today() } }))
      .rejects.toMatchObject({ code: 'bad_value', message: 'The reference to where the approval is must be on one line.' })
    expect((await b.invoke('sessions.get', { id })).decision).toBeUndefined()
  })

  it('stores a reference of exactly 128 characters as it is, as the sidecar does', async () => {
    const { b, id } = await atDecision(false)
    const ref = 'x'.repeat(128)
    const r = await b.invoke('decision.record', { id, instruction: await preview(b, id), board: { ref, date: today() } })
    expect(r.board).toMatchObject({ confirmed: true, ref, date: today() })
    expect((await b.invoke('sessions.get', { id })).decision?.board).toMatchObject({ confirmed: true, ref })
  })

  it('keeps nothing about the Board in a practice run, even if a reference was given', async () => {
    const { b, id } = await atDecision(true)
    const r = await b.invoke('decision.record', { id, instruction: await preview(b, id), board: { ref: 'Email', date: today() } })
    expect(r).not.toHaveProperty('board')
    expect((await b.invoke('sessions.get', { id })).decision).not.toHaveProperty('board')
  })
})

describe('the mock is told what the form sends', () => {
  it('the instruction it is given is the one it previewed', async () => {
    const { b, id } = await atDecision(false)
    const inst: GateInstruction = await preview(b, id)
    expect(inst.payload.outcome).toBe('approved')
  })
})
