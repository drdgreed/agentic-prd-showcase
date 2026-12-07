// B84: how the form and the mock read the day the Board member approved. The same table as the sidecar's
// (service/tests/test_board_date.py reads tests/fixtures/board_dates.json too), so a slip the form accepts is accepted by
// the sidecar, and a day it refuses is refused with the same words: the Receipt says what the screen said.
import { describe, expect, it } from 'vitest'
import { boardCheck, localDay, readBoardDay } from '../shared/board'
import type { GateInstruction } from '../shared/bridge'
import { createMockBridge } from '../src/bridge/mock'
import table from './fixtures/board_dates.json'
import { FAST, answerFor, toDecision } from './checked'

interface ReadCase { name: string; typed: string; day?: string; problem?: string }
interface CheckCase { name: string; ref: string; typed: string; confirmed: boolean; day?: string; problem?: string }
const { today, started_on: startedOn } = table as { today: string; started_on: string }
const reads = table.read as ReadCase[]
const checks = table.check as CheckCase[]

describe('readBoardDay', () => {
  it('has the table’s cases', () => {
    expect(reads.length).toBeGreaterThanOrEqual(30)
    expect(checks.length).toBeGreaterThanOrEqual(9)
  })

  for (const c of reads) {
    it(`reads ${c.name}`, () => {
      expect(readBoardDay(c.typed, today)).toEqual(c.day ? { day: c.day } : { problem: c.problem })
    })
  }

  it('gives the day it is read on as the example', () => {
    expect(readBoardDay('soon', '2027-01-05').problem).toContain('for example 2027-01-05,')
  })
})

describe('boardCheck with the same table', () => {
  for (const c of checks) {
    it(`checks ${c.name}`, () => {
      const got = boardCheck(c.ref, c.typed, startedOn, today)
      expect(got.confirmed).toBe(c.confirmed)
      expect(got.problem).toBe(c.problem)
      expect(got.day).toBe(c.day)  // the canonical day, never the typed text
    })
  }
})

describe('the mock records the canonical day', () => {
  const mockToday = () => localDay(new Date())
  async function atDecision() {
    const b = createMockBridge({ ...FAST, liveCall: 'fails' as const })
    const s = await b.invoke('sessions.create', { product: 'Board Date', requester: 'F. Requester', business_line: 'OCS', operator: 'O. Operator', door: 'interview', rehearsal: false })
    for (let i = 1; i <= 10; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
    await toDecision(b, s.id)
    return { b, id: s.id }
  }
  const instruction = (b: Awaited<ReturnType<typeof atDecision>>['b'], id: string): Promise<GateInstruction> =>
    b.invoke('decision.preview', { id, outcome: 'approved', approver: 'C. Approver, Line Owner', instructor_id: 'B. Board-Member' })

  it('keeps 2026-11-22 style days, not what was typed, for a day with a full stop, slashes or a typographic dash', async () => {
    const day = mockToday()
    const [y, m, d] = day.split('-')
    for (const typed of [`${day}.`, `${y}/${m}/${d}`, `${y}.${m}.${d}`, `${y}–${m}–${d}`, ` ${day} `]) {
      const { b, id } = await atDecision()
      const r = await b.invoke('decision.record', { id, instruction: await instruction(b, id), board: { ref: 'Email', date: typed } })
      expect(r.board, typed).toMatchObject({ confirmed: true, date: day })
    }
  })

  it('refuses a day written day first with the year-first words', async () => {
    const { b, id } = await atDecision()
    const r = await b.invoke('decision.record', { id, instruction: await instruction(b, id), board: { ref: 'Email', date: '22-11-2026' } })
    expect(r.board).toMatchObject({ confirmed: false })
    expect(r.board?.problem).toContain('Dates are written year first')
    expect(r.board).not.toHaveProperty('date')
  })
})
