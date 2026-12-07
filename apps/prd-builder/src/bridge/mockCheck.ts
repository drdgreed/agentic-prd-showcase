// The browser mock's answer checks, with the patterns of interview.py (DK, T6_RX, JUDGMENT_RX, screen_t6) and
// ingest.py (INJECTION_RX) as fixtures/script.json carries them (scripts/make_mock_fixtures.py), and the sidecar's own
// words (service/adapter.py MESSAGES). Symbols such as "#" and "|" raise no flag: the record writes them escaped (B78).
import type { CheckResult } from '../../shared/bridge'
import script from './fixtures/script.json'

export const DONT_KNOW = "I don't know"
export const MAX_ANSWER = 20_000

export const DK = new RegExp(script.patterns.dont_know, 'is')  // re.I | re.S, as interview.DK
export const T6_RX = new RegExp(script.patterns.t6, 'i')
export const T6_QUESTIONS = ['q1', 'q3', 'q5', 'q6']
/** interview.Q6_YES: a plain yes to question 6 (decisions about people) routes to Legal and the DPO, whatever words follow. */
export const Q6_YES = new RegExp('^' + script.patterns.q6_yes, 'i')  // re.match: from the start
/** One answer's T6 verdict, as interview.screen_t6 reads it: the pattern, or a plain yes on question 6, unless it reads as "I don't know". */
export const t6Hit = (qid: string, v: string) => (T6_RX.test(v) || (qid === 'q6' && Q6_YES.test(v))) && !DK.test(v)
const JUDGMENT_RX = new RegExp(script.patterns.judgment, 'i')
const INJECTION_RX = new RegExp(script.patterns.injection, 'i')

/** interview.screen_t6: the questions it reads, then each follow-up the requester answered (by its id). */
export function screenT6(answers: Record<string, string>, followups: readonly { id: string; status: string; answer?: string }[] = []): string[] {
  const hit = (v: string) => T6_RX.test(v) && !DK.test(v)
  return [...T6_QUESTIONS.filter((q) => t6Hit(q, answers[q] ?? '')), ...followups.filter((f) => f.status === 'answered' && hit(f.answer ?? '')).map((f) => f.id)]
}

export const MESSAGES = {
  dont_know: 'Recorded as "I don\'t know". The draft will mark this question open; nobody will press for an answer.',
  t6: 'Because this describes a decision about people, Legal and the Data Protection Officer review it first. That step is mandatory.',
  instruction_like: 'Worded like an instruction; kept as written for a person to review.'
} as const

/** The core questions (sufficiency.CORE): the brief is not made while one is open or thin. */
export const CORE = ['q1', 'q2', 'q4', 'q6', 'q7']
const YES_NO = /^(yes|no|yeah|yep|yup|nope|nah|y|n|true|false|not|never|none|nothing|nobody|neither|correct)\b/i

/** sufficiency.answer_status in brief (the mock's words, the sidecar's rule): the browser mock has no Python. */
export function answerStatus(qid: string, v: string): NonNullable<CheckResult['answer']> {
  const core = CORE.includes(qid)
  const words = v.split(/\s+/).filter(Boolean).length
  const [status, why] = !v ? ['missing', 'Not answered.'] as const
    : DK.test(v) || (qid === 'q6' && !YES_NO.test(v)) ? ['dont_know', 'This reads as "I don\'t know".'] as const
    : words < (qid === 'q6' ? 1 : 2) ? ['thin', 'The answer is too short to rely on.'] as const
    : ['answered', 'The requester answered it.'] as const
  return { status, why, core, ok: status === 'answered' || !core }
}

export function check(qid: string, text: string): CheckResult {
  const v = text.trim()
  const dont_know = !v || DK.test(v)
  const judgment = !!v && JUDGMENT_RX.test(v)
  const t6 = !!v && T6_QUESTIONS.includes(qid) && t6Hit(qid, v)
  const instruction_like = !!v && INJECTION_RX.test(v)
  const on = { dont_know, t6, instruction_like }
  // As the adapter: the refusal travels in `refusal`; the messages are the other flags' words, in the sidecar's order.
  const messages = (['dont_know', 't6', 'instruction_like'] as const).filter((f) => on[f]).map((f) => MESSAGES[f])
  return { dont_know, judgment, refusal: judgment ? script.refusal : undefined, t6, instruction_like, messages, answer: answerStatus(qid, v) }
}
