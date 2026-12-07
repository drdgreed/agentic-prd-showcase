import { describe, expect, it } from 'vitest'
import type { CheckResult } from '../shared/bridge'
import { blockedFor, breakMessage, flowReducer, initFlow, isDontKnow, moveAfter, needsSave, NO_FLAGS, recorded, saysYes, toSave, tooLong } from '../src/screens/intake/flow'

const ten = Array.from({ length: 10 }, (_, i) => `q${i + 1}`)
const plain: CheckResult = { dont_know: false, judgment: false, t6: false, instruction_like: false, heading_like: false, breaks_table: false, messages: [] }
const judged: CheckResult = { ...plain, judgment: true, refusal: 'I can’t judge that.' }

describe('answer flow', () => {
  it('opens on the notice for the interview and at the first open question after that', () => {
    const f = initFlow(ten, 'guided')
    expect(f.noticeSeen).toBe(false)
    const g = initFlow(ten, 'guided', [{ qid: 'q1', text: 'Abstract leases', mode: 'guided', flags: [] }])
    expect(g.noticeSeen).toBe(true)
    expect(g.at).toBe(1)
    expect(g.drafts['q1']).toBe('Abstract leases')
  })

  it('records a blank as "I don\'t know" and sends null for it', () => {
    expect(recorded('   ')).toBe("I don't know")
    expect(toSave('  ')).toBeNull()
    expect(toSave('Leases')).toBe('Leases')
  })

  it('saves a curly “I don’t know” as the straight one interview.py reads, and trims the rest', () => {
    expect(recorded('I don’t know')).toBe("I don't know")
    expect(toSave('Don’t know.')).toBe("I don't know")
    expect(isDontKnow('not sure')).toBe(true)
    expect(recorded('  It won’t send anything.  ')).toBe('It won’t send anything.')
  })

  it('keeps words the sidecar would refuse unsaved, with its reason, until they change (D29)', () => {
    const heading: CheckResult = { ...plain, heading_like: true, messages: ['A line of this answer starts with "#", which the intake record would read as a heading. Reword it.'] }
    expect(breakMessage(heading)).toBe(heading.messages[0])
    expect(breakMessage({ ...plain, breaks_table: true })).toMatch(/one line with no "\|"/)
    expect(breakMessage(plain)).toBeUndefined()
    let f = flowReducer(initFlow(ten, 'guided'), { type: 'type', qid: 'q1', text: '#1 priority' })
    f = flowReducer(f, { type: 'blocked', qid: 'q1', text: '#1 priority', message: 'Reword it.' })
    expect(blockedFor(f, 'q1')?.message).toBe('Reword it.')
    expect(f.saved['q1']).toBeUndefined()
    f = flowReducer(f, { type: 'type', qid: 'q1', text: 'Number 1 priority' })
    expect(blockedFor(f, 'q1')).toBeUndefined()
    expect(tooLong('x'.repeat(20_000))).toBeUndefined()
    expect(tooLong('x'.repeat(20_512))).toBe('This answer is 20,512 characters, and the limit is 20,000. Shorten it by 512 characters, then go on.')
  })

  it('shows the refusal again when a session is reopened (the flags include judgment)', () => {
    const f = initFlow(ten, 'guided', [{ qid: 'q3', text: 'Should we build this?', mode: 'guided', flags: ['judgment'] }], 'I can’t judge that.')
    expect(f.notes['q3']).toEqual({ text: 'Should we build this?', t6: false, instruction: false, refusal: 'I can’t judge that.' })
  })

  it('moves to the next question, and finishes on the last', () => {
    let f = initFlow(ten, 'guided')
    f = flowReducer(f, { type: 'checked', qid: 'q1', text: 'Abstract leases', result: plain })
    expect(f.at).toBe(1)
    expect(f.saved['q1']).toBe('Abstract leases')
    expect(moveAfter({ ...f, at: 9 }, 'q10', 'No', plain)).toBe('done')
  })

  it('stays once to show a refusal, then lets the same words through', () => {
    let f = { ...initFlow(ten, 'guided'), at: 2 }
    expect(moveAfter(f, 'q3', 'Should we build this?', judged)).toBe('stay')
    f = flowReducer(f, { type: 'checked', qid: 'q3', text: 'Should we build this?', result: judged })
    expect(f.at).toBe(2)
    expect(f.notes['q3']?.refusal).toBe('I can’t judge that.')
    expect(needsSave(f, 'q3')).toBe(false)
    expect(moveAfter(f, 'q3', 'Should we build this?', judged)).toBe('next')
  })

  it('clears a note when the answer is changed and passes the checks', () => {
    let f = flowReducer(initFlow(ten, 'guided'), { type: 'checked', qid: 'q1', text: 'Screens tenants', result: { ...plain, t6: true } })
    expect(f.notes['q1']?.t6).toBe(true)
    f = flowReducer(f, { type: 'type', qid: 'q1', text: 'Abstracts leases' })
    expect(needsSave(f, 'q1')).toBe(true)
    f = flowReducer(f, { type: 'checked', qid: 'q1', text: 'Abstracts leases', result: plain })
    expect(f.notes['q1']).toBeUndefined()
  })

  it('keeps every draft when switching between one at a time and one page', () => {
    let f = initFlow(ten, 'guided')
    f = flowReducer(f, { type: 'type', qid: 'q4', text: 'Never send anything to a tenant' })
    f = flowReducer(f, { type: 'view', view: 'form' })
    expect(f.drafts['q4']).toBe('Never send anything to a tenant')
    expect(f.noticeSeen).toBe(true)
    f = flowReducer(f, { type: 'view', view: 'guided' })
    expect(f.drafts['q4']).toBe('Never send anything to a tenant')
  })

  it('does not move the one-at-a-time position for answers checked on the one-page view', () => {
    let f = initFlow(ten, 'form')
    f = flowReducer(f, { type: 'checked', qid: 'q5', text: 'Tenants', result: NO_FLAGS })
    expect(f.at).toBe(0)
  })

  it('asks only the questions it is given, in order', () => {
    let f = initFlow(['q4', 'q6', 'q9'], 'guided')
    f = flowReducer(f, { type: 'checked', qid: 'q4', text: 'Never approve', result: plain })
    expect(f.order[f.at]).toBe('q6')
    expect(moveAfter(f, 'q9', 'Fewer late abstracts', plain)).toBe('done')
  })

  it('recognises a yes to question 10', () => {
    expect(saysYes('Yes, the lease abstraction spec')).toBe(true)
    expect(saysYes('Not yet')).toBe(false)
  })
})
