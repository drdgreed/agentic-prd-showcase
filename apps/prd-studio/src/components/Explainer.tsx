// "What is a PRD?" — a side panel that opens from anywhere (design record §10).
// A modal <dialog>: the page behind is inert, Escape and Close shut it, focus moves
// in on open and back to whatever opened it on close. A 50% Charcoal scrim and a
// rule-strong edge separate it from the page; there are no shadows. On a phone it
// becomes a full-height sheet. The counts are read from the code (`app.facts`).
import { useEffect, useId, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { Facts } from '../../shared/bridge'
import { useApp } from '../app/context'
import { Button } from './Button'

interface Props { open: boolean; onClose: () => void }

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
/** Numbers up to ten in words, as the design writes them; larger ones in digits. */
export const countWord = (n: number): string => (Number.isInteger(n) && n >= 0 && n <= 10 ? WORDS[n]! : String(n))

const FOUR = ['Who owns it?', 'What must it never do?', 'How will we know it’s right?', 'Who said yes?']

export function Explainer({ open, onClose }: Props) {
  const { bridge } = useApp()
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const [facts, setFacts] = useState<Facts | null>()
  const titleId = useId()

  useEffect(() => {
    if (open && facts === undefined) bridge.invoke('app.facts').then(setFacts, () => setFacts(null))
  }, [open, facts, bridge])

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (open) {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      if (typeof d.showModal === 'function') { if (!d.open) d.showModal() } else d.setAttribute('open', '')
      d.querySelector<HTMLButtonElement>('[data-close]')?.focus()
    } else if (d.hasAttribute('open')) {
      if (typeof d.close === 'function') d.close()
      else d.removeAttribute('open')
      opener.current?.focus()
    }
  }, [open])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onClose() } }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto border-0 bg-white p-0 text-ink backdrop:bg-scrim sm:w-[34rem] sm:border-l sm:border-rule-strong"
    >
      <div className="flex min-h-full flex-col">
        <div className="sticky top-0 flex items-center justify-between gap-4 border-b border-rule bg-white px-6 py-3">
          <h2 id={titleId} className="text-h2 font-bold text-anchor">What is a PRD?</h2>
          <Button data-close kind="tertiary" onClick={onClose}><X aria-hidden size={18} />Close</Button>
        </div>
        <div className="px-6 pt-6 pb-12">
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
          {facts && (
            <section aria-labelledby={titleId + '-n'} className="mt-10">
              <h3 id={titleId + '-n'} className="text-h3 text-ink-quiet">What it checks</h3>
              {/* Each sentence says what the agents really do (intake_checks, gates, reader test, ingest), counts from the code. */}
              <ul className="mt-3 border-t border-rule text-ui">
                <li className="border-b border-rule py-3">The intake record drafts answers to the <b className="numerals text-anchor">{facts.w0_checks}</b> intake checks; a named person confirms each one.</li>
                <li className="border-b border-rule py-3">The full draft goes through <b className="numerals text-anchor">{facts.gates}</b> quality checks; {countWord(facts.blocking_gates)} of them must pass, and the rest are advisory.</li>
                <li className="border-b border-rule py-3">A fresh reader then answers <b className="numerals text-anchor">{facts.reader_questions}</b> questions from the draft alone.</li>
                <li className="border-b border-rule py-3">A document is read against the <b className="numerals text-anchor">{facts.sections}</b> sections of the Standard, to find what it leaves out.</li>
              </ul>
            </section>
          )}
        </div>
      </div>
    </dialog>
  )
}
