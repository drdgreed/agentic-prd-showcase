// "What the full draft will need" (design record §2, D21). The sidecar states each
// need; the app only orders them — facts first, then conditionals, then the names
// still needed — and picks the icon from design record §8. It never classifies.
import type { Preview } from '../../../shared/bridge'

export type Need = Preview['needs'][number]
export type IconKey = 'legal' | 'personal' | 'where' | 'sources' | 'reliability' | 'names' | 'form' | 'open'

export interface Needs {
  facts: Need[]
  conditionals: Need[]
  always: Need[]
}

export function sortNeeds(needs: Need[]): Needs {
  return {
    facts: needs.filter((n) => n.kind === 'fact'),
    conditionals: needs.filter((n) => n.kind === 'conditional'),
    always: needs.filter((n) => n.kind === 'always')
  }
}

// The contract gives each need only its words, so the icon is chosen from them.
// First match wins; anything unmatched gets the plain "open" mark.
const ICONS: [RegExp, IconKey][] = [
  [/full form/i, 'form'],
  [/legal and the data protection officer/i, 'legal'],
  [/privacy|personal data/i, 'personal'],
  [/where it runs|each place|compliance row|countr/i, 'where'],
  [/you gave .+ documents|two documents|side by side|sources? disagree/i, 'sources'],
  [/reliability|talks to clients|takes actions/i, 'reliability'],
  [/names? still needed|sponsor|eval owner/i, 'names']
]

export function iconFor(n: Need): IconKey {
  const words = `${n.because ?? ''} ${n.text}`
  return ICONS.find(([rx]) => rx.test(words))?.[1] ?? 'open'
}

/** "Names still needed: sponsor, Eval Owner, … . The app never fills these in." → the names, each shown [open]. */
export function openNames(text: string): { names: string[]; rest: string } | undefined {
  const m = /^\s*names still needed:\s*([^.]+)\.\s*(.*)$/i.exec(text)
  if (!m) return undefined
  const names = m[1]!.split(/,\s*|\s+and\s+/).map((s) => s.trim()).filter(Boolean)
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
  return { names: names.map(cap), rest: m[2]!.trim() }
}

/**
 * The names the draft always needs, as one list. shared/needs.ts gives one need per name ("Sponsor [open]", with the
 * reason in `because`); a single "Names still needed: …" sentence is read too. Anything else stays a plain need.
 */
export function alwaysNames(always: Need[]): { names: string[]; rest: string; other: Need[] } {
  const names: string[] = []
  const rest = new Set<string>()
  const other: Need[] = []
  for (const n of always) {
    const one = /^\s*(.+?)\s*\[open\]\s*$/.exec(n.text)
    const listed = one ? undefined : openNames(n.text)
    if (one) { names.push(one[1]!); if (n.because) rest.add(sentence(n.because)) }
    else if (listed) { names.push(...listed.names); if (listed.rest) rest.add(listed.rest) }
    else other.push(n)
  }
  return { names, rest: [...rest].join(' '), other }
}

/** A reason shown as its own sentence: "Because you mentioned decisions about people" → "…people." */
export const sentence = (s: string): string => (/[.!?]$/.test(s.trim()) ? s.trim() : s.trim() + '.')
