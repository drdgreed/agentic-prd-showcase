// D46: a stage a person, PRD Builder's watchdog or an interruption stopped is drawn with the neutral Stopped mark (an
// ink icon and the word), never the Dark Red Failed mark, which is kept for a stage the Assembler stopped.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import type { RunProgress, StageRow } from '../shared/bridge'
import { AppContext, type AppState } from '../src/app/context'
import { SETUP, STOPS } from '../src/app/stops'
import { Progress } from '../src/screens/results/DraftParts'
import { Stages } from '../src/screens/results/Stages'

afterEach(() => cleanup())

const row = (key: string, state: StageRow['state'], seconds?: number): StageRow => ({ key, label: `Stage ${key}`, state, ...(seconds ? { seconds } : {}) })
const item = (key: string) => screen.getAllByRole('listitem').find((li) => li.textContent?.includes(`Stage ${key}`))!

describe('the Draft stop’s stages', () => {
  it('names Draft’s place as the route line counts it: step 6 of 7, Set up first (B7, B39)', () => {
    render(<Stages rows={[row('W1', 'done', 30)]} finished />)
    const steps = [SETUP, ...STOPS]  // the route line's steps (RouteLine.tsx)
    expect(screen.getByText(/^, step \d of \d$/).textContent).toBe(`, step ${steps.findIndex((s) => s.key === 'draft') + 1} of ${steps.length}`)
    expect(screen.getByText(/^, step \d of \d$/).textContent).toBe(', step 6 of 7')
  })

  it('a stage stopped by hand: the neutral mark and the word, with its time', () => {
    render(<Stages rows={[row('W1', 'done', 195), row('W2', 'stopped', 42), row('W3', 'skipped')]} finished={false} stopped />)
    const w2 = item('W2')
    expect(w2.textContent).toContain('Stopped, 0:42')
    expect(w2.querySelector('svg.lucide-circle-stop')).not.toBeNull()
    expect(w2.querySelector('.text-alert, [fill="var(--color-alert)"]')).toBeNull()  // never Dark Red
    expect(within(w2).getByText(', stopped')).toBeTruthy()  // said to a screen reader too
  })

  it('a stage the Assembler stopped: the Failed mark, Dark Red, and the word', () => {
    render(<Stages rows={[row('W4', 'done', 30), row('GATES', 'failed'), row('READER', 'skipped')]} finished={false} stopped />)
    const gates = item('GATES')
    expect(gates.textContent).toContain('Failed')
    expect(gates.querySelector('[fill="var(--color-alert)"]')).not.toBeNull()
    expect(gates.querySelector('svg.lucide-circle-stop')).toBeNull()
  })

  it('a stage still marked working once the draft has ended reads as stopped, not failed', () => {
    render(<Stages rows={[row('W1', 'running', 12)]} finished={false} stopped />)
    expect(item('W1').textContent).toContain('Stopped, 0:12')
    expect(item('W1').textContent).not.toMatch(/Failed|Stopped here/)
  })
})

describe('the stopped draft’s heading mark follows who ended it (review of D46)', () => {
  const app = { view: { name: 'home' }, setView: () => undefined } as unknown as AppState
  const run = (ended_by: RunProgress['ended_by'], rows: StageRow[]): RunProgress => ({ run_id: 'r', attempt: 1, mode: 'rehearsal', status: 'STOPPED', rows,
    elapsed_s: 30, cost_usd: 0, tokens: 0, ceiling: 1, ended_by, stop_reason: { raw: 'x', plain: 'The draft stopped.' } })
  const heading = (r: RunProgress) => {
    render(<AppContext.Provider value={app}><Progress state={{ phase: 'stopped', run: r }} rehearsal startedHere={false} onFiles={() => undefined} onAgain={() => undefined} /></AppContext.Provider>)
    const icon = screen.getByText('The draft stopped.').parentElement!.querySelector('svg')!
    cleanup()
    return icon.getAttribute('class') ?? ''
  }

  it('the Assembler ended it: Dark Red, whatever the rows say; a person or the watchdog: neutral', () => {
    const readerFailed = [row('READER', 'failed'), row('VIEWS', 'skipped')]
    expect(heading(run('assembler', readerFailed))).toMatch(/lucide-circle-x.*text-alert/)
    expect(heading(run('assembler', [row('READER', 'done', 40), row('VIEWS', 'skipped')]))).toMatch(/text-alert/)
    expect(heading(run('operator', [row('READER', 'done', 40), row('VIEWS', 'stopped', 2)]))).toMatch(/lucide-circle-stop.*text-ink/)
    expect(heading(run('watchdog', [row('W3', 'stopped', 2)]))).not.toMatch(/text-alert/)
  })
})

describe('a stopped draft says what the reader did not answer, and what a restart means (B73)', () => {
  const app = { view: { name: 'home' }, setView: () => undefined } as unknown as AppState
  const run = (mode: 'live' | 'rehearsal'): RunProgress => ({ run_id: 'r', attempt: 1, mode, status: 'STOPPED', rows: [row('READER', 'failed')],
    elapsed_s: 30, cost_usd: 1, tokens: 0, ceiling: 1, ended_by: 'assembler', stop_reason: { raw: 'x', plain: 'The draft stopped.' },
    effort: { level: 'medium', expected: { minutes: [20, 22], cost: '$6–7', basis: 'measured' } } } as unknown as RunProgress)
  const left = {
    run_id: 'r', mode: 'live', status: 'STOPPED', partial: true, summary: { checked_after_repairs: 1 }, checks: [], owed: [],
    files: [{ id: 'ra', name: 'Reader’s answers', kind: 'md', draft_state: 'checked' }],
    reader_found: [{ n: 9, question: 'What happens when two sources disagree?', section: 'S1.7/S1.5', verdict: 'missing' },
                   { n: 4, question: 'Who approves a change?', section: 'S6.2', verdict: 'uncertain' }]
  } as unknown as Parameters<typeof Progress>[0]['left']
  const show = (r: RunProgress, l?: typeof left) => render(<AppContext.Provider value={app}><Progress state={{ phase: 'stopped', run: r }} rehearsal={r.mode === 'rehearsal'} startedHere={false} onFiles={() => undefined} onAgain={() => undefined} left={l} onOpen={() => undefined} /></AppContext.Provider>)

  it('names each question, its section and its verdict, and says a missing one stops the draft', () => {
    show(run('live'), left)
    const section = screen.getByRole('region', { name: 'What the reader did not answer' })
    expect(section.textContent).toContain('Question 9: What happens when two sources disagree?')
    expect(section.textContent).toContain('Not answered. It draws on S1.7/S1.5.')
    expect(section.textContent).toContain('Unsure, owed. It draws on S6.2.')
    expect(section.textContent).toContain('stops the draft')
    expect(within(section).getByRole('button', { name: 'Open the reader’s answers' })).toBeTruthy()
  })

  it('names an unreadable answer as stopping the draft, and leaves out an empty section', () => {
    show(run('live'), { ...left!, reader_found: [{ n: 3, question: 'Who is it for?', section: '', verdict: 'unreadable' }] } as typeof left)
    const section = screen.getByRole('region', { name: 'What the reader did not answer' })
    expect(section.textContent).toContain('Answer could not be read.')
    expect(section.textContent).not.toContain('It draws on')
    expect(section.textContent).toContain('stops the draft')
  })

  it('says only the unsure ones are owed when nothing stops the draft', () => {
    show(run('live'), { ...left!, reader_found: [{ n: 4, question: 'Who approves a change?', section: 'S6.2', verdict: 'uncertain' }] } as typeof left)
    expect(screen.getByRole('region', { name: 'What the reader did not answer' }).textContent).toContain('do not stop a draft')
  })

  it('shows no such block when the reader left nothing', () => {
    show(run('live'), { ...left!, reader_found: [] })
    expect(screen.queryByText('What the reader did not answer')).toBeNull()
  })

  it('a live restart says it is a new attempt, charged again, with the estimate; a practice run says it costs nothing', () => {
    show(run('live'))
    expect(screen.getByText(/starts a new attempt from the beginning/).textContent).toContain('charged again, about $6–7 at list price')
    cleanup()
    show(run('rehearsal'))
    expect(screen.getByText(/starts a new attempt from the beginning/).textContent).toContain('A practice run costs nothing.')
  })
})
