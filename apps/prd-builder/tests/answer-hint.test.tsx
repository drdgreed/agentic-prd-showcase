// B41 (David, 2026-10-27): the line under each answer box says the opening screen's rule for that question. Questions
// 1, 2, 4 and 7 need a real answer unless a document covers them, question 6 always does, and "I don't know" is a fine
// answer to the other five. The two lists are held to the Assembler's own rules (sufficiency.py, through its fixture).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { App } from '../src/app/App'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import rules from '../src/bridge/fixtures/sufficiency.json'
import { ALWAYS_ANSWERED, NEEDS_ANSWER, answerHint } from '../src/screens/intake/words'
import { answerFor } from './checked'

afterEach(() => { cleanup(); forgetAll() })

const FINE = '“I don’t know” is a fine answer.'
const NEEDED = 'This one needs a real answer, unless a document you add covers it.'
const ALWAYS = 'This one always needs a real answer.'

/** A mock with one interview session at Tell us, `answers` questions already answered, open on the next one. */
async function atQuestion(answers: number) {
  const b = createMockBridge({ latencyMs: 0, checkMs: 0 })
  const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
  for (let i = 1; i <= answers; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
  setBridgeForTests(b)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
  if (answers === 0) fireEvent.click(await screen.findByRole('button', { name: 'Start the questions' }))
  const box = await screen.findByRole('textbox')
  return document.getElementById(box.getAttribute('aria-describedby')!.split(' ')[0]!)?.textContent
}

describe('the answer hint says each question’s rule (B41)', () => {
  it('its lists are the Assembler’s: the core questions, and the one always asked', () => {
    expect([...ALWAYS_ANSWERED]).toEqual(rules.always_asked)
    expect([...NEEDS_ANSWER]).toEqual(rules.core.filter((q) => !rules.always_asked.includes(q)))
  })

  it('says which questions need a real answer, and which can be “I don’t know”', () => {
    for (const q of ['q1', 'q2', 'q4', 'q7']) expect(answerHint(q), q).toBe(NEEDED)
    expect(answerHint('q6')).toBe(ALWAYS)
    for (const q of ['q3', 'q5', 'q8', 'q9', 'q10']) expect(answerHint(q), q).toBe(FINE)
    // The document's way in asks what its document doesn't cover well enough, so it says only that one is needed here.
    expect(answerHint('q1', true)).toBe('This one needs a real answer here.')
    expect(answerHint('q6', true)).toBe(ALWAYS)
    expect(answerHint('q3', true)).toBe(FINE)
  })

  it('on screen: question 1 needs a real answer, question 3 may be “I don’t know”, question 6 always needs one', async () => {
    expect(await atQuestion(0)).toBe(NEEDED)
    cleanup(); forgetAll()
    expect(await atQuestion(2)).toBe(FINE)
    cleanup(); forgetAll()
    expect(await atQuestion(5)).toBe(ALWAYS)
  })

  it('all on one page: each question has its own hint under its box', async () => {
    await atQuestion(0)
    fireEvent.click(screen.getByRole('button', { name: 'Show all on one page' }))
    const hint = async (n: number) => {
      const box = await screen.findByLabelText(new RegExp(`^Question ${n}\\. `))
      return document.getElementById(box.getAttribute('aria-describedby')!.split(' ')[0]!)?.textContent
    }
    expect(await hint(1)).toBe(NEEDED)
    expect(await hint(3)).toBe(FINE)
    expect(await hint(6)).toBe(ALWAYS)
    expect(await hint(7)).toBe(NEEDED)
  })
})
