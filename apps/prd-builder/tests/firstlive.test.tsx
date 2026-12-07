// David's first live test, 2026-10-03 (D57): what he could not see or understand, held to what was changed.
// 1 the recording notice stands out from white; 2 the line under "Start the session" is all bold; 3 the offer to add a
// document at question 10 says what it does before it does it; 4 "Record the decision", held, goes to what holds it.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Method, PrdBuilderBridge, Preflight, Settings, Sufficiency } from '../shared/bridge'
import { App } from '../src/app/App'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { AddItNow } from '../src/screens/intake/Notes'
import { blockerOf, followupLines } from '../src/screens/intake/pointTo'
import { answerFor, FAST, review } from './checked'

const SRC = join(__dirname, '..', 'src')
const AT_MOST = { timeout: 15_000 }
afterEach(() => { cleanup(); forgetAll(); vi.restoreAllMocks() })

/** WCAG 2.x contrast of two #RRGGBB colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}
const token = (name: string): string => {
  const m = new RegExp(`--color-${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(readFileSync(join(SRC, 'styles.css'), 'utf8'))
  if (!m) throw new Error('no token ' + name)
  return m[1]!.toUpperCase()
}
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : /\.tsx?$/.test(f) ? [join(dir, f)] : []))

/** The mock with Working density and, if asked, a live draft possible here. */
function bridgeWith({ working = false, liveReady = false } = {}): PrdBuilderBridge {
  const mock = createMockBridge()
  return {
    invoke: (async (method: Method, ...params: unknown[]) => {
      const r = await (mock.invoke as (m: Method, ...p: unknown[]) => Promise<unknown>)(method, ...params)
      if (method === 'app.preflight' && liveReady) return { ...(r as Preflight), live: { ...(r as Preflight).live, ready: true, problems: [] } }
      if ((method === 'settings.get' || method === 'settings.set') && working) return { ...(r as Settings), density: 'working' }
      return r
    }) as PrdBuilderBridge['invoke'],
    on: mock.on.bind(mock)
  }
}

describe('1. the recording notice stands out from white', () => {
  it('is a Grey 25% band with a Grey 75% rail, and its words keep their contrast', async () => {
    setBridgeForTests(createMockBridge())
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
    const band = (await screen.findByText(/This session is recorded on this computer\./)).closest('[aria-label="Recording notice"]')!
    expect(band).toBeTruthy()
    expect(band.className).toContain('bg-surface-quiet-strong')
    expect(band.className).toContain('border-l-4 border-rule-strong')
    expect(band.querySelector('svg')).toBeTruthy()  // the Stamp icon, with the words
    // Grey 25% from the tints; Grey 12% was 1.19:1 against white, which David could not see.
    expect(token('surface-quiet-strong')).toBe('#D4D5D6')
    expect(contrast(token('surface-quiet'), '#FFFFFF')).toBeLessThan(1.2)
    expect(contrast(token('surface-quiet-strong'), '#FFFFFF')).toBeGreaterThan(1.45)
    expect(contrast(token('rule-strong'), '#FFFFFF')).toBeGreaterThanOrEqual(3)  // the rail: a visible edge (WCAG 1.4.11)
    expect(contrast(token('ink'), token('surface-quiet-strong'))).toBeGreaterThanOrEqual(4.5)  // 9.56
    expect(contrast(token('anchor'), token('surface-quiet-strong'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast(token('ink-quiet'), token('surface-quiet-strong'))).toBeGreaterThanOrEqual(4.5)  // 4.90, should a caption go on it
  })

  it('no block sits on Grey 12% without the rail that shows its edge', () => {
    const offenders: string[] = []
    for (const f of files(SRC)) {
      for (const m of readFileSync(f, 'utf8').matchAll(/(?:className=|box: )['"`]([^'"`]*\bbg-surface-quiet\b(?!-)[^'"`]*)['"`]/g)) {
        const cls = m[1]!
        // An inline code chip is not a block: its words carry it.
        if (/\brounded-control\b/.test(cls) && /\bpx-1\b/.test(cls)) continue
        if (!/\bborder-l-4\b/.test(cls) || !/\bborder-rule-strong\b/.test(cls)) offenders.push(`${f.slice(SRC.length)}: ${cls}`)
      }
    }
    expect(offenders).toEqual([])
  })
})

describe('2. the line under "Start the session" is one bold statement', () => {
  it('Practice run and Live alike, all of it bold, nothing bold within it (B2)', async () => {
    setBridgeForTests(bridgeWith({ working: true, liveReady: true }))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
    await screen.findByRole('radio', { name: /^Practice run/ })
    const line = () => document.getElementById('start-mode')!
    for (const mode of ['Practice run', 'Live']) {
      fireEvent.click(screen.getByRole('radio', { name: new RegExp(`^${mode}`) }))
      await waitFor(() => expect(line().textContent).toMatch(new RegExp(`^${mode}: `)))
      expect(line().className).toContain('font-bold')
      expect(line().className).toContain('text-anchor')
      expect(line().querySelector('b, strong')).toBeNull()  // was: only "Live:" in bold
    }
  })
})

describe('3. question 10: what adding the document does, before it does it', () => {
  it('says what it is for and that the session then starts from the document too, on the button itself', () => {
    const { rerender } = render(<AddItNow sources={[]} onAdd={() => undefined} busy={false} changesDoor />)
    expect(screen.getByText('Have a document or a diagram that backs up your answers? Add it at any point, so the draft reads it with these answers.')).toBeTruthy()
    const add = screen.getByRole('button', { name: 'Add the document' })
    expect(add.getAttribute('aria-describedby')).toBe('add-document-means')
    expect(document.getElementById('add-document-means')!.textContent).toBe('Adding it changes how this session starts: from the document and your answers together. '
      + 'The brief then also shows what the document covers, and the questions carry on here. The document is kept with the session on this computer; '
      + 'in a live session the AI models also read it, for the check and the draft. You can take it out again before the draft.')  // B20
    expect(screen.queryByText('Add it now')).toBeNull()
    // Once one is added, or on a session that starts from a document already, nothing changes how it starts.
    rerender(<AddItNow sources={[{ id: 'inputs/01_Spec.docx', role: 'input', name: 'Spec.docx', bytes: 1, sha256: 'x', personal: true, shareable: false }]} onAdd={() => undefined} busy={false} changesDoor={false} />)
    expect(screen.getByRole('button', { name: 'Add another document' }).getAttribute('aria-describedby')).toBeNull()
    expect(screen.queryByText(/changes how this session starts/)).toBeNull()
    expect(screen.queryByText(/^Have a document or a diagram/)).toBeNull()
  })

  it('in the interview: added, the session starts from both, and says so; taken out again, from the answers alone', async () => {
    const b = createMockBridge(FAST)
    const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
    for (let i = 1; i <= 9; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    await screen.findByText('Question 10 of 10', {}, AT_MOST)
    expect(screen.getByRole('button', { name: 'Add the document' })).toBeTruthy()  // at any question, whatever the answer says
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Yes, the lease abstraction spec.' } })
    fireEvent.click(await screen.findByRole('button', { name: 'Add the document' }))
    expect(await screen.findByText('Added Lease_Abstraction_Spec.docx. This session now starts from the document and your answers together; the brief will show what it covers.', {}, AT_MOST)).toBeTruthy()
    expect((await b.invoke('sessions.get', { id: s.id })).door).toBe('combined')
    fireEvent.click(screen.getByRole('button', { name: 'Remove Lease_Abstraction_Spec.docx' }))
    expect(await screen.findByText('Removed Lease_Abstraction_Spec.docx. This session starts from your answers alone again.', {}, AT_MOST)).toBeTruthy()
    expect((await b.invoke('sessions.get', { id: s.id })).door).toBe('interview')
  })
})

describe('4. "Record the decision", held, goes to what holds it', () => {
  let scrolled: { el: Element; opts: ScrollIntoViewOptions | undefined }[]
  let reduce = false
  beforeEach(() => {
    scrolled = []
    reduce = false
    Element.prototype.scrollIntoView = function (this: Element, opts?: boolean | ScrollIntoViewOptions) { scrolled.push({ el: this, opts: opts as ScrollIntoViewOptions }) }
    window.matchMedia = ((q: string) => ({ matches: reduce && q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} })) as never
  })

  /** A session at the Brief whose check has run, its follow-ups still open. */
  async function atBriefWithFollowups() {
    const b = createMockBridge(FAST)
    const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
    for (let i = 1; i <= 10; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
    await b.invoke('sessions.advance', { id: s.id, to: 'brief' })
    const st = await review(b, s.id)
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    await screen.findByRole('list', { name: 'Follow-up questions' }, AT_MOST)
    await waitFor(() => expect(document.activeElement?.tagName).toBe('H1'))  // the move to the Brief has landed (D47)
    return { b, id: s.id, st }
  }

  it('to the first follow-up still open: in view, its box focused, what to do, and that typed words are not saved', async () => {
    const { b, id, st } = await atBriefWithFollowups()
    const first = st.followups.find((f) => f.current && f.status === 'open')!
    const box = document.getElementById(`fu-${first.id}`) as HTMLTextAreaElement
    fireEvent.change(box, { target: { value: 'About forty a week.' } })  // typed, Save the answer not clicked
    const decide = screen.getByRole('button', { name: 'Record the decision' })
    expect(decide.getAttribute('aria-disabled')).toBe('true')  // focusable, and held
    fireEvent.click(decide)
    const line = await screen.findByText('Answer or dismiss this follow-up first. Your answer isn’t saved yet: click Save the answer.')
    expect(scrolled.at(-1)!.el.contains(box)).toBe(true)
    expect(scrolled.at(-1)!.opts).toMatchObject({ behavior: 'smooth', block: 'center' })
    expect(document.activeElement).toBe(box)
    expect(box.getAttribute('aria-describedby')).toBe(line.closest('p')!.id)
    expect(line.closest('[aria-live="polite"]')).toBeTruthy()  // announced
    // The gate itself is unchanged: the sidecar still refuses the decision.
    await expect(b.invoke('sessions.advance', { id, to: 'decision' })).rejects.toMatchObject({ code: 'followups_unsettled' })
    // Settled, the line goes, and the next press goes to the next follow-up still open.
    fireEvent.click(within(box.closest('li')!).getByRole('button', { name: 'Save the answer' }))
    await waitFor(() => expect(screen.queryByText(/^Answer or dismiss this follow-up first/)).toBeNull(), AT_MOST)
    const next = st.followups.filter((f) => f.current && f.status === 'open')[1]
    if (next) {
      fireEvent.click(screen.getByRole('button', { name: 'Record the decision' }))
      expect(await screen.findByText('Answer or dismiss this follow-up first.')).toBeTruthy()
      expect(document.activeElement).toBe(document.getElementById(`fu-${next.id}`))
    }
  })

  it('with reduced motion it goes there at once; with nothing typed it says only what to do', async () => {
    reduce = true
    const { st } = await atBriefWithFollowups()
    fireEvent.click(screen.getByRole('button', { name: 'Record the decision' }))
    expect(await screen.findByText('Answer or dismiss this follow-up first.')).toBeTruthy()
    expect(scrolled.at(-1)!.opts).toMatchObject({ behavior: 'auto' })
    expect(document.activeElement?.id).toBe(`fu-${st.followups.find((f) => f.current && f.status === 'open')!.id}`)
  })

  it('a line for a hold that has gone goes with it: the check finishing, a follow-up settled (review of D57)', async () => {
    // Pressed while the check runs: "still running". When it ends, that line goes, even unpressed again.
    const b = createMockBridge({ latencyMs: 0, checkMs: 400 })
    const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
    for (let i = 1; i <= 10; i++) await b.invoke('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: answerFor(i), mode: 'guided' })
    await b.invoke('sessions.advance', { id: s.id, to: 'brief' })
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Check for missing information' }, AT_MOST))
    fireEvent.click(await screen.findByRole('button', { name: 'Record the decision' }, AT_MOST))
    expect(await screen.findByText(/^The check for missing information is still running\./)).toBeTruthy()
    await screen.findByRole('list', { name: 'Follow-up questions' }, AT_MOST)
    expect(screen.queryByText(/still running/)).toBeNull()

    // Pressed for F1; F1 dismissed with a reason; "Change this" opens it again with the reason recorded: no line.
    const f1 = () => screen.getByRole('list', { name: 'Follow-up questions' }).querySelector('li')!
    fireEvent.click(screen.getByRole('button', { name: 'Record the decision' }))
    expect(await within(f1()).findByText('Answer or dismiss this follow-up first.')).toBeTruthy()
    fireEvent.click(within(f1()).getByRole('button', { name: 'Dismiss it instead' }))
    fireEvent.change(within(f1()).getByLabelText('Why you are dismissing it'), { target: { value: 'Asked and answered in the interview.' } })
    fireEvent.click(within(f1()).getByRole('button', { name: 'Dismiss with this reason' }))
    await within(f1()).findByText('Dismissed by you:', {}, AT_MOST)
    fireEvent.click(within(f1()).getByRole('button', { name: 'Change this' }))
    expect(within(f1()).queryByText(/Answer or dismiss this follow-up first|isn’t recorded yet/)).toBeNull()
    // Pressed again, it goes to the follow-up that holds it now.
    fireEvent.click(screen.getByRole('button', { name: 'Record the decision' }))
    const f2 = screen.getByRole('list', { name: 'Follow-up questions' }).querySelectorAll('li')[1]!
    expect(await within(f2 as HTMLElement).findByText('Answer or dismiss this follow-up first.')).toBeTruthy()
    expect(within(f1()).queryByText(/Answer or dismiss this follow-up first|isn’t recorded yet/)).toBeNull()
  })

  it('in dismiss mode: focus goes to the reason, and a reason typed but not recorded is named', async () => {
    const { st } = await atBriefWithFollowups()
    const first = st.followups.find((f) => f.current && f.status === 'open')!
    fireEvent.click(within(document.getElementById(`fu-${first.id}`)!.closest('li')!).getByRole('button', { name: 'Dismiss it instead' }))
    const reason = document.getElementById(`fu-${first.id}-reason`) as HTMLInputElement
    fireEvent.change(reason, { target: { value: 'Asked and answered in the interview.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Record the decision' }))
    expect(await screen.findByText('Answer or dismiss this follow-up first. Your reason isn’t recorded yet: click Dismiss with this reason.')).toBeTruthy()
    expect(document.activeElement).toBe(reason)
  })

  it('below the information threshold: to its fix, "Answer question N", with what to do', async () => {
    const { b, id } = await atBriefWithFollowups()
    await b.invoke('sessions.saveAnswer', { id, qid: 'q4', text: "I don't know", mode: 'guided' })  // a core question
    cleanup()
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
    await screen.findByRole('heading', { name: 'One answer is still needed' }, AT_MOST)  // B44: the Brief's compact status
    await waitFor(() => expect(document.activeElement?.tagName).toBe('H1'))  // the move to the Brief has landed (D47)
    fireEvent.click(screen.getByRole('button', { name: 'Record the decision' }))
    expect(await screen.findByText('Answer question 4 first: the decision waits for it.')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Answer question 4' }))
    expect(scrolled.at(-1)!.el.contains(document.activeElement)).toBe(true)
  })

  it('names what holds it from the sidecar’s gate, in order', () => {
    const base = { threshold: { met: true, blocking: [] }, followups: [] } as unknown as Sufficiency
    const g = (gate: Sufficiency['gate'], extra: Partial<Sufficiency> = {}) => blockerOf({ ...base, ...extra, gate } as Sufficiency)
    expect(g({ ok: true })).toEqual({ kind: 'held' })
    expect(blockerOf(undefined)).toEqual({ kind: 'held' })
    expect(g({ ok: false, code: 'threshold_not_met', fix: 'q6', message: 'x' })).toEqual({ kind: 'threshold', line: 'Answer question 6 first: the decision waits for it.' })
    expect(g({ ok: false, code: 'document_not_read', message: 'Read the document first: the check needs to know what it covers.' }))
      .toEqual({ kind: 'threshold', line: 'Read the document first: the check needs to know what it covers.' })
    expect(g({ ok: false, code: 'review_running' })).toMatchObject({ kind: 'check', line: /still running/ })
    expect(g({ ok: false, code: 'review_needed' })).toEqual({ kind: 'check', line: 'Check for missing information first: the decision waits for it.' })
    expect(g({ ok: false, code: 'followups_unsettled' }, { followups: [
      { id: 'F1', qid: 'q4', question: '', why: '', status: 'answered', current: true },
      { id: 'F2', qid: 'q5', question: '', why: '', status: 'open', current: false },
      { id: 'F3', qid: 'q7', question: '', why: '', status: 'open', current: true }] })).toEqual({ kind: 'followup', id: 'F3' })
    expect(followupLines('answer', false)).toEqual(['Answer or dismiss this follow-up first.'])
  })
})
