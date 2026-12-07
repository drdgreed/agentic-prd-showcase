// B42 (David, 2026-10-27): on the last question, Make the brief sits under I don't know, the last step of Tell us in
// reading order. The other questions keep Next question first, then I don't know. B43: on the last question, I don't
// know records the answer and stays; only Make the brief makes the brief.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { App } from '../src/app/App'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { answerFor } from './checked'

afterEach(() => { cleanup(); forgetAll(); vi.unstubAllEnvs() })

/** An interview session at Tell us with `answers` answered, open on the next question; the question's buttons in order. */
async function buttonsAt(answers: number) {
  const b = createMockBridge({ latencyMs: 0, checkMs: 0 })
  const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
  for (let i = 1; i <= answers; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
  setBridgeForTests(b)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
  const section = (await screen.findByRole('textbox')).closest('section')!
  return [...section.querySelectorAll('button')].map((x) => x.textContent?.trim()).filter((t) => t === 'Next question' || t === 'Make the brief' || t === 'I don’t know')
}

/** The same session, open on question 10 with nine answered: the bridge, its id, and the answer box. */
async function atLast() {
  const b = createMockBridge({ latencyMs: 0, checkMs: 0 })
  const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
  for (let i = 1; i <= 9; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
  setBridgeForTests(b)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
  return { b, id: s.id, box: (await screen.findByRole('textbox')) as HTMLTextAreaElement }
}

describe('the last question’s buttons (B42)', () => {
  it('question 10: I don’t know, then Make the brief under it', async () => {
    expect(await buttonsAt(9)).toEqual(['I don’t know', 'Make the brief'])
  })
  it('any other question: Next question, then I don’t know', async () => {
    expect(await buttonsAt(3)).toEqual(['Next question', 'I don’t know'])
  })
})

describe('only Make the brief makes the brief (B43)', () => {
  it('question 10: I don’t know records the answer and stays; Make the brief then makes it', async () => {
    const { b, id, box } = await atLast()
    fireEvent.change(box, { target: { value: 'Maybe a spreadsheet' } })
    fireEvent.click(screen.getByRole('button', { name: 'I don’t know' }))
    await waitFor(async () => expect((await b.invoke('sessions.get', { id })).answers.find((x) => x.qid === 'q10')?.text).toBe("I don't know"))
    // Still on question 10, the box saying what was recorded, and the session still at Tell us.
    expect(screen.getByText('Question 10 of 10')).toBeTruthy()
    expect(box.value).toBe("I don't know")
    expect((await b.invoke('sessions.get', { id })).stop).toBe('tell')
    expect(screen.queryByRole('heading', { name: 'Your brief', level: 1 })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Make the brief' }))
    await screen.findByRole('heading', { name: 'Your brief', level: 1 }, { timeout: 5000 })
  })
})

describe('on a question opened to fix, too (B43, review finding 3)', () => {
  it('Tell us’s threshold sends you to question 1; there, I don’t know records the answer and stays', async () => {
    const b = createMockBridge({ latencyMs: 0, checkMs: 0 })
    const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
    await b.invoke('sessions.saveAnswer', { id: s.id, qid: 'q1', text: "I don't know", mode: 'guided' })  // a core question
    for (let i = 2; i <= 10; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    await screen.findByText('Question 10 of 10')
    fireEvent.click(screen.getByRole('button', { name: 'Make the brief' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Answer question 1' }))
    await screen.findByText('Question 1 of 10')
    expect(screen.getByRole('button', { name: 'Make the brief' })).toBeTruthy()  // the fix screen's way on
    fireEvent.click(screen.getByRole('button', { name: 'I don’t know' }))
    await waitFor(async () => expect((await b.invoke('sessions.get', { id: s.id })).answers.find((x) => x.qid === 'q1')?.text).toBe("I don't know"))
    expect(screen.getByText('Question 1 of 10')).toBeTruthy()
    expect((await b.invoke('sessions.get', { id: s.id })).stop).toBe('tell')
    expect(screen.queryByRole('heading', { name: 'Your brief', level: 1 })).toBeNull()
  })
})
