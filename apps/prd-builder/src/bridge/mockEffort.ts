// The browser mock's effort (D41), from the sidecar's own table: fixtures/effort.json is written from service/effort.py
// by scripts/make_mock_fixtures.py, and a sidecar test holds the two equal.
import type { Effort, EffortLevel } from '../../shared/bridge'
import table from './fixtures/effort.json'

const EXPECTED = table.expected as Partial<Record<EffortLevel, NonNullable<Effort['expected']>>>
const CHECK = table.check as Partial<Record<EffortLevel, NonNullable<Effort['check']>>>
const DOCUMENTS = table.documents as NonNullable<Effort['documents']>

/** As effort.describe: the level, where it came from, and what a live draft takes at it, when that was measured. */
export function effortOf(level: EffortLevel | undefined, from: Effort['from']): Effort {
  const out: Effort = { from: level ? from : 'unknown' }
  if (level) out.level = level
  const x = level && EXPECTED[level]
  if (x) out.expected = { ...x }
  const c = level && CHECK[level]
  if (c) out.check = { ...c }
  if (level) out.documents = { ...DOCUMENTS }  // one measured run, said at every level (B78)
  return out
}

// PRD Builder's own models file pins high (B78), the rehearsal file medium. The models file the mock "chooses" in Settings
// sets none, so a live draft would use Claude Code's own setting: xhigh, as on the computer of the 1 October run.
export const OWN_EFFORT = effortOf('high', 'models')
export const REHEARSAL_EFFORT = effortOf('medium', 'models')
export const CHOSEN_EFFORT = effortOf('xhigh', 'claude_code')
