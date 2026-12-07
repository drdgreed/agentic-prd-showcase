// What a document covers, grouped the way leaders ask about an AI tool (design
// record §1, §4). The sidecar reports which of the Standard's 24 sections the
// ingest pass found (`ingest.py:112`), which questions fill each missing one and which
// it will ask; this file only arranges that for reading. It never decides what is covered.
import type { Coverage } from '../../../shared/bridge'

/** The 24 sections the ingest pass checks, with plain names (from the Standard's own titles). */
export const SECTIONS: Record<string, string> = {
  H1: 'What it is, told as an announcement',
  H2: 'The problem and the business around it',
  H3: 'Its purpose and how success is measured',
  H4: 'Rules that must always hold',
  H5: 'Who uses it and who is affected',
  H6: 'How people will use it',
  H7: 'The principles it follows',
  H8: 'What it may do alone, and who is accountable',
  H9: 'What it will not do',
  H10: 'Requirements',
  H11: 'When it is ready to release',
  H12: 'Constraints, assumptions and open questions',
  H13: 'What the first release includes, and when',
  H14: 'What the record claims, and on what evidence',
  'S1.1': 'How it is built',
  'S1.2': 'Each agent’s job and limits',
  'S1.7': 'Message formats and protocol rules',
  S2: 'How it is tested',
  'S3.1': 'Its identity and sponsor',
  'S3.4': 'Threats and the controls against them',
  'S4.1': 'Laws and professional rules that apply',
  'S4.2': 'Where it runs, and the rules there',
  'S5.2': 'Switches that halt it',
  'S6.2': 'How changes are approved'
}

// The four leader questions. Which sections sit under which is a reading aid, not a
// rule of the Standard: [draft] for David to confirm, like the sidecar's question map.
//  - Who owns it: whose problem it is (H1, H2), who is involved (H5), who is
//    accountable for what it does (H8), each agent's role (S1.2), its identity and sponsor (S3.1).
//  - What must it never do: invariants (H4), principles (H7), non-goals and action
//    boundaries (H9), protocol invariants (S1.7), threats (S3.4), halt switches (S5.2).
//  - How will we know it's right: objectives (H3), journeys as test scenarios (H6),
//    requirements (H10), release criteria (H11), the claims matrix (H14), the
//    architecture the tests exercise (S1.1), the evaluation (S2).
//  - Who said yes: open questions for a named person (H12), the release scope and
//    window (H13), the regulatory frame (S4.1), jurisdictions (S4.2), change approval (S6.2).
export const GROUPS: readonly { key: string; question: string; sections: readonly string[] }[] = [
  { key: 'owns', question: 'Who owns it', sections: ['H1', 'H2', 'H5', 'H8', 'S1.2', 'S3.1'] },
  { key: 'never', question: 'What must it never do', sections: ['H4', 'H7', 'H9', 'S1.7', 'S3.4', 'S5.2'] },
  { key: 'right', question: 'How will we know it’s right', sections: ['H3', 'H6', 'H10', 'H11', 'H14', 'S1.1', 'S2'] },
  { key: 'yes', question: 'Who said yes', sections: ['H12', 'H13', 'S4.1', 'S4.2', 'S6.2'] }
]

export interface SectionRow {
  id: string
  name: string
  covered: boolean
  /** For a missing section: the questions that fill it (the sidecar's one map, Coverage.fills), in script order. */
  askedBy: string[]
}

export interface Group {
  key: string
  question: string
  rows: SectionRow[]
}

const byNumber = (a: string, b: string) => Number(a.slice(1)) - Number(b.slice(1))

export function groupCoverage(c: Coverage): Group[] {
  const covered = new Set(c.covered)
  // The sidecar says which questions fill each missing section, from the same map it asks by (D25), so the map
  // shown here always matches the questions asked.
  const row = (id: string): SectionRow => ({
    id,
    name: SECTIONS[id] ?? id,
    covered: covered.has(id),
    askedBy: covered.has(id) ? [] : [...(c.fills?.[id] ?? [])].sort(byNumber)
  })
  const groups: Group[] = GROUPS.map((g) => ({ key: g.key, question: g.question, rows: g.sections.map(row) }))
  // A section the sidecar reports that this list doesn't know is still shown, never dropped.
  const known = new Set(GROUPS.flatMap((g) => g.sections))
  const extra = [...new Set([...c.covered, ...c.missing])].filter((id) => !known.has(id))
  if (extra.length) groups.push({ key: 'other', question: 'Other sections', rows: extra.map(row) })
  return groups
}

/** The missing questions, in script order; question 6 is always asked on the document door (D25). */
export const askOrder = (c: Coverage): string[] => [...new Set([...c.ask, 'q6'])].sort(byNumber)
