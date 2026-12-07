// "What is a PRD?" — a side panel that opens from anywhere (design record §10), on the shared SidePanel: a modal
// <dialog>, Escape and Close shut it, focus goes back to whatever opened it. Its words (PrdExplained) are also the
// first part of Help (B7). The counts are read from the code (`app.facts`).
import { useEffect, useState } from 'react'
import type { Facts } from '../../shared/bridge'
import { useApp } from '../app/context'
import { SidePanel } from './SidePanel'

interface Props { open: boolean; onClose: () => void }

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
/** Numbers up to ten in words, as the design writes them; larger ones in digits. */
export const countWord = (n: number): string => (Number.isInteger(n) && n >= 0 && n <= 10 ? WORDS[n]! : String(n))

const FOUR = ['Who owns it?', 'What must it never do?', 'How will we know it’s right?', 'Who said yes?']

export function Explainer({ open, onClose }: Props) {
  const { bridge } = useApp()
  const [facts, setFacts] = useState<Facts | null>()

  useEffect(() => {
    if (open && facts === undefined) bridge.invoke('app.facts').then(setFacts, () => setFacts(null))
  }, [open, facts, bridge])

  return (
    <SidePanel open={open} onClose={onClose} title="What is a PRD?">
      {(titleId) => <PrdExplained facts={facts} idBase={titleId} />}
    </SidePanel>
  )
}

/** What a PRD is, in the requester's words: the "What is a PRD?" panel, and the first part of Help. */
export function PrdExplained({ facts, idBase, level = 3 }: { facts: Facts | null | undefined; idBase: string; level?: 3 | 4 }) {
  const Sub = level === 3 ? 'h3' : 'h4'
  return (
    <>
      <p className="prose-measure">A PRD is the one written record that answers four questions about an AI tool before anyone builds it:</p>
      <ul className="mt-4 border-t-4 border-anchor">
        {FOUR.map((q) => <li key={q} className="border-b border-rule py-3 text-h3 text-ink">{q}</li>)}
      </ul>
      <p className="prose-measure mt-6">For an AI agent it also says what the agent may do on its own and which actions always need a person.</p>
      <p className="prose-measure mt-4">
        You don’t write any of it. You answer {facts ? `${countWord(facts.questions)} ` : ''}plain questions, and “I don’t know” is fine.
        The Assembler drafts from your words and marks each statement as from your words or documents, drafted for a named
        person to confirm, or left open for a named person to fill in. It never judges your idea.
      </p>
      {/* B50 (David, 2026-10-27): the same sentence as Start a PRD's opening. */}
      <p className="prose-measure mt-4">
        The Assembler also drafts a machine-readable spec. Once the PRD is approved, an AI coding agent drafts the first
        version of the application from it.
      </p>
      {facts && (
        <section aria-labelledby={idBase + '-n'} className="mt-10">
          <Sub id={idBase + '-n'} className="text-h3 text-ink-quiet">What it checks</Sub>
          {/* Each sentence says what the agents really do (intake_checks, gates, reader test, ingest), counts from the code. */}
          <ul className="mt-3 border-t border-rule text-ui">
            <li className="border-b border-rule py-3">The intake record drafts answers to the <b className="numerals text-anchor">{facts.w0_checks}</b> intake checks; a named person confirms each one.</li>
            <li className="border-b border-rule py-3">The full draft goes through <b className="numerals text-anchor">{facts.gates}</b> quality checks; {countWord(facts.blocking_gates)} of them must pass, and the rest are advisory.</li>
            <li className="border-b border-rule py-3">A fresh reader then answers <b className="numerals text-anchor">{facts.reader_questions}</b> questions from the draft alone.</li>
            <li className="border-b border-rule py-3">A document is read against the <b className="numerals text-anchor">{facts.sections}</b> sections of the Standard, to find what it leaves out.</li>
          </ul>
        </section>
      )}
    </>
  )
}
