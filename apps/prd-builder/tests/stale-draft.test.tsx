// The Draft stop follows the session as it is now (D60). The acceptance test's E5: after a decision, an answer changed
// in Tell us (opened from the route) left the Draft stop offering Start the full draft, with no word that the decision
// no longer covered the answers, until the session was opened again (starting was refused, rightly). Now the session
// is read again after each change once a decision is recorded, on arriving at the Draft stop and on coming back to the
// window. And I6: until the models file had been read, How it runs named Claude Code's own setting for a moment.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Method, PrdBuilderBridge } from '../shared/bridge'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { notMeasured } from '../src/screens/results/effort'
import { FAST } from './checked'

afterEach(() => { cleanup(); window.history.replaceState(null, '', '/'); vi.unstubAllEnvs() })

function seeded(search: string): PrdBuilderBridge {
  window.history.replaceState(null, '', '/' + search)
  vi.stubEnv('MODE', 'web')
  return createMockBridge(FAST)
}
const STALE = /^An answer( or a document)? changed after the decision was recorded, so the decision no longer covers what the draft would be made from\./
const route = () => screen.getByRole('navigation', { name: 'Route' })

describe('the Draft stop says at once that a decision no longer covers the answers (D60, E5)', () => {
  it('an answer changed in Tell us, from the route: the Draft stop says so as soon as it opens', async () => {
    const b = seeded('?seed=draft')
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    expect(await screen.findByRole('button', { name: 'Start the full draft' })).toBeTruthy()

    fireEvent.click(within(route()).getByRole('button', { name: /Tell us/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Show all on one page' }))
    const q9 = await screen.findByLabelText(/^Question 9\. /)
    fireEvent.change(q9, { target: { value: 'Managers stop rebuilding the pack by hand, and no critical date is missed all year.' } })
    fireEvent.blur(q9)  // checked and saved as you leave it
    const sid = (await b.invoke('sessions.list'))[0]!.id
    await vi.waitFor(async () => expect((await b.invoke('sessions.get', { id: sid })).decision_state).toBe('stale'))

    fireEvent.click(within(route()).getByRole('button', { name: /Draft/ }))
    // At once: no Start the full draft to press first, then be refused.
    expect(await screen.findByText(STALE, {}, { timeout: 500 })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Start the full draft' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Record the decision' })).toBeTruthy()
  })

  it('an answer changed elsewhere while the Draft stop is open: said on coming back to the window', async () => {
    const b = seeded('?seed=draft')
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('button', { name: 'Start the full draft' })
    const sid = (await b.invoke('sessions.list'))[0]!.id
    await b.invoke('sessions.saveAnswer', { id: sid, qid: 'q9', text: 'No critical date is missed, and packs go out on Mondays.', mode: 'form' })
    act(() => { window.dispatchEvent(new Event('focus')) })
    expect(await screen.findByText(STALE)).toBeTruthy()
  })
})

describe('a draft running when an answer changes keeps its progress and its Stop (review of D60)', () => {
  it('the Draft stop shows the draft, Stop the draft and what it was started on; Tell us says the draft runs on', async () => {
    const b = seeded('?seed=draft')
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Start the full draft' }))
    expect(await screen.findByRole('heading', { name: 'Drafting the full record', level: 1 })).toBeTruthy()

    fireEvent.click(within(route()).getByRole('button', { name: /Tell us/ }))
    expect(await screen.findByText(/^A full draft is running on the answers as they were when it started\./)).toBeTruthy()
    fireEvent.click(await screen.findByRole('button', { name: 'Show all on one page' }))
    const q9 = await screen.findByLabelText(/^Question 9\. /)
    fireEvent.change(q9, { target: { value: 'No critical date is missed, and the packs go out each Monday.' } })
    fireEvent.blur(q9)
    const sid = (await b.invoke('sessions.list'))[0]!.id
    await vi.waitFor(async () => expect((await b.invoke('sessions.get', { id: sid })).decision_state).toBe('stale'))

    fireEvent.click(await screen.findByRole('button', { name: 'Return to Draft' }))
    expect(await screen.findByRole('heading', { name: 'Drafting the full record', level: 1 })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Stop the draft' })).toBeTruthy()
    expect(screen.getByText(/^An answer changed after the decision was recorded: this draft was started on the earlier answers, and goes on as it began\./)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Start the full draft' })).toBeNull()
    act(() => { window.dispatchEvent(new Event('focus')) })  // read again: still the draft, never the locked screen
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.getByRole('button', { name: 'Stop the draft' })).toBeTruthy()
  })
})

describe('How it runs, before the models file is read (D60, I6)', () => {
  it('says the time and cost are not known yet, never Claude Code’s own setting; then the models file’s effort', async () => {
    const mock = seeded('?seed=draft&live&liveready')
    let release: () => void = () => undefined
    const held = new Promise<void>((r) => { release = r })
    const b: PrdBuilderBridge = {
      invoke: (async (m: Method, ...p: unknown[]) => {
        if (m === 'app.preflight') await held
        return (mock.invoke as (m: Method, ...p: unknown[]) => Promise<unknown>)(m, ...p)
      }) as PrdBuilderBridge['invoke'],
      on: mock.on.bind(mock)
    }
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    const line = await screen.findByText(/^The pinned models draft it for real/, { exact: false })
    const how = line.closest('p')!
    expect(how.textContent).toBe('A live draft. The pinned models draft it for real. The time and cost are not known yet.')
    expect(how.textContent).not.toMatch(/Claude Code/)
    await act(async () => { release() })
    await vi.waitFor(() => expect(how.textContent).toMatch(/^A live draft\. The pinned models draft it for real at high effort\. The time and cost at high effort are not yet measured; expect more than at medium effort\.$/))  // B78: the models file pins high
  })

  it('the words for an effort not known yet', () => {
    expect(notMeasured()).toBe('The time and cost are not known yet.')
    expect(notMeasured({ from: 'unknown' })).toBe('The time and cost at Claude Code’s own setting are not measured yet.')
    expect(notMeasured({ level: 'high', from: 'models' })).toBe('The time and cost at high effort are not yet measured; expect more than at medium effort.')  // B78
  })
})
