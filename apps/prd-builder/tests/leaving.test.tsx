// D47 (David, 2026-10-02): leaving Tell us saves what was typed, through the sidecar's checks, in both views; words the
// checks refuse are kept for the session while PRD Builder is open and said again on return. A half-made decision, and
// a previewed record, are kept the same way. Work that ends after the user has moved on does not pull them back.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Method, PrdBuilderBridge } from '../shared/bridge'
import { App } from '../src/app/App'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'

afterEach(() => { cleanup(); forgetAll() })

const route = () => screen.getByRole('navigation', { name: 'Route' })
import { answerFor, checked, toDecision } from './checked'

const back = () => screen.getByRole('button', { name: 'Back to sessions' })
// What a step waits for, at most: saving on leaving goes through the checks first, which a slow computer (Windows CI)
// can take more than testing-library's one second over; the mock itself answers at once in these tests.
const AT_MOST = { timeout: 15_000 }

/** A mock with one session, created through the bridge, at Tell us (one at a time) or past it. */
async function withSession(answers = 0, to: ('brief' | 'decision')[] = []) {
  const b = createMockBridge({ latencyMs: 0, checkMs: 0 })
  const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
  for (let i = 1; i <= answers; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
  for (const stop of to) {
    if (stop === 'decision') await checked(b, s.id)  // the check for missing information comes before the decision
    await b.invoke('sessions.advance', { id: s.id, to: stop })
  }
  setBridgeForTests(b)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
  return { b, id: s.id }
}
const saved = async (b: PrdBuilderBridge, id: string, qid: string) => (await b.invoke('sessions.get', { id })).answers.find((a) => a.qid === qid)?.text

// What the checks still refuse is an answer over the limit. Symbols such as "#" and "|" are kept as typed (B78).
const LONG = '#1 priority. ' + 'x'.repeat(20_000)

describe('leaving Tell us (D47)', () => {
  it('one at a time: the words in the box are saved on leaving, through the checks', async () => {
    const { b, id } = await withSession(1)
    const box = await screen.findByRole('textbox')
    fireEvent.change(box, { target: { value: 'Our lease team, for forty managers.' } })
    fireEvent.click(back())
    await screen.findByRole('heading', { name: 'Sessions' }, AT_MOST)
    expect(await saved(b, id, 'q2')).toBe('Our lease team, for forty managers.')
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }, AT_MOST))
    expect(((await screen.findByRole('textbox', {}, AT_MOST)) as HTMLTextAreaElement).value).not.toBe('Our lease team, for forty managers.')  // q3 now
  })

  it('symbols are saved on leaving, as typed (B78)', async () => {
    const { b, id } = await withSession(0)
    fireEvent.click(await screen.findByRole('button', { name: 'Start the questions' }))
    fireEvent.change(await screen.findByRole('textbox'), { target: { value: '#1 priority is the weekly pack | and\n# of packs' } })
    fireEvent.click(back())
    await screen.findByRole('heading', { name: 'Sessions' }, AT_MOST)
    expect(await saved(b, id, 'q1')).toBe('#1 priority is the weekly pack | and\n# of packs')
  })

  it('words the checks refuse are kept, not saved, and said again on return', async () => {
    const { b, id } = await withSession(0)
    fireEvent.click(await screen.findByRole('button', { name: 'Start the questions' }))
    fireEvent.change(await screen.findByRole('textbox'), { target: { value: LONG } })
    fireEvent.click(back())
    await screen.findByRole('heading', { name: 'Sessions' }, AT_MOST)
    expect(await saved(b, id, 'q1')).toBeUndefined()
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    expect(await screen.findByText(/^When you left, the answer to question 1 was kept here but not saved: the checks refused it\./)).toBeTruthy()
    expect(((await screen.findByRole('textbox')) as HTMLTextAreaElement).value).toBe(LONG)
    expect(screen.getByText(/This answer is 20,013 characters/)).toBeTruthy()
  })

  it('all on one page: every changed answer is saved on leaving; a refused one is kept with why', async () => {
    const { b, id } = await withSession(0)
    fireEvent.click(await screen.findByRole('button', { name: 'Show all on one page' }))
    const boxes = await screen.findAllByRole('textbox')
    fireEvent.change(boxes[0]!, { target: { value: 'Pull together the weekly pack.' } })
    fireEvent.change(boxes[2]!, { target: { value: LONG } })  // over the limit
    fireEvent.click(back())
    await screen.findByRole('heading', { name: 'Sessions' }, AT_MOST)
    expect(await saved(b, id, 'q1')).toBe('Pull together the weekly pack.')
    expect(await saved(b, id, 'q3')).toBeUndefined()
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    expect(await screen.findByText(/^When you left, the answer to question 3 was kept here but not saved/)).toBeTruthy()
  })
})

describe('a decision half made (D47)', () => {
  it('is kept, form and previewed record, when the stop is left and opened again', async () => {
    await withSession(10, ['brief', 'decision'])
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'Priya Nair' } })
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'Business Owner' } })
    fireEvent.change(screen.getByLabelText('On the instruction of'), { target: { value: 'aigb-dreed' } })
    fireEvent.click(screen.getAllByRole('radio')[0]!)  // Approved
    fireEvent.click(within(route()).getByRole('button', { name: 'Brief' }))
    await screen.findByRole('heading', { name: 'Your brief', level: 1 })
    fireEvent.click(within(route()).getByRole('button', { name: 'Decision' }))
    expect(((await screen.findByLabelText('Name')) as HTMLInputElement).value).toBe('Priya Nair')
    expect((screen.getAllByRole('radio')[0] as HTMLInputElement).checked).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Preview the record' }))
    await screen.findByRole('heading', { name: 'The record the Registrar will write' })
    fireEvent.click(back())
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    expect(await screen.findByRole('heading', { name: 'The record the Registrar will write' })).toBeTruthy()
  })
})

describe('work that ends after the user has moved on (review of D47)', () => {
  it('a session still being created does not pull the user back from Sessions', async () => {
    const mock = createMockBridge()
    setBridgeForTests({
      invoke: (async (method: Method, ...params: unknown[]) => {
        if (method === 'sessions.create') await new Promise((r) => setTimeout(r, 500))
        return (mock.invoke as (m: Method, ...p: unknown[]) => Promise<unknown>)(method, ...params)
      }) as PrdBuilderBridge['invoke'],
      on: mock.on.bind(mock)
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
    fireEvent.change(await screen.findByLabelText('The person with the idea'), { target: { value: 'R' } })
    fireEvent.change(screen.getByLabelText('Their business line'), { target: { value: 'B' } })
    fireEvent.change(screen.getByLabelText('A working name for the idea'), { target: { value: 'Late' } })
    fireEvent.click(screen.getByLabelText('No, nothing yet'))
    fireEvent.click(screen.getByLabelText('One at a time'))
    fireEvent.click(screen.getByRole('button', { name: 'Start the session' }))
    fireEvent.click(back())
    await screen.findByRole('heading', { name: 'Sessions' }, AT_MOST)
    await waitFor(async () => expect((await mock.invoke('sessions.list')).map((s) => s.product)).toContain('Late'), { timeout: 2000 })  // made
    await new Promise((r) => setTimeout(r, 300))
    expect(screen.getByRole('heading', { name: 'Sessions' })).toBeTruthy()  // and not opened over Sessions
    expect(screen.queryByRole('button', { name: 'Start the questions' })).toBeNull()
  })
})

describe('the session on screen is the one opened (review of D47)', () => {
  it('a slow first load of one session never lands on another’s screen, nor takes its kept work', async () => {
    const b = createMockBridge()
    const alpha = await b.invoke('sessions.create', { product: 'Alpha', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
    const beta = await b.invoke('sessions.create', { product: 'Beta', requester: 'S', business_line: 'B', operator: 'O', door: 'interview' })
    for (let i = 1; i <= 10; i++) await b.invoke('sessions.saveAnswer', { id: beta.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
    await toDecision(b, beta.id)  // with the check for missing information before the decision
    let slow = true
    setBridgeForTests({
      invoke: (async (method: Method, ...params: unknown[]) => {
        const p = params[0] as { id?: string } | undefined
        if (method === 'sessions.get' && p?.id === alpha.id && slow) { slow = false; await new Promise((r) => setTimeout(r, 900)) }
        return (b.invoke as (m: Method, ...q: unknown[]) => Promise<unknown>)(method, ...params)
      }) as PrdBuilderBridge['invoke'],
      on: b.on.bind(b)
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Alpha' }))
    fireEvent.click(back())
    fireEvent.click(await screen.findByRole('button', { name: 'Beta' }))
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'Priya Nair' } })
    await new Promise((r) => setTimeout(r, 1100))  // Alpha's first load has landed by now
    expect(screen.getByText('Beta')).toBeTruthy()  // the header names the session on screen
    expect(screen.queryByText('Alpha')).toBeNull()
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Priya Nair')
    fireEvent.click(back())
    fireEvent.click(await screen.findByRole('button', { name: 'Alpha' }))
    expect(await screen.findByRole('button', { name: 'Start the questions' })).toBeTruthy()  // Alpha is at Tell us
    fireEvent.click(back())
    fireEvent.click(await screen.findByRole('button', { name: 'Beta' }))
    expect(((await screen.findByLabelText('Name')) as HTMLInputElement).value).toBe('Priya Nair')  // kept under Beta
  }, 15_000)
})

describe('a kept preview after the answers change (review of D47)', () => {
  it('is set aside, the form kept; the mock refuses a record on changed answers, as the sidecar does', async () => {
    const { b, id } = await withSession(10, ['brief', 'decision'])
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'Priya Nair' } })
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'Business Owner' } })
    fireEvent.change(screen.getByLabelText('On the instruction of'), { target: { value: 'aigb-dreed' } })
    fireEvent.click(screen.getAllByRole('radio')[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Preview the record' }))
    await screen.findByRole('heading', { name: 'The record the Registrar will write' })
    const inst = await b.invoke('decision.preview', { id, outcome: 'approved', approver: 'A, Owner', instructor_id: 'B' })
    fireEvent.click(back())
    await b.invoke('sessions.saveAnswer', { id, qid: 'q2', text: 'Changed after the preview', mode: 'guided' })
    await expect(b.invoke('decision.record', { id, instruction: inst })).rejects.toEqual({ code: 'packet_changed', message: 'An answer changed after this decision was previewed. Preview it again.' })
    await checked(b, id)  // the changed answer put the check for missing information out of date too: checked again
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    expect(await screen.findByText(/^The answers changed after the record was previewed, so that preview was set aside\./)).toBeTruthy()
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Priya Nair')
    expect(screen.queryByRole('heading', { name: 'The record the Registrar will write' })).toBeNull()
  }, 15_000)
})

describe('saving on leaving, once (review of D47)', () => {
  const recordedFor = async (b: PrdBuilderBridge, id: string, qid: string) =>
    (await b.invoke('sessions.events', { id })).events.filter((e) => e.kind === 'answer_recorded' && e.payload['qid'] === qid).length

  it('a blur then a move, or two quick moves, save the same words once', async () => {
    const { b, id } = await withSession(0)
    fireEvent.click(await screen.findByRole('button', { name: 'Show all on one page' }))
    const boxes = await screen.findAllByRole('textbox')
    fireEvent.change(boxes[0]!, { target: { value: 'Pull together the weekly pack.' } })
    fireEvent.blur(boxes[0]!)  // saved as it is left
    fireEvent.click(back())
    fireEvent.click(back())
    await screen.findByRole('heading', { name: 'Sessions' }, AT_MOST)
    await new Promise((r) => setTimeout(r, 600))
    expect(await recordedFor(b, id, 'q1')).toBe(1)
  })

  it('words the checks refused, then cleared, are not kept', async () => {
    await withSession(0)
    fireEvent.click(await screen.findByRole('button', { name: 'Start the questions' }))
    fireEvent.change(await screen.findByRole('textbox'), { target: { value: LONG } })
    fireEvent.click(back())
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    const again = await screen.findByRole('textbox')
    expect((again as HTMLTextAreaElement).value).toBe(LONG)
    fireEvent.change(again, { target: { value: '' } })
    fireEvent.click(back())
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Start the questions' }))  // nothing kept: the notice first
    expect(((await screen.findByRole('textbox')) as HTMLTextAreaElement).value).toBe('')
    expect(screen.queryByText(/^When you left/)).toBeNull()
  })
})
