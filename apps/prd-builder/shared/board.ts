// B82: the Board member's approval is given outside PRD Builder. This is the form's copy of the sidecar's rule for whether
// the reference and the day make it confirmed (service/decision.py board_status), so the words the operator reads while
// typing are the words the receipt will carry. The sidecar decides; this only tells the operator early. A reference on two
// lines or over BOARD_REF_MAX is refused by the sidecar (nothing is written); the form says so before it is sent.
// 128, because the reference is kept in the session's event, whose strings are short tokens (store.MAX_EVENT_STRING in the
// sidecar). Counted in characters as Python counts them, so an emoji is one and not two UTF-16 units (B84).
export const BOARD_REF_MAX = 128

/** `day` is the day as YYYY-MM-DD when the approval is confirmed: the day that is kept, never the text as typed (B84). */
export interface BoardCheck { confirmed: boolean; problem?: string; day?: string }

// As the sidecar's validate.CONTROL: control characters and the Unicode line and paragraph separators.
const CONTROL = new RegExp('[\\u0000-\\u001f\\u007f-\\u009f\\u2028\\u2029]')

// B84: how a typed day is read, one rule held in three places that must agree (here, service/decision.py read_board_day, and
// the mock through this file), and tested against one table (tests/fixtures/board_dates.json). A harmless slip is read as
// it was meant: spaces around it, one trailing . , ; or : (copied from a sentence), a typographic dash for the hyphen, and
// slashes or dots between a year-first day. A day written day first or month first is never guessed at: 03-04-2026 is two
// different days, so it is refused and the year-first words are said.
const SPACES = ' \t\u00a0\u2002\u2003\u2007\u2009\u202f\u3000\ufeff'
const DASHES = /[\u2010-\u2015\u2212\ufe58\ufe63\uff0d]/g
const TRAILING = '.,;:'
const SHOWN_MAX = 40

const trimSpaces = (t: string): string => {
  let a = 0, b = t.length
  while (a < b && SPACES.includes(t[a]!)) a++
  while (b > a && SPACES.includes(t[b - 1]!)) b--
  return t.slice(a, b)
}

/** The text as typed, trimmed and capped, for the words that say what was read. */
const shown = (typed: string): string => {
  const chars = Array.from(trimSpaces(typed))
  return chars.length > SHOWN_MAX ? chars.slice(0, SHOWN_MAX).join('') + '\u2026' : chars.join('')
}

const calendar = (y: number, m: number, d: number): boolean => {
  const when = new Date(0)
  when.setUTCFullYear(y, m - 1, d)  // not Date.UTC: it reads a year under 100 as 19xx, and Python's date does not
  return when.getUTCFullYear() === y && when.getUTCMonth() === m - 1 && when.getUTCDate() === d
}

/** The day a typed text means, as YYYY-MM-DD, or what to say about it; `today` (YYYY-MM-DD) is the example in the words. */
export function readBoardDay(typed: string, today: string): { day?: string; problem?: string } {
  let t = trimSpaces(typed)
  if (t && TRAILING.includes(t[t.length - 1]!)) t = trimSpaces(t.slice(0, -1))
  t = t.replace(DASHES, '-')
  const year = /^([0-9]{4})([-/.])([0-9]{2})\2([0-9]{2})$/.exec(t)
  if (year && calendar(Number(year[1]), Number(year[3]), Number(year[4]))) return { day: `${year[1]}-${year[3]}-${year[4]}` }
  const first = /^[0-9]{1,2}[-/.][0-9]{1,2}[-/.][0-9]{4}$/.test(t)
  const say = `I read \u201c${shown(typed)}\u201d as the date`
  const how = `write it as YYYY-MM-DD, for example ${today}, so the approval is not confirmed.`
  return { problem: first ? `${say}. Dates are written year first: ${how}` : `${say}, which is not a real date. Write it as YYYY-MM-DD, for example ${today}, so the approval is not confirmed.` }
}

/** A day as YYYY-MM-DD on the operator's own clock, not UTC: the day they type is theirs, so "today" and the day a session
 *  began (stored in UTC) are both read here (as service/decision.py _local_day). */
export function localDay(when: Date | string): string {
  const d = typeof when === 'string' ? new Date(when) : when
  const two = (n: number) => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate())
}

/** The words the sidecar refuses a reference with (nothing is written then): on two lines, or too long. */
export function boardRefRefusal(ref: string): string | undefined {
  const r = ref.trim()
  if (CONTROL.test(r)) return 'The reference to where the approval is must be on one line.'
  if (Array.from(r).length > BOARD_REF_MAX) return 'The reference to where the approval is is too long; keep it under ' + BOARD_REF_MAX + ' characters.'
  return undefined
}

/** `today` and `startedOn` are days as YYYY-MM-DD (the session began on `startedOn`). */
export function boardCheck(ref: string, date: string, startedOn: string, today: string): BoardCheck {
  const r = ref.trim()
  const refused = boardRefRefusal(r)
  if (refused) return { confirmed: false, problem: refused }
  let problem: string | undefined, day: string | undefined
  if (trimSpaces(date)) {
    const read = readBoardDay(date, today)
    if (read.problem) problem = read.problem
    else {
      day = read.day!
      if (day > today) problem = 'The date they approved is in the future, so the approval is not confirmed.'
      else if (day < startedOn) problem = 'The date they approved is before this session began, so the approval is not confirmed.'
    }
  }
  const given = !!day && !problem
  if (!problem && r && !trimSpaces(date)) problem = 'Add the date they approved.'
  else if (!problem && given && !r) problem = 'Say where the approval is.'
  if (problem) return { confirmed: false, problem }
  return r && given ? { confirmed: true, day } : { confirmed: false }
}
