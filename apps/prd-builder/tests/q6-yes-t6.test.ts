// Question 6 (decisions about people): interview.Q6_YES makes a plain yes route to Legal and the DPO whatever words follow,
// and screen_t6 skips an "I don't know". The browser mock's T6 screen and its live check follow the same rule.
import { describe, expect, it } from 'vitest'
import { check, screenT6 } from '../src/bridge/mockCheck'

describe('mock T6 screen: question 6 yes', () => {
  it.each(['Yes.', 'yeah, it does', 'Yep - the ranking', '  Yes it ranks nothing in particular'])('%s routes q6', (v) => {
    expect(screenT6({ q6: v })).toEqual(['q6'])
    expect(check('q6', v).t6).toBe(true)
  })
  it.each(['No, it decides nothing about people.', "I don't know", 'Yesterday we met', 'Maybe'])('%s does not route q6', (v) => {
    expect(screenT6({ q6: v })).toEqual([])
    expect(check('q6', v).t6).toBe(false)
  })
  it('a bare yes on another question does not route it', () => {
    expect(screenT6({ q2: 'Yes', q4: 'yes' })).toEqual([])
    expect(check('q3', 'Yes').t6).toBe(false)
  })
})
