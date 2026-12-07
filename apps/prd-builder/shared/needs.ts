// "What the full draft will need" (plan §2, brief item 3c), worded in one place so the
// desktop app (electron/main/adapt.ts) and the browser mock say exactly the same thing.
//
// D21: before the run the app states only facts — which answers the decisions-about-people
// screen matched (a word match, not a judgment), how many documents, which answers were
// "I don't know". Everything else is worded "If the Risk Officer finds…, the draft will
// need…": the app never classifies the idea. Names the draft always needs are shown
// [open] and are never filled in by the app.
import type { Need } from './bridge'

export interface NeedsFacts {
  /** Questions whose answers the T6 screen matched (interview.screen_t6; preview.t6_qids), e.g. ['q6'], and the
   *  follow-ups whose answers it matched, by id (e.g. 'F1', or 'R1.F2' kept from an earlier check). */
  t6: string[]
  /** Questions answered "I don't know", e.g. ['q3', 'q9']. */
  dont_know: string[]
  /** Documents added to the session. */
  sources: number
}

export const ALWAYS_NEEDED = ['Sponsor', 'Eval Owner', 'Legal contact', 'Vendor services'] as const

export const CONDITIONALS = [
  'If the Risk Officer finds any of the seven triggers, the draft will need the Full form: more depth and named owners.',
  'If the Risk Officer finds personal data, the draft will need a privacy screening.',
  'If the Risk Officer finds it runs in more than one place, the draft will need one compliance row for each place.',
  'If the Risk Officer finds it talks to clients or acts on its own, the draft will need a reliability target.'
] as const

const number = (qid: string) => qid.replace(/^q/, '')

/** "question 6", "questions 1 and 6", "questions 2, 5 and 9" */
export function questionList(qids: string[]): string {
  const n = qids.map(number)
  if (n.length === 1) return `question ${n[0]}`
  return `questions ${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const inWords = (n: number) => WORDS[n] ?? String(n)

export function needsFrom(f: NeedsFacts): Need[] {
  const out: Need[] = []
  // Facts only (D21): what the words matched, never what the idea is.
  if (f.t6.length) {
    const one = f.t6.length === 1
    const qs = f.t6.filter((x) => /^q\d+$/.test(x))
    const fus = f.t6.filter((x) => !/^q\d+$/.test(x))
    const to = [qs.length ? questionList(qs) : '', fus.length ? `follow-up${fus.length > 1 ? 's' : ''} ${fus.length > 1 ? `${fus.slice(0, -1).join(', ')} and ${fus.at(-1)}` : fus[0]}` : '']
    out.push({
      kind: 'fact',
      text: `Your answer${one ? '' : 's'} to ${to.filter(Boolean).join(' and ')} mention${one ? 's' : ''} words linked to decisions about people, so Legal and the Data Protection Officer review this first.`
    })
  }
  if (f.dont_know.length) {
    const one = f.dont_know.length === 1
    out.push({
      kind: 'fact',
      text: `You said “I don’t know” to ${questionList(f.dont_know)}, so the draft marks ${one ? 'it' : 'them'} open for a named person to answer.`
    })
  }
  if (f.sources >= 2) {
    out.push({ kind: 'fact', text: `You gave ${inWords(f.sources)} documents; the draft names which one each statement comes from.` })
  }
  for (const text of CONDITIONALS) out.push({ kind: 'conditional', text })
  for (const name of ALWAYS_NEEDED) {
    out.push({ kind: 'always', text: `${name} [open]`, because: 'Always needed, and named by a person — never by the app' })
  }
  return out
}
