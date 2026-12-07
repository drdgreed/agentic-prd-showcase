// The Draft stop's stages in the browser mock, as the sidecar shows them (D44). fixtures/stages.json is written from the
// sidecar's own code (service/progress.py board(), runwatch.stop_notes) by scripts/make_mock_fixtures.py, and
// service/tests/test_progress.py holds the two equal; tests/mock-stages.test.ts holds the mock to the replies captured
// from the real sidecar (tests/fixtures/sidecar/replies.json). So the labels, the states of a draft that ended and the
// notes are the sidecar's, never the mock's own.
import type { Door, StageRow } from '../../shared/bridge'
import table from './fixtures/stages.json'

type Row = { key: string; label: string; state?: string; note?: string }
type DoorArg = keyof typeof table
// The orchestrator's door for each of PRD Builder's (service/doors.py DOOR_ARG).
const ARG: Record<Door, DoorArg> = { interview: 'interview', form: 'interview', document: 'spec', combined: 'spec' }
const of = (door: Door) => table[ARG[door]] as { rows: Row[]; complete: Row[]; stopped: Row[]; gates_failed: Row[] }

/** How long each stage takes in the mock, in seconds (a rehearsal's W0 on the interview door is a copy). */
export const SECONDS: Record<string, number> = { INGEST: 1, W0: 1, W1: 4, W2: 4, W3: 5, W4: 3, GATES: 2, READER: 3, VIEWS: 1 }

/** The rows a draft on this door starts with: every stage waiting, labelled as the sidecar labels it. */
export const stagesFor = (door: Door): StageRow[] => of(door).rows.map((r) => ({ key: r.key, label: r.label, state: 'waiting' }))

/** The note the sidecar gives a stage once it is done in a finished draft (W0 copied from the interview, the checks
 *  passed after a self-repair, the reader's count), if any. */
export const doneNote = (door: Door, key: string): string | undefined => of(door).complete.find((r) => r.key === key)?.note

/** Who ended a draft: a person, the watchdog, or the quality checks still failing after two self-repairs. */
export type EndedBy = 'operator' | 'watchdog' | 'checks'

/** As the sidecar says a draft that ended: a stage done stays done; the one working is stopped, the neutral mark, with
 *  "Stopped before it finished" when a person or the watchdog stopped it, or failed with the checks' note when they
 *  still found problems (D46); the rest are skipped. */
export function endRows(door: Door, rows: readonly StageRow[], by: EndedBy): StageRow[] {
  const ended = (by === 'checks' ? of(door).gates_failed : of(door).stopped).find((r) => r.state === 'failed' || r.state === 'stopped')
  const state = (ended?.state ?? 'failed') as StageRow['state']
  return rows.map((r) => r.state === 'running' ? { ...r, state, ...(ended?.note ? { note: ended.note } : {}) }
    : r.state === 'waiting' ? { key: r.key, label: r.label, state: 'skipped' } : { ...r })
}

/** Every stage done, with the mock's times and the sidecar's notes: a finished draft. */
export const finishedRows = (door: Door): StageRow[] =>
  stagesFor(door).map((r) => { const note = doneNote(door, r.key); return { ...r, state: 'done', seconds: SECONDS[r.key] ?? 1, ...(note ? { note } : {}) } })

/** A draft that ended while `key` was working: the stages before it done, `key` stopped (or failed: the checks), the rest skipped. */
export function stoppedAt(door: Door, key: string, by: EndedBy): StageRow[] {
  const at = stagesFor(door).findIndex((r) => r.key === key)
  const rows = finishedRows(door).map((r, i) => (i < at ? r : i === at ? { key: r.key, label: r.label, state: 'running' as const, seconds: SECONDS[r.key] ?? 1 } : { key: r.key, label: r.label, state: 'waiting' as const }))
  return endRows(door, rows, by)
}
