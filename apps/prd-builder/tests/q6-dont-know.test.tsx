// C-0096: "I don't know" on question 6 (decisions about people) left the screen waiting. It must record the answer, flag it
// as an open item for the owner, and go on to question 7.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { App } from '../src/app/App'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { answerFor } from './checked'

afterEach(() => { cleanup(); forgetAll(); vi.unstubAllEnvs() })

describe('question 6: I don’t know', () => {
  it('records the answer and goes on to question 7', async () => {
    const b = createMockBridge({ latencyMs: 0, checkMs: 0 })
    const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
    for (let i = 1; i <= 5; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    await screen.findByText('Question 6 of 10')
    fireEvent.click(screen.getByRole('button', { name: 'I don’t know' }))
    await screen.findByText('Question 7 of 10', undefined, { timeout: 3000 })
    expect(screen.getByText('Noted. “Decisions about people” is marked open, for the owner to resolve.')).toBeTruthy()
    await waitFor(async () => expect((await b.invoke('sessions.get', { id: s.id })).answers.find((x) => x.qid === 'q6')?.text).toBe("I don't know"))
  })
})
