// The information threshold and the check for missing information (change sufficiency-threshold): the adapter reshapes
// the real sidecar's replies (tests/fixtures/sidecar/replies.json) exactly, and the browser mock answers as the sidecar
// did — the same statuses and words, the same follow-up questions, the same gate — and refuses what it refuses.
import { describe, expect, it, vi } from 'vitest'
import { adapt, sufficiencyOf, type Ctx } from '../electron/main/adapt'
import { createMockBridge } from '../src/bridge/mock'
import { answerStatus } from '../src/bridge/mockSufficiency'
import { FAST, ended } from './checked'
import { eventLabel } from '../src/screens/results/record'
import replies from './fixtures/sidecar/replies.json'

type Entry = { label: string; method: string; params: Record<string, any>; result?: any; error?: { code: string; message: string } }
const calls = (replies as { calls: Entry[] }).calls
const entry = (label: string) => {
  const e = calls.filter((c) => c.label === label).pop()
  if (!e) throw new Error('no recorded reply: ' + label)
  return e
}
const COMPLETE: Record<string, string> = Object.fromEntries(calls.filter((c) => /^answer q\d+$/.test(c.label)).map((c) => [c.params['qid'], c.params['text']]))

describe('sufficiencyOf: the sidecar’s state as the screens read it', () => {
  it('the ten questions in order, core and blocking marked from the Assembler’s own lists; the gate and its fix', () => {
    const below = sufficiencyOf(entry('sufficiency state document below').result)
    expect(below.threshold.met).toBe(false)
    expect(below.threshold.blocking).toEqual(['q4', 'q6', 'q7', 'q8'])
    expect(below.threshold.questions.map((q) => q.qid)).toEqual(['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10'])
    expect(below.threshold.questions.filter((q) => q.core).map((q) => q.qid)).toEqual(['q1', 'q2', 'q4', 'q6', 'q7'])
    expect(below.threshold.questions.find((q) => q.qid === 'q6')).toEqual({ qid: 'q6', status: 'missing', sections: [], core: true, blocks: true,
      why: 'Not answered. This question is always put to the requester; a document cannot answer it.' })
    expect(below.threshold.questions.find((q) => q.qid === 'q2')).toMatchObject({ status: 'from_document', source: 'document', sections: ['H2', 'H5'] })
    expect(below.threshold.document).toEqual({ door: true, sources: true, read: true })
    expect(below.gate).toEqual({ ok: false, code: 'threshold_not_met', fix: 'q4', message: entry('sufficiency state document below').result.gate.message })
    expect(below.gate.message).toMatch(/^Questions 4, 6, 7 and 8 need answers before drafting starts, so the decision waits; start with question 4\./)
    // The rules' words count documents and name sections by the Standard's names, never a file name (rules version 2).
    expect(below.threshold.questions.find((q) => q.qid === 'q10')!.why).toBe('The request comes with 1 document, which answers it: something is written already.')
    expect(JSON.stringify(below.threshold)).not.toMatch(/synthetic-trap-source|complete\.pptx/)
    // At Tell us the same block is said as the move to the Brief refuses it.
    expect(below.threshold.block).toEqual({ code: 'threshold_not_met', message: entry('document to brief below').error!.message })
    const none = sufficiencyOf(entry('sufficiency state document none').result)
    expect([none.gate.code, none.threshold.document]).toEqual(['document_missing', { door: true, sources: false, read: false }])
  })

  it('the check: its follow-ups, how each is settled, what it took and what an answer’s checks said', () => {
    const before = sufficiencyOf(entry('sufficiency state interview').result)
    expect([before.threshold.met, before.review.state, before.gate.code, before.review.mode]).toEqual([true, 'none', 'review_needed', 'rehearsal'])
    // The check runs in the background: the reply to it says so at once; its state once it ended has the follow-ups.
    const running = sufficiencyOf(entry('sufficiency review interview').result)
    expect(running.review).toMatchObject({ state: 'running', running: { review: 1 } })
    expect(running.gate.code).toBe('review_running')
    const ran = sufficiencyOf(entry('sufficiency review interview ended').result)
    expect(ran.review).toMatchObject({ state: 'current', review: 1, model_id: 'rehearsal-replay', rubric_version: 1, cost_usd: 0, failures: 0, can_dismiss: false,
      on_material: 1, cap: 3 })
    expect([ran.kept, ran.checks_cost_usd, ran.review.flagged]).toEqual([[], 0, undefined])
    // The trap document has a line worded like an instruction: said with the result, in plain words.
    expect(sufficiencyOf(entry('document review ended').result).review.flagged).toMatch(/^Some of the answers or the document are worded like an instruction/)
    expect(ran.followups.map((f) => [f.id, f.qid, f.status, f.current])).toEqual([['F1', 'q4', 'open', true], ['F2', 'q7', 'open', true], ['F3', 'q9', 'open', true]])
    expect(ran.gate).toEqual({ ok: false, code: 'followups_unsettled', message: 'Follow-up questions F1, F2 and F3 still need the requester’s answer, or your reason for dismissing them.' })
    const answered = sufficiencyOf(entry('sufficiency answer F1').result)
    expect(answered.notes).toEqual({ instruction: false, people: false })
    expect(answered.followups[0]).toMatchObject({ status: 'answered', answer: entry('sufficiency answer F1').params['text'] })
    const settled = sufficiencyOf(entry('sufficiency state interview settled').result)
    expect(settled.followups.map((f) => [f.status, f.answer ?? f.reason])).toEqual([['answered', entry('sufficiency answer F1').params['text']],
      ['answered', "I don't know"], ['dismissed', 'No figure exists yet; the Eval Owner will set one.']])
    expect(settled.gate).toEqual({ ok: true })
  })

  it('a failed check: tried again, then gone past with a reason', () => {
    const twice = sufficiencyOf(entry('reviewfail review 2 ended').result)
    expect(twice.review).toMatchObject({ state: 'failed', failures: 2, can_dismiss: true, error: 'The rehearsal’s stand-in did not answer the check. Try it again.' })
    expect(twice.gate.message).toMatch(/ Try it again\. You may also go on without it by recording why\.$/)
    expect(entry('reviewfail dismiss too soon').error!.code).toBe('review_not_failed')
    const gone = sufficiencyOf(entry('reviewfail dismiss').result)
    expect(gone.review).toMatchObject({ state: 'dismissed', reason: 'The model is down today; the AI Product Owner agreed to go on.' })
    expect(gone.gate).toEqual({ ok: true })
  })

  it('the five methods ask the sidecar with its own parameter names', async () => {
    const asked: [string, unknown][] = []
    const ctx: Ctx = { call: async (m, p) => { asked.push([m, p]); return entry('sufficiency state interview').result } }
    await adapt(ctx, 'sufficiency.state', { id: 'x' })
    await adapt(ctx, 'sufficiency.review', { id: 'x' })
    await adapt(ctx, 'sufficiency.answerFollowup', { id: 'x', followup_id: 'F1', text: null })
    await adapt(ctx, 'sufficiency.dismissFollowup', { id: 'x', followup_id: 'F2', reason: 'r' })
    await adapt(ctx, 'sufficiency.dismissReview', { id: 'x', reason: 'r' })
    expect(asked).toEqual([['sufficiency.state', { session_id: 'x' }], ['sufficiency.review', { session_id: 'x' }],
      ['sufficiency.answerFollowup', { session_id: 'x', followup_id: 'F1', text: null }], ['sufficiency.dismissFollowup', { session_id: 'x', followup_id: 'F2', reason: 'r' }],
      ['sufficiency.dismissReview', { session_id: 'x', reason: 'r' }]])
  })
})

describe('the mock’s threshold and check are the sidecar’s', () => {
  it('the same answers give the same statuses and words, the same follow-ups, and the same gate', async () => {
    const b = createMockBridge(FAST)
    const s = await b.invoke('sessions.create', { product: 'Vendor Invoice Triage', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
    for (const [qid, text] of Object.entries(COMPLETE)) await b.invoke('sessions.saveAnswer', { id: s.id, qid, text, mode: "guided" as const })
    await b.invoke('sessions.advance', { id: s.id, to: 'brief' })
    const mine = await b.invoke('sufficiency.state', { id: s.id })
    expect(mine).toEqual(sufficiencyOf(entry('sufficiency state interview').result))
    await expect(b.invoke('sessions.advance', { id: s.id, to: 'decision' })).rejects.toEqual(entry('advance to decision unchecked').error)
    expect((await b.invoke('sufficiency.review', { id: s.id })).review.state).toBe('running')
    const ran = await ended(b, s.id)
    const theirs = sufficiencyOf(entry('sufficiency review interview ended').result)
    expect(ran.followups).toEqual(theirs.followups)  // the stub's canned questions, as the Assembler's review keeps them
    expect([ran.review.state, ran.gate]).toEqual([theirs.review.state, theirs.gate])
    await expect(b.invoke('sufficiency.dismissFollowup', { id: s.id, followup_id: 'F3', reason: '' })).rejects.toEqual(entry('sufficiency dismiss F3 no reason').error)
  })

  it('a check gone past with a reason: the brief says it was not run, the intake record why, as the Assembler writes them', async () => {
    const line = '**The check for missing information.** It was not run: it did not finish, and the operator went on without it.'
    const why = 'The check for missing information was not run: dismissed by the operator — The model is down today; the AI Product Owner agreed to go on. [SRC operator dismissal]'
    const theirs = entry('reviewfail preview').result
    expect([theirs.brief.markdown.includes(line), theirs.brief.markdown.includes('The model is down'), theirs.packet.markdown.includes(why)]).toEqual([true, false, true])
    window.history.replaceState(null, '', '/?seed=brief&reviewfail')
    vi.stubEnv('MODE', 'web')
    try {
      const b = createMockBridge(FAST)
      const [s] = await b.invoke('sessions.list')
      await b.invoke('sufficiency.dismissReview', { id: s!.id, reason: 'The model is down today; the AI Product Owner agreed to go on.' })
      const mine = await b.invoke('sessions.preview', { id: s!.id })
      expect([mine.brief_md?.includes(line), mine.brief_md?.includes('The model is down'), mine.packet_md?.includes(why)]).toEqual([true, false, true])
    } finally {
      vi.unstubAllEnvs()
      window.history.replaceState(null, '', '/')
    }
  })

  it('“I don’t know”, a placeholder and too few words read as the Assembler reads them', () => {
    // Rules version 2: "N/A" and "TBD" are "I don't know"; a placeholder is said to be one, never quoted.
    expect(answerStatus('q7', 'N/A')).toEqual(['dont_know', 'The requester answered "I don\'t know". This is a core question, so it needs an answer before drafting starts: where it runs and whose data it uses decide which laws and client terms apply.'])
    expect(answerStatus('q9', 'TBD')[0]).toBe('dont_know')
    expect(answerStatus('q9', 'To be confirmed later.')).toEqual(['dont_know', 'The answer is a placeholder, read as "I don\'t know". That is allowed for this question; the draft marks it open.'])
    expect(answerStatus('q9', 'I don\u2019t know yet')[0]).toBe('dont_know')  // a smart quote reads as a plain one
    expect(answerStatus('q6', 'Maybe')).toEqual(['dont_know', 'The answer does not say yes or no, so it reads as "I don\'t know". This is a core question, so it needs an answer before drafting starts: it decides whether Legal and the Data Protection Officer must review the request first.'])
    expect(answerStatus('q1', 'Answer 1')).toEqual(['thin', 'The answer has 1 word; this question needs at least 2.'])  // a word has a letter in it
    expect(answerStatus('q9', 'Not sure')).toEqual(['dont_know', 'The requester answered "I don\'t know". That is allowed for this question; the draft marks it open.'])
    expect(answerStatus('q2', 'Clerks')).toEqual(['thin', 'The answer has 1 word; this question needs at least 2.'])
    expect(answerStatus('q6', 'No.')).toEqual(['answered', 'The requester answered it.'])  // a closed question: one word
    expect(answerStatus('q1', '  ')).toEqual(['missing', 'Not answered.'])
    // The rules' words, as the sidecar gave them in a refusal it recorded.
    const core = entry('rules a core dont know').error!.message
    expect(core).toContain(answerStatus('q4', "I don't know")[1])
  })
})

describe('the session record says the check in plain words, never what was asked or said', () => {
  it('labels each event of the check', () => {
    const ev = (kind: string, payload: Record<string, unknown>) => ({ seq: 1, ts: 't', kind, actor_role: 'operator', payload })
    expect(eventLabel(ev('review_run', { followups: 3, mode: 'rehearsal' }))).toBe('Checked for missing information, as a practice run: 3 follow-up questions')
    expect(eventLabel(ev('review_run', { followups: 0, mode: 'live' }))).toBe('Checked for missing information: no follow-up questions')
    expect(eventLabel(ev('review_failed', { error_kind: 'call_failed' }))).toBe('The check for missing information did not finish')
    expect(eventLabel(ev('review_dismissed', { chars: 40 }))).toBe('Gone on without the check for missing information, with a reason, after it failed twice')
    expect(eventLabel(ev('followup_answered', { id: 'F2', qid: 'q7', dont_know: true }))).toBe('Follow-up F2 on question 7 answered: “I don’t know”')
    expect(eventLabel(ev('followup_dismissed', { id: 'F3', qid: 'q9' }))).toBe('Follow-up F3 on question 9 dismissed, with a reason')
    expect(eventLabel(ev('decision_stale', { cause: 'followup' }))).toBe('The decision no longer covers the brief: a follow-up question’s answer changed after it')
  })
})
