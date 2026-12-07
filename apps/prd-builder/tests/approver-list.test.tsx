// B81 (David Reed, 2026-11-17): an approver list in Set up, used by the Decision. Each entry is a name, a role and the
// identifier the AI Governance Board uses for that person. The Decision lets the operator choose from the list (which
// fills the three fields together); a decider who is not on it may still be recorded, with a loud mark; the list is local
// and editable, so even a listed decider is still "recorded as typed, not verified".
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { Approver, PrdBuilderBridge } from '../shared/bridge'
import { approverStatus, MAX_APPROVERS, sameApprover, today } from '../shared/approvers'
import { App } from '../src/app/App'
import { Receipt } from '../src/screens/results/Receipt'
import { BUBBLES } from '../src/help/bubbles'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { FAST } from './checked'

afterEach(() => { cleanup(); forgetAll(); vi.unstubAllEnvs(); window.history.replaceState(null, '', '/') })

const PRIYA = { name: 'Priya Nair', role: 'Business Owner', board_id: 'aigb-dreed' }
const JORDAN = { name: 'Jordan Ellis', role: 'AI Risk Officer', board_id: 'aigb-mchen' }
const LOUD = 'Not on the approved list'
const NO_LIST = 'No approvers are listed in Set up yet'
const day = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

function seeded(search = '?seed=decision'): PrdBuilderBridge {
  window.history.replaceState(null, '', '/' + search)
  vi.stubEnv('MODE', 'web')
  return createMockBridge(FAST)
}
const loud = () => screen.queryByLabelText(LOUD)

describe('the matching rule (shared by the form, the mock and, as Python, the sidecar)', () => {
  const list: Approver[] = [PRIYA, { name: 'Nair, Priya', role: 'Chair', board_id: 'aigb-x' }].map((e) => ({ ...e, set_up: '2026-11-17' }))
  const status = (approver: string | undefined, instructor: string) => approverStatus(list, approver, instructor)

  it('says no_list for an empty list, listed with the date for a match, unlisted for the rest', () => {
    expect(approverStatus([], 'Priya Nair, Business Owner', 'aigb-dreed')).toEqual({ on_list: 'no_list' })
    expect(status('Priya Nair, Business Owner', 'aigb-dreed')).toEqual({ on_list: 'listed', list_set_up: '2026-11-17' })
    expect(status('Priya Nair, Business Owner', 'aigb-mchen')).toEqual({ on_list: 'unlisted' })
  })

  it('trims and case-folds the name only; the role and the identifier are exact; a comma in the name is allowed', () => {
    const listed = { on_list: 'listed', list_set_up: '2026-11-17' }
    expect(status('  priya NAIR , Business Owner', ' aigb-dreed ')).toEqual(listed)
    expect(status('Nair, Priya, Chair', 'aigb-x')).toEqual(listed)
    for (const [a, i] of [['Priya Nair, business owner', 'aigb-dreed'], ['Priya Nair, Business Owner', 'AIGB-DREED'], ['Priya Nair, Chair', 'aigb-x'], ['Priya Nair', 'aigb-dreed'], [undefined, 'aigb-dreed'], ['', ''], ['Straße, Chair', 'x']] as const)
      expect(status(a, i), `${a} / ${i}`).toEqual({ on_list: 'unlisted' })
  })

  it('compares two entries as the sidecar does, and holds the same most as the sidecar (service/settings.py)', () => {
    expect(sameApprover(PRIYA, { ...PRIYA, name: ' PRIYA nair' })).toBe(true)
    expect(sameApprover(PRIYA, { ...PRIYA, role: 'Chair' })).toBe(false)
    expect(MAX_APPROVERS).toBe(25)
  })
})

describe('Set up keeps the approver list', () => {
  async function setUp(initial: Approver[] = []) {
    const b = seeded('')
    if (initial.length) await b.invoke('settings.set', { approvers: initial })
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change Set up' }))
    const row = (await screen.findByRole('heading', { name: 'Approvers', level: 2 })).closest('section') as HTMLElement
    return { b, row }
  }
  const type = (row: HTMLElement, who: Partial<typeof PRIYA>) => {
    for (const [label, key] of [['Approver’s name', 'name'], ['Approver’s role', 'role'], ['Board identifier', 'board_id']] as const)
      if (who[key] !== undefined) fireEvent.change(within(row).getByLabelText(label), { target: { value: who[key] } })
  }

  it('says the list is empty, then adds an approver and saves it at once', async () => {
    const { b, row } = await setUp()
    expect(row.textContent).toContain('No one is listed yet.')
    type(row, { name: '  Priya Nair ', role: 'Business Owner', board_id: ' aigb-dreed ' })
    fireEvent.click(within(row).getByRole('button', { name: 'Add approver' }))
    expect(await within(row).findByText('Added Priya Nair.')).toBeTruthy()
    const saved = (await b.invoke('settings.get')).approvers
    expect(saved).toEqual([{ ...PRIYA, set_up: today() }])
    expect(row.textContent).toContain('Priya Nair')
    expect(row.textContent).toContain('Business Owner')
    expect(row.textContent).toContain('aigb-dreed')
    expect((within(row).getByLabelText('Approver’s name') as HTMLInputElement).value).toBe('')  // ready for the next
  })

  it('asks for each of the three, saving nothing until all are there', async () => {
    const { b, row } = await setUp()
    fireEvent.click(within(row).getByRole('button', { name: 'Add approver' }))
    expect(row.textContent).toContain('Type the approver’s name.')
    expect(row.textContent).toContain('Type their role, for example Business Owner.')
    expect(row.textContent).toContain('Type their Board identifier, as the AI Governance Board uses it, such as aigb-dreed.')
    type(row, { name: 'Priya Nair', role: 'x' })
    fireEvent.click(within(row).getByRole('button', { name: 'Add approver' }))
    expect(row.textContent).toContain('Type their Board identifier')
    expect((await b.invoke('settings.get')).approvers).toEqual([])
  })

  it('refuses the same person twice, and a list past the most', async () => {
    const { row } = await setUp([PRIYA])
    type(row, { name: 'PRIYA NAIR', role: 'Business Owner', board_id: 'aigb-dreed' })
    fireEvent.click(within(row).getByRole('button', { name: 'Add approver' }))
    expect(row.textContent).toContain('Priya Nair is on the list already, with that role and Board identifier.')
    cleanup()
    const full = Array.from({ length: MAX_APPROVERS }, (_, i) => ({ name: `Person ${i}`, role: 'Owner', board_id: `aigb-${i}` }))
    const again = await setUp(full)
    expect(within(again.row).queryByRole('button', { name: 'Add approver' })).toBeNull()
    expect(again.row.textContent).toContain(`The list holds up to ${MAX_APPROVERS} people. Remove one to add another.`)
  })

  it('edits an entry in the same boxes, and cancelling changes nothing', async () => {
    const { b, row } = await setUp([PRIYA, JORDAN])
    fireEvent.click(within(row).getByRole('button', { name: 'Edit Priya Nair' }))
    expect((within(row).getByLabelText('Approver’s role') as HTMLInputElement).value).toBe('Business Owner')
    type(row, { role: 'Chief Risk Officer' })
    fireEvent.click(within(row).getByRole('button', { name: 'Cancel' }))
    expect((await b.invoke('settings.get')).approvers.map((a) => a.role)).toEqual(['Business Owner', 'AI Risk Officer'])
    fireEvent.click(within(row).getByRole('button', { name: 'Edit Priya Nair' }))
    type(row, { role: 'Chief Risk Officer' })
    fireEvent.click(within(row).getByRole('button', { name: 'Save changes' }))
    expect(await within(row).findByText('Saved the changes to Priya Nair.')).toBeTruthy()
    expect((await b.invoke('settings.get')).approvers.map((a) => [a.name, a.role])).toEqual([['Priya Nair', 'Chief Risk Officer'], ['Jordan Ellis', 'AI Risk Officer']])
  })

  it('removes an entry, at once', async () => {
    const { b, row } = await setUp([PRIYA, JORDAN])
    fireEvent.click(within(row).getByRole('button', { name: 'Remove Priya Nair' }))
    expect(await within(row).findByText('Removed Priya Nair.')).toBeTruthy()
    expect((await b.invoke('settings.get')).approvers.map((a) => a.name)).toEqual(['Jordan Ellis'])
    expect(within(row).queryByRole('button', { name: 'Remove Priya Nair' })).toBeNull()
  })

  it('says plainly what the list is and is not', async () => {
    const { row } = await setUp()
    expect(row.textContent).toMatch(/kept on this computer/)
    expect(row.textContent).toMatch(/anyone who can open PRD Builder can change it/)
    expect(row.textContent).toMatch(/does not prove who decided/)
  })

  it('has a Help bubble that says the same, and the app’s own save button is not the list’s', async () => {
    const b = BUBBLES['setup.approvers']
    expect(`${b.does} ${b.options} ${b.then}`).toMatch(/not (verified|checked)|does not prove/i)
    const { row } = await setUp()
    expect(within(row).queryByRole('button', { name: 'Save settings' })).toBeNull()
  })
})

describe('the Decision uses the list', () => {
  async function decision(initial: Approver[] | undefined, search = '?seed=decision') {
    const b = seeded(search)
    if (initial) await b.invoke('settings.set', { approvers: initial })
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
    return b
  }
  const approve = async () => {
    fireEvent.click(screen.getByRole('radio', { name: /^Approved(?! with)/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Preview the record' }))
    await screen.findByRole('heading', { name: 'The record the Registrar will write' })
  }
  const recordIt = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Record decision' }))
    await screen.findByRole('heading', { name: 'Decision recorded by the Registrar' })
  }

  it('choosing a person fills Name, Role and On the instruction of together', async () => {
    await decision([PRIYA, JORDAN])
    fireEvent.click(screen.getByRole('button', { name: 'Change who decided' }))
    const pick = screen.getByLabelText('Choose from the approved list') as HTMLSelectElement
    expect([...pick.options].map((o) => o.textContent)).toEqual(['Choose a person, or type below', 'Priya Nair, Business Owner (aigb-dreed)', 'Jordan Ellis, AI Risk Officer (aigb-mchen)'])
    expect(pick.value).toBe('0')  // the decider named at Start is on the list, so the list shows them
    fireEvent.change(pick, { target: { value: '1' } })
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Jordan Ellis')
    expect((screen.getByLabelText('Role') as HTMLInputElement).value).toBe('AI Risk Officer')
    expect((screen.getByLabelText('On the instruction of') as HTMLInputElement).value).toBe('aigb-mchen')
    expect(loud()).toBeNull()
  })

  it('typing is still possible, and then the list no longer shows a person chosen', async () => {
    await decision([PRIYA, JORDAN])
    fireEvent.click(screen.getByRole('button', { name: 'Change who decided' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Someone Else' } })
    expect((screen.getByLabelText('Choose from the approved list') as HTMLSelectElement).value).toBe('')
    expect((screen.getByLabelText('Role') as HTMLInputElement).value).toBe('Business Owner')  // as typed, nothing else moves
    expect(loud()).not.toBeNull()
  })

  it('offers no list when none is set up', async () => {
    await decision(undefined)
    fireEvent.click(screen.getByRole('button', { name: 'Change who decided' }))
    expect(screen.queryByLabelText('Choose from the approved list')).toBeNull()
  })

  it('a decider not on the list: the form says so loudly, the decision can still be recorded, and the receipt and Session record say so too', async () => {
    await decision([JORDAN])
    expect(loud()?.textContent).toContain(LOUD + '.')
    expect(screen.getByLabelText('Names not checked')).toBeTruthy()  // the earlier warning stays
    expect(screen.queryByText(NO_LIST, { exact: false })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Change who decided' }))  // and when the fields are open
    expect(loud()).not.toBeNull()
    await approve()
    expect(loud()?.textContent).toContain(LOUD + '.')  // on the preview
    await recordIt()
    const receipt = screen.getByLabelText('Receipt')
    expect(within(receipt).getByLabelText(LOUD).textContent).toContain(LOUD + '.')
    expect(within(receipt).getByLabelText('Names recorded as typed').textContent).toContain('Names recorded as typed, not verified.')
    fireEvent.click(screen.getByRole('button', { name: 'Session record' }))
    await screen.findByRole('heading', { name: 'Session record', level: 1 })
    expect(within(screen.getByLabelText('Receipt')).getByLabelText(LOUD)).toBeTruthy()
  })

  it('a decider on the list: on the approved list as set up on the date, and still not verified', async () => {
    await decision([PRIYA, JORDAN])
    const note = screen.getByText(/On the approved list, set up on /).closest('p')!
    expect(note.textContent).toContain(day())
    expect(note.textContent).toMatch(/does not prove who decided/)
    expect(loud()).toBeNull()
    expect(screen.getByLabelText('Names not checked').textContent).toContain('These names are not checked.')
    await approve()
    expect(screen.getByText(/On the approved list, set up on /)).toBeTruthy()
    expect(screen.getByLabelText('Names not checked')).toBeTruthy()
    await recordIt()
    const receipt = screen.getByLabelText('Receipt')
    expect(receipt.textContent).toContain(`On the approved list as set up on ${day()}.`)
    expect(within(receipt).getByLabelText('Names recorded as typed').textContent).toContain('Names recorded as typed, not verified.')
    expect(within(receipt).queryByLabelText(LOUD)).toBeNull()
    expect(receipt.textContent).toMatch(/does not prove who decided/)
  })

  it('with no list: one calm line pointing to Set up, no loud mark, and the receipt says no list was set up', async () => {
    await decision(undefined)
    expect(screen.getByText(NO_LIST, { exact: false }).textContent).toContain('Set up')
    expect(loud()).toBeNull()
    expect(screen.getByLabelText('Names not checked')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Go to Set up' }))
    await screen.findByRole('heading', { name: 'Set up', level: 1 })
    expect(screen.getByRole('heading', { name: 'Approvers', level: 2 })).toBeTruthy()
  })

  it('with no list, recording marks the receipt "no list", calmly', async () => {
    await decision(undefined)
    await approve()
    expect(screen.getByText(NO_LIST, { exact: false })).toBeTruthy()
    await recordIt()
    const receipt = screen.getByLabelText('Receipt')
    expect(receipt.textContent).toContain('No approvers were listed in Set up when this was recorded.')
    expect(within(receipt).queryByLabelText(LOUD)).toBeNull()
  })

  it('the receipt says what was true when it was recorded, not what the list says now', async () => {
    const b = await decision([PRIYA])
    await approve()
    await recordIt()
    await b.invoke('settings.set', { approvers: [JORDAN] })
    const [s] = await b.invoke('sessions.list')
    expect((await b.invoke('sessions.get', { id: s!.id })).decision?.on_list).toBe('listed')
  })

  it('a decision recorded before the list existed makes no claim about it', () => {
    render(<Receipt receipt={{ record_id: 'r1', status: 'WRITTEN', outcome: 'approved', written_at: '2026-11-16T10:00:00Z', chain_ok: true, decided_by: 'Priya Nair, Business Owner', instructed_by: 'aigb-dreed', instructor_role: 'AI Governance Board' }} />)
    expect(screen.queryByLabelText(LOUD)).toBeNull()
    expect(screen.getByLabelText('Receipt').textContent).not.toMatch(/approved list|approvers were listed/)
    expect(screen.getByLabelText('Names recorded as typed')).toBeTruthy()
  })

  it('the Help bubbles for the names mention the list, and still say they are not verified', () => {
    for (const id of ['decision.approver', 'decision.instructor'] as const) {
      const b = BUBBLES[id]
      const all = `${b.does} ${b.options} ${b.then}`
      expect(all, id).toMatch(/approved list/i)
      expect(all, id).toMatch(/not (checked|verified)/i)
    }
  })
})
