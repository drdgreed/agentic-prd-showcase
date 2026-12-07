import { describe, expect, it } from 'vitest'
import type { SessionEvent } from '../shared/bridge'
import { eventLabel, eventMark, runNote, timeline } from '../src/screens/results/record'

const ev = (kind: string, payload: Record<string, unknown> = {}): SessionEvent => ({ seq: 1, ts: '2026-09-30T12:00:00Z', kind, actor_role: 'operator', payload })

describe('session record labels', () => {
  it('says each event in plain English, never quoting what was said', () => {
    expect(eventLabel(ev('session_created', { door: 'interview' }))).toBe('Session started, one question at a time')
    expect(eventLabel(ev('answer_recorded', { qid: 'q10', flags: ['dont_know'] }))).toBe('Answer to question 10 recorded: “I don’t know”')
    expect(eventLabel(ev('decision_recorded', { outcome: 'approved with conditions' }))).toBe('Decision recorded by the Registrar: approved with conditions')
    expect(eventLabel(ev('run_started', { mode: 'rehearsal' }))).toBe('Full draft started as a practice run')
    // D41: a live draft's effort, and whether Claude Code's own setting decided it; a record from before D41 says none.
    expect(eventLabel(ev('run_started', { mode: 'rehearsal', effort: 'medium', effort_from: 'models' }))).toBe('Full draft started as a practice run')
    expect(eventLabel(ev('run_started', { mode: 'live', effort: 'medium', effort_from: 'models' }))).toBe('Full draft started, live, at medium effort')
    expect(eventLabel(ev('run_started', { mode: 'live', effort: 'xhigh', effort_from: 'claude_code' }))).toBe('Full draft started, live, at xhigh effort (Claude Code’s own setting)')
    expect(eventLabel(ev('run_started', { mode: 'live', effort: null, effort_from: 'unknown' }))).toBe('Full draft started, live, at an effort not known here (Claude Code’s own setting)')
    expect(eventLabel(ev('run_started', { mode: 'live' }))).toBe('Full draft started, live')
    expect(eventLabel(ev('run_started', { mode: 'live', effort: 'turbo', effort_from: 'models' }))).toBe('Full draft started, live, at an effort not known here (Claude Code’s own setting)')
    expect(eventLabel(ev('run_stopped', { by: 'operator' }))).toBe('Full draft stopped by you')
    expect(eventLabel(ev('run_stopped', { by: 'watchdog', attempt: 1, limit: 'idle' }))).toBe('Full draft stopped by PRD Builder: nothing new happened for too long')
    expect(eventLabel(ev('run_stopped', { by: 'watchdog', attempt: 1, limit: 'total' }))).toBe('Full draft stopped by PRD Builder: it ran for longer than a draft at its effort may')
    expect(eventLabel(ev('session_purged'))).toMatch(/tombstone/)
    expect(eventLabel(ev('run_outputs', { attempt: 1, run_id: 'r', files: 19, manifest_sha256: 'x' }))).toBe('Drafted files recorded: 19 files, with a fingerprint of each')
    expect(eventLabel(ev('door_changed', { from: 'interview', to: 'combined' }))).toBe('Way in changed from one question at a time to from a document and some questions, because a document was added')
    // A session from a document alone takes answers too (question 6 is always the requester's): its first one changes it.
    expect(eventLabel(ev('door_changed', { from: 'document', to: 'combined' }))).toMatch(/^Way in changed from .+ to from a document and some questions, because an answer was recorded$/)
    expect(eventLabel(ev('decision_stale', { because: 'answer' }))).toMatch(/^The decision no longer covers the brief/)
    expect(eventLabel(ev('stop_changed', { from: 'tell', to: 'brief' }))).toBe('Moved to Brief')
    expect(eventLabel(ev('sources_added', { count: 2 }))).toBe('2 documents added')
  })

  it('marks a run’s end as the Draft stop does: stopped by hand, the watchdog or an interruption is neutral; the Assembler’s stop failed (D46)', () => {
    const cases: [SessionEvent, string, 'stopped' | 'failed' | undefined][] = [
      [ev('run_stopped', { by: 'operator', attempt: 1 }), 'Full draft stopped by you', 'stopped'],
      [ev('run_stopped', { by: 'watchdog', attempt: 1, limit: 'idle' }), 'Full draft stopped by PRD Builder: nothing new happened for too long', 'stopped'],
      [ev('run_ended', { attempt: 1, status: 'interrupted', by: 'recovery' }), 'Full draft stopped: interrupted, because PRD Builder or the computer closed while it ran', 'stopped'],
      [ev('run_ended', { attempt: 1, status: 'stopped', by: 'orchestrator' }), 'Full draft failed: the Assembler stopped it before it finished', 'failed'],
      [ev('run_ended', { attempt: 1, status: 'complete', by: 'orchestrator' }), 'Full draft finished', undefined]
    ]
    for (const [e, label, mark] of cases) {
      expect(eventLabel(e)).toBe(label)
      expect(eventMark(e)).toBe(mark)
      // Icon and word: each marked line says its mark's word, so colour is never the only signal.
      if (mark) expect(label.toLowerCase()).toContain(mark)
      expect(timeline([e])[0]!.mark).toBe(mark)
    }
  })

  it('still reads an event kind it does not know', () => {
    expect(eventLabel(ev('reader_test_scored'))).toBe('Reader test scored')
  })
})

describe('session record timeline', () => {
  it('folds consecutive plain answers into one line and keeps flagged ones apart', () => {
    const a = (seq: number, qid: string, flags: string[] = []): SessionEvent => ({ ...ev('answer_recorded', { qid, flags }), seq })
    const lines = timeline([{ ...ev('session_created', { door: 'form' }), seq: 1 }, a(2, 'q1'), a(3, 'q2'), a(4, 'q3'), a(5, 'q4', ['dont_know']), a(6, 'q5'), a(7, 'q7')])
    expect(lines.map((l) => l.label)).toEqual([
      'Session started, all on one page',
      'Answers to questions 1 to 3 recorded',
      'Answer to question 4 recorded: “I don’t know”',
      'Answers to questions 5 and 7 recorded'
    ])
  })
})

describe('a run’s end says how long it ran and what it cost', () => {
  const at = (seq: number, ts: string, kind: string, payload: Record<string, unknown> = {}): SessionEvent => ({ seq, ts, kind, actor_role: 'operator', payload })
  const start = at(1, '2026-09-30T12:00:00Z', 'run_started', { attempt: 1 })

  it('says no time for an interrupted run: its end is written when PRD Builder next started, not when the run stopped', () => {
    const end = at(2, '2026-10-01T02:00:00Z', 'run_ended', { attempt: 1, status: 'interrupted', cost_usd: 2.5 })
    expect(runNote([start, end], end)).toBe('cost $2.50 at list price.')
    const bare = at(2, '2026-10-01T02:00:00Z', 'run_ended', { attempt: 1, status: 'interrupted' })
    expect(runNote([start, bare], bare)).toBeUndefined()
  })

  it('uses the end’s own cost and the time since the same attempt began', () => {
    const end = at(2, '2026-09-30T12:21:00Z', 'run_ended', { attempt: 1, status: 'stopped', cost_usd: 6.03 })
    expect(runNote([start, end], end)).toBe('Ran for 21 minutes, cost $6.03 at list price.')
    expect(timeline([start, end])[1]!.note).toBe('Ran for 21 minutes, cost $6.03 at list price.')
  })
  it('prefers the run’s own figures for the attempt they belong to, and says when the cost is not known', () => {
    const end = at(2, '2026-09-30T12:46:00Z', 'run_stopped', { by: 'watchdog', attempt: 1, limit: 'idle' })
    expect(runNote([start, end], end, { attempt: 1, status: 'STOPPED', elapsed_s: 2748, cost_usd: 6.03 })).toBe('Ran for 46 minutes, cost $6.03 at list price.')
    expect(runNote([start, end], end, { attempt: 1, status: 'STOPPED', elapsed_s: 125 * 60, cost_usd: 0, cost_known: false })).toBe('Ran for 2 hours 5 minutes, cost unavailable.')
    expect(runNote([start, end], end, { attempt: 2, status: 'STOPPED', elapsed_s: 5, cost_usd: 9 })).toBe('Ran for 46 minutes.')
  })
  it('says no charge for a practice run, under a minute for a short one, and nothing for other lines', () => {
    const end = at(2, '2026-09-30T12:00:14Z', 'run_stopped', { by: 'operator', attempt: 1 })
    expect(runNote([start, end], end, { attempt: 1, status: 'STOPPED', elapsed_s: 14, cost_usd: 0 })).toBe('Ran for under a minute, no charge.')
    expect(runNote([start, end], start)).toBeUndefined()
    expect(runNote([end], end)).toBeUndefined()
  })
})
