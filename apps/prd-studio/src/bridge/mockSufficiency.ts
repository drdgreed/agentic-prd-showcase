// The browser mock's copy of the information threshold and the check for missing information (change
// sufficiency-threshold). The rules and their words are the Assembler's (skills/assembler/scripts/sufficiency.py, rules
// version 2), as data in fixtures/sufficiency.json (scripts/make_mock_fixtures.py); the follow-up questions are the
// rehearsal stub's, as the review keeps them; the gate and its words are the sidecar's (service/threshold.py).
// tests/sufficiency.test.ts holds this copy to the real sidecar's recorded replies.
import type { FollowUp, Review, Session, Sufficiency, ThresholdQuestion } from '../../shared/bridge'
import rules from './fixtures/sufficiency.json'
import { check as answerCheck } from './mockCheck'

const instructionLike = (text: string) => answerCheck('q4', text).instruction_like

type Status = ThresholdQuestion['status']
export const QIDS = Array.from({ length: 10 }, (_, i) => `q${i + 1}`)
const SQ = rules.section_questions as Record<string, string[]>
const NAMES = rules.section_names as Record<string, string>
const CORE_WHY = rules.core_why as Record<string, string>
const CLOSED_ASK = rules.closed_ask as Record<string, string>
const PLAIN = rules.plain as Record<string, string>

/** A Python pattern for JavaScript: its \w is Unicode there (letters, digits, marks and the underscore). */
function py(pattern: string, flags: string): RegExp {
  let out = ''
  let inClass = false
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]!
    if (c === '\\' && pattern[i + 1] === 'w') { out += inClass ? '\\p{L}\\p{N}\\p{M}_' : '[\\p{L}\\p{N}\\p{M}_]'; i++; continue }
    if (c === '\\') { out += c + (pattern[i + 1] ?? ''); i++; continue }
    if (c === '[' && !inClass) inClass = true
    else if (c === ']' && inClass) inClass = false
    out += c
  }
  return new RegExp(out, flags + 'u')
}

// sufficiency.WORD_RX, [^\W_]+(?:['\-][^\W_]+)*, and _tokens: a word has a letter in it.
const WORD = /[\p{L}\p{N}\p{M}]+(?:['-][\p{L}\p{N}\p{M}]+)*/gu
const LETTER = /\p{L}/u
const COMMENT = /<!--[\s\S]*?-->/g
const DK = py(rules.dont_know, 'is')  // re.I | re.S: an "I don't know" may run on after a stop or a dash
const LOREM = py(rules.lorem, 'i')
const PLACEHOLDER = py(rules.placeholder, 'i')
const PLACEHOLDERS = py(rules.placeholder, 'gi')
const HEDGE = py(rules.hedge, 'i')
const MARKERS = Object.fromEntries(Object.entries(rules.closed_markers as Record<string, string>).map(([q, p]) => [q, py(p, 'i')]))

const qn = (q: string) => q.slice(1)
export const listed = (xs: string[]) => (xs.length === 1 ? xs[0]! : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
/** sufficiency.plain: smart quotes and odd spaces made plain, HTML comments left out. */
const plain = (text: string) => [...text].map((c) => PLAIN[c] ?? c).join('').replace(COMMENT, ' ')
const tokens = (text: string) => (text.match(WORD) ?? []).filter((t) => LETTER.test(t))
const oneLine = (text: string) => plain(text).split(/\s+/).filter(Boolean).join(' ')

/** (words left once placeholders are taken out, whether there was one). */
function placeholder(text: string): [number, boolean] {
  const t = plain(text)
  if (LOREM.test(t)) return [0, true]
  return [tokens(t.replace(PLACEHOLDERS, ' ')).length, PLACEHOLDER.test(t)]
}

const dkTail = (q: string) => (rules.core.includes(q)
  ? ` This is a core question, so it needs an answer before drafting starts: ${CORE_WHY[q]}.`
  : ' That is allowed for this question; the draft marks it open.')

/** sufficiency.is_dont_know. */
export const isDontKnow = (value: string) => DK.test(oneLine(value))

/** sufficiency.closed_answer: q6, the regulatory screen, a plain yes or no first; q8 a word that says how or to whom, or two
 *  words; q10 a yes or no, what and where, or two words. An answer that opens with a hedge is none of these. */
export function closedAnswer(q: string, value: string): boolean {
  const v = oneLine(value)
  const toks = tokens(v).map((t) => t.toLowerCase())
  if (!toks.length || HEDGE.test(v)) return false
  if (q === 'q6') return rules.yes_no.includes(toks[0]!)
  return toks.length >= 2 || (q === 'q10' && rules.yes_no.includes(toks[0]!)) || MARKERS[q]!.test(v)
}

/** sufficiency.answer_status. */
export function answerStatus(q: string, value?: string | null): [Status, string] {
  if (value == null || !value.trim()) return ['missing', 'Not answered.']
  const v = oneLine(value)
  if (isDontKnow(v)) return ['dont_know', 'The requester answered "I don\'t know".' + dkTail(q)]
  const [real, ph] = placeholder(v)
  if (ph && real === 0) return ['dont_know', 'The answer is a placeholder, read as "I don\'t know".' + dkTail(q)]
  if (rules.closed.includes(q) && !closedAnswer(q, v)) return ['dont_know', `The answer does not say ${CLOSED_ASK[q]}, so it reads as "I don't know".` + dkTail(q)]
  const need = rules.closed.includes(q) ? rules.min_closed_words : rules.min_answer_words
  if (real < need) return ['thin', `The answer has ${real ? `${real} word${real > 1 ? 's' : ''}` : 'no words'}; this question needs at least ${need}.`]
  return ['answered', 'The requester answered it.']
}

/** What the mock's documents carry: every section they cover is real (the mock has one kind of document). */
export interface MockDocument { covered: readonly string[]; names: string[] }

/** "H4 (Governing invariants) and H9 (Non-goals and action boundaries)": by id and the Standard's name, never a heading. */
const named = (sids: string[]) => listed(sids.map((s) => `${s} (${NAMES[s]})`))

function fromDocument(q: string, d: MockDocument): [string[], string] | undefined {
  if (rules.document_answers.includes(q)) {
    const n = d.names.length
    return n ? [[], `The request comes with ${n} document${n > 1 ? 's' : ''}, which answers it: something is written already.`] : undefined
  }
  const sids = Object.keys(SQ).filter((s) => SQ[s]!.includes(q) && d.covered.includes(s))
  return sids.length ? [sids, `The document covers it in ${named(sids)}.`] : undefined
}

function missingWhy(q: string, d?: MockDocument): string {
  if (!d) return 'Not answered.'
  if (rules.always_asked.includes(q)) return 'Not answered. This question is always put to the requester; a document cannot answer it.'
  if (rules.document_answers.includes(q)) return 'Not answered, and the request has no document with text.'
  return `Not answered, and the document has nothing for it: none of ${Object.keys(SQ).filter((s) => SQ[s]!.includes(q)).join(', ')}.`
}

export interface Check { met: boolean; blocking: string[]; summary: string; questions: Record<string, { status: Status; source: 'answer' | 'document' | null; sections: string[]; why: string }> }

/** sufficiency.check, on the answers and, with a document, the mock's document. */
export function check(answers: Record<string, string>, doc?: MockDocument): Check {
  const questions: Check['questions'] = {}
  for (const q of QIDS) {
    const [a, aWhy] = answerStatus(q, answers[q])
    const rec = (status: Status, source: 'answer' | 'document' | null, sections: string[], why: string) => { questions[q] = { status, source, sections, why } }
    const d = doc && !rules.always_asked.includes(q) ? fromDocument(q, doc) : undefined
    if (a === 'answered') rec('answered', 'answer', [], aWhy)
    else if (d) rec('from_document', 'document', d[0], d[1] + (a === 'dont_know' ? ' The requester answered "I don\'t know"; the document carries it.' : ''))
    else if (a === 'dont_know') rec('dont_know', 'answer', [], aWhy)
    else if (a === 'thin') rec('thin', 'answer', [], aWhy)
    else rec('missing', null, [], missingWhy(q, doc))
  }
  const blocking = QIDS.filter((q) => ['missing', 'thin'].includes(questions[q]!.status) || (questions[q]!.status === 'dont_know' && rules.core.includes(q)))
  return { met: !blocking.length, blocking, questions,
    summary: blocking.length ? `Not met: ${blocking.join(', ')} must be answered before drafting starts.` : 'Met: every question is answered or covered, and no core question is "I don\'t know".' }
}

interface Asked { id: string; qid: string; question: string; why: string }
interface Attempt { n: number; ok: boolean; material: string; at: string; followups: Asked[]; kind?: string; error?: string; flagged?: boolean }
interface Settled { mode: 'answered' | 'dismissed'; text: string; qid: string; question: string }

export interface SufficiencyDeps {
  log: (sid: string, kind: string, payload?: Record<string, unknown>) => void
  fingerprint: (text: string) => string
  /** The mock's document for a session (document doors with a document added), or undefined. */
  documentOf: (s: Session) => MockDocument | undefined
  /** Sessions whose check fails (the seed's reviewfail): as the stub's review-fails scenario. */
  failing: Set<string>
  /** Why a live check cannot start here, in the sidecar's words (preflight.live_checks), or undefined when it can. */
  liveBlocked: () => string | undefined
  /** A live check's call, where it can start: 'fails' as the claude stand-in of the checks refuses it (the recorded
   *  replies' live walk), else the mock answers as the stub would. */
  liveCall?: 'answers' | 'fails'
  /** A follow-up's answer or reason changed: a decision that unlocked the draft no longer does. */
  changed: (s: Session) => void
  /** How long a check runs in the mock before it ends (the sidecar's worker thread); the tests' fake timers advance it. */
  delayMs?: number
}

const refuse = (code: string, message: string) => ({ code, message })
const DOCUMENT_DOORS = ['document', 'combined']
const MADE_NO_CALL: readonly string[] = rules.made_no_call  // failures before any call (threshold.MADE_NO_CALL)
const WAITS = { brief: 'the brief waits', decision: 'the decision waits', draft: 'the full draft waits', check: 'the check for missing information waits' } as const
const key = (qid: string, question: string) => `${qid}|${question.split(/\s+/).filter(Boolean).join(' ').toLowerCase()}`

/** The sidecar's threshold.py for the mock: the state the screens show, the check (in the background), the follow-ups
 *  (carried over or kept across checks) and the gate. */
export function createSufficiency(deps: SufficiencyDeps) {
  const attempts = new Map<string, Attempt[]>()
  const dismissals = new Map<string, { review: number; material: string; reason: string; at: string }[]>()
  const settled = new Map<string, Map<string, Settled>>()
  const jobs = new Map<string, { n: number; since: string }>()
  const answersOf = (s: Session) => Object.fromEntries(s.answers.map((a) => [a.qid, a.text]))
  const docDoor = (s: Session) => DOCUMENT_DOORS.includes(s.door)
  /** sufficiency.material's fingerprint: the answers, and on a document door the documents (the mock's stand-in sha). */
  const material = (s: Session) => deps.fingerprint(JSON.stringify([QIDS.map((q) => answersOf(s)[q] ?? null), docDoor(s) ? s.sources.map((f) => f.sha256) : []]))
  /** The session's settled follow-ups, kept under the session from the first one on. */
  const doneOf = (s: Session) => {
    if (!settled.has(s.id)) settled.set(s.id, new Map<string, Settled>())
    return settled.get(s.id)!
  }

  const items = (s: Session, a: Attempt, current: boolean): FollowUp[] => a.followups.map((f) => {
    const row = doneOf(s).get(`R${a.n}:${f.id}`)
    return { ...f, status: row ? row.mode : 'open', current, ...(row?.mode === 'answered' ? { answer: row.text } : row?.mode === 'dismissed' ? { reason: row.text } : {}) }
  })

  function state(s: Session): Sufficiency {
    const doc = docDoor(s) ? deps.documentOf(s) : undefined
    const cur = material(s)
    const runs = attempts.get(s.id) ?? []
    const onCur = runs.filter((r) => r.material === cur)
    const ok = onCur.filter((r) => r.ok)
    const failed = onCur.filter((r) => !r.ok)
    const called = failed.filter((r) => !MADE_NO_CALL.includes(r.kind ?? ''))
    const dis = (dismissals.get(s.id) ?? []).filter((d) => d.material === cur)
    const governing = ok.at(-1)
    const review: Review = { state: governing ? 'current' : called.length && dis.length ? 'dismissed' : failed.length ? 'failed' : runs.length ? 'stale' : 'none',
      mode: s.rehearsal ? 'rehearsal' : 'live', failures: called.length, can_dismiss: false,
      on_material: onCur.filter((r) => r.ok || !MADE_NO_CALL.includes(r.kind ?? '')).length, cap: rules.max_per_material }
    if (review.state === 'dismissed') review.reason = dis.at(-1)!.reason
    if ((review.state === 'failed' || review.state === 'dismissed') && failed.length) {
      review.error = failed.at(-1)!.error ?? rules.failed
      review.error_kind = failed.at(-1)!.kind
    }
    review.can_dismiss = review.state === 'failed' && called.length >= rules.fails_before_dismiss
    const shown = governing ?? [...runs].reverse().find((r) => r.ok)
    let followups: FollowUp[] = []
    if (shown) {
      Object.assign(review, { review: shown.n, at: shown.at, model_id: s.rehearsal ? 'rehearsal-replay' : 'claude-sonnet-5-5', rubric_version: 1, seconds: 0,
        ...(s.rehearsal ? { cost_usd: 0 } : {}),
        // review.json's material_flagged and empty_from_flagged, in the sidecar's words (threshold.FLAGGED, EMPTY_FROM_FLAGGED)
        ...(shown.flagged ? { flagged: shown.followups.length ? rules.flagged : rules.empty_from_flagged } : {}) })
      followups = items(s, shown, shown === governing)
    }
    // Kept: what was settled in any other check, the latest of each question, unless the governing check asks it again.
    const taken = new Set(followups.filter((f) => f.current).map((f) => key(f.qid, f.question)))
    const kept = new Map<string, FollowUp>()
    for (const r of runs) {
      if (!r.ok || r === governing) continue
      for (const f of items(s, r, false)) if (f.status !== 'open' && !taken.has(key(f.qid, f.question))) kept.set(key(f.qid, f.question), { ...f, id: `R${r.n}.${f.id}`, kept: true })
    }
    const job = jobs.get(s.id)
    if (job) Object.assign(review, { state: 'running', running: { review: job.n, since: job.since } })
    const th = check(answersOf(s), doc)
    const out: Sufficiency = {
      threshold: { met: th.met, blocking: th.blocking, summary: th.summary, rules_version: rules.rules_version,
        questions: QIDS.map((q) => ({ qid: q, status: th.questions[q]!.status, ...(th.questions[q]!.source ? { source: th.questions[q]!.source! } : {}),
          sections: th.questions[q]!.sections, why: th.questions[q]!.why, core: rules.core.includes(q), blocks: th.blocking.includes(q) })),
        document: { door: docDoor(s), sources: s.sources.length > 0, read: docDoor(s) && s.sources.length > 0 } },
      review, followups, kept: [...kept.values()], gate: { ok: true },
      ...(s.rehearsal && runs.length ? { checks_cost_usd: 0 } : {})
    }
    out.gate = gateOf(s, out)
    const block = thresholdBlock(s, out, 'brief')
    if (block) out.threshold.block = block
    return out
  }

  /** threshold.threshold_block: what stops the threshold, in one plain line with the fix, in the rules' own terms. */
  function thresholdBlock(s: Session, st: Sufficiency, waits: keyof typeof WAITS): { code: string; message: string } | undefined {
    const d = st.threshold.document
    if (d.door && !d.sources) return { code: 'document_missing', message: 'Add the document first, then read it: the check reads what it covers.' }
    if (d.door && !d.read) return { code: 'document_not_read', message: 'Read the document first: the check needs to know what it covers.' }
    if (st.threshold.met) return undefined
    const qs = st.threshold.blocking
    const first = qs[0]!
    const why = st.threshold.questions.find((q) => q.qid === first)!.why
    return { code: 'threshold_not_met', message: qs.length === 1
      ? `Question ${qn(first)} needs an answer before drafting starts, so ${WAITS[waits]}. ${why} Answer question ${qn(first)}.`
      : `Questions ${listed(qs.map(qn))} need answers before drafting starts, so ${WAITS[waits]}; start with question ${qn(first)}. Question ${qn(first)}: ${why}` }
  }

  /** threshold._gate. */
  function gateOf(s: Session, st: Sufficiency): Sufficiency['gate'] {
    const block = thresholdBlock(s, st, 'decision')
    if (block) return { ok: false, ...block, ...(block.code === 'threshold_not_met' ? { fix: st.threshold.blocking[0] } : {}) }
    const rv = st.review
    if (rv.state === 'running') return { ok: false, code: 'review_running', message: 'The check for missing information is running. It goes on if you leave this screen; come back to see its follow-up questions.' }
    if (rv.state === 'none') return { ok: false, code: 'review_needed', message: 'Check for missing information before the decision: an AI model reads what was said and may ask follow-up questions.' }
    if (rv.state === 'stale') return { ok: false, code: 'review_stale', message: `${st.threshold.document.door ? 'An answer or the document' : 'An answer'} changed after the check for missing information, so it is out of date. Check for missing information again.` }
    if (rv.state === 'failed') {
      // It never started: its own words say so, then the fix (threshold._gate).
      if (rv.error_kind === 'not_ready') return { ok: false, code: 'review_failed', message: `${rv.error ?? ''} Fix that, then check again.` }
      if (MADE_NO_CALL.includes(rv.error_kind ?? '')) return { ok: false, code: 'review_failed', message: `The check for missing information did not run. ${rv.error ?? ''}` }
      const more = rv.can_dismiss ? ' You may also go on without it by recording why.' : ''
      return { ok: false, code: 'review_failed', message: `The check for missing information did not finish. ${rv.error ?? ''}${more}` }
    }
    const open = st.followups.filter((f) => f.current && f.status === 'open').map((f) => f.id)
    if (open.length) return { ok: false, code: 'followups_unsettled', message: `${open.length === 1 ? 'Follow-up question' : 'Follow-up questions'} ${listed(open)} ${open.length === 1 ? 'still needs' : 'still need'} the requester’s answer, or your reason for dismissing ${open.length === 1 ? 'it' : 'them'}.` }
    return { ok: true }
  }

  function followup(s: Session, id: string) {
    const st = state(s)
    const f = st.followups.find((x) => x.id === id)
    if (!f) throw refuse('not_found', `There is no follow-up question ${id} in this session.`)
    if (!f.current) throw refuse('review_stale', 'This follow-up question is from a check that is out of date. Check for missing information again, then answer its questions.')
    return { st, f, n: st.review.review! }
  }

  function keep(s: Session, ref: string, value: Settled) {
    const done = doneOf(s)
    const before = done.get(ref)
    done.set(ref, value)
    settled.set(s.id, done)
    if (!before || before.mode !== value.mode || before.text !== value.text) deps.changed(s)
  }

  const oneLine = (reason: unknown, what: string): string => {
    if (typeof reason !== 'string' || !reason.trim()) throw refuse('missing', `Please give the ${what}.`)
    if (/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(reason.trim())) throw refuse('bad_value', `The ${what} must be on one line.`)
    if (reason.trim().length > 300) throw refuse('bad_value', `The ${what} is too long; keep it under 300 characters.`)
    return reason.trim()
  }

  /** threshold._finish: the check that ended, recorded (with any settlement carried over to its questions). */
  /** The follow-ups the request carries (threshold.request_followups), as a key to compare. */
  const requestOf = (s: Session) => { const st = state(s); return JSON.stringify([...st.followups.filter((f) => f.current), ...st.kept].map((f) => [f.id, f.qid, f.question, f.status, f.answer ?? f.reason ?? null])) }

  function finish(s: Session, a: Attempt) {
    // A decision recorded so far is on these: a new check stales it only if they change (threshold._finish).
    const before = a.ok ? requestOf(s) : ''
    const list = attempts.get(s.id) ?? []
    list.push(a)
    attempts.set(s.id, list)
    const mode = s.rehearsal ? 'rehearsal' : 'live'
    const cost = s.rehearsal ? 0 : null
    if (!a.ok) { deps.log(s.id, 'review_failed', { review: a.n, error_kind: a.kind, material_sha256: a.material, mode, cost_usd: cost, seconds: 0 }); return }
    deps.log(s.id, 'review_run', { review: a.n, followups: a.followups.length, dropped: 0, rubric_version: 1, model_id: s.rehearsal ? 'rehearsal-replay' : 'claude-sonnet-5-5',
      effort: 'medium', cost_usd: cost, seconds: 0, material_sha256: a.material, mode })
    const latest = new Map<string, { ref: string; row: Settled }>()
    for (const [ref, row] of doneOf(s)) if (ref.includes(':')) latest.set(key(row.qid, row.question), { ref, row })
    for (const f of a.followups) {
      const hit = latest.get(key(f.qid, f.question))
      if (!hit) continue
      doneOf(s).set(`R${a.n}:${f.id}`, { ...hit.row })
      settled.set(s.id, doneOf(s))
      deps.log(s.id, hit.row.mode === 'answered' ? 'followup_answered' : 'followup_dismissed', { review: a.n, id: f.id, qid: f.qid, chars: hit.row.text.length,
        carried_from: Number(hit.ref.split(':')[0]!.slice(1)), ...(hit.row.mode === 'answered' ? { dont_know: DK.test(hit.row.text) } : {}) })
    }
    if (requestOf(s) !== before) deps.changed(s)
  }

  return {
    state,
    thresholdBlock: (s: Session, waits: keyof typeof WAITS) => thresholdBlock(s, state(s), waits),
    gate: (s: Session) => state(s).gate,
    /** The follow-ups the request and the fingerprint carry: the current check's, then those kept from earlier ones. */
    current: (s: Session) => { const st = state(s); return [...st.followups.filter((f) => f.current), ...st.kept] },

    review(s: Session, seeding = false): Sufficiency {
      if (!seeding && !['tell', 'brief', 'decision'].includes(s.stop)) throw refuse('review_closed', `The check for missing information is made before the decision, and this session is at ${s.stop.charAt(0).toUpperCase() + s.stop.slice(1)}.`)
      if (jobs.has(s.id)) throw refuse('review_running', 'The check for missing information is already running for this session. Wait for it to end; it goes on if you leave this screen.')
      const st = state(s)
      const block = thresholdBlock(s, st, 'check')
      if (block) throw refuse(block.code, block.message)
      if (st.review.on_material >= rules.max_per_material)
        throw refuse('review_cap', `The check has run ${rules.max_per_material} times on the answers and documents as they are now, so it is not run again on them. Change an answer or a document to check again${st.review.can_dismiss ? ', or go on without it by recording why' : ''}.`)
      const n = (attempts.get(s.id) ?? []).length + 1
      const mat = material(s)
      // A live check where the live model cannot be called (as threshold._setup: preflight.live_checks) fails at once, no call.
      const blocked = s.rehearsal ? undefined : deps.liveBlocked()
      if (blocked) { finish(s, { n, ok: false, material: mat, at: new Date().toISOString(), followups: [], kind: 'not_ready', error: `${rules.not_ready} ${blocked}` }); return state(s) }
      const fail = deps.failing.has(s.id) || (!s.rehearsal && deps.liveCall === 'fails')
      const doc = docDoor(s) && s.sources.length > 0
      const fu = fail ? [] : (doc ? rules.followups.document : rules.followups.answers).map((f) => ({ id: f.id, qid: f.qid, question: f.question, why: f.why }))
      // As the review: instruction-like words in the material (ingest's INJECTION_RX), the mock's document's own line included.
      const flagged = s.answers.some((a) => instructionLike(a.text)) || (doc && !!deps.documentOf(s))
      const attempt: Attempt = { n, ok: !fail, material: mat, at: new Date().toISOString(), followups: fu, ...(fail ? { kind: 'call_failed', error: s.rehearsal ? rules.failed_rehearsal : rules.failed } : { flagged }) }
      if (seeding) { finish(s, attempt); return state(s) }
      jobs.set(s.id, { n, since: attempt.at })
      setTimeout(() => { jobs.delete(s.id); finish(s, attempt) }, deps.delayMs ?? 300)
      return state(s)
    },

    answer(s: Session, id: string, text: string | null, notes: (qid: string, text: string) => Sufficiency['notes']): Sufficiency {
      const { f, n } = followup(s, id)
      const clean = text ? normalise(text) : text
      const answer = clean && clean.trim() ? clean.trim() : "I don't know"
      if (answer.length > 20_000) throw refuse('bad_value', 'That answer is too long; keep it under 20000 characters.')
      keep(s, `R${n}:${f.id}`, { mode: 'answered', text: answer, qid: f.qid, question: f.question })
      deps.log(s.id, 'followup_answered', { review: n, id: f.id, qid: f.qid, chars: answer.length, dont_know: DK.test(answer) })
      return { ...state(s), notes: notes(f.qid, answer) }
    },

    dismiss(s: Session, id: string, reason: unknown): Sufficiency {
      const { f, n } = followup(s, id)
      const r = oneLine(reason, 'reason for dismissing the follow-up question')
      keep(s, `R${n}:${f.id}`, { mode: 'dismissed', text: r, qid: f.qid, question: f.question })
      deps.log(s.id, 'followup_dismissed', { review: n, id: f.id, qid: f.qid, chars: r.length })
      return state(s)
    },

    dismissReview(s: Session, reason: unknown): Sufficiency {
      const st = state(s)
      if (st.review.state !== 'failed' || !st.review.can_dismiss)
        throw refuse('review_not_failed', `Going on without the check for missing information is possible only after it has failed ${rules.fails_before_dismiss} times on the answers and documents as they are now.`)
      const r = oneLine(reason, 'reason for going on without the check')
      const last = (attempts.get(s.id) ?? []).filter((a) => !a.ok && a.material === material(s) && !MADE_NO_CALL.includes(a.kind ?? '')).at(-1)!
      const list = dismissals.get(s.id) ?? []
      list.push({ review: last.n, material: material(s), reason: r, at: new Date().toISOString() })
      dismissals.set(s.id, list)
      deps.log(s.id, 'review_dismissed', { review: last.n, chars: r.length, material_sha256: material(s) })
      return state(s)
    },

    /** The seed: a check already made on the session (its follow-ups answered or dismissed, or left open), or failures. */
    seed(s: Session, how: 'settled' | 'open' | 'failed') {
      if (how === 'failed') {
        deps.failing.add(s.id)
        for (let i = 0; i < rules.fails_before_dismiss; i++) this.review(s, true)
        return
      }
      const st = this.review(s, true)
      if (how === 'settled') {
        st.followups.forEach((f, i) => {
          const value: Settled = i === st.followups.length - 1 ? { mode: 'dismissed', text: 'Not known yet; the Eval Owner will set a target.', qid: f.qid, question: f.question }
            : { mode: 'answered', text: i === 0 ? 'Sending to a landlord would breach the client’s confidentiality terms.' : 'It stays in the UK and Ireland; no client term is known yet.', qid: f.qid, question: f.question }
          doneOf(s).set(`R${st.review.review}:${f.id}`, value)
          settled.set(s.id, doneOf(s))
        })
      }
    }
  }
}

/** validate.normalise_text: every line end as "\n", other controls but tab removed. */
export const normalise = (t: string): string => t.replace(/\r\n|[\r\u0085\u2028\u2029\u000b\u000c]/g, '\n').replace(/[\u0000-\u0008\u000e-\u001f\u007f-\u009f]/g, '')

export type MockSufficiency = ReturnType<typeof createSufficiency>
