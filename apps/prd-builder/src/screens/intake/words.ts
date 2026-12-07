// Fixed words for the intake screens (design record §7, §10). The notice and the
// refusal are not here: they come from interview.py through `interview.script`,
// so the screens show them exactly as the Assembler says them.

/** Short names for the ten questions, for the "Answers so far" list and the coverage map. */
export const SHORT: Record<string, string> = {
  q1: 'The task',
  q2: 'Who does it today',
  q3: 'Systems and data',
  q4: 'What it must never do',
  q5: 'Who is affected',
  q6: 'Decisions about people',
  q7: 'Where it runs',
  q8: 'Talks to people, or works in the background',
  q9: 'How you’d know it works',
  q10: 'Anything written already'
}

export const shortName = (qid: string): string => SHORT[qid] ?? qid

/** "q4" → 4. */
export const qnum = (qid: string): number => Number(qid.replace(/^q/, ''))

export const LEGAL =
  'Legal and the Data Protection Officer review this first. It’s a required step for ideas involving decisions about people, not a judgment of the idea.'

// B78: the warning for words that read like an instruction to the AI (a prompt-injection attempt): kept as evidence, never followed.
export const INSTRUCTION_HEAD = 'Warning: this line reads like an instruction to the AI'
export const INSTRUCTION_HEAD_ANSWER = 'Warning: some of this text reads like an instruction to the AI'
export const INSTRUCTION = 'PRD Builder kept it as written and did not act on it. Please have a person check it before you go on.'

export const CONTINUE = 'The questions continue.'

export const DONT_KNOW = "I don't know"

// The questions that need a real answer before the brief (B35; the Assembler's sufficiency.py CORE): these four unless a
// document covers them, and question 6 always, since it is always put to the requester (ALWAYS_ASKED). A test holds both
// lists to the Assembler's rules (tests/answer-hint.test.ts).
export const NEEDS_ANSWER = ['q1', 'q2', 'q4', 'q7'] as const
export const ALWAYS_ANSWERED = ['q6'] as const
/** sufficiency.CORE: the questions the brief needs a real answer to (here, or in a document added). */
export const CORE_QIDS = ['q1', 'q2', 'q4', 'q6', 'q7'] as const

/** The line under a question's answer box (B41): the opening screen's rule, said on the question it applies to. `asked`:
 *  the document's way in, which asks what its document doesn't cover well enough. */
export function answerHint(qid: string, asked = false): string {
  if ((ALWAYS_ANSWERED as readonly string[]).includes(qid)) return 'This one always needs a real answer.'
  if ((NEEDS_ANSWER as readonly string[]).includes(qid)) {
    return asked ? 'This one needs a real answer here.' : 'This one needs a real answer, unless a document you add covers it.'
  }
  return '“I don’t know” is a fine answer.'
}

/** sessions.py MAX_ANSWER: the longest answer the sidecar keeps. */
export const MAX_ANSWER = 20_000

export const NOT_SAVED = 'This answer isn’t saved yet.'

// Amends D17's line (D51): the review now runs before the decision, so "the AI model runs only at the full draft" is
// no longer true. The Assembler's notice says it too: "Before a person decides, an AI model checks your answers or
// document for missing information."
export const MODEL_LINE = 'The questions are fixed; an AI model checks for missing information before the decision, and the full draft is written at the end.'

export const TELL_INTRO = `About 5 minutes. ${MODEL_LINE}`

// Question 10 said yes (D57; it was a bare "Add it now" link). What adding the document does is said before it is done:
// on the interview doors it changes how the session starts, to the document and the answers together (D15).
export const ADD_LEAD = 'Have a document or a diagram that backs up your answers? Add it at any point, so the draft reads it with these answers.'
export const ADD_MEANS = 'Adding it changes how this session starts: from the document and your answers together. The brief then also shows what the document covers, and the questions carry on here. The document is kept with the session on this computer; in a live session the AI models also read it, for the check and the draft. You can take it out again before the draft.'  // B20

/** What adding or taking out a document did, said under the list. */
export function addedLine(names: string | string[], startsNow: boolean): string {
  const all = typeof names === 'string' ? [names] : names
  const what = all.length === 1 ? all[0] : `${all.length} documents (${all.join(', ')})`
  return `Added ${what}. ${startsNow ? 'This session now starts from the document and your answers together; the brief will show what it covers.' : 'The brief will show what it covers too.'}`
}
export function removedLine(name: string, answersAlone: boolean): string {
  return `Removed ${name}.${answersAlone ? ' This session starts from your answers alone again.' : ''}`
}

/** The Assembler's rule words (and a model's follow-up questions) use straight quotes; the screens show the app's
 *  typographic ones, so a line never mixes the two. An opening quote follows the start, a space, a bracket or a dash;
 *  every other one closes, and an apostrophe is a closing single quote. Display only: the records keep the words as
 *  they were said. */
export function curly(text: string | undefined): string {
  return (text ?? '')
    .replace(/(^|[\s([{—–-])"/g, '$1“').replace(/"/g, '”')
    .replace(/(^|[\s([{—–])'/g, '$1‘').replace(/'/g, '’')
}

/** ["a", "b", "c"] → "a, b and c". */
export const listed = (xs: string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

/** What this computer can read (preflight.extractors), worded for the screens: never promise a type it can't read. */
export function readable(ex: { md: boolean; docx: boolean; pdf: boolean } | undefined) {
  const e = ex ?? { md: true, docx: false, pdf: false }
  const kinds = [e.docx && 'Word (.docx)', e.pdf && 'PDF (.pdf)', 'Markdown (.md)', 'a diagram as a PNG picture (.png)'].filter(Boolean) as string[]
  const list = kinds.length < 2 ? kinds.join('') : `${kinds.slice(0, -1).join(', ')} or ${kinds.at(-1)}`
  const saveAs = e.docx ? 'a Word document' : 'Markdown (.md)'
  const cannot = [
    !e.docx && `Word documents can’t be read on this computer yet: python-docx or pandoc is needed. Save a Word document as Markdown (.md), then add that.`,
    !e.pdf && `PDF files can’t be read on this computer yet: the PDF reader (pypdf) isn’t installed for PRD Builder’s Python. Save a PDF as ${saveAs}, then add that.`,
    // A PDF is read for its text (D39): a scan has none, and OCR is not built.
    e.pdf && `A scanned PDF has no text PRD Builder can read. Save it as ${e.docx ? 'Word or Markdown' : 'Markdown'}, or run it through OCR, then add that.`
  ].filter(Boolean) as string[]
  return { list, cannot }
}

/** Which computer the app runs on, for the dictation hint (the renderer has no Node; the user agent says). */
export type Platform = 'mac' | 'windows' | 'other'
export function platformOf(ua: string = typeof navigator === 'undefined' ? '' : navigator.userAgent): Platform {
  if (/Macintosh|Mac OS X/.test(ua)) return 'mac'
  if (/Windows/.test(ua)) return 'windows'
  return 'other'
}

/** Speaking an answer through the computer's own dictation — an alternative to typing, not a transcript (D40). */
export function dictationHint(platform: Platform = platformOf()): string {
  if (platform === 'mac')
    return 'To speak instead of type, use your Mac’s Dictation: press the microphone key, or Fn twice (turn it on in System Settings → Keyboard). Read the words back before you go on.'
  if (platform === 'windows')
    return 'To speak instead of type, press Windows + H for voice typing. It sends the speech to Microsoft. Read the words back before you go on.'
  return 'To speak instead of type, use your computer’s dictation. Read the words back before you go on.'
}

/** C-0096: a short line before the next question, saying what happened to the one before it. Deterministic: it names the
 *  question and whether it was answered or left open, and says nothing about the words of the answer. */
export function acknowledge(prevQid: string, saved: string | undefined, dontKnow: boolean): string | undefined {
  if (saved === undefined) return undefined
  return dontKnow
    ? `Noted. “${shortName(prevQid)}” is marked open, for the owner to resolve.`
    : `Thanks. “${shortName(prevQid)}” is recorded.`
}
