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

export const INSTRUCTION = 'Worded like an instruction; kept as written for a person to review.'

export const CONTINUE = 'The questions continue.'

export const DONT_KNOW = "I don't know"

/** sessions.py MAX_ANSWER: the longest answer the sidecar keeps. */
export const MAX_ANSWER = 20_000

// D29, until subtask T3 lands: the sidecar's words for an answer it refuses to save (service/adapter.py MESSAGES),
// used only if a check reply ever comes without them.
export const BREAKS_HEADING =
  'A line of this answer starts with "#", which the intake record would read as a heading. Reword it: for example "Number 1 priority is…" instead of "#1 priority is…", or "Number of tenants" instead of "# of tenants".'
export const BREAKS_TABLE = 'The intake record puts this answer in a table, so it must be one line with no "|". Join the lines, and write "or" or "/" instead of "|".'
export const NOT_SAVED = 'This answer isn’t saved yet.'

// Amends D17's line (D51): the review now runs before the decision, so "the AI model runs only at the full draft" is
// no longer true. The Assembler's notice says it too: "Before a person decides, an AI model checks your answers or
// document for missing information."
export const MODEL_LINE = 'The questions are fixed; an AI model checks for missing information before the decision, and the full draft is written at the end.'

export const TELL_INTRO = `About 5 minutes. ${MODEL_LINE}`

// Question 10 said yes (D57; it was a bare "Add it now" link). What adding the document does is said before it is done:
// on the interview doors it changes how the session starts, to the document and the answers together (D15).
export const ADD_LEAD = 'You said something is written down already. Add the document now, so the draft reads it with these answers.'
export const ADD_MEANS = 'Adding it changes how this session starts: from the document and your answers together. The brief then also shows what the document covers, and the questions carry on here. The document stays on this computer; you can take it out again before the draft.'

/** What adding or taking out a document did, said under the list. */
export function addedLine(name: string, startsNow: boolean): string {
  return `Added ${name}. ${startsNow ? 'This session now starts from the document and your answers together; the brief will show what it covers.' : 'The brief will show what it covers too.'}`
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
  const kinds = [e.docx && 'Word (.docx)', e.pdf && 'PDF (.pdf)', 'Markdown (.md)'].filter(Boolean) as string[]
  const list = kinds.length < 2 ? kinds.join('') : `${kinds.slice(0, -1).join(', ')} or ${kinds.at(-1)}`
  const saveAs = e.docx ? 'a Word document' : 'Markdown (.md)'
  const cannot = [
    !e.docx && `Word documents can’t be read on this computer yet: python-docx or pandoc is needed. Save a Word document as Markdown (.md), then add that.`,
    !e.pdf && `PDF files can’t be read on this computer yet: the PDF reader (pypdf) isn’t installed for PRD Studio’s Python. Save a PDF as ${saveAs}, then add that.`,
    // A PDF is read for its text (D39): a scan has none, and OCR is not built.
    e.pdf && `A scanned PDF has no text PRD Studio can read. Save it as ${e.docx ? 'Word or Markdown' : 'Markdown'}, or run it through OCR, then add that.`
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
