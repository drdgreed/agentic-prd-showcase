// The answer flow shared by "one at a time" and "all on one page" (design record §4).
// Both views read and write the same drafts, so switching between them loses nothing.
// Pure: the screens do the bridge calls and hand the results to `flowReducer`.
import type { Answer, CheckResult } from '../../../shared/bridge'
import { BREAKS_HEADING, BREAKS_TABLE, DONT_KNOW, MAX_ANSWER } from './words'

export type AnswerView = 'guided' | 'form'

/** What the checks said about one answer, kept with the exact words they were about. */
export interface Note {
  text: string
  refusal?: string
  t6: boolean
  instruction: boolean
}

export interface Flow {
  /** Question ids in the order they are asked (all ten, or only the missing ones). */
  order: string[]
  /** Position in `order` on the one-at-a-time view. */
  at: number
  view: AnswerView
  /** The AI notice has its own screen before question 1, shown once. */
  noticeSeen: boolean
  drafts: Record<string, string>
  /** What the session has recorded for each question. */
  saved: Record<string, string>
  notes: Record<string, Note>
  /** Answers that were not saved, with why (D29: they would break the intake record; or too long), for the exact words. */
  blocked: Record<string, { text: string; message: string }>
}

/** 'stay': a new note to read; 'unsaved': the words were not saved and need rewording. */
export type Move = 'stay' | 'unsaved' | 'next' | 'done'

export type FlowAction =
  | { type: 'type'; qid: string; text: string }
  | { type: 'begin' }
  | { type: 'go'; at: number }
  | { type: 'view'; view: AnswerView }
  | { type: 'checked'; qid: string; text: string; result: CheckResult }
  | { type: 'blocked'; qid: string; text: string; message: string }

// interview.py's DK: the answers the Assembler reads as "I don't know".
const DK = /^\s*(i don'?t know|don'?t know|not sure|unsure|no idea|\?)\s*[.!]?\s*$/i
/** A don't-know typed with a curly apostrophe ("I don’t know"), which interview.py's DK would not match. */
const curlyDontKnow = (t: string): boolean => /[’‘]/.test(t) && DK.test(t.replace(/[’‘]/g, "'"))
/** A blank answer is recorded as "I don't know", as interview_live does; a curly one is saved as the straight one. */
export const recorded = (draft: string): string => (draft.trim() === '' || curlyDontKnow(draft) ? DONT_KNOW : draft.trim())
/** What goes to `sessions.saveAnswer`: null for a blank, so the sidecar records "I don't know". */
export const toSave = (draft: string): string | null => (draft.trim() === '' ? null : recorded(draft))
export const isDontKnow = (text: string): boolean => DK.test(text) || curlyDontKnow(text)

export const NO_FLAGS: CheckResult = { dont_know: true, judgment: false, t6: false, instruction_like: false, heading_like: false, breaks_table: false, messages: [] }

/** Why the sidecar would refuse to save these words (D29), in its own words where it gave them; else undefined. */
export function breakMessage(r: CheckResult): string | undefined {
  if (!r.heading_like && !r.breaks_table) return undefined
  const said = r.messages.filter((m) => /intake record/i.test(m))
  return said.length ? said.join(' ') : [r.heading_like && BREAKS_HEADING, r.breaks_table && BREAKS_TABLE].filter(Boolean).join(' ')
}

/** Over the sidecar's limit: say by how much, so the requester knows what to cut. */
export function tooLong(text: string): string | undefined {
  const n = text.length
  if (n <= MAX_ANSWER) return undefined
  const f = (x: number) => x.toLocaleString('en-GB')
  return `This answer is ${f(n)} characters, and the limit is ${f(MAX_ANSWER)}. Shorten it by ${f(n - MAX_ANSWER)} characters, then go on.`
}

export function noteFrom(text: string, r: CheckResult): Note | undefined {
  const refusal = r.judgment ? r.refusal : undefined
  if (!refusal && !r.t6 && !r.instruction_like) return undefined
  return { text, refusal, t6: r.t6, instruction: r.instruction_like }
}

/** Notes for answers already recorded, when a session is reopened: the flags say which, the script gives the refusal. */
export function noteFromFlags(a: Answer, refusal?: string): Note | undefined {
  const t6 = a.flags.includes('t6')
  const instruction = a.flags.includes('instruction_like')
  const judged = a.flags.includes('judgment') ? refusal : undefined
  return t6 || instruction || judged ? { text: a.text, t6, instruction, ...(judged ? { refusal: judged } : {}) } : undefined
}

export function initFlow(order: string[], view: AnswerView, answers: Answer[] = [], refusal?: string): Flow {
  const saved: Record<string, string> = {}
  const notes: Record<string, Note> = {}
  for (const a of answers) {
    if (!order.includes(a.qid)) continue
    saved[a.qid] = a.text
    const n = noteFromFlags(a, refusal)
    if (n) notes[a.qid] = n
  }
  const open = order.findIndex((q) => saved[q] === undefined)
  return {
    order,
    at: open === -1 ? Math.max(0, order.length - 1) : open,
    view,
    noticeSeen: view === 'form' || Object.keys(saved).length > 0,
    drafts: { ...saved },
    saved,
    notes,
    blocked: {}
  }
}

/** The flow with what was kept when Tell us was left (app/kept.ts, D47): the words as typed, and for words the checks
 *  refused, why; one at a time opens at the first of those. */
export function withKept(f: Flow, kept: ReadonlyMap<string, { text: string; message?: string }>): Flow {
  const mine = f.order.filter((q) => kept.has(q))
  if (!mine.length) return f
  const drafts = { ...f.drafts }
  const blocked = { ...f.blocked }
  for (const q of mine) {
    const k = kept.get(q)!
    drafts[q] = k.text
    if (k.message) blocked[q] = { text: recorded(k.text), message: k.message }
  }
  const refused = mine.find((q) => kept.get(q)!.message)
  return { ...f, drafts, blocked, noticeSeen: true, at: refused ? f.order.indexOf(refused) : f.at }
}

/** The refusal for the words on screen, if these exact words were refused. */
export const blockedFor = (f: Flow, qid: string): { text: string; message: string } | undefined => {
  const b = f.blocked[qid]
  return b && b.text === recorded(f.drafts[qid] ?? '') ? b : undefined
}

/** Whether the words on screen differ from what the session has recorded. */
export const needsSave = (f: Flow, qid: string): boolean => f.saved[qid] !== recorded(f.drafts[qid] ?? '')

/** Move on, or on the last question, finish. */
export const onward = (f: Flow, qid: string): Move => (f.order.indexOf(qid) >= f.order.length - 1 ? 'done' : 'next')

/** After an answer is checked: stay so a new note is read, otherwise move on. A note already shown for the same words never stops you twice. */
export function moveAfter(f: Flow, qid: string, text: string, r: CheckResult): Move {
  const note = noteFrom(text, r)
  if (note && f.notes[qid]?.text !== text) return 'stay'
  return onward(f, qid)
}

export function flowReducer(f: Flow, a: FlowAction): Flow {
  switch (a.type) {
    case 'type':
      return { ...f, drafts: { ...f.drafts, [a.qid]: a.text } }
    case 'begin':
      return { ...f, noticeSeen: true }
    case 'go':
      return { ...f, at: Math.min(Math.max(0, a.at), f.order.length - 1) }
    case 'view':
      return { ...f, view: a.view, noticeSeen: f.noticeSeen || a.view === 'form' }
    case 'checked': {
      const move = moveAfter(f, a.qid, a.text, a.result)
      const notes = { ...f.notes }
      const note = noteFrom(a.text, a.result)
      if (note) notes[a.qid] = note
      else delete notes[a.qid]
      const at = f.view === 'guided' && move === 'next' ? f.order.indexOf(a.qid) + 1 : f.at
      const blocked = { ...f.blocked }
      delete blocked[a.qid]
      return { ...f, at, notes, blocked, drafts: { ...f.drafts, [a.qid]: a.text }, saved: { ...f.saved, [a.qid]: a.text } }
    }
    case 'blocked':
      return { ...f, blocked: { ...f.blocked, [a.qid]: { text: a.text, message: a.message } } }
  }
}

export const recordedCount = (f: Flow): number => f.order.filter((q) => f.saved[q] !== undefined).length

/** Question 10 answered yes: offer "Add the document" (design record §4). */
export const saysYes = (text: string): boolean => /^\s*(yes|yeah|yep|we do|we have|there is|there are|there's)\b/i.test(text)
