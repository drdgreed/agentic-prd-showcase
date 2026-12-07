// "Record the decision" held (D57). David, at the foot of the Brief with a follow-up typed but not saved: "it should
// scroll up to the first missing question." The button stays focusable and grey while the gate is closed (design record
// §2); pressing it now goes to what holds it — the first follow-up still open, the information threshold, or the check
// for missing information — scrolling smoothly (at once with reduced motion), giving focus to the thing to fix, and
// saying there, in one line, what to do. The gate itself is unchanged: the sidecar still refuses the decision.
import type { Sufficiency } from '../../../shared/bridge'
import { curly, qnum } from './words'

export type Blocker =
  | { kind: 'followup'; id: string }   // the first follow-up of the current check still open
  | { kind: 'threshold'; line: string } // below the information threshold, or the document not added or read
  | { kind: 'check'; line: string }     // the check to run, running, out of date or failed
  | { kind: 'held' }                    // nothing to point at (the state still loading): the line under the button

/** A press of the held button: what it points to, and a count so a second press points again. */
export interface Nudge { to: Blocker; at: number }

const THRESHOLD = new Set(['threshold_not_met', 'document_missing', 'document_not_read'])

export const FOLLOWUP_FIRST = 'Answer or dismiss this follow-up first.'
export const ANSWER_UNSAVED = 'Your answer isn’t saved yet: click Save the answer.'
export const REASON_UNSAVED = 'Your reason isn’t recorded yet: click Dismiss with this reason.'
export const CHECK_RUNNING = 'The check for missing information is still running. The decision opens once it has finished and its follow-up questions are settled.'
export const CHECK_FIRST = 'Check for missing information first: the decision waits for it.'

/** What holds the decision, from the sidecar's gate (threshold, then the check, then its follow-ups). */
export function blockerOf(suf: Sufficiency | undefined): Blocker {
  const g = suf?.gate
  if (!suf || !g || g.ok) return { kind: 'held' }
  const code = g.code ?? ''
  if (code === 'followups_unsettled') {
    const open = suf.followups.find((f) => f.current && f.status === 'open')
    if (open) return { kind: 'followup', id: open.id }
  }
  if (THRESHOLD.has(code)) {
    const fix = g.fix ?? suf.threshold.blocking[0]
    return { kind: 'threshold', line: code === 'threshold_not_met' && fix ? `Answer question ${qnum(fix)} first: the decision waits for it.` : curly(g.message) }
  }
  if (code === 'review_running') return { kind: 'check', line: CHECK_RUNNING }
  if (code === 'review_needed' || code === 'review_stale') return { kind: 'check', line: CHECK_FIRST }
  if (code.startsWith('review_')) return { kind: 'check', line: curly(g.message) }
  return { kind: 'held' }
}

/** Whether two presses point at the same thing: a line said for a hold that has since gone is never left on screen. */
export function sameBlocker(a: Blocker, b: Blocker): boolean {
  if (a.kind !== b.kind) return false
  if (a.kind === 'followup' && b.kind === 'followup') return a.id === b.id
  if ((a.kind === 'threshold' || a.kind === 'check') && (b.kind === 'threshold' || b.kind === 'check')) return a.line === b.line
  return true
}

/** The line at a follow-up the decision waits for, and what is typed there but not yet saved. */
export function followupLines(mode: 'answer' | 'dismiss', typed: boolean): string[] {
  return [FOLLOWUP_FIRST, ...(typed ? [mode === 'answer' ? ANSWER_UNSAVED : REASON_UNSAVED] : [])]
}

export function reducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
}

/** Bring `el` to the middle of the window — smoothly, or at once with reduced motion — and give focus to `focus`
 *  without a second jump. */
export function pointTo(el: Element | null | undefined, focus?: HTMLElement | null): void {
  el?.scrollIntoView?.({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' })
  focus?.focus({ preventScroll: true })
}
