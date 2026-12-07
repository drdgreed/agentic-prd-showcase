// C-0096: the line before the next question says what happened to the one before it, and nothing about its words.
import { describe, expect, it } from 'vitest'
import { acknowledge } from '../src/screens/intake/words'

describe('acknowledging the previous answer', () => {
  it('says an answer is recorded, by the question’s short name', () => {
    expect(acknowledge('q1', 'Abstract leases', false)).toBe('Thanks. “The task” is recorded.')
  })
  it('says an I don’t know is marked open for the owner', () => {
    expect(acknowledge('q6', "I don't know", true)).toBe('Noted. “Decisions about people” is marked open, for the owner to resolve.')
  })
  it('says nothing before the first question or for one with nothing saved', () => {
    expect(acknowledge('q2', undefined, false)).toBeUndefined()
  })
})
