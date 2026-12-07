// B46 (David, 2026-10-27): who decides and the Board member who authorizes it are asked before the Decision — the Board
// member in Set up, as the usual one; who will decide at Start, if known — and filled in at the Decision, which shows
// them as one line to confirm, with Change who decided. The outcome is never chosen for you.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { App } from '../src/app/App'
import { Receipt } from '../src/screens/results/Receipt'
import { BUBBLES } from '../src/help/bubbles'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { answerFor, checked } from './checked'

afterEach(() => { cleanup(); forgetAll(); vi.unstubAllEnvs() })

function seeded(search = '') {
  window.history.replaceState(null, '', '/' + search)
  vi.stubEnv('MODE', 'web')
  return createMockBridge({ latencyMs: 0, checkMs: 0 })
}

describe('the names, asked before the Decision (B46)', () => {
  it('Set up keeps the usual Board member', async () => {
    const b = seeded()
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change Set up' }))
    const board = (await screen.findByLabelText('Identifier')) as HTMLInputElement
    expect(board.value).toBe('aigb-dreed')
    fireEvent.change(board, { target: { value: 'aigb-mchen' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }))
    await screen.findByText('Settings saved.')
    expect((await b.invoke('settings.get')).board_member).toBe('aigb-mchen')
  })

  it('Start asks who will decide, optionally, and the session keeps it', async () => {
    const b = seeded()
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
    fireEvent.change(await screen.findByLabelText('The person with the idea'), { target: { value: 'R' } })
    fireEvent.change(screen.getByLabelText('Their business line'), { target: { value: 'B' } })
    fireEvent.change(screen.getByLabelText('A working name for the idea'), { target: { value: 'Meridian' } })
    const group = screen.getByRole('group', { name: 'Who will decide' })
    fireEvent.change(within(group).getByLabelText('Name'), { target: { value: ' Priya Nair ' } })
    fireEvent.change(within(group).getByLabelText('Role'), { target: { value: 'Business Owner' } })
    fireEvent.click(screen.getByLabelText('No, nothing yet'))
    fireEvent.click(screen.getByLabelText('One at a time'))
    fireEvent.click(screen.getByRole('button', { name: 'Start the session' }))
    await screen.findByRole('button', { name: 'Start the questions' })
    const [s] = await b.invoke('sessions.list')
    const full = await b.invoke('sessions.get', { id: s!.id })
    expect([full.decider, full.decider_role]).toEqual(['Priya Nair', 'Business Owner'])
  })

  it('the Decision shows them as one line to confirm; Change opens them, filled in; the outcome is never chosen', async () => {
    setBridgeForTests(seeded('?seed=decision'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
    expect(screen.getByText(/, on the instruction of/).textContent).toBe('Priya Nair, Business Owner, on the instruction of aigb-dreed.')
    expect(screen.queryByLabelText('Name')).toBeNull()
    expect(screen.getAllByRole('radio').some((r) => (r as HTMLInputElement).checked)).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Change who decided' }))
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Priya Nair')
    expect((screen.getByLabelText('Role') as HTMLInputElement).value).toBe('Business Owner')
    expect((screen.getByLabelText('On the instruction of') as HTMLInputElement).value).toBe('aigb-dreed')
  })

  it('the record uses the names as confirmed', async () => {
    setBridgeForTests(seeded('?seed=decision'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
    expect(await screen.findByText('The information is sufficient for a decision.')).toBeTruthy()  // B47: that, and no more
    fireEvent.click(screen.getByRole('radio', { name: /^Approved(?! with)/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Preview the record' }))
    const record = (await screen.findByRole('heading', { name: 'The record the Registrar will write' })).closest('section') ?? document.body
    expect(record.textContent).toContain('Priya Nair, Business Owner')
    expect(record.textContent).toContain('aigb-dreed')
    // B47: only these rows, the outcome first; no intake record on the Decision, and no ids or fingerprint without Details.
    expect([...document.querySelectorAll('main dt')].map((d) => d.textContent)).toEqual(['Outcome', 'Decided by', 'Date', 'Instructed by', 'Their role', 'Product', 'Information threshold'])
    expect([...document.querySelectorAll('main dd')].map((d) => d.textContent)).toEqual(expect.arrayContaining(['Approved', 'Priya Nair, Business Owner', 'aigb-dreed', 'AI Governance Board', 'Project Meridian', 'Sufficient']))
    expect(screen.queryByText('The intake record the decision is on')).toBeNull()
  })

  it('with no one named at Start, the decider’s fields are open, and Set up’s Board member is filled in', async () => {
    const b = seeded()
    const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
    for (let i = 1; i <= 10; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
    await b.invoke('sessions.advance', { id: s.id, to: 'brief' })
    await checked(b, s.id)
    await b.invoke('sessions.advance', { id: s.id, to: 'decision' })
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
    expect(screen.queryByRole('button', { name: 'Change who decided' })).toBeNull()
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('On the instruction of') as HTMLInputElement).value).toBe('aigb-dreed')
  })
})

describe('the one line survives leaving and coming back (B46, review finding 1)', () => {
  it('untouched, it is not kept as a half-made decision; with an outcome chosen, it comes back as one line, the outcome kept', async () => {
    setBridgeForTests(seeded('?seed=decision'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
    const route = () => screen.getByRole('navigation', { name: 'Route' })
    const away = async () => {
      fireEvent.click(within(route()).getByRole('button', { name: 'Brief' }))
      await screen.findByRole('heading', { name: 'Your brief', level: 1 })
      fireEvent.click(within(route()).getByRole('button', { name: 'Decision' }))
      await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
    }
    await away()
    expect(screen.getByRole('button', { name: 'Change who decided' })).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: /^Approved(?! with)/ }))
    await away()
    expect(screen.getByRole('button', { name: 'Change who decided' })).toBeTruthy()
    expect((screen.getByRole('radio', { name: /^Approved(?! with)/ }) as HTMLInputElement).checked).toBe(true)
    // Names changed: the fields come back open, as they were left (D47).
    fireEvent.click(screen.getByRole('button', { name: 'Change who decided' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Jordan Ellis' } })
    await away()
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Jordan Ellis')
  })
})

// B78 (David, 2026-11-16, Decision edit): the names are typed by whoever is at the keyboard and PRD Builder cannot check
// them, so the warning is a visible band on the form, and the receipt and Session record say they were not verified.
const WARNING = 'These names are not checked. Whoever is at this keyboard can type any name. The receipt and the Session record will say they were typed and not verified.'
describe('the names are not checked, and the page says so loudly (B78)', () => {
  async function form() {
    setBridgeForTests(seeded('?seed=decision'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
  }
  const band = () => screen.getByLabelText('Names not checked')

  it('shows a warning band beside the confirmed names, and keeps it when they are opened to edit', async () => {
    await form()
    expect(band().textContent).toContain(WARNING)
    expect(screen.queryByText(/recorded as typed\.$/)).toBeNull()  // the small grey line is gone
    fireEvent.click(screen.getByRole('button', { name: 'Change who decided' }))
    expect(band().textContent).toContain(WARNING)
    expect(screen.getAllByLabelText('Names not checked')).toHaveLength(1)
  })

  it('shows it again on the preview of the record', async () => {
    await form()
    fireEvent.click(screen.getByRole('radio', { name: /^Approved(?! with)/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Preview the record' }))
    await screen.findByRole('heading', { name: 'The record the Registrar will write' })
    expect(band().textContent).toContain(WARNING)
  })

  it('the receipt, here and on the Session record, says the names were recorded as typed, not verified', () => {
    render(<Receipt receipt={{ record_id: 'r1', status: 'WRITTEN', outcome: 'approved', written_at: '2026-11-16T10:00:00Z', chain_ok: true, decided_by: 'Priya Nair, Business Owner', instructed_by: 'aigb-dreed', instructor_role: 'AI Governance Board' }} />)
    expect(screen.getByLabelText('Names recorded as typed').textContent).toContain('Names recorded as typed, not verified.')
  })

  it('the Help bubbles for the names say they are not checked and are recorded as typed, not verified', () => {
    for (const id of ['decision.approver', 'decision.instructor'] as const) {
      const b = BUBBLES[id]
      expect(`${b.does} ${b.options} ${b.then ?? ''}`, id).toMatch(/not (checked|verified)/i)
    }
  })
})
