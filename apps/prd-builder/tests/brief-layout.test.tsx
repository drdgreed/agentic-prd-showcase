// B44 (David, 2026-10-27): the Brief for business users. "Your brief" (the brief is one page, the screen is not); then,
// straight after the brief, whether the answers are enough, in plain words and with no list when they are; the intake
// record folded behind a link (it stays open at the Decision, where it is decided on); what the full draft will need;
// and last the check for missing information.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { App } from '../src/app/App'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { answerFor } from './checked'

afterEach(() => { cleanup(); forgetAll(); vi.unstubAllEnvs() })

async function atBrief() {
  window.history.replaceState(null, '', '/?seed=brief')
  vi.stubEnv('MODE', 'web')
  setBridgeForTests(createMockBridge({ latencyMs: 0, checkMs: 0 }))
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
  await screen.findByRole('heading', { name: 'Your brief', level: 1 })
  await screen.findByRole('heading', { name: 'Your answers are enough to go on' })
}

/** The page's headings and the intake record's fold, in the order a reader meets them. */
const order = () => [...document.querySelectorAll('main h1, main h2, main summary')].map((el) => el.textContent?.trim() ?? '')

describe('the Brief, in the order a business user reads it (B44)', () => {
  it('the brief, then whether the answers are enough, the intake record folded, what the draft will need, the check', async () => {
    await atBrief()
    const seen = order()
    const at = (text: string) => seen.findIndex((t) => t.startsWith(text))
    const steps = ['Your brief', 'What you asked for', 'Your answers are enough to go on', 'View the intake record', 'What the full draft will need', 'Check for missing information']
    for (const s of steps) expect(at(s), s).toBeGreaterThanOrEqual(0)
    expect(steps.map(at)).toEqual([...steps.map(at)].sort((a, b) => a - b))
    // The page no longer calls itself one page, nor names the threshold in the Assembler's terms.
    expect(screen.queryByRole('heading', { name: 'Your one-page brief' })).toBeNull()
    expect(screen.queryByRole('heading', { name: /information threshold/ })).toBeNull()
  })

  it('answers enough: a plain line and no list of the ten questions', async () => {
    await atBrief()
    expect(screen.getByText(/^Every question is answered or covered by a document/)).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'The ten questions' })).toBeNull()
    expect(screen.queryByRole('list', { name: 'Still to answer' })).toBeNull()
  })

  it('the intake record is folded behind a link, and opens in place, word for word', async () => {
    await atBrief()
    const fold = screen.getByText('View the intake record').closest('details')!
    expect(fold.open).toBe(false)
    fireEvent.click(screen.getByText('View the intake record'))
    expect(fold.open).toBe(true)
    expect(fold.textContent).toContain('Exactly what the approver decides on, word for word.')
  })
})

describe('with neither a brief nor a document’s coverage (review of B44)', () => {
  it('the status still shows, and the held decision points to it', async () => {
    window.history.replaceState(null, '', '/')
    vi.stubEnv('MODE', 'web')
    const b = createMockBridge({ latencyMs: 0, checkMs: 0 })
    const s = await b.invoke('sessions.create', { product: 'Doc', requester: 'R', business_line: 'B', operator: 'O', door: 'combined' })
    const added = await b.invoke('sessions.addSources', { id: s.id })
    for (let k = 0; k < 10; k++) {
      const st = await b.invoke('sufficiency.state', { id: s.id })
      if (st.threshold.met) break
      const q = st.threshold.blocking[0]!
      await b.invoke('sessions.saveAnswer', { id: s.id, qid: q, text: answerFor(Number(q.slice(1))), mode: 'guided' })
    }
    await b.invoke('sessions.advance', { id: s.id, to: 'brief' })
    await b.invoke('sessions.removeSource', { id: s.id, source_id: added.sources[0]!.id })
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Doc' }))
    await screen.findByRole('heading', { name: 'What the full draft will need' })
    const status = document.getElementById('threshold-title')
    expect(status).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Record the decision' }))
    await waitFor(() => expect(document.querySelectorAll('[data-waits]').length).toBe(1))
    expect(status!.closest('section')!.contains(document.activeElement)).toBe(true)
  })
})
