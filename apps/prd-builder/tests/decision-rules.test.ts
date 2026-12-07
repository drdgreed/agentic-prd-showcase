import { describe, expect, it } from 'vitest'
import { checkForm, instructionRows, refusalText, staleWords } from '../src/screens/results/decision'

describe('decision', () => {
  it('says why a decision is stale: a change in the session, or the Assembler’s new wording of the intake record (D45)', () => {
    expect(staleWords('changed', 'draft')).toBe('An answer or a document changed after the decision was recorded, so the decision no longer covers what the draft would be made from. Record a new decision.')
    expect(staleWords(undefined, 'decision')).toMatch(/^An answer or a document changed after the last decision was recorded/)
    expect(staleWords('intake_wording', 'draft')).toBe('The Assembler’s intake record has been worded differently since the decision was recorded, though no answer changed, so the decision no longer covers the intake record as it is now. Record the decision again on the new intake record.')
    expect(staleWords('intake_wording', 'decision')).toBe('The Assembler’s intake record has been worded differently since the last decision was recorded, though no answer changed. Record the decision again on the intake record as it is now.')
    for (const at of ['draft', 'decision'] as const) expect(staleWords('intake_wording', at)).not.toMatch(/An answer or a document changed/)
  })

  it('names what changed, as the sidecar does: an answer, a document, or both (D48)', () => {
    expect(staleWords('changed', 'draft', 'answer')).toMatch(/^An answer changed after the decision was recorded, so/)
    expect(staleWords('changed', 'draft', 'source')).toMatch(/^A document was added or taken out after the decision was recorded, so/)
    expect(staleWords('changed', 'decision', 'both')).toMatch(/^An answer changed and a document was added or taken out after the last decision was recorded, so/)
    expect(staleWords('intake_wording', 'draft', 'answer')).toMatch(/^The Assembler’s intake record/)  // the wording, never a change
  })

  it('asks for conditions or a reason only when the outcome needs one', () => {
    const f = { name: 'Jane Smith', role: 'Business Owner', instructor: 'aigb-dreed', note: '' }
    expect(checkForm({ ...f, outcome: 'approved' })).toEqual({})
    expect(checkForm({ ...f, outcome: 'approved with conditions' }).note).toMatch(/conditions/)
    expect(checkForm({ ...f, outcome: 'returned' }).note).toMatch(/reason/)
    expect(checkForm({ ...f, name: ' ' }).outcome).toBeDefined()
    expect(checkForm({ ...f, outcome: 'returned', note: 'Say who checks it.\nAnd when.' }).note).toMatch(/one line/)
  })

  it('shows the instruction verbatim, including payload fields the app does not know', () => {
    const rows = instructionRows({
      instruction_id: 'PRDS-1', instructor_id: 'aigb-dreed', instructor_role: 'AI Governance Board', record_type: 'GATE', product_id: 'Project_Meridian',
      payload: { gate: 'Gate 0', outcome: 'approved with conditions', date: '2026-09-30', conditions: 'Legal first.', packet_sha256: 'abc', ...{ window: 'W1' } }
    })
    expect(rows.find((r) => r.label === 'Conditions')?.value).toBe('Legal first.')
    expect(rows.find((r) => r.label === 'Instruction ID')?.value).toBe('PRDS-1')
    expect(rows.find((r) => r.label === 'window')?.value).toBe('W1')
    const doc = instructionRows({ instruction_id: 'P', instructor_id: 'a', instructor_role: 'AI Governance Board', record_type: 'GATE', product_id: 'P_1a2b3c', payload: { gate: 'Gate 0', outcome: 'approved', date: '2026-09-30', request_sha256: 'f00' } })
    expect(doc.find((r) => r.label === 'Fingerprint of the documents and answers')?.value).toBe('f00')
    expect(doc.filter((r) => r.value === 'f00')).toHaveLength(1)
  })

  it('turns a repeated instruction into the plain refusal, with the session record to open', () => {
    const r = refusalText({ code: 'decision_replayed', message: 'This decision has already been recorded.' }, 'Project Meridian')
    expect(r.text).toBe('The Registrar didn’t record this: this decision was already recorded, and a record is never written twice. Open the session record to see its receipt.')
    expect(r.openRecord).toBe(true)
    expect(refusalText({ code: 'decision_bad_id', message: '' }, 'P/Q').text).toContain('“P/Q”')
    expect(refusalText({ code: 'x', message: 'Something else.' }, 'P').text).toBe('Something else.')
  })
})
