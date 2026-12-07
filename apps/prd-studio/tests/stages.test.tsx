// D46: a stage a person, PRD Studio's watchdog or an interruption stopped is drawn with the neutral Stopped mark (an
// ink icon and the word), never the Dark Red Failed mark, which is kept for a stage the Assembler stopped.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import type { RunProgress, StageRow } from '../shared/bridge'
import { AppContext, type AppState } from '../src/app/context'
import { Progress } from '../src/screens/results/DraftParts'
import { Stages } from '../src/screens/results/Stages'

afterEach(() => cleanup())

const row = (key: string, state: StageRow['state'], seconds?: number): StageRow => ({ key, label: `Stage ${key}`, state, ...(seconds ? { seconds } : {}) })
const item = (key: string) => screen.getAllByRole('listitem').find((li) => li.textContent?.includes(`Stage ${key}`))!

describe('the Draft stop’s stages', () => {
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
