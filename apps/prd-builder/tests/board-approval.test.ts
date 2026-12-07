// B82: the form says what is wrong with the day as the sidecar does (service/decision.py board_status), so what the
// operator reads while typing is what the receipt will say. The future-day words are the real sidecar's (replies.json).
import { describe, expect, it } from 'vitest'
import { BOARD_REF_MAX, boardCheck, localDay } from '../shared/board'
import replies from './fixtures/sidecar/replies.json'

const calls = (replies as { calls: { label: string; result?: Record<string, unknown> }[] }).calls
const real = (label: string) => calls.filter((c) => c.label === label).pop()!.result!

const TODAY = '2026-11-18'
const STARTED = '2026-11-10'
const check = (ref: string, date: string) => boardCheck(ref, date, STARTED, TODAY)

describe('boardCheck', () => {
  it('confirms a reference with a real day, not in the future and not before the session began', () => {
    expect(check('Email from the Board member', '2026-11-18')).toEqual({ confirmed: true, day: '2026-11-18' })
    expect(check('Email', '2026-11-10')).toEqual({ confirmed: true, day: '2026-11-10' })
  })

  it('says nothing when both are blank: it is simply not confirmed', () => {
    expect(check('', '')).toEqual({ confirmed: false })
    expect(check('   ', '  ')).toEqual({ confirmed: false })
  })

  it('says what is missing when only one was given', () => {
    expect(check('Email', '')).toEqual({ confirmed: false, problem: 'Add the date they approved.' })
    expect(check('', '2026-11-18')).toEqual({ confirmed: false, problem: 'Say where the approval is.' })
  })

  it('says what is wrong with a day', () => {
    expect(check('Email', '18 Nov').problem).toContain('is not a real date')
    expect(check('Email', '2026-02-30').problem).toContain('is not a real date')
    expect(check('Email', '2026-11-19').problem).toContain('is in the future')
    expect(check('Email', '2026-11-09').problem).toContain('is before this session began')
    for (const d of ['18 Nov', '2026-11-19', '2026-11-09']) expect(check('Email', d).confirmed).toBe(false)
  })

  it('uses the sidecar’s own words for the future day', () => {
    expect(check('Email', '2999-01-01').problem).toBe(real('board: decision record problem')['board_problem'])
  })

  // B84: the reference is kept in the session's event, whose strings are short tokens (128 characters in the sidecar's store),
  // so the limit is 128, counted in characters as Python counts them (an emoji is one, not two).
  it('keeps a reference to one line of 128 characters', () => {
    expect(BOARD_REF_MAX).toBe(128)
    expect(check('x'.repeat(128), '2026-11-18').confirmed).toBe(true)
    expect(check('x'.repeat(129), '2026-11-18')).toEqual({ confirmed: false, problem: 'The reference to where the approval is is too long; keep it under 128 characters.' })
    expect(check('x'.repeat(200), '2026-11-18').problem).toBe('The reference to where the approval is is too long; keep it under 128 characters.')
    expect(check('one\ntwo', '2026-11-18')).toEqual({ confirmed: false, problem: 'The reference to where the approval is must be on one line.' })
  })

  it('counts a reference in characters, not UTF-16 units', () => {
    expect(check('\u{1F600}'.repeat(128), '2026-11-18').confirmed).toBe(true)  // 128 characters, 256 units
    expect(check('\u{1F600}'.repeat(129), '2026-11-18').problem).toBe('The reference to where the approval is is too long; keep it under 128 characters.')
  })
})

describe('localDay', () => {
  // The operator types their own day, so "today" and the day the session began are both read in their time zone, not UTC:
  // 19:00 on 18 November in Los Angeles is 03:00 UTC on the 19th (as service/decision.py board_status).
  it('is the day on the operator’s clock, not the UTC day', () => {
    const was = process.env['TZ']
    process.env['TZ'] = 'America/Los_Angeles'
    try {
      expect(localDay('2026-11-19T03:00:00.000Z')).toBe('2026-11-18')
      expect(localDay(new Date('2026-11-19T03:00:00.000Z'))).toBe('2026-11-18')
      expect(localDay('2026-11-19T09:00:00.000Z')).toBe('2026-11-19')
    } finally {
      if (was === undefined) delete process.env['TZ']
      else process.env['TZ'] = was
    }
  })
})
