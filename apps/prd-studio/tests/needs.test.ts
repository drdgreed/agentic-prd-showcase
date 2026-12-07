import { describe, expect, it } from 'vitest'
import { ALWAYS_NEEDED, CONDITIONALS, needsFrom, questionList } from '../shared/needs'
import { createMockBridge } from '../src/bridge/mock'

describe('what the full draft will need (shared/needs.ts)', () => {
  it('puts facts first, then the conditionals, then the names always needed [open]', () => {
    const needs = needsFrom({ t6: ['q6'], dont_know: ['q3', 'q9'], sources: 2 })
    expect(needs.map((n) => n.kind)).toEqual(['fact', 'fact', 'fact', ...CONDITIONALS.map(() => 'conditional'), ...ALWAYS_NEEDED.map(() => 'always')])
    // T6 is a word match on the answers (interview.screen_t6), so it is said as one: never "it involves decisions about people".
    expect(needs[0]).toEqual({ kind: 'fact', text: 'Your answer to question 6 mentions words linked to decisions about people, so Legal and the Data Protection Officer review this first.' })
    expect(needs[1]).toEqual({ kind: 'fact', text: 'You said “I don’t know” to questions 3 and 9, so the draft marks them open for a named person to answer.' })
    expect(needs[2]).toEqual({ kind: 'fact', text: 'You gave two documents; the draft names which one each statement comes from.' })
    expect(needsFrom({ t6: ['q1', 'q6'], dont_know: [], sources: 3 }).map((n) => n.text).slice(0, 2)).toEqual([
      'Your answers to questions 1 and 6 mention words linked to decisions about people, so Legal and the Data Protection Officer review this first.',
      'You gave three documents; the draft names which one each statement comes from.'
    ])
    expect(needs.filter((n) => n.kind === 'always').map((n) => n.text)).toEqual(['Sponsor [open]', 'Eval Owner [open]', 'Legal contact [open]', 'Vendor services [open]'])
  })

  it('states no fact that was not said, and words every conditional "If the Risk Officer finds…, the draft will need…" (D21)', () => {
    const needs = needsFrom({ t6: [], dont_know: [], sources: 1 })
    expect(needs.some((n) => n.kind === 'fact')).toBe(false)
    for (const n of needs.filter((x) => x.kind === 'conditional')) expect(n.text).toMatch(/^If the Risk Officer finds .+, the draft will need .+\.$/)
    expect(needsFrom({ t6: [], dont_know: ['q5'], sources: 0 })[0]?.text).toBe('You said “I don’t know” to question 5, so the draft marks it open for a named person to answer.')
    expect(needsFrom({ t6: [], dont_know: [], sources: 2 }).map((n) => n.text).join(' ')).not.toMatch(/side by side/)
  })

  it('never classifies the idea', () => {
    const words = needsFrom({ t6: ['q1', 'q6'], dont_know: ['q2'], sources: 3 }).map((n) => `${n.because ?? ''} ${n.text}`).join(' ')
    expect(words).not.toMatch(/\b(is|will be) (high|low|limited|minimal)[- ]risk\b|\bis Full form\b|\bis a good idea\b/i)
  })

  it('lists questions as people say them', () => {
    expect(questionList(['q6'])).toBe('question 6')
    expect(questionList(['q1', 'q6'])).toBe('questions 1 and 6')
    expect(questionList(['q2', 'q5', 'q9'])).toBe('questions 2, 5 and 9')
  })

  it('the browser mock words them with the same module', async () => {
    const b = createMockBridge()
    const s = await b.invoke('sessions.create', { product: 'P', requester: 'R', business_line: 'B', operator: 'O', door: 'form' })
    await b.invoke('sessions.saveAnswer', { id: s.id, qid: 'q3', text: '', mode: 'form' })
    const pv = await b.invoke('sessions.preview', { id: s.id })
    expect(pv.needs).toEqual(needsFrom({ t6: [], dont_know: ['q3'], sources: 0 }))
  })
})
