import { describe, expect, it } from 'vitest'
import type { CheckRow, FileEntry } from '../shared/bridge'
import { checkState, draftLabel, exampleFile, exampleNote, formatsOf, groupByReader, groupByState, summarySentence } from '../src/screens/results/files'
import { checkSentence, draftTime, effortSentence, effortShort, expectedSentence, homeDraft, modeLine, takes } from '../src/screens/results/effort'
import { STOPS, stopsWith } from '../src/app/stops'
import { stopWords } from '../src/screens/Draft'
import type { RunProgress } from '../shared/bridge'

const file = (id: string, role: string, patch: Partial<FileEntry> = {}): FileEntry => ({ id, role, name: id, bytes: 1, sha256: 'x', personal: false, shareable: true, ...patch })

describe('files', () => {
  it('groups files by reader, in the order they are handed on, and keeps unknown roles', () => {
    const groups = groupByReader([file('hub', 'technical'), file('memo', 'line_owner'), file('brief', 'requester'), file('odd', 'auditor')])
    expect(groups.map((g) => g.label)).toEqual(['For the requester', 'For the line owner', 'For the technical team', 'Other files'])
    expect(groups.find((g) => g.role === 'risk')).toBeUndefined()
  })

  it('reads each check as pass, fail, advisory or not run (D18)', () => {
    const c = (patch: Partial<CheckRow>): CheckRow => ({ name: 'n', plain: 'p', blocking: true, pass: true, checked: 3, findings: 0, ...patch })
    expect(checkState(c({}))).toBe('pass')
    expect(checkState(c({ pass: false, findings: 2 }))).toBe('fail')
    expect(checkState(c({ pass: false, blocking: false, findings: 2 }))).toBe('advisory')
    expect(checkState(c({ pass: false, checked: 0 }))).toBe('not_run')
  })

  it('says the summary in one sentence, and a rehearsal cost nothing', () => {
    const s = { minutes: 21, cost_usd: 6.27, checks_passed: 9, checks_total: 9, repairs: 1, reader_answered: 10, reader_total: 15 }
    expect(summarySentence(s, false)).toBe('Drafted in 21 minutes, $6.27 at list price. 9 of 9 checks passed after 1 self-repair. A fresh reader answered 10 of 15 questions.')
    expect(summarySentence({ ...s, repairs: 0 }, true)).toMatch(/^Drafted in 21 minutes as a practice run, so no model ran and nothing was charged\. 9 of 9 checks passed with no self-repairs\./)
    // The sidecar's minutes have one decimal; a replay that took seconds is not "0 minutes".
    expect(summarySentence({ ...s, minutes: 0 }, true)).toMatch(/^Drafted in under a minute as a practice run/)
    expect(summarySentence({ ...s, minutes: 20.6 }, false)).toMatch(/^Drafted in 21 minutes, /)
  })

  it('says plainly that a rehearsal’s files are examples about another agent, not about the idea (D44)', () => {
    expect(exampleNote('Project Meridian', 'interview')).toBe('A practice run replays the PRD set of another agent, the Registrar, so these files describe it, not Project Meridian; only the intake record is made from this session’s answers.')
    expect(exampleNote('Project Meridian', 'form')).toMatch(/; only the intake record is made from this session’s answers\.$/)
    // On the document doors the intake record is a fixed rehearsal text too.
    expect(exampleNote('Project Meridian', 'combined')).toBe('A practice run replays the PRD set of another agent, the Registrar, so these files describe it, not Project Meridian.')
    expect(exampleFile(file('hub', 'technical'), 'Project Meridian', 'interview')).toBe('An example file from a practice run: it describes another agent, the Registrar, not Project Meridian.')
    expect(exampleFile({ ...file('packet', 'technical'), name: 'Intake record (W0 packet)' }, 'Project Meridian', 'interview')).toBe('From a practice run, made from this session’s answers.')
    expect(exampleFile({ ...file('packet', 'technical'), name: 'Intake record (W0 packet)' }, 'Project Meridian', 'combined')).toMatch(/^An example file from a practice run/)
  })
})

describe('what Save may offer', () => {
  it('offers exactly the formats the sidecar gives, and nothing when it gives none', () => {
    expect(formatsOf(file('memo', 'line_owner', { kind: 'md', formats: ['md', 'pdf', 'docx'] }))).toEqual(['md', 'pdf', 'docx'])
    expect(formatsOf(file('report', 'risk', { kind: 'json', formats: ['json'] }))).toEqual(['json'])
    expect(formatsOf(file('m', 'technical', { kind: 'dir', formats: ['zip'] }))).toEqual(['zip'])
    expect(formatsOf(file('c', 'technical', { kind: 'text' }))).toEqual([])
  })

  it('groups a stopped draft’s files by what happened to each, in route order, records last (D43)', () => {
    const groups = groupByState([file('s2', 'technical', { draft_state: 'cut_off' }), file('hub', 'technical', { draft_state: 'drafted' }),
      file('report', 'risk'), file('s1', 'technical', { draft_state: 'drafted' })])
    expect(groups.map((g) => [g.label, g.files.map((f) => f.id)])).toEqual([['Drafted, not checked', ['hub', 's1']], ['Cut off mid-stage', ['s2']],
      ['Records of the steps that ran', ['report']]])
    // "found problems" says how many self-repairs came before the last check (D43)
    const failed = [file('hub', 'technical', { draft_state: 'checks_failed' }), file('packet', 'technical', { draft_state: 'from_interview' })]
    expect(groupByState(failed, 0).map((g) => [g.label, g.means])).toEqual([
      ['From the interview, not checked', 'The requester’s own words, copied from the interview; the quality checks had not run on them.'],
      ['Drafted; the checks found problems', 'The quality checks ran on these and found problems; the draft stopped before a self-repair finished.']])
    expect(groupByState(failed, 1)[1]!.means).toBe('The quality checks ran on these and still found problems after one self-repair.')
    expect(groupByState(failed, 2)[1]!.means).toBe('The quality checks ran on these and still found problems after two self-repairs.')
    expect(draftLabel(file('x', 'technical', { draft_state: 'checks_failed' }))).toBe('Drafted; the checks found problems')
    expect(draftLabel(file('x', 'technical'))).toBeUndefined()
  })

  it('says the effort and what it takes from the sidecar’s table, never a number of its own (D41)', () => {
    const medium = { level: 'medium' as const, from: 'models' as const, expected: { minutes: 20, minutes_to: 22, cost: 'about $6–7', basis: 'measured twice on the interview door, 27 September and 3 October', estimated: false },
      check: { seconds: 15, cost: 'about 4 cents', basis: 'measured once on the interview door, 3 October', estimated: false } }
    expect(effortSentence(medium)).toBe('Effort: medium, pinned in the models file.')
    expect(effortSentence()).toBe('Effort: not known yet.')
    expect(expectedSentence(medium)).toBe('It takes about 20–22 minutes and costs about $6–7 at list price, measured twice on the interview door, 27\u00a0September and 3\u00a0October.')
    expect(takes(medium)).toBe('about 20–22 minutes and about $6–7 at list price')
    // The check for missing information, measured once on the interview door, 3 October (D58), and where it is not measured.
    expect(checkSentence(medium)).toBe('The check for missing information takes about 15 seconds and about 4 cents at list price, measured once on the interview door, 3\u00a0October.')
    expect(checkSentence({ level: 'high', from: 'models' })).toBe('The check for missing information’s time and cost are not measured yet at this effort.')
    // Not pinned: what it means and what to do (D41)
    expect(effortSentence({ level: 'xhigh', from: 'claude_code' })).toBe('Effort: xhigh — not pinned; this computer’s Claude Code setting. To pin it, choose a models file with an effort line in Set up → Models file.')
    expect(effortSentence({ from: 'unknown' })).toBe('Effort: not known — not pinned; this computer’s Claude Code setting, which PRD Builder could not read. To pin it, choose a models file with an effort line in Set up → Models file.')
    expect(effortSentence({ level: 'xhigh', from: 'claude_code', ignored: 'medium' })).toBe('Effort: xhigh — not pinned: this copy of the Assembler cannot pass on the models file’s effort (medium), so Claude Code uses this computer’s own setting. Update the Assembler to pin it.')
    expect(takes({ level: 'xhigh', from: 'claude_code', expected: { minutes: 70, cost: 'about $19', basis: 'b', estimated: true } })).toBe('about 70 minutes and about $19 at list price (estimated)')
    expect(expectedSentence({ level: 'high', from: 'models' })).toBe('The time and cost at high effort are not yet measured; expect more than at medium effort.')  // B78
    expect(expectedSentence({ level: 'low', from: 'models' })).toBe('The time and cost at low effort are not measured yet.')
    expect(expectedSentence({ from: 'unknown' })).toBe('The time and cost at Claude Code’s own setting are not measured yet.')
    expect(effortShort(medium)).toEqual({ level: 'medium', note: '' })
    expect(effortShort({ level: 'xhigh', from: 'claude_code' }).note).toBe(' — not pinned; this computer’s Claude Code setting. To pin it, choose a models file with an effort line in Set up → Models file.')
    expect(effortShort({ level: 'xhigh', from: 'claude_code' }, true).note).toBe(' — not pinned (this computer’s Claude Code setting); pin it in Set up → Models file')
    expect(effortShort({ from: 'unknown' }).level).toBe('not known')
  })

  it('puts the full draft’s time on the route and the Decision stop from the effort, never a number of its own (D41)', () => {
    const xhigh = { level: 'xhigh' as const, from: 'claude_code' as const, expected: { minutes: 70, cost: 'about $19', basis: 'b', estimated: true } }
    expect(draftTime(true, xhigh)).toEqual({ short: 'Under a minute', phrase: 'under a minute, as a practice run' })  // B2
    expect(draftTime(false, xhigh)).toEqual({ short: 'About 70 minutes (estimated)', phrase: 'about 70 minutes (estimated)' })
    expect(draftTime(false, { level: 'high', from: 'models' })).toEqual({ short: 'Not measured yet', phrase: 'a time not measured yet at high effort' })
    expect(draftTime(false)).toEqual({ short: 'Not known yet', phrase: 'a time not known yet' })  // preflight failed, or not back yet
    const stops = stopsWith(draftTime(false, xhigh))
    expect(stops.find((s) => s.key === 'draft')!.time).toBe('About 70 minutes (estimated)')
    expect(stops.find((s) => s.key === 'decision')!.after).toBe('If approved, the full draft takes about 70 minutes (estimated). If returned, you’ll see the reason and can revise.')
    expect(JSON.stringify(stopsWith(draftTime(false)))).not.toMatch(/…/)
    expect(JSON.stringify(STOPS)).not.toMatch(/20 minutes/)
    // The Brief: under a minute in a rehearsal, and live where the check is measured (D58); else not measured yet.
    const brief = (rehearsal: boolean, measured: boolean) => stopsWith(draftTime(rehearsal), rehearsal, measured).find((s) => s.key === 'brief')!.time
    expect([brief(true, false), brief(false, true), brief(false, false)]).toEqual(['Under a minute', 'Under a minute', 'Not measured yet'])
  })

  it('says under Start’s button which mode the session will be, and what its draft takes (D44)', () => {
    const medium = { level: 'medium' as const, from: 'models' as const, expected: { minutes: 20, minutes_to: 22, cost: 'about $6–7', basis: 'b', estimated: false }, check: { seconds: 15, cost: 'about 4 cents', basis: 'b', estimated: false } }
    expect(modeLine('rehearsal', medium)).toEqual({ mode: 'Practice run', rest: 'the full draft is a replay, so nothing is charged, and it takes under a minute.' })
    // A live session also calls a model before the decision, to check for missing information: measured at medium (D58),
    // not measured yet at other efforts (D50).
    const check = ' Before the decision, an AI model also checks for missing information; its time and cost are not measured yet.'
    expect(modeLine('live', medium)).toEqual({ mode: 'Live', rest: 'the full draft takes about 20–22 minutes and costs about $6–7 at list price, at medium effort. Before the decision, an AI model also checks for missing information: about 15 seconds and about 4 cents at list price.' })
    expect(modeLine('live', { level: 'xhigh', from: 'claude_code', expected: { minutes: 70, cost: 'about $19', basis: 'b', estimated: true } }).rest)
      .toBe('the full draft takes about 70 minutes and costs about $19 at list price (estimated), at xhigh effort.' + check)
    expect(modeLine('live', { level: 'high', from: 'models' }).rest).toBe('the time and cost at high effort are not yet measured; expect more than at medium effort.' + check)  // B78
    expect(modeLine('live', { from: 'unknown' }).rest).toBe('the time and cost at Claude Code’s own setting are not measured yet.' + check)
  })

  it('the home screen’s full draft follows the effort of the models file in use, never a number of its own (D44)', () => {
    const medium = { level: 'medium' as const, from: 'models' as const, expected: { minutes: 20, minutes_to: 22, cost: 'about $6–7', basis: 'b', estimated: false } }
    expect(homeDraft(medium)).toEqual({ time: '20–22 min', means: 'for a live full draft at medium effort, once a named person approves; under a minute as a practice run' })
    expect(homeDraft({ level: 'xhigh', from: 'claude_code', expected: { minutes: 70, cost: 'about $19', basis: 'b', estimated: true } }).time).toBe('70 min (estimated)')
    expect(homeDraft({ level: 'high', from: 'models' })).toEqual({ time: 'Not measured yet', means: 'for a live full draft at high effort, once a named person approves; under a minute as a practice run' })
    expect(homeDraft({ from: 'unknown' }).means).toMatch(/^for a live full draft at Claude Code’s own setting,/)
    expect(homeDraft().time).toBe('…')  // preflight not back yet
  })

  it('the stop confirmation says what stopping now keeps, by what is working (D43)', () => {
    const run = (key: string, note?: string): RunProgress => ({ run_id: 'r', attempt: 1, mode: 'live', status: 'RUNNING', elapsed_s: 1, cost_usd: 0, tokens: 0, ceiling: 1,
      rows: [{ key, label: key, state: 'running', ...(note ? { note } : {}) }] })
    expect(stopWords(run('W3'))).toMatch(/What the working stage has written so far is kept, marked as cut off mid-stage\.$/)
    expect(stopWords(run('GATES'))).toBe('Stop the draft? The quality checks are running: the files are kept as the stages wrote them, not checked.')
    expect(stopWords(run('GATES', 'Found problems — repairing (1 of 2)'))).toMatch(/^Stop the draft\? A self-repair is working: the files it has changed so far are kept, marked as cut off mid-stage/)
    expect(stopWords(run('READER'))).toMatch(/reader test is running/)
    expect(stopWords(run('VIEWS'))).toMatch(/one-page summaries are being made/)
  })
})
