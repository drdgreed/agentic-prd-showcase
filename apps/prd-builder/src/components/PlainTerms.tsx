// Plain-language tooltips (C-0096): words business owners trip on, such as "person" and "tenant", are underlined with
// dots, and their meaning shows on hover or keyboard focus. The meaning is display:none until then, so it never widens the page. The words and their meanings are in src/help/plain-words.json,
// so the wording can be edited without touching code.
import { Fragment, useId, type ReactNode } from 'react'
import plain from '../help/plain-words.json'

const TERMS = Object.values(plain.terms)
const WORDS = new Map(TERMS.flatMap((t) => t.words.map((w) => [w.toLowerCase(), t.text] as const)))
const RX = new RegExp(`\\b(${[...WORDS.keys()].join('|')})\\b`, 'gi')

function Term({ word, text }: { word: string; text: string }) {
  const id = useId()
  return (
    <span className="group relative">
      <span tabIndex={0} aria-describedby={id} className="cursor-help underline decoration-dotted underline-offset-4 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-anchor">{word}</span>
      <span id={id} role="tooltip" className="absolute left-0 top-full z-30 mt-2 hidden w-72 max-w-[80vw] rounded-control border border-rule-strong border-l-4 border-l-anchor bg-white px-3 py-2 text-caption font-normal text-ink group-focus-within:block group-hover:block">{text}</span>
    </span>
  )
}

/** `text`, with each listed word turned into a tooltip. Only the first of each word in a text, so a long question stays readable. */
export function PlainTerms({ text }: { text: string | undefined }): ReactNode {
  if (!text) return text
  const seen = new Set<string>()
  const parts = text.split(RX)
  return parts.map((part, i) => {
    const key = part.toLowerCase()
    const meaning = i % 2 === 1 ? WORDS.get(key) : undefined
    if (!meaning || seen.has(meaning)) return <Fragment key={i}>{part}</Fragment>
    seen.add(meaning)
    return <Term key={i} word={part} text={meaning} />
  })
}
