import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { countWord } from '../src/components/Explainer'

describe('What is a PRD?', () => {
  it('opens from Home, reads its counts from the code, and closes with Escape, returning focus', async () => {
    setBridgeForTests(createMockBridge())
    render(<App />)
    const opener = await screen.findByRole('button', { name: 'What is a PRD?' })
    opener.focus()
    fireEvent.click(opener)
    const title = await screen.findByRole('heading', { name: 'What is a PRD?', level: 2 })
    const panel = title.closest('dialog')!
    expect(panel.hasAttribute('open')).toBe(true)
    expect(document.activeElement?.textContent).toBe('Close')
    expect(await screen.findByText(/You answer ten plain questions/)).toBeTruthy()
    // The W0 count is 15 (W0-14 is reserved); the reader-questions item also shows 15, so look inside the intake item.
    expect(within(screen.getByText(/The intake record drafts answers to the/).closest('li')!).getByText('15')).toBeTruthy()
    expect(screen.getByText(/seven of them must pass/)).toBeTruthy()
    // The intake record drafts the answers; it does not check anything before anyone decides (C7).
    expect(panel.textContent).toContain('The intake record drafts answers to the 15 intake checks; a named person confirms each one.')
    expect(panel.textContent).not.toMatch(/checks on the intake record before anyone decides/)
    fireEvent.keyDown(panel, { key: 'Escape' })
    expect(panel.hasAttribute('open')).toBe(false)
    expect(document.activeElement).toBe(opener)
  })

  it('writes small counts in words and larger ones in digits', () => {
    expect(countWord(10)).toBe('ten')
    expect(countWord(15)).toBe('15')
  })
})
