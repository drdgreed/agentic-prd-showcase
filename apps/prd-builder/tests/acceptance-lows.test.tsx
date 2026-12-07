// The acceptance test's small findings on 0.2.0, fixed with D60: Tell us looked at again from a later stop returns
// there, as Start, the Brief and the Decision do; the Details switch, which PRD Studio offered in Working density only,
// is on every screen in PRD Builder (B3); and the Assembler's words and the requester's answers read in curly quotes.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Method, PrdBuilderBridge, Settings } from '../shared/bridge'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { Notes } from '../src/screens/intake/Notes'
import { FAST } from './checked'

afterEach(() => { cleanup(); window.history.replaceState(null, '', '/'); vi.unstubAllEnvs() })

function seeded(search: string, density?: Settings['density']): PrdBuilderBridge {
  window.history.replaceState(null, '', '/' + search)
  vi.stubEnv('MODE', 'web')
  const mock = createMockBridge(FAST)
  if (!density) return mock
  return {
    invoke: (async (m: Method, ...p: unknown[]) => {
      const r = await (mock.invoke as (m: Method, ...p: unknown[]) => Promise<unknown>)(m, ...p)
      return m === 'settings.get' || m === 'settings.set' ? { ...(r as Settings), density } : r
    }) as PrdBuilderBridge['invoke'],
    on: mock.on.bind(mock)
  }
}
const route = () => screen.getByRole('navigation', { name: 'Route' })

describe('Tell us, looked at again from a later stop, returns there (D60)', () => {
  it('from Your files: “Return to Files”, secondary beside the screen’s one primary, back to Your files', async () => {
    setBridgeForTests(seeded('?seed=files'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Your files', level: 1 })
    fireEvent.click(within(route()).getByRole('button', { name: /Tell us/ }))
    const back = await screen.findByRole('button', { name: 'Return to Files' })
    expect(back.className).not.toContain('bg-action')  // the screen keeps one primary
    fireEvent.click(back)
    expect(await screen.findByRole('heading', { name: 'Your files', level: 1 })).toBeTruthy()
  })

  it('at its own stop there is nothing to return to', async () => {
    setBridgeForTests(seeded('?seed=tell'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('button', { name: 'Show all on one page' })
    expect(screen.queryByRole('button', { name: /^Return to / })).toBeNull()
  })
})

// PRD Builder has one density (B3), so the switch D60 offered in Working density only is offered on every screen.
describe('the Details switch, on every screen whatever density is stored (B3; was Working only, D60)', () => {
  it('Sharing stored: the switch, and on it shows technical detail; Working stored: the switch', async () => {
    setBridgeForTests(seeded('', 'sharing'))
    render(<App />)
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    expect(screen.getByRole('switch', { name: 'Details' })).toBeTruthy()
    fireEvent.click(screen.getByRole('switch', { name: 'Details' }))
    fireEvent.click(screen.getByRole('button', { name: 'Change Set up' }))
    expect(await screen.findByText('~/Library/Application Support/PRD Builder/registrar')).toBeTruthy()
    cleanup()
    setBridgeForTests(seeded('', 'working'))
    render(<App />)
    expect(await screen.findByRole('switch', { name: 'Details' })).toBeTruthy()
  })
})

describe('curly quotes, as everywhere else on the screens (D60)', () => {
  it('the Assembler’s refusal reads with curly apostrophes', () => {
    const { container } = render(<Notes note={{ text: 'Should we build it?', t6: false, instruction: false, refusal: "I can't judge that — it belongs to your line's owner." }} />)
    expect(container.textContent).toContain('I can’t judge that — it belongs to your line’s owner.')
    expect(container.textContent).not.toContain("'")
  })

  it('a follow-up settled with I don’t know shows “I don’t know”', async () => {
    const b = seeded('?seed=brief&reviewed')
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    const dk = (await screen.findAllByRole('button', { name: 'I don’t know' }))[0]!
    fireEvent.click(dk)
    const said = await screen.findByText((_, el) => el?.tagName === 'SPAN' && /^Answered by the requester: /.test(el.textContent ?? ''))
    expect(said.textContent).toBe('Answered by the requester: “I don’t know”')
    // What the requester typed is shown as typed, never retouched (review of D60): 12" stays 12".
    const box = screen.getAllByLabelText('The requester’s answer')[0]!
    fireEvent.change(box, { target: { value: 'Screens are 12" wide; it\'s the analysts\' own call.' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Save the answer' })[0]!)
    expect(await screen.findByText((_, el) => el?.tagName === 'SPAN' && el.textContent === 'Answered by the requester: “Screens are 12" wide; it\'s the analysts\' own call.”')).toBeTruthy()
  })
})
