// B82 (David Reed, 2026-11-18): the Board member's approval is given outside PRD Builder. The Decision's preview offers the
// request to send them (save it, copy it), and asks where their approval is and the day they gave it. The app cannot check
// who approves, and says so. Left blank, the decision still records, marked loudly as not confirmed. A practice run has no
// real Board: it asks nothing and keeps nothing.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { App } from '../src/app/App'
import { localDay } from '../shared/board'
import { BUBBLES } from '../src/help/bubbles'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { FAST, answerFor, toDecision } from './checked'
import { BoardMark } from '../src/screens/results/BoardMark'
import type { PrdBuilderBridge } from '../shared/bridge'

afterEach(() => { cleanup(); forgetAll(); vi.unstubAllEnvs(); vi.unstubAllGlobals() })

const HEAD = 'Board approval, given outside PRD Builder'
const NOT_CONFIRMED = 'Board approval not confirmed'
const today = () => localDay(new Date())

async function previewed(live: boolean): Promise<PrdBuilderBridge> {
  window.history.replaceState(null, '', '/')
  vi.stubEnv('MODE', 'web')
  // A live session is walked to the Decision as the sidecar does: the claude stand-in refuses the check twice and the
  // operator goes on with a reason (liveCall 'fails'; no model is called). A practice run needs none of that.
  const b = createMockBridge({ ...FAST, ...(live ? { liveCall: 'fails' as const } : {}) })
  const s = await b.invoke('sessions.create', { product: 'Board Approval', requester: 'F. Requester', business_line: 'OCS', operator: 'O. Operator', door: 'interview',
    rehearsal: !live, decider: 'Priya Nair', decider_role: 'Business Owner' })
  for (let i = 1; i <= 10; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
  await toDecision(b, s.id)
  setBridgeForTests(b)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Board Approval' }))
  await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
  fireEvent.click(screen.getByRole('radio', { name: /^Approved(?! with)/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Preview the record' }))
  await screen.findByRole('heading', { name: 'The record the Registrar will write' })
  return b
}
const real = () => previewed(true)
const practice = () => previewed(false)
const typeRef = (v: string) => fireEvent.change(screen.getByLabelText('Where the approval is'), { target: { value: v } })
const typeDate = (v: string) => fireEvent.change(screen.getByLabelText('Date they approved'), { target: { value: v } })
const recordIt = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Record decision' }))
  await screen.findByRole('heading', { name: 'Decision recorded by the Registrar' })
  return screen.getByLabelText('Receipt')
}

describe('a real run: the request and the reference', () => {
  it('has a section above Record decision that says plainly the app cannot check who approves', async () => {
    await real()
    const head = screen.getByRole('heading', { name: HEAD })
    const section = head.closest('section')!
    expect(section.textContent).toContain('PRD Builder cannot check who approves.')
    for (const name of ['Save the request', 'Copy the request']) expect(within(section).getByRole('button', { name })).toBeTruthy()
    for (const label of ['Where the approval is', 'Date they approved']) expect(within(section).getByLabelText(label)).toBeTruthy()
    const record = screen.getByRole('button', { name: 'Record decision' })
    expect(head.compareDocumentPosition(record) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()  // the section comes first
  })

  it('left blank: a loud mark, the decision can still be recorded, and the receipt says it was not confirmed', async () => {
    await real()
    const mark = screen.getByLabelText(NOT_CONFIRMED)
    expect(mark.textContent).toContain('The decision will record with this mark.')
    expect((screen.getByRole('button', { name: 'Record decision' }) as HTMLButtonElement).disabled).toBe(false)
    const receipt = await recordIt()
    expect(within(receipt).getByLabelText(NOT_CONFIRMED).textContent).toContain('PRD Builder cannot check who approved.')  // said as it was when recorded
    fireEvent.click(screen.getByRole('button', { name: 'Session record' }))
    await screen.findByRole('heading', { name: 'Session record', level: 1 })
    expect(within(screen.getByLabelText('Receipt')).getByLabelText(NOT_CONFIRMED)).toBeTruthy()
  })

  it('with a reference and a day: confirmed on the form, and on the receipt with the reference and the day', async () => {
    await real()
    typeRef('Email from the Board member, “approved”')
    typeDate(today())
    expect(screen.queryByLabelText(NOT_CONFIRMED)).toBeNull()
    expect(screen.getByText(/Board approval will be recorded as confirmed/).textContent).toContain('Email from the Board member, “approved”')
    const receipt = await recordIt()
    const line = within(receipt).getByText(/^Board approval confirmed/)
    expect(line.textContent).toMatch(/^Board approval confirmed: Email from the Board member, “approved” \(\d{1,2} [A-Z][a-z]+ \d{4}\)/)
    expect(within(receipt).queryByLabelText(NOT_CONFIRMED)).toBeNull()
  })

  it('half an approval says what is missing, in the sidecar’s words, and is still recorded as not confirmed', async () => {
    await real()
    typeRef('Email')
    expect(screen.getByText('Add the date they approved.')).toBeTruthy()
    typeRef('')
    typeDate(today())
    expect(screen.getByText('Say where the approval is.')).toBeTruthy()
    typeRef('Email')
    typeDate('2999-01-01')
    expect(screen.getByText('The date they approved is in the future, so the approval is not confirmed.')).toBeTruthy()
    const receipt = await recordIt()
    expect(within(receipt).getByLabelText(NOT_CONFIRMED).textContent).toContain('The date they approved is in the future')
  })

  it('a reference over 128 characters is named, and cannot be recorded until it is shorter', async () => {
    await real()
    typeDate(today())
    typeRef('x'.repeat(129))
    expect(screen.getByText('The reference to where the approval is is too long; keep it under 128 characters.')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Record decision' }) as HTMLButtonElement).disabled).toBe(true)
    typeRef('x'.repeat(150))  // the length the sidecar used to take and then fail on, after the Registrar had written
    expect((screen.getByRole('button', { name: 'Record decision' }) as HTMLButtonElement).disabled).toBe(true)
    typeRef('x'.repeat(128))
    expect(screen.queryByText('The reference to where the approval is is too long; keep it under 128 characters.')).toBeNull()
    expect((screen.getByRole('button', { name: 'Record decision' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('says the limit in its hint, and a reference of exactly 128 characters is recorded and shown on the receipt', async () => {
    await real()
    expect(document.getElementById('board-ref-hint')!.textContent).toBe('An email, a message or a ticket: one line, up to 128 characters.')
    typeDate(today())
    typeRef('r'.repeat(128))
    const receipt = await recordIt()
    expect(within(receipt).getByText(/^Board approval confirmed/).textContent).toContain('r'.repeat(128))
  })

  it('what was typed is kept if the operator changes the decision and previews again', async () => {
    await real()
    typeRef('Email')
    typeDate(today())
    fireEvent.click(screen.getByRole('button', { name: 'Change the decision' }))
    fireEvent.click(screen.getByRole('button', { name: 'Preview the record' }))
    await screen.findByRole('heading', { name: 'The record the Registrar will write' })
    expect((screen.getByLabelText('Where the approval is') as HTMLInputElement).value).toBe('Email')
  })
})

// B84 (David Reed, 2026-11-22): he typed the day as asked and the receipt said it was not a real date. A harmless slip is read as
// meant, in the form, the mock and the sidecar alike, and what is read is said when it cannot be.
describe('the day, as it is read', () => {
  const [y, m, d] = today().split('-')
  const slips: [string, string][] = [
    ['a full stop after it, as copied from the hint', `${today()}.`],
    ['slashes', `${y}/${m}/${d}`],
    ['dots', `${y}.${m}.${d}`],
    ['an en dash', `${y}\u2013${m}\u2013${d}`],
    ['spaces around it', `  ${today()}  `]
  ]
  for (const [what, typed] of slips) {
    it(`reads ${what} as the day, on the form and on the receipt`, async () => {
      await real()
      typeRef('Email from the Board member')
      typeDate(typed)
      expect(screen.queryByLabelText(NOT_CONFIRMED)).toBeNull()
      expect(screen.getByText(/Board approval will be recorded as confirmed/).textContent).toMatch(/\(\d{1,2} [A-Z][a-z]+ \d{4}\)/)
      const receipt = await recordIt()  // the receipt, not only the preview
      expect(within(receipt).getByText(/^Board approval confirmed/).textContent).toMatch(/^Board approval confirmed: Email from the Board member \(\d{1,2} [A-Z][a-z]+ \d{4}\)/)
      expect(within(receipt).queryByLabelText(NOT_CONFIRMED)).toBeNull()
    })
  }

  it('says what it read, and that dates are written year first, for 22-11-2026, on the form and on the receipt', async () => {
    await real()
    typeRef('Email')
    typeDate('22-11-2026')
    const words = `I read \u201c22-11-2026\u201d as the date. Dates are written year first: write it as YYYY-MM-DD, for example ${today()}, so the approval is not confirmed.`
    expect(screen.getByText(words)).toBeTruthy()
    const receipt = await recordIt()
    expect(within(receipt).getByLabelText(NOT_CONFIRMED).textContent).toContain(words)
  })

  it('shows what was typed in the words for a day that is not a day', async () => {
    await real()
    typeRef('Email')
    typeDate('soon')
    expect(screen.getByText(/^I read \u201csoon\u201d as the date, which is not a real date\./)).toBeTruthy()
  })

  it('has a hint whose example is not followed by a full stop that could be copied with it', async () => {
    await real()
    const hint = document.getElementById('board-date-hint')!.textContent!
    expect(hint).toBe(`Write it as YYYY-MM-DD, for example ${today()} (year first).`)
    expect(hint).not.toContain(`${today()}.`)
  })
})

describe('saving and copying the request', () => {
  it('Save the request asks the app to save what was previewed, and says what happened', async () => {
    const b = await real()
    const save = vi.spyOn(b, 'invoke')
    fireEvent.click(screen.getByRole('button', { name: 'Save the request' }))
    await screen.findByText(/^Saved as .+_Board_approval_request\.txt/)
    const call = save.mock.calls.find((c) => c[0] === 'decision.saveRequest')!
    expect((call[1] as { instruction: { payload: { outcome: string } } }).instruction.payload.outcome).toBe('approved')
  })

  it('and says so when the window was closed without saving', async () => {
    const b = await real()
    const invoke = b.invoke.bind(b) as (m: string, p?: unknown) => Promise<unknown>
    vi.spyOn(b, 'invoke').mockImplementation(((m: string, p: unknown) => (m === 'decision.saveRequest' ? Promise.resolve({ saved: false }) : invoke(m, p))) as never)
    fireEvent.click(screen.getByRole('button', { name: 'Save the request' }))
    expect(await screen.findByText('Not saved: the window was closed without saving.')).toBeTruthy()
  })

  it('Copy the request puts the same text on the clipboard', async () => {
    await real()
    const written: string[] = []
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: async (t: string) => { written.push(t) } } })
    fireEvent.click(screen.getByRole('button', { name: 'Copy the request' }))
    await screen.findByText(/^Copied\./)
    expect(written[0]).toContain('PRD Builder: decision request')
    expect(written[0]).toMatch(/Fingerprint of the instruction above \(SHA-256\):\n[0-9a-f]{64}/)
  })

  it('and says plainly when the clipboard cannot be written', async () => {
    await real()
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: async () => { throw new Error('denied') } } })
    fireEvent.click(screen.getByRole('button', { name: 'Copy the request' }))
    expect(await screen.findByText('PRD Builder could not copy to the clipboard. Use Save the request instead.')).toBeTruthy()
  })
})

describe('Details', () => {
  it('shows the fingerprint of the instruction under Details, with the Registrar’s other ids', async () => {
    await real()
    expect(screen.queryByText('Request fingerprint')).toBeNull()
    fireEvent.click(screen.getByRole('switch', { name: 'Details' }))
    const label = await screen.findByText('Request fingerprint')
    const value = label.parentElement!.textContent!
    expect(value).toMatch(/[0-9a-f]{64}/)
  })
})

describe('a practice run', () => {
  it('asks nothing and offers nothing: it says no approval is needed', async () => {
    await practice()
    const section = screen.getByRole('heading', { name: HEAD }).closest('section')!
    expect(section.textContent).toContain('Practice run: no approval needed.')
    expect(screen.queryByRole('button', { name: 'Save the request' })).toBeNull()
    expect(screen.queryByLabelText('Where the approval is')).toBeNull()
    expect(screen.queryByLabelText(NOT_CONFIRMED)).toBeNull()
  })

  it('records with no red mark, and the receipt says the same', async () => {
    await practice()
    const receipt = await recordIt()
    expect(within(receipt).queryByLabelText(NOT_CONFIRMED)).toBeNull()
    expect(receipt.textContent).toContain('Practice run: no approval needed.')
  })
})

describe('the receipt’s mark', () => {
  it('shows nothing for a decision recorded before B82, in a real run', () => {
    render(<BoardMark board={undefined} practice={false} />)
    expect(document.body.textContent).toBe('')
  })

  it('names the day in words and keeps the reference as typed', () => {
    render(<BoardMark board={{ confirmed: true, ref: 'Teams, 18 Nov', date: '2026-11-18', fingerprint: 'a'.repeat(64) }} practice={false} />)
    expect(screen.getByText(/^Board approval confirmed/).textContent).toBe('Board approval confirmed: Teams, 18 Nov (18 November 2026). PRD Builder cannot check who approved.')
  })
})

describe('Help', () => {
  it('has a bubble for the Board approval that says the app cannot check who approves', () => {
    const b = BUBBLES['decision.board']
    expect(b.title).toBe(HEAD)
    expect(`${b.does} ${b.options} ${b.then}`).toMatch(/cannot check who approves/)
    expect(`${b.does} ${b.options} ${b.then}`).toMatch(/not confirmed/)
  })
})
