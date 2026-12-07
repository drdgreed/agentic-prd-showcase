// The six stops of a session (design record §2), and before them Set up, the first of PRD Builder's seven steps (B7).
// Words live here once, so every screen, the route line, the phone sheet and Help say the same thing. The full draft's
// time is not a number of its own: it follows the session's mode and the effort a live draft runs at (D41), so App
// fills it in with stopsWith().
import type { Settings, Stop } from '../../shared/bridge'

/** A step on the route: Set up, then a session's own stops. */
export type Step = 'setup' | Stop

export interface StopInfo<K extends Step = Stop> {
  key: K
  name: string
  time: string
  after: string
}

/** Set up is done once the operator is named (B7, B8): the app opens on Set up until then, and no session starts. */
export const isSetUp = (s: Settings): boolean => !!s.operator_name.trim()

/** Set up (B7): done once, before the first session; it is not a stop of any session. */
export const SETUP: StopInfo<'setup'> = {
  key: 'setup', name: 'Set up', time: 'Once', after: 'After this: start a session with the person who has the idea.'
}

export const STOPS: readonly StopInfo[] = [
  { key: 'start', name: 'Start', time: 'About a minute', after: 'After this: ten plain questions, or your document.' },
  { key: 'tell', name: 'Tell us', time: 'About 5 minutes', after: 'After this: the brief and a check for missing information, then a named approver decides.' },
  // The brief takes seconds and the check for missing information about 15 seconds live (measured once on the
  // interview door, D58), so under a minute, in a rehearsal or live; "Not measured yet" live only at an effort whose
  // check is not measured (briefTime, stopsWith).
  { key: 'brief', name: 'Brief', time: 'Not measured yet', after: 'After this: a named person decides whether it goes further. That can take a day or more; your place is kept.' },
  { key: 'decision', name: 'Decision', time: 'A person decides', after: 'If approved, the full draft opens. If returned, you’ll see the reason and can revise.' },
  { key: 'draft', name: 'Draft', time: '…', after: 'After this: your files, and the decisions still owed, each with an owner.' },
  { key: 'files', name: 'Files', time: 'When ready', after: 'Hand each file to the person it is for.' }
] as const

export const stopIndex = (stop: Stop): number => STOPS.findIndex((s) => s.key === stop)

/** The full draft's time: `short` for the timetable ("About 20 minutes"), `phrase` inside a sentence. */
export interface DraftTime { short: string; phrase: string }

/** The Brief stop's time: the brief takes seconds and a rehearsal's check a second or two; a live check is one model
 *  call, about 15 seconds at medium effort (measured once on the interview door, D58), not measured at other efforts.
 *  Follow-up questions take as long as the requester takes to answer. */
export const briefTime = (rehearsal: boolean, checkMeasured = false): string => (rehearsal || checkMeasured ? 'Under a minute' : 'Not measured yet')

/** The route with the full draft's time in it: the Draft stop's timetable time and the Decision stop's "If approved…";
 *  and the Brief's, by the session's mode. */
export function stopsWith(t: DraftTime, rehearsal = false, checkMeasured = false): readonly StopInfo[] {
  return STOPS.map((s) => s.key === 'draft' ? { ...s, time: t.short } : s.key === 'brief' ? { ...s, time: briefTime(rehearsal, checkMeasured) }
    : s.key === 'decision' ? { ...s, after: `If approved, the full draft takes ${t.phrase}. If returned, you’ll see the reason and can revise.` } : s)
}
