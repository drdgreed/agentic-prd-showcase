// The browser mock's answer checks, with the patterns of interview.py (DK, T6_RX, JUDGMENT_RX, screen_t6) and
// ingest.py (INJECTION_RX) as fixtures/script.json carries them (scripts/make_mock_fixtures.py), and the sidecar's own
// words (service/adapter.py MESSAGES). D29: until subtask T3 escapes
// answers in the intake record, an answer with a line starting '#', or a '|' or line break in the answers the record
// puts in a table (questions 3, 5, 6 and 7), would make every full draft fail its checks, so it is refused.
import type { CheckResult } from '../../shared/bridge'
import script from './fixtures/script.json'

export const DONT_KNOW = "I don't know"
export const MAX_ANSWER = 20_000

export const DK = new RegExp(script.patterns.dont_know, 'is')  // re.I | re.S, as interview.DK
export const T6_RX = new RegExp(script.patterns.t6, 'i')
export const T6_QUESTIONS = ['q1', 'q3', 'q5', 'q6']
const JUDGMENT_RX = new RegExp(script.patterns.judgment, 'i')
const INJECTION_RX = new RegExp(script.patterns.injection, 'i')

/** interview.screen_t6: the questions it reads, then each follow-up the requester answered (by its id). */
export function screenT6(answers: Record<string, string>, followups: readonly { id: string; status: string; answer?: string }[] = []): string[] {
  const hit = (v: string) => T6_RX.test(v) && !DK.test(v)
  return [...T6_QUESTIONS.filter((q) => hit(answers[q] ?? '')), ...followups.filter((f) => f.status === 'answered' && hit(f.answer ?? '')).map((f) => f.id)]
}
const HEADING_RX = /^[ \t]*#/m
const TABLE_QUESTIONS = ['q3', 'q5', 'q6', 'q7']

export const MESSAGES = {
  dont_know: 'Recorded as "I don\'t know". The draft will mark this question open; nobody will press for an answer.',
  t6: 'Because this describes a decision about people, Legal and the Data Protection Officer review it first. That step is mandatory.',
  instruction_like: 'Worded like an instruction; kept as written for a person to review.',
  heading_like: 'A line of this answer starts with "#", which the intake record would read as a heading. Reword it: for example "Number 1 priority is…" instead of "#1 priority is…", or "Number of tenants" instead of "# of tenants".',
  breaks_table: 'The intake record puts this answer in a table, so it must be one line with no "|". Join the lines, and write "or" or "/" instead of "|".'
} as const

export function check(qid: string, text: string): CheckResult {
  const v = text.trim()
  const dont_know = !v || DK.test(v)
  const judgment = !!v && JUDGMENT_RX.test(v)
  const t6 = !!v && T6_QUESTIONS.includes(qid) && T6_RX.test(v) && !DK.test(v)
  const instruction_like = !!v && INJECTION_RX.test(v)
  const heading_like = HEADING_RX.test(v)
  const breaks_table = TABLE_QUESTIONS.includes(qid) && /[|\n\r]/.test(v)
  const on = { dont_know, t6, instruction_like, heading_like, breaks_table }
  // As the adapter: the refusal travels in `refusal`; the messages are the other flags' words, in the sidecar's order.
  const messages = (['dont_know', 't6', 'instruction_like', 'heading_like', 'breaks_table'] as const).filter((f) => on[f]).map((f) => MESSAGES[f])
  return { dont_know, judgment, refusal: judgment ? script.refusal : undefined, t6, instruction_like, heading_like, breaks_table, messages }
}

/** The sidecar's words for an answer it refuses to save, or undefined when the answer is fine. */
export function breaksRecord(c: CheckResult): string | undefined {
  const words = [c.heading_like && MESSAGES.heading_like, c.breaks_table && MESSAGES.breaks_table].filter(Boolean)
  return words.length ? words.join(' ') : undefined
}
