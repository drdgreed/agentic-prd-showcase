// The browser mock's T6 screen reads the Assembler's pattern (interview.T6_RX, carried in src/bridge/fixtures/script.json)
// the way Python does (change t6-word-boundaries): on every case of skills/assembler/tests/t6_screen_cases.json the mock's
// RegExp gives Python's verdict, recorded in tests/fixtures/t6_screen.json by scripts/make_mock_fixtures.py and held current
// by service/tests/test_mock_fixtures.py. The one known difference: four letters Python folds to ASCII under re.I and a
// RegExp with flag 'i' and no 'u' does not, so only the sidecar routes those answers.
import { describe, expect, it } from 'vitest'
import { screenT6, T6_RX } from '../src/bridge/mockCheck'
import cases from './fixtures/t6_screen.json'

describe('the mock T6 screen agrees with interview.T6_RX', () => {
  it('has the cases, both ways', () => {
    expect(cases.agree.length).toBeGreaterThan(100)
    expect(cases.agree.some((c) => c.python)).toBe(true)
    expect(cases.agree.some((c) => !c.python)).toBe(true)
  })

  it.each(cases.agree)('$text: the same verdict as Python ($python)', ({ text, python }) => {
    expect(T6_RX.test(text)).toBe(python)
    expect(screenT6({ q1: text })).toEqual(python ? ['q1'] : [])
  })

  it.each(cases.python_only)('$text: Python routes it ($python); the mock does not fold the letter', ({ text, python }) => {
    expect(python).toBe(true)
    expect(T6_RX.test(text)).toBe(false)
  })
})
