// B49 (David, 2026-10-27): Files for business users. The brief first; each reader's files folded behind one link; each
// file with a bubble saying what it is; the quality checks folded (open by themselves when one failed or did not run);
// Decisions still owed as it was; then What happens next: the set goes to the AI Product Owner for review, and is ready
// for development once the reviews are signed. A practice run goes no further, and lists the steps a live run would
// go on to (B50).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { App } from '../src/app/App'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { Checks } from '../src/screens/results/Checks'
import type { CheckRow } from '../shared/bridge'

afterEach(() => { cleanup(); forgetAll(); vi.unstubAllEnvs() })

async function atFiles(search: string) {
  window.history.replaceState(null, '', '/' + search)
  vi.stubEnv('MODE', 'web')
  setBridgeForTests(createMockBridge({ latencyMs: 0, checkMs: 0 }))
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
  await screen.findByRole('heading', { name: 'Your files', level: 1 })
  await screen.findByRole('heading', { name: 'What happens next' })
}

describe('Files, for business users (B49)', () => {
  it('the brief first, and every reader’s files folded behind one link', async () => {
    await atFiles('?seed=files&live')
    expect(screen.getByText(/^Start with the/).textContent).toMatch(/business side of the idea in plain words/)
    expect(screen.queryByRole('button', { name: /^Open Decision memo$/ })).toBeNull()
    const views = screen.getAllByRole('button', { name: /^View the (\d+ files|file)$/ })
    expect(views.map((b) => b.closest('section')?.getAttribute('aria-label'))).toEqual(
      ['For the requester', 'For the line owner', 'For the Risk Officer and the Board', 'For everyone', 'For the technical team'])
    fireEvent.click(views[4]!)
    expect(screen.getByRole('button', { name: 'Hide the files' }).getAttribute('aria-expanded')).toBe('true')
  })

  it('each file has a bubble saying what it is', async () => {
    await atFiles('?seed=files&live')
    for (const b of screen.getAllByRole('button', { name: /^View the (\d+ files|file)$/ })) fireEvent.click(b)
    const names = screen.getAllByRole('button', { name: /^Open (?!the brief$)/ }).map((b) => b.getAttribute('aria-label')!.replace(/^Open /, ''))
    expect(names.length).toBe(19)
    for (const name of names) {
      const row = screen.getByRole('button', { name: `Open ${name}` }).closest('li')!
      expect(row.querySelector('[data-info-bubble]')?.getAttribute('data-info-bubble'), name).toMatch(/^file\./)
    }
  })

  it('the quality checks fold, with what they found in one line; decisions still owed stay as they were', async () => {
    await atFiles('?seed=files&live')
    expect(screen.getByText('All 7 must-pass checks passed.')).toBeTruthy()
    expect(screen.getByText(/^7 of the 9 must pass before the set is finished; the other 2 are advisory and never block it\.$/)).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'View the quality checks' }))
    expect(screen.getByRole('table')).toBeTruthy()
    expect(screen.getByRole('heading', { name: /^Decisions still owed \(\d+\)$/ })).toBeTruthy()
  })

  it('a check that failed opens the table by itself', () => {
    const rows = [{ name: 'provenance', plain: 'Every line says where it came from', blocking: true, pass: false, checked: 12, findings: 3 }] as CheckRow[]
    render(<Checks checks={rows} details={false} />)
    expect(screen.getByText(/^1 must-pass check failed\./)).toBeTruthy()
    expect(screen.getByRole('table')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Hide the quality checks' })).toBeTruthy()
  })

  describe('what the checks say first, and in what order (B74)', () => {
    const row = (name: string, plain: string, blocking: boolean, pass: boolean, findings = 0): CheckRow => ({ name, plain, blocking, pass, checked: 12, findings }) as CheckRow
    const rows = [row('a', 'Passed one', true, true), row('b', 'Advisory one', false, false, 2), row('c', 'Passed two', true, true), row('d', 'Advisory two', false, false, 1), row('e', 'Not run one', false, false)]
      .map((r) => (r.name === 'e' ? { ...r, checked: 0 } : r)) as CheckRow[]

    it('says when advisory checks have findings, though every must-pass check passed, and keeps the table folded', () => {
      render(<Checks checks={rows.filter((r) => r.checked > 0)} details={false} />)
      expect(screen.queryByRole('table')).toBeNull()
      expect(screen.getByText(/^All 2 must-pass checks passed\. 2 advisory checks have findings to review\.$/)).toBeTruthy()
    })

    it('lists the failed, then the not run, then the to review, then the passed; the report’s order within each', () => {
      render(<Checks checks={rows} details={false} />)  // one did not run, so the table is open already
      const names = screen.getAllByRole('rowheader').map((h) => h.textContent!.replace(/(Must pass|Advisory)$/, ''))
      expect(names).toEqual(['Not run one', 'Advisory one', 'Advisory two', 'Passed one', 'Passed two'])
    })

    it('says so plainly when no check was recorded, instead of counting zero', () => {
      render(<Checks checks={[]} details={false} />)
      expect(screen.getByText('No quality checks were recorded for this draft.')).toBeTruthy()
      expect(screen.queryByText(/must-pass/)).toBeNull()
      expect(screen.queryByRole('button', { name: 'View the quality checks' })).toBeNull()
    })

    it('opens the check results when something needs a look, and not when every check passed', () => {
      let opened = 0
      render(<Checks checks={rows} details={false} onOpenReport={() => { opened++ }} />)
      fireEvent.click(screen.getByRole('button', { name: 'Open the check results' }))
      expect(opened).toBe(1)
      cleanup()
      render(<Checks checks={[row('a', 'Passed one', true, true)]} details={false} onOpenReport={() => undefined} />)
      expect(screen.queryByRole('button', { name: 'Open the check results' })).toBeNull()
    })
  })

  it('what happens next, for a live set: to the AI Product Owner for review, then ready for development', async () => {
    await atFiles('?seed=files&live')
    const next = screen.getByRole('heading', { name: 'What happens next' }).closest('section')!
    expect(within(next).getByText('Your PRD set is complete and goes to the AI Product Owner for review.')).toBeTruthy()
    expect(next.textContent).toMatch(/decisions still owed are closed by the people named above/)
    expect(next.textContent).toMatch(/approves the design \(Gate 1\)/)
    expect(next.textContent).toMatch(/approves the harness binding \(Gate 2\)/)
    expect(next.textContent).toMatch(/Then it is ready for development: an AI coding agent drafts the alpha from the machine spec, under the harness/)
    expect(next.textContent).toMatch(/Nothing is built until those reviews are signed\./)
    // It comes straight after Decisions still owed.
    const owed = screen.getByRole('heading', { name: /^Decisions still owed/ }).closest('section')!
    expect(owed.nextElementSibling).toBe(next)
  })

  it('a practice run goes no further, and lists what a live run would go on to (B50)', async () => {
    await atFiles('?seed=files')
    const next = screen.getByRole('heading', { name: 'What happens next' }).closest('section')!
    expect(next.textContent).toMatch(/^What happens nextA practice run goes no further\./)
    expect(within(next).getByText('If this were a live run, these steps would follow:')).toBeTruthy()
    const steps = within(next).getAllByRole('listitem').map((li) => li.textContent)
    expect(steps).toHaveLength(4)
    expect(steps[2]).toMatch(/^Then it is ready for development: an AI coding agent drafts the alpha from the machine spec/)
    expect(steps[3]).toMatch(/^The alpha is evaluated and red-teamed/)
    expect(next.textContent).not.toMatch(/Your PRD set is complete|What you can expect/)
  })

  it('a live set repeats the decision’s condition in the shared-folder section; a practice run does not', async () => {
    await atFiles('?seed=files&folder&live')
    const share = screen.getByRole('heading', { name: 'Shared folder' }).closest('section')!
    expect(within(share).getByText(/^Check first:/).parentElement!.textContent).toMatch(/Legal confirms the client-data terms before the set is shared/)
    cleanup()
    await atFiles('?seed=files&folder')
    expect(within(screen.getByRole('heading', { name: 'Shared folder' }).closest('section')!).queryByText(/^Check first:/)).toBeNull()
  })
})
