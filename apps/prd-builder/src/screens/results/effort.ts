// The words for a live draft's effort and what it takes (D41). The levels and the expected time and cost come from the
// sidecar (service/effort.py, the one table), through preflight live.models.effort and the run's own effort; nothing
// here holds a number. An effort the models file does not pin says so, and what to do about it; figures no measured
// run is behind say "estimated" wherever they appear.
import type { Door, Effort, RunMode } from '../../../shared/bridge'
import type { DraftTime } from '../../app/stops'

const PIN = 'To pin it, choose a models file with an effort line in Set up → Models file.'  // B7

/** Why the effort is not pinned, after "Effort: <level> — ". */
function notPinned(e: Effort): string {
  if (e.ignored) return `not pinned: this copy of the Assembler cannot pass on the models file’s effort (${e.ignored}), so Claude Code uses this computer’s own setting${e.level ? '' : ', which PRD Builder could not read'}. Update the Assembler to pin it.`
  return `not pinned; this computer’s Claude Code setting${e.level ? '' : ', which PRD Builder could not read'}. ${PIN}`
}

/** For the live confirmation and Settings: "Effort: medium, pinned in the models file." · "Effort: xhigh — not pinned;
 *  this computer’s Claude Code setting. To pin it, …" · "Effort: not known yet." while it cannot be read. */
export function effortSentence(e?: Effort): string {
  if (!e) return 'Effort: not known yet.'
  if (e.from === 'models' && e.level) return `Effort: ${e.level}, pinned in the models file.`
  return `Effort: ${e.level ?? 'not known'} — ${notPinned(e)}`
}

/** The Draft screen's side column and the phone strip: the level, bold, then (when not pinned) what that means and what
 *  to do; `short` for the phone strip. */
export function effortShort(e: Effort, short = false): { level: string; note: string } {
  const level = e.level ?? 'not known'
  if (e.from === 'models' && e.level) return { level, note: '' }
  if (short) return { level, note: ` — not pinned (${e.ignored ? 'this Assembler cannot pass it on' : 'this computer’s Claude Code setting'}); pin it in Set up → Models file` }  // B7
  return { level, note: ` — ${notPinned(e)}` }
}

/** "20" or, for a range, "20–22" (D58). */
export const minutesOf = (x: NonNullable<Effort['expected']>): string => (x.minutes_to ? `${x.minutes}–${x.minutes_to}` : String(x.minutes))

/** The check for missing information, live (D58): "about 15 seconds and about 4 cents at list price", or undefined
 *  while it is not measured at that effort. */
export function checkTakes(e?: Effort): string | undefined {
  return e?.check ? `about ${e.check.seconds} seconds and ${e.check.cost} at list price${e.check.estimated ? ' (estimated)' : ''}` : undefined
}

/** Settings and the Brief: what a live check takes, with what it rests on, or that it is not measured yet. */
export function checkSentence(e?: Effort): string {
  return e?.check
    ? `The check for missing information takes ${checkTakes(e)}, ${oneLine(e.check.basis)}.`
    : 'The check for missing information’s time and cost are not measured yet at this effort.'
}

/** " (estimated)" after figures no measured run is behind. */
export const estimated = (e?: Effort): string => (e?.expected?.estimated ? ' (estimated)' : '')

/** B78: whether a session's draft is made from uploaded documents, which is what its door says: the document and the
 *  combined doors. On the interview and form doors the draft is made from answers only. */
export const hasDocuments = (door?: Door): boolean => door === 'document' || door === 'combined'

/** B78 review: once a session exists, what its draft is made from is the documents it holds, not the door it started on
 *  (a person can add a document on Start, cancel the window and answer the questions: door combined, no file). Only
 *  Start, where no file exists yet, goes by the door. */
export const holdsDocuments = (s?: { sources?: readonly unknown[] }): boolean => (s?.sources?.length ?? 0) > 0

/** What a draft from documents takes, in the sidecar's words, or undefined when it does not say (no level, or an older
 *  sidecar). The figures are one measured run, at medium effort; `basis` says so and that it stopped before finishing. */
function documentsTakes(e?: Effort): string | undefined {
  return e?.level && e.documents ? `it ${e.documents.quote} at list price (${e.documents.basis})` : undefined
}

/** "about 20 minutes and about $6–7 at list price", or undefined when that effort has not been measured. With documents
 *  (B78): "it can take about twice as long and cost $20 or more at list price (one measured run, …)". */
export function takes(e?: Effort, documents = false): string | undefined {
  if (documents && documentsTakes(e)) return documentsTakes(e)
  return e?.expected ? `about ${minutesOf(e.expected)} minutes and ${e.expected.cost} at list price${estimated(e)}` : undefined
}

/** Set up's line for what documents change (B78), whatever the session; undefined when the sidecar does not say. */
export function documentsSentence(e?: Effort): string | undefined {
  const d = documentsTakes(e)
  return d ? `With documents ${d}.` : undefined
}

/** B78: the most, in dollars, a live draft of this kind is quoted at, which the spending cap is compared with; undefined
 *  when no measured or estimated figure is behind it (high effort with answers only). */
export function quoteUsd(e: Effort | undefined, documents: boolean): number | undefined {
  return documents && e?.level && e.documents ? e.documents.quote_usd : e?.expected?.cost_usd
}

/** Whether the quote is above the spending cap: a live draft stops once its cost reaches the cap (C-0088). */
export function overCap(e: Effort | undefined, documents: boolean, cap: number): boolean {
  const q = quoteUsd(e, documents)
  return q !== undefined && q > cap
}

/** The live confirmation's warning when the quote is above the cap (B78). */
export const capWarning = (cap: number): string =>
  `This draft can cost more than your cap of $${cap}, so it may stop before it finishes. Raise the cap in Set up first.`

/** Above medium, with no measured row (high, max): said so, and that it is expected to take more (B78). */
export const aboveMedium = (level?: string): boolean => level === 'high' || level === 'max'

/** B78 review: no figure is known (high or max, answers only) while medium already costs $6–7, so a cap such as the
 *  default $10 cannot be said to be enough. The warning says so plainly instead of staying silent. */
export const unknownOverCap = (e: Effort | undefined, documents: boolean): boolean => quoteUsd(e, documents) === undefined && aboveMedium(e?.level)

/** The warning for that case: no figure to compare, so it says the cost has not been measured. */
export const unknownCapWarning = (cap: number, level?: string): string =>
  `This draft may cost more than your cap of $${cap} and could stop before it finishes. Its cost at ${level ?? 'this'} effort has not been measured.`

/** Said in place of a time and cost that has not been measured; while the effort is not known (the models file not
 *  read yet, or it could not be), that it is not known yet, never Claude Code's own setting (D60). At high effort
 *  (B78): not yet measured, and expected to be more than at medium. */
export function notMeasured(e?: Effort): string {
  if (!e) return 'The time and cost are not known yet.'
  if (aboveMedium(e.level)) return `The time and cost at ${e.level} effort are not yet measured; expect more than at medium effort.`
  return `The time and cost ${e.level ? `at ${e.level} effort` : 'at Claude Code’s own setting'} are not measured yet.`
}

/** A date such as "27 September" kept on one line. */
const oneLine = (t: string) => t.replace(/(\d{1,2}) ([A-Z][a-z]+)/g, '$1 $2')

/** The live confirmation's sentence on time and cost, with what it rests on. */
export function expectedSentence(e?: Effort, documents = false): string {
  if (documents && documentsTakes(e)) return documentsSentence(e)!
  return e?.expected
    ? `It takes about ${minutesOf(e.expected)} minutes and costs ${e.expected.cost} at list price, ${oneLine(e.expected.basis)}.`
    : notMeasured(e)
}

/** The full draft's time for the route and the Decision stop (D41): a rehearsal, under a minute; a live draft, what its
 *  effort takes; "not known yet" while (or if) the effort cannot be read. */
export function draftTime(rehearsal: boolean, e?: Effort, documents = false): DraftTime {
  if (rehearsal) return { short: 'Under a minute', phrase: 'under a minute, as a practice run' }  // B2
  if (!e) return { short: 'Not known yet', phrase: 'a time not known yet' }
  if (documents && e.documents) return { short: 'About twice as long', phrase: 'about twice as long with documents' }  // B78: one run, said in words
  if (e.expected) return { short: `About ${minutesOf(e.expected)} minutes${estimated(e)}`, phrase: `about ${minutesOf(e.expected)} minutes${estimated(e)}` }
  return { short: 'Not measured yet', phrase: `a time not measured yet${e.level ? ` at ${e.level} effort` : ''}` }
}

/** Under Start's button, the mode the new session's draft will run in, so nobody starts a rehearsal believing it is
 *  live: "Rehearsal: …" or "Live: the full draft takes about 20 minutes and costs about $6–7 at list price, at medium
 *  effort." (the live confirmation's wording, from the same table). */
export function modeLine(mode: RunMode, e?: Effort, documents = false): { mode: string; rest: string } {
  if (mode === 'rehearsal') return { mode: 'Practice run', rest: 'the full draft is a replay, so nothing is charged, and it takes under a minute.' }  // B2
  // A live session also calls a model before the decision, to check for missing information (D50); measured once (D58).
  const c = checkTakes(e)
  const check = c ? ` Before the decision, an AI model also checks for missing information: ${c}.`
    : ' Before the decision, an AI model also checks for missing information; its time and cost are not measured yet.'
  if (documents && documentsTakes(e)) return { mode: 'Live', rest: `the full draft ${e!.documents!.quote} at list price (${e!.documents!.basis}), at ${e!.level} effort.${check}` }
  if (!e?.expected) { const n = notMeasured(e); return { mode: 'Live', rest: n.charAt(0).toLowerCase() + n.slice(1) + check } }
  return { mode: 'Live', rest: `the full draft takes about ${minutesOf(e.expected)} minutes and costs ${e.expected.cost} at list price${estimated(e)}, at ${e.level} effort.${check}` }
}

/** The home screen's line for the full draft, as its other lines read ("5 min" "for the ten questions, …"): the time a
 *  live draft takes at the models file's effort, and a rehearsal's; "…" until the effort is read, and "Not known yet"
 *  if it cannot be (`failed`: the preflight did not answer), never "…" for ever (review L9). */
export function homeDraft(e?: Effort, failed = false): { time: string; means: string } {
  const rehearsal = 'under a minute as a practice run'  // B2
  if (!e) return { time: failed ? 'Not known yet' : '…', means: `for ${failed ? 'a live' : 'the'} full draft, once a named person approves; ${rehearsal}` }
  if (e.expected) return { time: `${minutesOf(e.expected)} min${estimated(e)}`, means: `for a live full draft at ${e.level} effort, once a named person approves; ${rehearsal}` }
  return { time: 'Not measured yet', means: `for a live full draft ${e.level ? `at ${e.level} effort` : 'at Claude Code’s own setting'}, once a named person approves; ${rehearsal}` }
}
