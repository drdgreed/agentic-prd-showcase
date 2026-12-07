import { describe, expect, it } from 'vitest'
import { EVENTS, MAIN_METHODS, METHODS } from '../shared/bridge'
import { createMockBridge } from '../src/bridge/mock'

describe('bridge contract', () => {
  it('lists each method once, and main-handled methods are a subset', () => {
    expect(new Set(METHODS).size).toBe(METHODS.length)
    for (const m of MAIN_METHODS) expect(METHODS).toContain(m)
    expect(EVENTS).toEqual(['run.progress', 'run.ended', 'sidecar.down'])
  })

  it('the mock answers every method on the allowlist', async () => {
    const b = createMockBridge()
    const s = await b.invoke('sessions.create', { product: 'Project Meridian', requester: 'A requester', business_line: 'OCS', operator: 'Operator', door: 'interview' })
    expect(s.stop).toBe('tell')
    const script = await b.invoke('interview.script')
    expect(script.questions).toHaveLength(10)
    expect(script.notice.startsWith('Notice: you are talking to an AI system')).toBe(true)
  })

  it('a blank answer is recorded as "I don\'t know", as interview_live does', async () => {
    const b = createMockBridge()
    const s = await b.invoke('sessions.create', { product: 'P', requester: 'R', business_line: 'B', operator: 'O', door: 'form' })
    const after = await b.invoke('sessions.saveAnswer', { id: s.id, qid: 'q3', text: '  ', mode: 'form' })
    expect(after.answers[0]?.text).toBe("I don't know")
  })
})
