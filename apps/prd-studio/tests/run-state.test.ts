import { describe, expect, it } from 'vitest'
import type { RunProgress } from '../shared/bridge'
import { initialRun, reduceRun, type RunView } from '../src/screens/results/runState'
import { clock } from '../src/screens/results/format'

const run = (patch: Partial<RunProgress> = {}): RunProgress => ({
  run_id: 'r1', attempt: 1, mode: 'rehearsal', status: 'ASSEMBLE', elapsed_s: 0, cost_usd: 0, tokens: 0, ceiling: 1, rows: [], ...patch
})

describe('run progress', () => {
  it('starts, follows its own run, and ignores another run’s events', () => {
    let s: RunView = reduceRun(initialRun, { type: 'starting' })
    s = reduceRun(s, { type: 'started', run: run() })
    expect(s.phase).toBe('running')
    s = reduceRun(s, { type: 'progress', run: run({ elapsed_s: 5 }) })
    expect(s.run?.elapsed_s).toBe(5)
    s = reduceRun(s, { type: 'progress', run: run({ run_id: 'other', elapsed_s: 9 }) })
    expect(s.run?.run_id).toBe('r1')
    expect(s.run?.elapsed_s).toBe(5)
  })

  it('drops out-of-order progress and anything after the end', () => {
    let s = reduceRun(initialRun, { type: 'started', run: run({ elapsed_s: 10 }) })
    s = reduceRun(s, { type: 'progress', run: run({ elapsed_s: 8 }) })
    expect(s.run?.elapsed_s).toBe(10)
    s = reduceRun(s, { type: 'ended', run: run({ elapsed_s: 12, status: 'PUSHED' }) })
    expect(s.phase).toBe('finished')
    s = reduceRun(s, { type: 'progress', run: run({ elapsed_s: 13 }) })
    expect(s.phase).toBe('finished')
  })

  it('reads a stopped run, and an ended run that never finished, as stopped', () => {
    const stopped = reduceRun(initialRun, { type: 'status', run: run({ status: 'STOPPED', stop_reason: { raw: 'x', plain: 'You stopped the draft.' } }) })
    expect(stopped.phase).toBe('stopped')
    const cut = reduceRun(reduceRun(initialRun, { type: 'started', run: run() }), { type: 'ended', run: run({ status: 'GATES' }) })
    expect(cut.phase).toBe('stopped')
  })

  it('follows a run that starts without a run id by its attempt, until the id arrives', () => {
    let s = reduceRun(reduceRun(initialRun, { type: 'starting' }), { type: 'started', run: run({ run_id: '', attempt: 2, status: 'RUNNING' }) })
    s = reduceRun(s, { type: 'progress', run: run({ run_id: '', attempt: 1, status: 'RUNNING', elapsed_s: 3 }) })
    expect(s.run?.elapsed_s).toBe(0) // an earlier attempt
    s = reduceRun(s, { type: 'progress', run: run({ run_id: 'run-7', attempt: 2, status: 'RUNNING', elapsed_s: 3 }) })
    expect(s.run).toMatchObject({ run_id: 'run-7', elapsed_s: 3 })
    expect(reduceRun(s, { type: 'progress', run: run({ run_id: 'run-8', attempt: 2, status: 'RUNNING', elapsed_s: 9 }) }).run?.run_id).toBe('run-7')
    expect(reduceRun(s, { type: 'ended', run: run({ run_id: 'run-7', attempt: 2, status: 'COMPLETE', elapsed_s: 20 }) }).phase).toBe('finished')
  })

  it('reads an interrupted run as interrupted, and nothing after it reopens it', () => {
    const cut = run({ status: 'INTERRUPTED', elapsed_s: 30 })
    const s = reduceRun(initialRun, { type: 'status', run: cut })
    expect(s.phase).toBe('interrupted')
    expect(reduceRun(s, { type: 'progress', run: run({ status: 'RUNNING', elapsed_s: 40 }) }).phase).toBe('interrupted')
    expect(reduceRun(reduceRun(initialRun, { type: 'started', run: run({ status: 'RUNNING' }) }), { type: 'ended', run: cut }).phase).toBe('interrupted')
    expect(reduceRun(s, { type: 'again' })).toEqual(initialRun)
  })

  it('keeps the screen where it was when starting fails, with the message', () => {
    const s = reduceRun(reduceRun(initialRun, { type: 'starting' }), { type: 'failed', message: 'No models file is set.' })
    expect(s).toEqual({ phase: 'confirm', error: 'No models file is set.' })
  })

  it('writes elapsed time as a clock', () => {
    expect(clock(4)).toBe('0:04')
    expect(clock(760)).toBe('12:40')
    expect(clock(3725)).toBe('1:02:05')
  })
})
