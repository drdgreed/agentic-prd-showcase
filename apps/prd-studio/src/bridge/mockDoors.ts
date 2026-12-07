// The browser mock's copy of the sidecar's document-door rules (service/doors.py): the one section → question map
// (SECTION_QUESTIONS, design record §4, D25), and what reading a document reports — the sections it covers, the
// questions that fill each missing one, and the questions to ask (the gaps' questions, question 6 always).
import type { Coverage } from '../../shared/bridge'
import rules from './fixtures/sufficiency.json'

// [draft — for David to confirm] The 24 sections ingest.py checks, and the scripted questions that fill each: since
// change sufficiency-threshold the Assembler's own map (sufficiency.SECTION_QUESTIONS), written into the fixture by
// scripts/make_mock_fixtures.py, as the sidecar reads it there.
export const SECTION_QUESTIONS: Record<string, readonly string[]> = rules.section_questions
export const REQUIRED = Object.keys(SECTION_QUESTIONS)
export const ALWAYS_ASKED = rules.always_asked as readonly string[]

const byNumber = (a: string, b: string) => Number(a.slice(1)) - Number(b.slice(1))

/** What the sidecar's doors.ingestPreview reports for documents that cover `covered` (the rest are missing). */
export function coverageFor(covered: readonly string[], anomalies: Coverage['anomalies'] = []): Coverage {
  const missing = REQUIRED.filter((s) => !covered.includes(s))
  const fills: Record<string, string[]> = {}
  for (const s of missing) fills[s] = [...(SECTION_QUESTIONS[s] ?? [])].sort(byNumber)
  const ask = [...new Set([...missing.flatMap((s) => fills[s]!), ...ALWAYS_ASKED])].sort(byNumber)
  return { covered: REQUIRED.filter((s) => covered.includes(s)), missing, total: REQUIRED.length, anomalies, ask, fills }
}

// The mock's one document: it covers 15 of the 24 sections. Its gaps are filled by questions 4, 8 and 9 (and 6 is
// always asked); five of them no question fills, so the draft marks them open.
export const MOCK_COVERED = ['H1', 'H2', 'H3', 'H5', 'H6', 'H8', 'H10', 'H12', 'S1.1', 'S1.2', 'S2', 'S3.1', 'S3.4', 'S4.1', 'S4.2'] as const
