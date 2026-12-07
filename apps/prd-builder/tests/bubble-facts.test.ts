// Checkpoint review A-04: the bubbles' figures and rules are the sidecar's and the Assembler's own, so a bubble cannot
// go on saying an old one. The models and effort of PRD Builder's own models file (service/models.live.yaml); a live
// draft's time and cost at that effort (service/effort.py, through its fixture, which tests/mock-fixtures holds to the
// code); the cost ceiling's default and most (service/runsettings.py); and, for the questions on Tell us, the
// Assembler's core questions, the question always asked, and the yes-or-no question (sufficiency.py, through its fixture).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BUBBLES, questionBubble } from '../src/help/bubbles'
import { MAX_CAP_USD } from '../src/screens/Settings'
import effort from '../src/bridge/fixtures/effort.json'
import rules from '../src/bridge/fixtures/sufficiency.json'

const APP = join(__dirname, '..')
const read = (...p: string[]) => readFileSync(join(APP, ...p), 'utf8')
const models = Object.fromEntries([...read('service', 'models.live.yaml').matchAll(/^(\w+):\s*(\S+)\s*$/gm)].map((m) => [m[1]!, m[2]!]))
/** "claude-opus-5-5" -> "Claude Opus 5.5". */
const named = (id: string) => id.replace(/^claude-(\w)(\w+)-(\d+)-(\d+)$/, (_, f: string, rest: string, a: string, b: string) => `Claude ${f.toUpperCase()}${rest} ${a}.${b}`)
const settings = read('service', 'runsettings.py')
const thousands = (n: number) => n.toLocaleString('en-US')

describe('the bubbles’ figures are the sidecar’s (review A-04)', () => {
  it('the models file: the draft’s model, the check’s model, and the effort', () => {
    const does = BUBBLES['setup.modelsFile'].does
    expect(does).toContain(`${named(models['W1']!)} for the draft`)
    expect(does).toContain(`${named(models['review']!)} for the check for missing information`)
    expect(does).toContain(`at ${models['effort']} effort`)
    expect(models['effort']).toBe('high')  // B78
  })

  it('a live draft’s time and cost: nothing measured at the file’s effort (B78), the medium figures and the documents run, from the effort table', () => {
    const rows = effort.expected as Record<string, { minutes: number; minutes_to?: number; cost: string }>
    expect(rows[models['effort']!]).toBeUndefined()  // high has no row; the bubble says so
    const e = rows['medium']!
    const minutes = e.minutes_to ? `${e.minutes}–${e.minutes_to}` : String(e.minutes)
    const then = BUBBLES['setup.modelsFile'].then
    expect(then).toContain(`Nothing is measured yet at ${models['effort']} effort`)
    expect(then).toContain(`at medium effort, where an interview draft took about ${minutes} minutes and ${e.cost.replace(/^about /, '')} at list price`)
    expect(then).toContain(`a draft can ${effort.documents.quote.replace(/^can /, '')}, from one measured run`)
  })

  it('a live check for missing information’s cost, on Start, from the effort table', () => {
    const check = (effort.check as Record<string, { cost: string }>)['medium']!  // B78: the file's effort, high, has no row
    expect(BUBBLES['start.mode'].then).toContain(`each check for missing information ${check.cost} at medium effort (not yet measured at ${models['effort']})`)
    // Review T-07: measured once on the interview door, on its ten answers; a long document makes the check read more.
    expect((check as unknown as { basis: string }).basis).toContain('interview door')
    expect(BUBBLES['start.mode'].then).toContain('measured on ten answers and more with a long document')
  })

  it('the spending cap: its default and its most', () => {
    const most = Number(/^MAX_CAP_USD = (\d+)/m.exec(settings)![1])
    const start = Number(/\('cost_cap_usd', lambda ctx: (\d+)/.exec(settings)![1])
    expect(MAX_CAP_USD).toBe(most) // B71: the screen's copy of the most is the sidecar's
    expect(BUBBLES['setup.ceiling'].options).toContain(`up to ${thousands(most)}`)
    expect(BUBBLES['setup.ceiling'].options).toContain(`starts at $${start}`)
  })
})

describe('the question bubbles follow the Assembler’s rules (review A-04)', () => {
  const qids = Array.from({ length: 10 }, (_, i) => `q${i + 1}`)
  const bubble = (qid: string) => BUBBLES[questionBubble(qid)!]

  it('every question has one; a core question’s says the brief waits, any other’s that the draft marks it open', () => {
    for (const qid of qids) {
      expect(questionBubble(qid), qid).toBeDefined()
      const core = rules.core.includes(qid)
      expect(bubble(qid).options.includes('brief waits for a real answer'), `${qid}: core ${core}`).toBe(core)
      expect(bubble(qid).options.includes('the draft marks it open'), `${qid}: not core`).toBe(!core && qid !== 'q10')
    }
  })

  it('a core question’s bubble gives the Assembler’s own reason; question 6’s says what really routes it (review G-01)', () => {
    for (const qid of rules.core.filter((q) => q !== 'q6')) {
      expect(bubble(qid).options, qid).toContain((rules.core_why as Record<string, string>)[qid]!)
    }
    // The Assembler's reason for q6 ("it decides whether Legal and the DPO must review the request first") says more
    // than its code does: the decisions-about-people screen (interview.py screen_t6) reads the words of these answers
    // and of answered follow-ups, so a bare "Yes" routes nothing. The bubble names the answers the screen reads.
    const read = /for k in \(([^)]*)\):\s*\n\s*v = answers\.get\(k/.exec(readFileSync(join(APP, '..', '..', 'skills', 'assembler', 'scripts', 'interview.py'), 'utf8'))
    const asked = [...read![1]!.matchAll(/'q(\d+)'/g)].map((m) => m[1]).filter((n) => n !== '6')
    expect(asked).toEqual(['1', '3', '5'])
    expect(bubble('q6').then).toContain(`your answers to questions ${asked.slice(0, -1).join(', ')} and ${asked.at(-1)}, and any follow-up answers`)
    expect(bubble('q6').then).toContain('a plain “Yes” on its own names none')
  })

  it('the question always asked says so; the yes-or-no one asks for a plain Yes or No first', () => {
    for (const qid of rules.always_asked) expect(bubble(qid).options, qid).toContain('always asked, even when you bring a document')
    expect(rules.closed).toContain('q6')
    expect(bubble('q6').options).toContain('Start with a plain Yes or No')
  })

  it('Start’s way-in bubble names the question always asked, even with a document', () => {
    expect(rules.always_asked).toEqual(['q6'])
    expect(BUBBLES['start.written'].then).toContain('question 6, about decisions about people, is always asked')
  })
})

describe('Tell us’s other bubbles follow the Assembler’s rules and the sidecar’s limit', () => {
  /** ['q1', 'q2', 'q4'] -> "1, 2 and 4". */
  const list = (qs: string[]) => { const n = qs.map((q) => q.slice(1)); return `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` }
  const word = ['no', 'one', 'two', 'three', 'four', 'five']

  it('the core questions, the yes-or-no ones, and the fewest words an answer needs (sufficiency.py; review U-01)', () => {
    expect(BUBBLES['tell.dontKnow'].then).toContain(`For questions ${list(rules.core)} the brief waits for a real answer, ` +
      'unless a document you add covers the question')
    thresholdRules(BUBBLES['tell.threshold'].options)
  })

  it('the longest answer the sidecar saves (sessions.py MAX_ANSWER)', () => {
    const most = Number(/^MAX_ANSWER = (\d+)/m.exec(read('service', 'sessions.py'))![1])
    expect(BUBBLES['tell.next'].then).toContain(`an answer over ${thousands(most)} characters`)
  })
})

describe('the Brief’s bubbles follow the Assembler’s rules, the sidecar’s limits and the effort table', () => {
  it('a follow-up’s answer is read for decisions about people as the Assembler reads the questions (review V-02)', () => {
    const screen = /for k in \(([^)]*)\):\s*\n\s*v = answers\.get\(k/.exec(read('..', '..', 'skills', 'assembler', 'scripts', 'interview.py'))
    const qs = [...screen![1]!.matchAll(/'q(\d+)'/g)].map((m) => m[1]!)
    expect(BUBBLES['brief.followup'].then).toContain(`as it reads questions ${qs.slice(0, -1).join(', ')} and ${qs.at(-1)}`)
  })

  const list = (qs: string[]) => { const n = qs.map((q) => q.slice(1)); return `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` }
  const word = ['no', 'one', 'two', 'three', 'four', 'five']
  const times = ['never', 'once', 'twice', 'three times']

  it('the threshold’s rules, as on Tell us', () => {
    thresholdRules(BUBBLES['brief.threshold'].options)
  })

  it('the check: how often it may call the model on the same material, when it may be gone on without, and its cost', () => {
    expect(BUBBLES['brief.check'].options).toContain(`at most ${word[rules.max_per_material]} calls on the same answers and documents`)
    expect(BUBBLES['brief.goOn'].options).toContain(`until the check has made ${word[rules.max_per_material]} calls on the same answers and documents`)
    // Review V-04: only a failed call to the model counts toward going on without the check; a failure before any call
    // (the sidecar's made_no_call kinds) never does.
    expect(rules.made_no_call.length).toBeGreaterThan(0)
    expect(BUBBLES['brief.check'].options).toContain(`if its call to the AI model fails ${times[rules.fails_before_dismiss]}`)
    expect(BUBBLES['brief.goOn'].does).toContain(`once its call to the AI model has failed ${times[rules.fails_before_dismiss]}`)
    const check = (effort.check as Record<string, { cost: string }>)['medium']!  // B78: the file's effort, high, has no row
    expect(BUBBLES['brief.check'].then).toContain(`${check.cost} at medium effort (not yet measured at ${models['effort']}), more with a long document`)
  })
})

/** The information threshold's rules as a bubble says them, from the Assembler's own (sufficiency.py, through its
 *  fixture): the fewest words, the questions a word answers, the question a document never answers and how it starts,
 *  and the core questions a document may carry (review U-01). */
function thresholdRules(text: string) {
  const list = (qs: string[]) => { const n = qs.map((q) => q.slice(1)); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0]! }
  const word = ['no', 'one', 'two', 'three', 'four', 'five']
  const always = rules.always_asked
  expect(always).toEqual(['q6'])
  expect(rules.min_closed_words).toBe(1)
  expect(text).toContain(`an answer of at least ${word[rules.min_answer_words]} words, or a document that covers it`)
  expect(text).toContain(`questions ${list(rules.closed.filter((q) => !always.includes(q)))} can be answered in a word`)
  expect(text).toContain(`Question ${list(always)} is answered by the requester alone, starting with Yes or No`)
  expect(text).toContain(`Questions ${list(rules.core.filter((q) => !always.includes(q)))} can’t be left as “I don’t know” ` +
    `unless a document covers them, and question ${list(always)} never can`)
}

describe('Decision’s bubbles follow the sidecar and the Registrar (review W-11)', () => {
  it('the Board, the three outcomes, and the day a conflict holds', () => {
    const board = /^BOARD = '([^']+)'/m.exec(read('service', 'decision.py'))![1]!
    expect(BUBBLES['decision.instructor'].does).toContain(`${board} member`)
    for (const label of ['Approved', 'Approved with conditions', 'Returned'])
      expect(read('src', 'screens', 'results', 'decision.ts')).toContain(`label: '${label}'`)
    expect(BUBBLES['decision.outcome'].options).toMatch(/^Approved: .* Approved with conditions: .* Returned: /)
    const window = /^CONFLICT_WINDOW_S = (\d+) \* 3600/m.exec(read('..', '..', 'registrar', 'scripts', 'registrar.py'))
    expect(Number(window![1])).toBe(24)
    expect(BUBBLES['decision.again'].then).toContain('For a day after the conflicting records')
  })
})

describe('Draft’s bubbles follow the Assembler and the practice run’s stand-in (review X-09)', () => {
  it('the quality checks’ self-repairs, and what a practice run costs', () => {
    const repairs = /^MAX_REPAIRS_GATES = (\d+)\b/m.exec(read('..', '..', 'skills', 'assembler', 'scripts', 'orchestrator.py'))
    expect(Number(repairs![1])).toBe(2)
    expect(BUBBLES['draft.start'].then).toContain('it repairs itself up to twice')
    expect(read('service', 'rehearsal', 'claude_replay.py')).toContain("'total_cost_usd': 0,")
    expect(BUBBLES['draft.start'].options).toContain('nothing is charged')
  })
})

describe('Files’ bubbles follow the sidecar and the main process (review Y-07)', () => {
  it('a practice run’s saved names, page marks and the .zip’s note (B27)', () => {
    expect(read('electron', 'main', 'export-names.ts')).toContain("rehearsal ? 'PRACTICE_RUN_' : ''")
    for (const f of [['electron', 'main', 'export-names.ts'], ['electron', 'main', 'docx.ts'], ['src', 'print', 'print.tsx']])
      expect(read(...f)).toContain('PRACTICE RUN — not a real draft')
    for (const id of ['files.list', 'files.viewSave', 'draft.viewSave', 'draft.left'] as const) {
      expect(BUBBLES[id].then).toContain('starts with PRACTICE_RUN_')
      expect(BUBBLES[id].then).toContain('“PRACTICE RUN — not a real draft”')
    }
    const exportsPy = read('service', 'exports.py')
    expect(exportsPy).toContain("z.writestr('PRACTICE_RUN.txt', REHEARSAL_NOTE)")
    expect(exportsPy).toContain("REHEARSAL_NOTE = ('This is a PRD Builder practice run. No model was called:")
    expect(exportsPy).toContain('Do not use it as a real draft.')
    expect(BUBBLES['files.saveAll'].then).toContain('a note inside says it is not a real draft')
  })

  it('where a shared copy goes, its list of files, and a second copy refused (review Y-01)', () => {
    const exportsPy = read('service', 'exports.py')
    expect(exportsPy).toContain("dest = Path(shared) / 'PRD Builder' / s['product_id'] / row['run_id']")
    expect(BUBBLES['files.copyNow'].then).toContain('a folder named PRD Builder, then one for the working name, then one for this run')
    expect(exportsPy).toContain("'MANIFEST.json'")
    expect(BUBBLES['files.copyNow'].does).toContain('(MANIFEST.json)')
    expect(exportsPy).toContain("raise ServiceError('already_shared'")
    expect(BUBBLES['files.copyNow'].then).toContain('copying this draft to the same folder again is refused')
  })
})

describe('the session record’s bubbles follow the sidecar and the adapter (review Z-08)', () => {
  it('a delete: refused while a draft runs, the name with its capitals, the list, and what stays', () => {
    expect(read('service', 'purge.py')).toContain("'A draft is running for this session. Stop it before deleting the session.'")
    expect(BUBBLES['record.deleteNow'].options).toBe('It is refused while a draft is running: stop the draft first.')
    expect(read('electron', 'main', 'adapt.ts')).toContain("if (p.confirm_product !== s['product']) throw")
    expect(BUBBLES['record.confirmName'].options).toContain('with the same capitals')
    expect(read('electron', 'main', 'adapt.ts')).toContain(".filter((s) => !s['purged_at'])")
    expect(BUBBLES['record.deleteNow'].then).toContain('the session leaves the list of sessions')
    expect(read('service', 'schema.sql')).toContain('CREATE TRIGGER sessions_never_deleted BEFORE DELETE ON sessions')
    expect(read('service', 'sessions.py')).toContain("UPDATE sessions SET status = 'purged'")
    expect(BUBBLES['record.deleteNow'].then).toContain('working name, business line, way in and dates, marked as deleted')
  })
})

describe('a refused answer: only one case is left (B78 review)', () => {
  it('no bubble says the checks refuse an answer; the unsaved case is an answer over the longest the sidecar keeps', async () => {
    const { MAX_ANSWER } = await import('../src/screens/intake/words')
    expect(thousands(MAX_ANSWER)).toBe('20,000')
    const all = JSON.stringify(BUBBLES)
    expect(all).not.toMatch(/checks refus|words the checks/i)
    expect(BUBBLES['back'].then).toContain(`An answer over ${thousands(MAX_ANSWER)} characters`)
    expect(BUBBLES['start.pace'].then).not.toContain('at question 10')
    expect(BUBBLES['start.pace'].then).toContain('A document can be added at any question')
  })
})
