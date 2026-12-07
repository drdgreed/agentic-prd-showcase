// B65 (a beta tester's feedback): under each answer box, a moment after typing stops, a green or red line says
// whether the answer will do, so nobody learns at "Make the brief", below the buttons, that question 6 was too thin.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { App } from '../src/app/App'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { words } from '../src/screens/intake/AnswerSignal'
import { answerFor } from './checked'

afterEach(() => { cleanup(); forgetAll() })

describe('the words of the signal', () => {
  const a = (status: 'answered' | 'dont_know' | 'thin' | 'missing', core: boolean) => ({ status, why: 'x', core, ok: status === 'answered' || !core })
  it('is green when the answer counts, or the question may stay open; red when a core question is open or thin', () => {
    expect(words(a('answered', true))).toMatchObject({ good: true, line: 'Good. This answer counts toward the brief.' })
    expect(words(a('dont_know', false))).toMatchObject({ good: true, line: 'Fine to leave open. The draft marks it open.' })
    expect(words(a('dont_know', true))).toMatchObject({ good: false, line: 'This reads as “I don’t know”. The brief can’t be made until this question has a real answer.' })
    expect(words(a('thin', true)).line).toMatch(/^This answer is too short\./)
  })
})

async function atQuestion(n: number) {
  const b = createMockBridge({ latencyMs: 0, checkMs: 0 })
  const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
  for (let i = 1; i < n; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
  setBridgeForTests(b)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
  return screen.findByRole('textbox')
}

describe('on question 6', () => {
  it('shows red for a thin answer, then green once it is a real one, beside the box', async () => {
    const box = await atQuestion(6)
    expect(screen.queryByText(/The brief can’t be made/)).toBeNull()  // nothing before there is something to say
    fireEvent.change(box, { target: { value: 'Maybe' } })
    expect(await screen.findByText(/The brief can’t be made until this question has a real answer/, {}, { timeout: 3000 })).toBeTruthy()
    fireEvent.change(box, { target: { value: 'No, it never decides about people.' } })
    expect(await screen.findByText('Good. This answer counts toward the brief.', {}, { timeout: 3000 })).toBeTruthy()
    expect(screen.queryByText(/The brief can’t be made/)).toBeNull()
  })
})
