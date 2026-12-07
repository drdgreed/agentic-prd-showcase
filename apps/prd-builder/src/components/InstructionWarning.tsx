// B78 (David, 2026-11-16, Brief edit): the warning for words that read like an instruction to the AI. Said the same way
// wherever it appears (after an answer, on the document's coverage list, on the Brief): what it is, the line and its file
// when there is one, and what happened to it. It is a role=status band (not an alert), so it is announced where it sits
// outside a live region (the Review follow-up, the coverage list's Flagged lines).
import { Band } from './Band'
import { INSTRUCTION, INSTRUCTION_HEAD, INSTRUCTION_HEAD_ANSWER } from '../screens/intake/words'

export function InstructionWarning({ line, source, className }: { line?: string; source?: string; className?: string }) {
  return (
    <Band kind="warning" live label="Possible instruction to the AI" className={className}>
      <p className="font-bold text-alert">{line ? INSTRUCTION_HEAD : INSTRUCTION_HEAD_ANSWER}</p>
      {line && <blockquote className="mt-2 border-l-2 border-alert pl-3">“{line}”</blockquote>}
      {source && <p className="mt-1 text-caption text-ink">In {source}</p>}
      <p className="mt-2">{INSTRUCTION}</p>
    </Band>
  )
}
