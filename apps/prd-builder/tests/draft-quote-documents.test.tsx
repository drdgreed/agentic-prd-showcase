// B78 review (David, 2026-11-16): a draft's quote follows the documents the session holds, not the door it started on.
// A person who clicks Add a document on Start, cancels the window and answers the questions has door "combined" and no
// file, so the quote is the answers-only one. Where a file is held, it is the documents quote.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { PrdBuilderBridge, Session } from '../shared/bridge'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { FAST } from './checked'

afterEach(() => { cleanup(); window.history.replaceState(null, '', '/'); vi.unstubAllEnvs() })
type Invoke = (m: string, ...p: unknown[]) => Promise<unknown>

/** The mock seeded at Draft on a live, combined-door session; `strip` takes its documents away, as a cancelled window leaves it. */
function bridge(strip: boolean): PrdBuilderBridge {
  window.history.replaceState(null, '', '/?seed=draft&live&liveready&docs')
  vi.stubEnv('MODE', 'web')
  const mock = createMockBridge(FAST)
  const without = (s: unknown) => (strip && s && typeof s === 'object' && 'door' in s ? { ...(s as Session), sources: [] } : s)
  return { invoke: (async (m: string, ...p: unknown[]) => {
    const r = await (mock.invoke as Invoke)(m, ...p)
    return Array.isArray(r) ? r.map(without) : without(r)
  }) as PrdBuilderBridge['invoke'], on: mock.on.bind(mock) }
}
const open = async () => {
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Start the full draft' }))
  await screen.findByRole('button', { name: 'Start the live draft' })
  return screen.getByText(/^Start a live draft\?/).parentElement!.textContent!
}

describe('the live confirmation follows the documents held', () => {
  it('sources present: the documents quote', async () => {
    setBridgeForTests(bridge(false))
    const q = await open()
    expect(q).toContain('With documents it can take about twice as long and cost $20 or more')
  })

  it('door combined but no sources: the answers-only quote, never "twice as long"', async () => {
    setBridgeForTests(bridge(true))
    const q = await open()
    expect(q).not.toContain('twice as long')
    expect(q).toContain('not yet measured')  // answers only at the mock's high effort
  })
})
