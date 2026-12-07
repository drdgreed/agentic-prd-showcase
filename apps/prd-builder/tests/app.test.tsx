import { describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { PrdBuilderBridge } from '../shared/bridge'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'

describe('app frame', () => {
  it('opens on Sessions with the one primary action and an invitation when empty', async () => {
    setBridgeForTests(createMockBridge())
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start a session' })).toBeTruthy()
    expect(await screen.findByText(/No sessions yet/)).toBeTruthy()
  })

  it('says first what a PRD is worth: a spec an AI coding agent drafts the first version from (B50)', async () => {
    setBridgeForTests(createMockBridge())
    render(<App />)
    const h1 = await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    const lead = screen.getByText('From an idea to a spec an AI coding agent can build.')
    expect(h1.nextElementSibling).toBe(lead)
    expect(lead.nextElementSibling?.textContent?.replace(/\s+/g, ' ')).toMatch(
      /the Assembler drafts the rest, including a machine-readable spec\. Once the PRD is approved, an AI coding agent drafts the first version of the application from it\.$/)
    expect(screen.queryByText(/one-page/)).toBeNull()
    // What is a PRD? says it too.
    fireEvent.click(screen.getByRole('button', { name: 'What is a PRD?' }))
    expect(await screen.findByText(/^The Assembler also drafts a machine-readable spec\. Once the PRD is approved, an AI coding agent drafts the first version of the application from it\.$/)).toBeTruthy()
  })

  it('says on every screen when the helper stops, and how to recover', async () => {
    const mock = createMockBridge()
    let down: ((d: { message: string }) => void) | undefined
    const bridge: PrdBuilderBridge = { invoke: mock.invoke.bind(mock), on: (event, cb) => { if (event === 'sidecar.down') down = cb as never; return mock.on(event, cb) } }
    cleanup()
    setBridgeForTests(bridge)
    render(<App />)
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    await waitFor(() => expect(down).toBeDefined())
    expect(screen.queryByText(/helper stopped/)).toBeNull()
    act(() => down?.({ message: 'gone' }))
    expect(screen.getByRole('alert').textContent).toBe('PRD Builder’s helper stopped. Quit PRD Builder and open it again; your sessions are kept.')
  })

  it('says when this copy was built before the latest changes, and how to rebuild it (D44)', async () => {
    const mock = createMockBridge()
    const bridge = (stale: boolean): PrdBuilderBridge => ({
      invoke: ((m: string, ...p: unknown[]) => (m === 'app.build' ? Promise.resolve({ stale }) : (mock.invoke as (m: string, ...p: unknown[]) => Promise<unknown>)(m, ...p))) as PrdBuilderBridge['invoke'],
      on: mock.on.bind(mock)
    })
    cleanup()
    setBridgeForTests(bridge(true))
    render(<App />)
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    expect((await screen.findByRole('alert')).textContent).toBe('This copy of PRD Builder was built before the latest changes. Quit, then in Terminal, in apps/prd-builder, run npm start.')
    cleanup()
    setBridgeForTests(bridge(false))
    render(<App />)
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    await new Promise((r) => setTimeout(r, 200))
    expect(screen.queryByText(/built before the latest changes/)).toBeNull()
  })
})
