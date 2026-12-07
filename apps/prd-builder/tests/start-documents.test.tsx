// B78 (David, 2026-11-16, Start edit): after "Is anything written down already?", Yes shows an "Add a document"
// button on Start itself (the session is made at the first document, once Who's here is filled in; the app then reads
// the document and asks only the missing questions), and No offers the first two of "The ways in". Documents stay
// addable to the end of Tell us, on both interview screens.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { PrdBuilderBridge } from '../shared/bridge'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { answerFor, FAST } from './checked'

afterEach(() => { cleanup(); window.history.replaceState(null, '', '/'); vi.unstubAllEnvs() })
const AT_MOST = { timeout: 15_000 }

/** The mock with every call recorded, and a switch that makes the file window "cancel" (the sidecar then returns the
 *  session unchanged, as main does when no file was chosen) or fail. */
function recording(picker: 'chooses' | 'cancels' | 'fails' = 'chooses') {
  vi.stubEnv('MODE', 'web')
  const mock = createMockBridge(FAST)
  const calls: { method: string; params: unknown }[] = []
  const bridge: PrdBuilderBridge = {
    invoke: (async (method: string, ...params: unknown[]) => {
      calls.push({ method, params: params[0] })
      if (method === 'sessions.addSources' && picker === 'fails') throw { message: 'That kind of file can’t be read.' }
      if (method === 'sessions.addSources' && picker === 'cancels') return (mock.invoke as (m: string, ...p: unknown[]) => Promise<unknown>)('sessions.get', params[0])
      return (mock.invoke as (m: string, ...p: unknown[]) => Promise<unknown>)(method, ...params)
    }) as PrdBuilderBridge['invoke'],
    on: mock.on.bind(mock)
  }
  return { bridge, calls, of: (m: string) => calls.filter((c) => c.method === m) }
}

async function openStart(fill = true) {
  fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
  await screen.findByRole('button', { name: 'Start the session' })
  if (!fill) return
  fireEvent.change(screen.getByLabelText('The person with the idea'), { target: { value: 'Dana Whitfield' } })
  fireEvent.change(screen.getByLabelText('Their business line'), { target: { value: 'Occupier Services' } })
  fireEvent.change(screen.getByLabelText('A working name for the idea'), { target: { value: 'Project Meridian' } })
}
const ways = () => within(screen.getByRole('table')).queryAllByRole('rowheader').map((h) => h.textContent!.replace(/ \(your choice\)$/, ''))

describe('Start: the choice after "Is anything written down already?"', () => {
  it('before any choice, all three ways in are shown and there is no Add a document button', async () => {
    const r = recording(); setBridgeForTests(r.bridge); render(<App />)
    await openStart()
    expect(ways()).toEqual(['One question at a time', 'All on one page', 'From a document'])
    expect(screen.queryByRole('button', { name: 'Add a document' })).toBeNull()
  })

  it('No, nothing yet: the first two ways in only', async () => {
    const r = recording(); setBridgeForTests(r.bridge); render(<App />)
    await openStart()
    fireEvent.click(screen.getByLabelText('No, nothing yet'))
    expect(ways()).toEqual(['One question at a time', 'All on one page'])
    expect(screen.queryByRole('button', { name: 'Add a document' })).toBeNull()
  })

  it('Yes, a document: an Add a document button on Start, and the document’s way in only', async () => {
    const r = recording(); setBridgeForTests(r.bridge); render(<App />)
    await openStart()
    fireEvent.click(screen.getByLabelText('Yes, a document'))
    expect(ways()).toEqual(['From a document'])
    const add = screen.getByRole('button', { name: 'Add a document' })
    expect(add.getAttribute('data-bubble-control')).toBe('start.addDocument')
    expect(r.of('sessions.create')).toHaveLength(0)  // nothing is made until a document is added
  })

  it('Yes, a document: Start the session is hidden, so Add a document is the only way forward; No and no choice keep it', async () => {
    const r = recording(); setBridgeForTests(r.bridge); render(<App />)
    await openStart()
    expect(screen.getByRole('button', { name: 'Start the session' })).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Yes, a document'))
    expect(screen.queryByRole('button', { name: 'Start the session' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Add a document' })).toBeTruthy()
    fireEvent.click(screen.getByLabelText('No, nothing yet'))
    expect(screen.getByRole('button', { name: 'Start the session' }).getAttribute('class')).not.toMatch(/secondary/)
  })
})

describe('Start: Add a document makes the session at the first document', () => {
  it('Who’s here not filled in: it says what is missing, and no session is made and no window opens', async () => {
    const r = recording(); setBridgeForTests(r.bridge); render(<App />)
    await openStart(false)
    fireEvent.click(screen.getByLabelText('Yes, a document'))
    fireEvent.click(screen.getByRole('button', { name: 'Add a document' }))
    expect(await screen.findByText(/^Add the requester’s name, their business line and a working name for the idea to start the session\./)).toBeTruthy()
    expect(r.of('sessions.create')).toHaveLength(0)
    expect(r.of('sessions.addSources')).toHaveLength(0)
  })

  it('filled in: one combined session, the window opened on it, then Tell us with the document listed to read', async () => {
    const r = recording(); setBridgeForTests(r.bridge); render(<App />)
    await openStart()
    fireEvent.click(screen.getByLabelText('Yes, a document'))
    fireEvent.click(screen.getByRole('button', { name: 'Add a document' }))
    expect(await screen.findByRole('button', { name: 'Read document' }, AT_MOST)).toBeTruthy()
    expect(r.of('sessions.create')).toHaveLength(1)
    expect(r.of('sessions.create')[0]!.params).toMatchObject({ product: 'Project Meridian', door: 'combined', rehearsal: true })
    const made = r.of('sessions.addSources')
    expect(made).toHaveLength(1)
    const s = await r.bridge.invoke('sessions.get', made[0]!.params as { id: string })
    expect(s.sources).toHaveLength(1)
    expect(s.door).toBe('combined')
    expect(screen.getByText('Lease_Abstraction_Spec.docx')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add another document' })).toBeTruthy()
  })

  it('the window cancelled: Tell us opens on the session with no document and says so; nothing is made twice', async () => {
    const r = recording('cancels'); setBridgeForTests(r.bridge); render(<App />)
    await openStart()
    fireEvent.click(screen.getByLabelText('Yes, a document'))
    fireEvent.click(screen.getByRole('button', { name: 'Add a document' }))
    expect(await screen.findByText(/^No document added yet\./, {}, AT_MOST)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add a document' })).toBeTruthy()
    expect(r.of('sessions.create')).toHaveLength(1)
  })

  it('the file refused: the same, and Tell us says why on arrival (B78 review)', async () => {
    const r = recording('fails'); setBridgeForTests(r.bridge); render(<App />)
    await openStart()
    fireEvent.click(screen.getByLabelText('Yes, a document'))
    fireEvent.click(screen.getByRole('button', { name: 'Add a document' }))
    expect(await screen.findByText(/^No document added yet\./, {}, AT_MOST)).toBeTruthy()
    expect(r.of('sessions.create')).toHaveLength(1)
    // The reason the sidecar gave, and that the session is already made, in an error band (not swallowed).
    const band = await screen.findByRole('alert', {}, AT_MOST)
    expect(band.textContent).toContain('Your session is started, but the document was not added. That kind of file can’t be read.')
  })
})

describe('Documents stay addable to the end of Tell us', () => {
  it('one at a time: on question 10, beside Make the brief, with Add another document once one is in', async () => {
    const b = createMockBridge(FAST)
    const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
    for (let i = 1; i <= 9; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
    setBridgeForTests(b); render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    await screen.findByText('Question 10 of 10', {}, AT_MOST)
    expect(screen.getByRole('button', { name: 'Make the brief' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Add the document' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Add another document' }, AT_MOST))
    expect(await screen.findAllByRole('listitem')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Make the brief' })).toBeTruthy()
  })

  it('all on one page: the same control above the questions, beside Make the brief', async () => {
    const b = createMockBridge(FAST)
    await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'form' })
    setBridgeForTests(b); render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    expect(await screen.findByRole('button', { name: 'Make the brief' }, AT_MOST)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Add the document' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add another document' })).toBeTruthy(), AT_MOST)
  })
})
