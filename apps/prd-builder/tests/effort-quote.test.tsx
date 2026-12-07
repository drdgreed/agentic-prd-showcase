// B78 (David, 2026-11-16, Set up edit): the time and cost quote is by what the draft is made from. Answers only (the
// interview and form doors) keep the measured figures at the effort they were measured at; at high, which the models file
// now pins, nothing is measured, and the screens say so. With documents (the document and combined doors) one measured
// run is all there is, so the quote says "about twice as long and $20 or more" and where that comes from. A live draft
// whose quote is above the spending cap warns before it starts, because it would stop at the cap.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Effort } from '../shared/bridge'
import { AppContext, type AppState } from '../src/app/context'
import { Confirm } from '../src/screens/results/DraftParts'
import { capWarning, documentsSentence, draftTime, expectedSentence, hasDocuments, holdsDocuments, homeDraft, modeLine, overCap, quoteUsd, takes, unknownOverCap } from '../src/screens/results/effort'

afterEach(() => cleanup())

const DOCS = { level: 'medium' as const, minutes: 45.5, cost_usd: 17.31, finished: false, quote: 'can take about twice as long and cost $20 or more', quote_usd: 20,
  basis: 'one measured run: 45.5 minutes and $17.31 at medium effort, which stopped before it finished; not measured at high effort' }
const medium: Effort = { level: 'medium', from: 'models', documents: DOCS,
  expected: { minutes: 20, minutes_to: 22, cost: 'about $6–7', cost_usd: 7, basis: 'measured twice on the interview door, 27 September and 3 October', estimated: false } }
const high: Effort = { level: 'high', from: 'models', documents: DOCS }  // no expected: nothing is measured at high
const xhigh: Effort = { level: 'xhigh', from: 'claude_code', documents: DOCS, expected: { minutes: 70, cost: 'about $19', cost_usd: 19, basis: 'estimated', estimated: true } }

describe('the quote by what the draft is made from', () => {
  it('answers only: the measured figures at medium, and at high that nothing is measured yet', () => {
    expect(takes(medium)).toBe('about 20–22 minutes and about $6–7 at list price')
    expect(expectedSentence(high)).toBe('The time and cost at high effort are not yet measured; expect more than at medium effort.')
    expect(takes(high)).toBeUndefined()
    expect(quoteUsd(high, false)).toBeUndefined()  // nothing to compare with a cap
  })

  it('with documents: about twice as long and $20 or more, from the one measured run, at any level', () => {
    expect(takes(medium, true)).toBe(`it can take about twice as long and cost $20 or more at list price (${DOCS.basis})`)
    expect(takes(high, true)).toBe(`it can take about twice as long and cost $20 or more at list price (${DOCS.basis})`)
    expect(expectedSentence(high, true)).toBe(`With documents it can take about twice as long and cost $20 or more at list price (${DOCS.basis}).`)
    expect(documentsSentence(high)).toBe(`With documents it can take about twice as long and cost $20 or more at list price (${DOCS.basis}).`)
    expect(documentsSentence({ level: 'high', from: 'models' })).toBeUndefined()  // a sidecar that does not say: nothing said
    // never "measured" for what is not: the xhigh row stays estimated
    expect(takes(xhigh)).toBe('about 70 minutes and about $19 at list price (estimated)')
  })

  it('the mode line under Start’s button, the route’s time and the home line follow the input', () => {
    const check = ' Before the decision, an AI model also checks for missing information; its time and cost are not measured yet.'
    expect(modeLine('live', high).rest).toBe('the time and cost at high effort are not yet measured; expect more than at medium effort.' + check)
    expect(modeLine('live', high, true).rest).toBe(`the full draft it can take about twice as long and cost $20 or more at list price (${DOCS.basis}), at high effort.`.replace('draft it can', 'draft can') + check)
    expect(draftTime(false, high)).toEqual({ short: 'Not measured yet', phrase: 'a time not measured yet at high effort' })
    expect(draftTime(false, high, true)).toEqual({ short: 'About twice as long', phrase: 'about twice as long with documents' })
    expect(draftTime(true, high, true)).toEqual({ short: 'Under a minute', phrase: 'under a minute, as a practice run' })
    expect(homeDraft(high).time).toBe('Not measured yet')
  })

  it('a documents session is one on the document or combined door', () => {
    expect([hasDocuments('interview'), hasDocuments('form'), hasDocuments('document'), hasDocuments('combined'), hasDocuments(undefined)]).toEqual([false, false, true, true, false])
  })
})

describe('the spending cap against the quote', () => {
  it('warns only when the quote is above the cap', () => {
    expect(quoteUsd(medium, true)).toBe(20)
    expect(quoteUsd(medium, false)).toBe(7)
    expect(overCap(medium, true, 10)).toBe(true)   // the default cap of $10 stops a document-heavy draft
    expect(overCap(medium, true, 20)).toBe(false)  // a quote equal to the cap is not above it
    expect(overCap(medium, true, 25)).toBe(false)
    expect(overCap(medium, false, 10)).toBe(false)
    expect(overCap(xhigh, false, 10)).toBe(true)
    expect(overCap(high, false, 10)).toBe(false)   // no figure, so nothing to say it is above
    expect(overCap(undefined, true, 10)).toBe(false)
    expect(capWarning(10)).toBe('This draft can cost more than your cap of $10, so it may stop before it finishes. Raise the cap in Set up first.')
  })

  const setView = vi.fn()
  const app = { view: { name: 'session', id: 's', stop: 'draft' }, setView } as unknown as AppState
  const confirm = (effort: Effort, documents: boolean, cap: number) => render(<AppContext.Provider value={app}><Confirm mode="live" skipped={false} askLive effort={effort}
    documents={documents} cap={cap} starting={false} onStart={() => undefined} onLive={() => undefined} onBack={() => undefined} /></AppContext.Provider>)

  it('the live confirmation shows it, with a way to Set up, only when the quote is above the cap', () => {
    confirm(high, true, 10)
    expect(screen.getByText('This draft can cost more than your cap of $10, so it may stop before it finishes. Raise the cap in Set up first.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open Set up' }))
    expect(setView).toHaveBeenCalledWith({ name: 'settings', from: 's' })
    cleanup()
    confirm(high, true, 25)
    expect(screen.queryByText(/This draft can cost more than your cap/)).toBeNull()
    cleanup()
    confirm(medium, false, 10)  // answers only at medium: about $7, under $10
    expect(screen.queryByText(/This draft can cost more than your cap/)).toBeNull()
    expect(screen.getByText(/^Start a live draft\?/).parentElement?.textContent).toContain('Effort: medium, pinned in the models file. It takes about 20–22 minutes and costs about $6–7 at list price')
    cleanup()
    confirm(high, false, 10)  // answers only at high: not measured, says so
    expect(screen.getByText(/^Start a live draft\?/).parentElement?.textContent).toContain('The time and cost at high effort are not yet measured; expect more than at medium effort.')
  })
})

// B78 review fixes (David, 2026-11-16).
describe('the quote follows the documents held, and says what it does not know', () => {
  it('holdsDocuments goes by the sources a session holds, not its door', () => {
    expect(holdsDocuments({ sources: [] })).toBe(false)             // door combined, window cancelled: answers only
    expect(holdsDocuments({ sources: [{ id: 'sources/a.docx' }] })).toBe(true)
    expect(holdsDocuments(undefined)).toBe(false)
    expect(holdsDocuments({})).toBe(false)
  })

  it('the documents quote is a floor, and does not read as measured at high effort', () => {
    const t = takes(high, true)!
    expect(t).toContain('cost $20 or more')
    expect(t).not.toContain('close to')
    expect(t).toContain('not measured at high effort')
    expect(t).not.toMatch(/, at high effort\.?$/)
  })

  const setView = vi.fn()
  const app = { view: { name: 'session', id: 's', stop: 'draft' }, setView } as unknown as AppState
  const confirm = (effort: Effort, documents: boolean, cap: number) => render(<AppContext.Provider value={app}><Confirm mode="live" skipped={false} askLive effort={effort}
    documents={documents} cap={cap} starting={false} onStart={() => undefined} onLive={() => undefined} onBack={() => undefined} /></AppContext.Provider>)

  it('the cap warning has its own accessible name', () => {
    confirm(high, true, 10)
    const band = screen.getByLabelText('Over your spending cap')
    expect(band.textContent).toContain('This draft can cost more than your cap of $10')
    expect(screen.queryByLabelText('Kept as written')).toBeNull()
  })

  it('answers only at high effort: no figure, so the warning says the cost is not measured; a known figure under the cap stays silent', () => {
    expect(unknownOverCap(high, false)).toBe(true)
    expect(unknownOverCap(high, true)).toBe(false)     // the documents quote is a figure
    expect(unknownOverCap(medium, false)).toBe(false)
    expect(unknownOverCap(xhigh, false)).toBe(false)   // an estimate is a figure
    expect(unknownOverCap(undefined, false)).toBe(false)
    confirm(high, false, 10)
    expect(screen.getByLabelText('Over your spending cap').textContent).toContain('This draft may cost more than your cap of $10 and could stop before it finishes. Its cost at high effort has not been measured.')
    expect(screen.getByRole('button', { name: 'Open Set up' })).toBeTruthy()
    cleanup()
    confirm(medium, false, 10)
    expect(screen.queryByLabelText('Over your spending cap')).toBeNull()
    cleanup()
    confirm(medium, true, 20)  // a known quote equal to the cap does not warn
    expect(screen.queryByLabelText('Over your spending cap')).toBeNull()
  })
})
