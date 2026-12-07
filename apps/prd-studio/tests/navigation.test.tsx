// D47: no screen is a dead end. Every screen but Sessions has Back to sessions in the same place; done stops on the
// route, and in the phone's route sheet, go back to them, and the stop where the session is goes back to it; Start,
// looked at again from inside a session, shows what was recorded and returns to where the session is; the document
// viewer's own way back stands in for Back to sessions; a session or a list that cannot be read says so.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Method, PrdStudioBridge } from '../shared/bridge'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { answerFor, FAST } from './checked'

afterEach(() => { cleanup(); window.history.replaceState(null, '', '/'); vi.unstubAllEnvs() })

/** The mock, seeded as the browser build is with `/?seed=…` (src/bridge/mockSeed.ts, which only the web build reads).
 *  It answers at once (FAST): the walks here are many steps, too many for a slow computer at the mock's usual pace. */
function seeded(search = ''): PrdStudioBridge {
  window.history.replaceState(null, '', '/' + search)
  vi.stubEnv('MODE', 'web')
  return createMockBridge(FAST)
}
const route = () => screen.getByRole('navigation', { name: 'Route' })
const back = () => screen.getByRole('button', { name: 'Back to sessions' })
async function openSeeded(search: string) {
  setBridgeForTests(seeded(search))
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
}

describe('a way back from every screen (D47)', () => {
  it('Start goes back to Sessions without starting a session', async () => {
    const b = seeded()
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    expect(screen.getAllByRole('button', { name: 'Back to sessions' })).toHaveLength(1)
    // Navigation, outside the screen's main content, so the interview's AI notice stays the first thing in it.
    expect(document.querySelector('main')!.contains(back())).toBe(false)
    expect(back().closest('nav')?.getAttribute('aria-label')).toBe('Back')
    fireEvent.click(back())
    expect(await screen.findByRole('heading', { name: 'Sessions' })).toBeTruthy()
    expect(await b.invoke('sessions.list')).toEqual([])
  })

  it('every stop of a session, the session record and Settings go back to Sessions', async () => {
    // Tell us and Brief: a session made through the bridge; Decision, Draft and Files: the seeds.
    const b = seeded()
    const s = await b.invoke('sessions.create', { product: 'Stops', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
    // All ten, so the information threshold is met and the session may go to the Brief (change sufficiency-threshold).
    for (let i = 1; i <= 10; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
    setBridgeForTests(b)
    render(<App />)
    const leaveFrom = async (product: string, heading: string, then?: () => Promise<void>) => {
      fireEvent.click(await screen.findByRole('button', { name: product }))
      await then?.()
      await screen.findByRole('heading', { name: heading, level: 1 })
      expect(screen.getAllByRole('button', { name: 'Back to sessions' })[0]).toBe(back())
      fireEvent.click(back())
      await screen.findByRole('heading', { name: 'Sessions' })
    }
    await leaveFrom('Stops', 'Tell us about the idea')
    await b.invoke('sessions.advance', { id: s.id, to: 'brief' })
    await leaveFrom('Stops', 'Your one-page brief')
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    await screen.findByRole('heading', { name: 'Settings', level: 1 })
    fireEvent.click(back())
    await screen.findByRole('heading', { name: 'Sessions' })
    cleanup()
    for (const [seed, heading] of [['decision', 'Record the decision'], ['draft', 'Start the full draft'], ['files', 'Your files']] as const) {
      setBridgeForTests(seeded(`?seed=${seed}`))
      render(<App />)
      await leaveFrom('Project Meridian', heading)
      if (seed === 'decision') await leaveFrom('Project Meridian', 'Session record', async () => { fireEvent.click(await screen.findByRole('button', { name: 'Session record' })) })
      cleanup()
    }
  })

  it('focus goes to the new screen’s heading, and the window’s title names it, on every move (review of D47)', async () => {
    await openSeeded('?seed=decision')
    const decision = await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
    await waitFor(() => expect(document.activeElement).toBe(decision))
    expect(document.title).toBe('Record the decision — PRD Studio')
    fireEvent.click(within(route()).getByRole('button', { name: 'Brief' }))
    const brief = await screen.findByRole('heading', { name: 'Your one-page brief', level: 1 })
    await waitFor(() => expect(document.activeElement).toBe(brief))
    expect(brief.getAttribute('tabindex')).toBe('-1')
    // The phone's sheet: on a choice it closes, focus goes back to the Route button, then to the new screen's heading.
    const toggle = within(route()).getByRole('button', { name: 'Route' })
    fireEvent.click(toggle)
    fireEvent.click(within(document.getElementById(toggle.getAttribute('aria-controls')!)!).getByRole('button', { name: 'Decision' }))
    expect([toggle, document.querySelector('main h1')]).toContain(document.activeElement)
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Record the decision', level: 1 })))
    fireEvent.click(back())
    const home = await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    await waitFor(() => expect(document.activeElement).toBe(home))
    expect(document.title).toBe('Sessions — PRD Studio')  // named as Sessions, not by its "Start a PRD" heading
    expect(document.activeElement).not.toBe(document.body)
    fireEvent.click(screen.getByRole('button', { name: 'Start a session' }))
    await waitFor(() => expect(document.title).toBe('Start a PRD — PRD Studio'))
  })

  it('the title follows the heading within a screen; Escape closes the phone’s sheet and gives focus back to Route', async () => {
    await openSeeded('?seed=draft')
    await screen.findByRole('heading', { name: 'Start the full draft', level: 1 })
    await waitFor(() => expect(document.title).toBe('Start the full draft — PRD Studio'))
    fireEvent.click(screen.getByRole('button', { name: 'Start the full draft' }))
    await screen.findByRole('heading', { name: 'Drafting the full record', level: 1 })
    await waitFor(() => expect(document.title).toBe('Drafting the full record — PRD Studio'))
    const toggle = within(route()).getByRole('button', { name: 'Route' })
    fireEvent.click(toggle)
    const sheet = document.getElementById(toggle.getAttribute('aria-controls')!)!
    const tell = within(sheet).getByRole('button', { name: 'Tell us' })
    tell.focus()
    fireEvent.keyDown(tell, { key: 'Escape' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle)
    fireEvent.click(toggle)
    fireEvent.keyDown(toggle, { key: 'Escape' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
  })

  it('looking back at a done stop, the stop where the session is goes back to it', async () => {
    await openSeeded('?seed=decision')
    await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
    expect(within(route()).queryByRole('button', { name: 'Decision' })).toBeNull()  // you are here, and looking at it
    fireEvent.click(within(route()).getByRole('button', { name: 'Brief' }))
    await screen.findByRole('heading', { name: 'Your one-page brief', level: 1 })
    fireEvent.click(within(route()).getByRole('button', { name: 'Decision' }))
    expect(await screen.findByRole('heading', { name: 'Record the decision', level: 1 })).toBeTruthy()
  })

  it('the phone’s route sheet goes back to a done stop, and to where the session is, and closes', async () => {
    await openSeeded('?seed=decision')
    await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
    const toggle = within(route()).getByRole('button', { name: 'Route' })
    fireEvent.click(toggle)
    const sheet = document.getElementById(toggle.getAttribute('aria-controls')!)!
    fireEvent.click(within(sheet).getByRole('button', { name: 'Tell us' }))
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(within(route()).getByText(/Looking back at Tell us\./)).toBeTruthy()
    fireEvent.click(toggle)
    fireEvent.click(within(sheet).getByRole('button', { name: 'Decision' }))
    expect(await screen.findByRole('heading', { name: 'Record the decision', level: 1 })).toBeTruthy()
    expect(within(route()).queryByText(/Looking back at/)).toBeNull()
  })

  it('Start, looked at from inside a session, shows what was recorded and returns to where the session is', async () => {
    await openSeeded('?seed=draft')
    await screen.findByRole('heading', { name: 'Start the full draft', level: 1 })
    fireEvent.click(within(route()).getByRole('button', { name: 'Start' }))
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    expect(screen.queryByRole('button', { name: 'Start the session' })).toBeNull()  // never a second session from here
    expect(screen.getByText('Maria Alvarez')).toBeTruthy()
    expect(screen.getByText('One question at a time')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Return to Draft' }))
    expect(await screen.findByRole('heading', { name: 'Start the full draft', level: 1 })).toBeTruthy()
  })

  it('the document viewer has its own way back in place of Back to sessions; then Files has it again', async () => {
    await openSeeded('?seed=files')
    await screen.findByRole('heading', { name: 'Your files', level: 1 })
    fireEvent.click((await screen.findAllByRole('button', { name: /^Open / }))[0]!)
    await screen.findByRole('button', { name: 'Back to your files' })
    expect(screen.queryByRole('button', { name: 'Back to sessions' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Back to your files' }))
    await screen.findByRole('heading', { name: 'Your files', level: 1 })
    expect(screen.getAllByRole('button', { name: 'Back to sessions' }).length).toBeGreaterThan(0)
  })

  it('a session that cannot be opened, or a list that cannot be read, says so, with the way back', async () => {
    const mock = seeded('?seed=decision')
    let failList = false
    setBridgeForTests({
      invoke: (async (method: Method, ...params: unknown[]) => {
        if (method === 'sessions.get') throw { code: 'not_found', message: 'PRD Studio has no session with that id.' }
        if (method === 'sessions.list' && failList) throw { code: 'store_error', message: 'The sessions couldn’t be read.' }
        return (mock.invoke as (m: Method, ...p: unknown[]) => Promise<unknown>)(method, ...params)
      }) as PrdStudioBridge['invoke'],
      on: mock.on.bind(mock)
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    expect(await screen.findByText('This session couldn’t be opened. PRD Studio has no session with that id.')).toBeTruthy()
    expect(screen.queryByText('Opening the session…')).toBeNull()
    failList = true
    fireEvent.click(back())
    await waitFor(() => expect(screen.getByText('The sessions couldn’t be read.')).toBeTruthy())
    expect(screen.queryByText('Loading sessions…')).toBeNull()
  })
})
