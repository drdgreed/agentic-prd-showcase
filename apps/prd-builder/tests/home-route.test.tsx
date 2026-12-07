// Review S-07 (B13): on Sessions, each session's small route has the route's seven steps, Set up first and done, then
// the session's six stops: done up to its stop, its stop current, the rest to come, and the bar ending at its stop. Its
// screen-reader line says "Step N of 7, <stop>", the Next column names the stop, and a practice run is labelled one.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { PrdBuilderBridge, SessionSummary } from '../shared/bridge'
import { App } from '../src/app/App'
import { STOPS } from '../src/app/stops'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { FAST } from './checked'

afterEach(() => { cleanup(); vi.unstubAllEnvs() })

describe('Sessions: each session’s small route (review S-07)', () => {
  it('at every stop: the dots, the bar, the screen-reader line, the next step and the practice-run label', async () => {
    window.history.replaceState(null, '', '/')
    vi.stubEnv('MODE', 'web')
    const mock = createMockBridge(FAST)
    const list: SessionSummary[] = STOPS.map((s, i) => ({ id: `s${i}`, product: `Idea ${i + 1}`, door: 'interview', stop: s.key,
      status: 'open', created_at: '2026-10-25T10:00:00Z', updated_at: '2026-10-25T10:00:00Z', rehearsal: i % 2 === 0 }))
    const b: PrdBuilderBridge = {
      invoke: (async (method: string, ...params: unknown[]) => method === 'sessions.list' ? list
        : (mock.invoke as (m: string, ...p: unknown[]) => Promise<unknown>)(method, ...params)) as PrdBuilderBridge['invoke'],
      on: mock.on.bind(mock)
    }
    setBridgeForTests(b)
    render(<App />)
    for (const [i, s] of list.entries()) {
      const row = (await screen.findByRole('button', { name: s.product })).closest('tr')!
      const dots = [...row.querySelectorAll('.rounded-full')]
      const state = (d: Element) => d.classList.contains('bg-action') ? 'here' : d.classList.contains('bg-anchor') ? 'done' : 'next'
      expect(dots.map(state), s.stop).toEqual([...Array<string>(i + 1).fill('done'), 'here', ...Array<string>(5 - i).fill('next')])
      // The bar runs from Set up to the session's stop: i + 1 of the six spaces between the seven dots.
      expect(parseFloat(row.querySelector<HTMLElement>('[style]')!.style.width), s.stop).toBeCloseTo(((i + 1) / 6) * 100, 5)
      const cells = row.querySelectorAll('td')
      expect(cells[1]!.textContent, s.stop).toBe(`Step ${i + 2} of 7, ${STOPS[i]!.name}`)
      expect(cells[2]!.textContent, s.stop).toBe(STOPS[i]!.name)
      expect(cells[0]!.textContent, s.stop).toBe(s.rehearsal ? `${s.product}Practice run` : s.product)
    }
  })
})
