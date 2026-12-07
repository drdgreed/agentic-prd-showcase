// Review T-10: what Start sends to the sidecar, where B3 changed when Live is offered (wherever a live draft can run,
// whatever density is stored). Live chosen starts a live session; Live chosen and then no longer ready starts a
// practice run, and the route's Draft time says so; a document starts the sidecar's combined way in (D15), as a
// practice run unless Live is chosen.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Preflight, PrdBuilderBridge } from '../shared/bridge'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { FAST } from './checked'

afterEach(() => { cleanup(); window.history.replaceState(null, '', '/'); vi.unstubAllEnvs() })

/** The mock, with every sessions.create recorded, and a switch that makes a live draft no longer ready. */
function recording(search = '') {
  window.history.replaceState(null, '', '/' + search)
  vi.stubEnv('MODE', 'web')
  const mock = createMockBridge(FAST)
  const created: Record<string, unknown>[] = []
  let ready = true
  const bridge: PrdBuilderBridge = {
    invoke: (async (method: string, ...params: unknown[]) => {
      if (method === 'sessions.create') created.push(params[0] as Record<string, unknown>)
      const out = await (mock.invoke as (m: string, ...p: unknown[]) => Promise<unknown>)(method, ...params)
      if (method !== 'app.preflight' || ready) return out
      const p = out as Preflight
      return { ...p, live: { ...p.live, ready: false, problems: ['Not ready in this test.'] } }
    }) as PrdBuilderBridge['invoke'],
    on: mock.on.bind(mock)
  }
  return { bridge, created, notReady: () => { ready = false } }
}

/** Sessions, then Start a session, with the names filled in and the way in chosen. */
async function fillStart(way: 'interview' | 'document') {
  fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
  await screen.findByRole('button', { name: 'Start the session' })
  fireEvent.change(screen.getByLabelText('The person with the idea'), { target: { value: 'Dana Whitfield' } })
  fireEvent.change(screen.getByLabelText('Their business line'), { target: { value: 'Occupier Services' } })
  fireEvent.change(screen.getByLabelText('A working name for the idea'), { target: { value: 'Project Meridian' } })
  if (way === 'document') fireEvent.click(screen.getByLabelText('Yes, a document'))
  else {
    fireEvent.click(screen.getByLabelText('No, nothing yet'))
    fireEvent.click(await screen.findByLabelText('One at a time'))
  }
}

const draftStep = () => within(screen.getByRole('navigation', { name: 'Route' })).getAllByText('Draft')[0]!.closest('li')!

describe('Start sends what PRD Studio does (review T-10)', () => {
  it('Live chosen, with Sharing stored: a live session on the way in chosen', async () => {
    const r = recording('?liveready')
    await r.bridge.invoke('settings.set', { density: 'sharing' })
    const operator = (await r.bridge.invoke('settings.get')).operator_name
    setBridgeForTests(r.bridge)
    render(<App />)
    await fillStart('interview')
    fireEvent.click(await screen.findByRole('radio', { name: /^Live/ }))
    await waitFor(() => expect(draftStep().textContent).not.toContain('Under a minute'))
    fireEvent.click(screen.getByRole('button', { name: 'Start the session' }))
    await waitFor(() => expect(r.created).toHaveLength(1))
    expect(r.created[0]).toEqual({ requester: 'Dana Whitfield', business_line: 'Occupier Services', product: 'Project Meridian',
      operator, door: 'interview', rehearsal: false })
  })

  it('Live chosen, then no longer ready: the next Start is a practice run, and the route’s Draft time says so', async () => {
    const r = recording('?liveready')
    setBridgeForTests(r.bridge)
    render(<App />)
    await fillStart('interview')
    fireEvent.click(await screen.findByRole('radio', { name: /^Live/ }))
    await waitFor(() => expect(draftStep().textContent).not.toContain('Under a minute'))
    r.notReady()
    fireEvent.click(screen.getByRole('button', { name: 'Back to sessions' }))
    await fillStart('interview')  // Start asks again on opening, so Live is gone
    await screen.findByText(/^This is a practice run:/)
    expect(screen.queryByRole('radio', { name: /^Live/ })).toBeNull()
    await waitFor(() => expect(draftStep().textContent).toContain('Under a minute'))
    fireEvent.click(screen.getByRole('button', { name: 'Start the session' }))
    await waitFor(() => expect(r.created).toHaveLength(1))
    expect(r.created[0]).toMatchObject({ door: 'interview', rehearsal: true })
  })

  it('a document: the combined way in, as a practice run', async () => {
    const r = recording()
    setBridgeForTests(r.bridge)
    render(<App />)
    await fillStart('document')
    expect(screen.queryByRole('button', { name: 'Start the session' })).toBeNull()  // on Yes, Add a document is the way forward
    fireEvent.click(screen.getByRole('button', { name: 'Add a document' }))
    await waitFor(() => expect(r.created).toHaveLength(1))
    expect(r.created[0]).toMatchObject({ product: 'Project Meridian', door: 'combined', rehearsal: true })
  })
})
