// What a new user reads before a draft runs (D44): the route's Draft time follows the mode chosen on Start, the line
// under Start's button says which mode it is, the home screen's full draft follows the models file's effort, and the
// live confirmation speaks of documents only when the session has some.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Method, PrdStudioBridge, Preflight, Settings } from '../shared/bridge'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { AppContext, type AppState } from '../src/app/context'
import { Confirm } from '../src/screens/results/DraftParts'

afterEach(() => cleanup())

/** The mock, with a live draft possible here (the claude command found) and, if asked, Working density. `readyAfter`:
 *  the preflight says a live draft can run only from that call on (Claude Code signed in after PRD Studio opened);
 *  `preflightFails`: it never answers. */
function bridgeWith({ working = false, liveReady = false, readyAfter = 0, preflightFails = false } = {}): PrdStudioBridge {
  const mock = createMockBridge()
  let preflights = 0
  return {
    invoke: (async (method: Method, ...params: unknown[]) => {
      if (method === 'app.preflight' && preflightFails) throw { code: 'sidecar_down', message: 'The helper did not answer.' }
      const r = await (mock.invoke as (m: Method, ...p: unknown[]) => Promise<unknown>)(method, ...params)
      const ready = liveReady || (readyAfter > 0 && method === 'app.preflight' && ++preflights >= readyAfter)
      if (method === 'app.preflight' && ready) return { ...(r as Preflight), live: { ...(r as Preflight).live, ready: true, problems: [] } }
      if ((method === 'settings.get' || method === 'settings.set') && working) return { ...(r as Settings), density: 'working' }
      return r
    }) as PrdStudioBridge['invoke'],
    on: mock.on.bind(mock)
  }
}

const draftTime = () => {
  const draft = within(screen.getByRole('navigation', { name: 'Route' })).getAllByRole('listitem').find((li) => /Draft/.test(li.textContent ?? ''))
  return draft?.textContent ?? ''
}

describe('Start: the mode chosen is the mode shown', () => {
  it('the route’s Draft time follows Rehearsal and Live, and the line under the button says which', async () => {
    setBridgeForTests(bridgeWith({ working: true, liveReady: true }))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
    const rehearsal = await screen.findByRole('radio', { name: /^Rehearsal/ })
    expect((rehearsal as HTMLInputElement).checked).toBe(true)  // D12: rehearsal is the default
    expect(draftTime()).toMatch(/Under a minute/)
    expect(draftTime()).not.toMatch(/20 minutes/)
    const start = screen.getByRole('button', { name: 'Start the session' })
    expect(start.getAttribute('aria-describedby')).toBe('start-mode')
    expect(document.getElementById('start-mode')?.textContent).toBe('Rehearsal: the full draft is a replay, so nothing is charged, and it takes under a minute.')

    fireEvent.click(screen.getByRole('radio', { name: /^Live/ }))
    await waitFor(() => expect(draftTime()).toMatch(/About 20–22 minutes/))
    // Measured on David's first live run, 3 October (D58): the draft a second time, the check once.
    expect(document.getElementById('start-mode')?.textContent).toBe('Live: the full draft takes about 20–22 minutes and costs about $6–7 at list price, at medium effort. '
      + 'Before the decision, an AI model also checks for missing information: about 15 seconds and about 4 cents at list price.')

    fireEvent.click(screen.getByRole('radio', { name: /^Rehearsal/ }))
    await waitFor(() => expect(draftTime()).toMatch(/Under a minute/))
  })

  it('Claude Code signed in after PRD Studio opened: Start offers Live, and the route follows it (review L4)', async () => {
    setBridgeForTests(bridgeWith({ working: true, readyAfter: 2 }))  // the launch's preflight says not yet; Start's says ready
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
    fireEvent.click(await screen.findByRole('radio', { name: /^Live/ }))
    await waitFor(() => expect(draftTime()).toMatch(/About 20–22 minutes/))
    expect(document.getElementById('start-mode')?.textContent).toMatch(/^Live: the full draft takes about 20–22 minutes/)
  })

  it('without a choice to make, the route and the page say rehearsal', async () => {
    setBridgeForTests(bridgeWith())
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
    expect(await screen.findByText(/This is a rehearsal session/)).toBeTruthy()
    expect(draftTime()).toMatch(/Under a minute/)
    expect(document.getElementById('start-mode')).toBeNull()
  })
})

describe('Home: the full draft’s time', () => {
  it('follows the effort of the models file in use, from the one table', async () => {
    const bridge = bridgeWith()
    setBridgeForTests(bridge)
    render(<App />)
    expect(await screen.findByText('20–22 min')).toBeTruthy()
    expect(screen.getByText('for a live full draft at medium effort, once a named person approves; under a minute in rehearsal')).toBeTruthy()
    cleanup()
    // The mock's chosen models file sets no effort, so Claude Code's own setting, xhigh, is what a live draft would use.
    await bridge.invoke('settings.pick', { field: 'models_file' })
    render(<App />)
    expect(await screen.findByText('70 min (estimated)')).toBeTruthy()
    expect(screen.getByText(/^for a live full draft at xhigh effort,/)).toBeTruthy()
  })
})

describe('Home: when the preflight cannot be read', () => {
  it('says the full draft’s time is not known yet, never "…" for ever (review L9)', async () => {
    setBridgeForTests(bridgeWith({ preflightFails: true }))
    render(<App />)
    expect(await screen.findByText('Not known yet')).toBeTruthy()
    expect(screen.queryByText('…')).toBeNull()
    expect(screen.getByText('for a live full draft, once a named person approves; under a minute in rehearsal')).toBeTruthy()
  })
})

describe('the live confirmation', () => {
  const effort = { level: 'medium' as const, from: 'models' as const, expected: { minutes: 20, cost: 'about $6–7', basis: 'measured once', estimated: false } }
  const app = { view: { name: 'home' }, setView: () => undefined } as unknown as AppState
  const confirm = (documents: boolean) => render(<AppContext.Provider value={app}><Confirm mode="live" skipped={false} askLive effort={effort} documents={documents}
    starting={false} onStart={() => undefined} onLive={() => undefined} onBack={() => undefined} /></AppContext.Provider>)

  it('says larger documents take longer only when the session has documents', () => {
    confirm(false)
    expect(screen.getByText(/^Start a live draft\?/).parentElement?.textContent).toBe(
      'Start a live draft? Effort: medium, pinned in the models file. It takes about 20 minutes and costs about $6–7 at list price, measured once. It stops by itself at the cost ceiling set in Settings.')
    cleanup()
    confirm(true)
    expect(screen.getByText(/^Start a live draft\?/).parentElement?.textContent).toMatch(/measured once\. Larger documents take longer\. It stops by itself/)
  })
})
