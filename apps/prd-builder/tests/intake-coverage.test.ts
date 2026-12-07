import { describe, expect, it } from 'vitest'
import { askOrder, GROUPS, groupCoverage, SECTIONS } from '../src/screens/intake/coverage'
import { coverageFor, SECTION_QUESTIONS } from '../src/bridge/mockDoors'
import { needsFrom } from '../shared/needs'
import { alwaysNames, iconFor, openNames, sentence, sortNeeds } from '../src/screens/intake/needs'

// The 24 sections ingest.py checks (ingest.py:112).
const REQUIRED = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'H10', 'H11', 'H12', 'H13', 'H14', 'S1.1', 'S1.2', 'S1.7', 'S2', 'S3.1', 'S3.4', 'S4.1', 'S4.2', 'S5.2', 'S6.2']

describe('coverage map', () => {
  it('puts each of the 24 sections under exactly one leader question, with a plain name', () => {
    const placed = GROUPS.flatMap((g) => g.sections)
    expect([...placed].sort()).toEqual([...REQUIRED].sort())
    expect(Object.keys(SECTION_QUESTIONS).sort()).toEqual([...REQUIRED].sort())
    for (const id of REQUIRED) expect(SECTIONS[id]).toBeTruthy()
  })

  it('marks covered sections and shows, for each missing one, the questions the sidecar says fill it', () => {
    const fills = { H4: ['q4'], H7: [], H8: ['q8', 'q3'] }
    const groups = groupCoverage({ covered: ['H1', 'H2'], missing: ['H4', 'H7', 'H8'], total: 24, anomalies: [], ask: ['q3', 'q4', 'q6', 'q8'], fills })
    const rows = groups.flatMap((g) => g.rows)
    expect(rows).toHaveLength(24)
    expect(rows.find((r) => r.id === 'H1')?.covered).toBe(true)
    expect(rows.find((r) => r.id === 'H4')?.askedBy).toEqual(['q4'])
    expect(rows.find((r) => r.id === 'H7')?.askedBy).toEqual([])
    expect(rows.find((r) => r.id === 'H8')?.askedBy).toEqual(['q3', 'q8'])
  })

  it('keeps a section it does not know instead of dropping it', () => {
    const groups = groupCoverage({ covered: ['S9.9'], missing: [], total: 25, anomalies: [], ask: [], fills: {} })
    expect(groups.at(-1)?.rows[0]?.id).toBe('S9.9')
  })

  it('asks the missing questions in script order, question 6 always', () => {
    expect(askOrder({ covered: [], missing: [], total: 24, anomalies: [], ask: ['q9', 'q4'], fills: {} })).toEqual(['q4', 'q6', 'q9'])
  })

  it('the mock asks exactly the questions that fill the gaps, as the sidecar does (one map, D25)', () => {
    expect(coverageFor(REQUIRED).ask).toEqual(['q6'])
    const missingH8 = coverageFor(REQUIRED.filter((s) => s !== 'H8'))
    expect(missingH8.fills).toEqual({ H8: ['q3', 'q8'] })
    expect(missingH8.ask).toEqual(['q3', 'q6', 'q8'])
    const none = coverageFor([])
    expect(none.ask).toEqual(['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9'])
    for (const [s, qs] of Object.entries(none.fills)) for (const q of qs) expect(none.ask, s).toContain(q)
  })
})

describe('what the full draft will need', () => {
  const needs = [
    { kind: 'conditional' as const, text: 'If personal data is involved, a privacy screening is added.' },
    { kind: 'always' as const, text: 'Names still needed: sponsor, Eval Owner, Legal contact, vendor services. The app never fills these in.' },
    { kind: 'fact' as const, text: 'Legal and the Data Protection Officer review this first.', because: 'Because you mentioned decisions about people' }
  ]

  it('puts facts first, then conditionals, then names', () => {
    const s = sortNeeds(needs)
    expect(s.facts[0]?.because).toMatch(/decisions about people/)
    expect(s.conditionals).toHaveLength(1)
    expect(s.always).toHaveLength(1)
  })

  it('picks the design’s icon for each', () => {
    expect(needs.map(iconFor)).toEqual(['personal', 'names', 'legal'])
    expect(iconFor({ kind: 'conditional', text: 'If the Risk Officer finds any of the seven triggers, the draft is Full form.' })).toBe('form')
  })

  it('lists the names still needed, each to be shown open', () => {
    expect(openNames(needs[1]!.text)).toEqual({ names: ['Sponsor', 'Eval Owner', 'Legal contact', 'Vendor services'], rest: 'The app never fills these in.' })
    expect(openNames('Something else entirely.')).toBeUndefined()
    expect(sentence('Because you said so')).toBe('Because you said so.')
  })

  it('shows the names the shared needs give, one per need, as one list', () => {
    const always = sortNeeds(needsFrom({ t6: [], dont_know: [], sources: 0 })).always
    expect(alwaysNames(always)).toEqual({ names: ['Sponsor', 'Eval Owner', 'Legal contact', 'Vendor services'], rest: 'Always needed, and named by a person — never by the app.', other: [] })
    expect(alwaysNames([needs[1]!]).names).toEqual(['Sponsor', 'Eval Owner', 'Legal contact', 'Vendor services'])
    expect(alwaysNames([{ kind: 'always', text: 'Something else.' }]).other).toHaveLength(1)
  })
})
