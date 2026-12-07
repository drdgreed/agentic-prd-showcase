// B48 (David, 2026-10-27): on Start the full draft, the opening line's two terms each have an information bubble: what
// the quality checks are (plain code, gates.py) and what a fresh reader is (a separate model given the draft alone).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { App } from '../src/app/App'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { BUBBLES } from '../src/help/bubbles'

afterEach(() => { cleanup(); forgetAll(); vi.unstubAllEnvs() })

describe('the Draft’s terms, explained (B48)', () => {
  it('a bubble after “quality checks” and after “fresh reader”, in the opening line', async () => {
    window.history.replaceState(null, '', '/?seed=draft')
    vi.stubEnv('MODE', 'web')
    setBridgeForTests(createMockBridge({ latencyMs: 0, checkMs: 0 }))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Start the full draft', level: 1 })
    const line = (await screen.findByText(/^The Assembler drafts the full record/, { exact: false })).closest('div')!
    const words = () => [...line.querySelectorAll('*')].filter((el) => el.closest('[data-info-bubble]')).reduce((t, el) => t.replace(el.textContent ?? '', ''), line.textContent ?? '')
    // The counts come from app.facts, which may answer after the screen first shows.
    await waitFor(() => expect(words().replace(/\s+/g, ' ')).toMatch(/runs 9 quality checks, then gives it to a fresh reader who answers 15 questions from it\./))
    const bubbles = [...line.querySelectorAll('[data-info-bubble]')].map((b) => b.getAttribute('data-info-bubble'))
    expect(bubbles).toEqual(['draft.checks', 'draft.reader'])
  })

  it('says what each is, as the code does', () => {
    expect(BUBBLES['draft.checks'].does).toMatch(/^Fixed rules, written in code/)
    expect(BUBBLES['draft.checks'].does).toContain('No AI model decides them')
    expect(BUBBLES['draft.reader'].does).toMatch(/^A separate AI model that sees nothing but the finished draft/)
    expect(BUBBLES['draft.reader'].then).toContain('the draft stops and the decision memo and brief are not made')
  })
})
