// For the tests that walk a session to the Decision stop on the browser mock: the gate before a decision (change
// sufficiency-threshold) needs the check for missing information on the session as it is now, its follow-ups settled.
// The check runs in the background, as the sidecar's does: its state is `running` until it ends, so these poll it.
import { vi } from 'vitest'
import type { PrdBuilderBridge, Sufficiency } from '../shared/bridge'

/** The mock answering at once (no reply latency, a check that ends at once): the walks of many steps then take no time
 *  a slow computer could run out of. */
export const FAST = { latencyMs: 0, checkMs: 0 } as const

/** An answer the Assembler's rules count (rules version 2: a word has a letter in it, so "Answer 1" is one word; a
 *  closed question needs a yes or no, or how). */
export function answerFor(i: number): string {
  return i === 6 ? 'No, it decides nothing about people.' : i === 8 ? 'In the background, overnight.' : i === 10 ? 'No, nothing is written.'
    : `Answer to question ${i}, in words.`
}

/** Wait for a running check to end (the mock's takes a few hundred milliseconds; under fake timers, time is moved on). */
export async function ended(b: PrdBuilderBridge, id: string, s?: Sufficiency): Promise<Sufficiency> {
  // Under fake timers the mock's own reply (a timer too) is moved on as well.
  const ask = async () => {
    const p = b.invoke('sufficiency.state', { id })
    if (vi.isFakeTimers()) await vi.advanceTimersByTimeAsync(200)
    return p
  }
  let st = s ?? await ask()
  for (let i = 0; st.review.state === 'running'; i++) {
    if (i > 400) throw new Error('the check did not end')
    if (!vi.isFakeTimers()) await new Promise((r) => setTimeout(r, 25))
    st = await ask()
  }
  return st
}

/** Check for missing information and wait for it to end. */
export async function review(b: PrdBuilderBridge, id: string): Promise<Sufficiency> {
  return ended(b, id, await b.invoke('sufficiency.review', { id }))
}

/** Check for missing information and answer each follow-up "I don't know"; where the check cannot run (a live session
 *  on a computer without claude), it fails twice and the operator goes on with a reason. */
export async function checked(b: PrdBuilderBridge, id: string): Promise<Sufficiency> {
  let s = await review(b, id)
  if (s.review.state === 'failed' && !s.review.can_dismiss) s = await review(b, id)
  if (s.review.state === 'failed' && s.review.can_dismiss)
    s = await b.invoke('sufficiency.dismissReview', { id, reason: 'Claude Code is not set up on this computer yet.' })
  for (const f of s.followups.filter((x) => x.current && x.status === 'open')) s = await b.invoke('sufficiency.answerFollowup', { id, followup_id: f.id, text: null })
  return s
}

/** The check again only if the gate asks for it (an answer changed since, or it never ran). */
export async function checkedIfNeeded(b: PrdBuilderBridge, id: string): Promise<void> {
  const g = (await b.invoke('sufficiency.state', { id })).gate
  if (!g.ok && ['review_needed', 'review_stale', 'review_failed', 'followups_unsettled'].includes(g.code ?? '')) await checked(b, id)
}

/** Tell us → Brief, the check, Brief → Decision. */
export async function toDecision(b: PrdBuilderBridge, id: string): Promise<void> {
  await b.invoke('sessions.advance', { id, to: 'brief' })
  await checked(b, id)
  await b.invoke('sessions.advance', { id, to: 'decision' })
}
