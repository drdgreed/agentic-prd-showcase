// The information threshold (change sufficiency-threshold), shown at the end of Tell us, under "What your document
// covers" and on the Brief: which of the ten questions are covered, which block, and why, in the Assembler's own words.
// The rules are the Assembler's (sufficiency.check) and alone decide it; the screens only arrange what the sidecar says.
// Core questions are marked in words; every status is an icon and a word, never colour alone. The Assembler's words
// keep straight quotes; they are shown with the app's typographic ones (curly), so a screen never mixes the two.
import { useEffect, useRef } from 'react'
import { CircleAlert, CircleCheck, CircleDashed, FileText, type LucideIcon } from 'lucide-react'
import type { Sufficiency, ThresholdQuestion } from '../../../shared/bridge'
import { Button } from '../../components/Button'
import { pointTo } from './pointTo'
import { curly, qnum, shortName } from './words'

const STATUS: Record<string, { icon: LucideIcon; tone: string; word: (q: ThresholdQuestion) => string }> = {
  answered: { icon: CircleCheck, tone: 'text-anchor', word: () => 'Answered' },
  from_document: { icon: FileText, tone: 'text-anchor', word: () => 'From the document' },
  dont_know: { icon: CircleDashed, tone: 'text-ink-quiet', word: (q) => (q.core ? '“I don’t know”: needs an answer' : '“I don’t know”: allowed here') },
  thin: { icon: CircleAlert, tone: 'text-alert', word: () => 'Too short: needs more' },
  missing: { icon: CircleAlert, tone: 'text-alert', word: () => 'Not answered' }
}

/** The plain words for where the threshold stands: when something blocks, the sidecar's own line — at Tell us as the
 *  move to the Brief refuses it, on the Brief as the gate before the decision does. */
export function thresholdLine(s: Sufficiency, at: 'tell' | 'brief' = 'brief'): string {
  if (s.threshold.met) return 'Each of the ten questions is answered or covered by the document, and none of the five core questions is “I don’t know”. These are the Assembler’s fixed rules; no AI model decides this.'
  const line = curly((at === 'tell' ? s.threshold.block?.message : s.gate.message) ?? s.threshold.block?.message ?? s.threshold.summary)
  // Below the threshold the sidecar's line goes on to the first question's why, which its row below says too.
  if ((at === 'tell' ? s.threshold.block?.code : s.gate.code) === 'threshold_not_met') return line.slice(0, line.indexOf('. ') + 1) || line
  return line
}

interface Props {
  suf: Sufficiency
  /** The fix, when it is to answer a question this screen can go to. */
  onAnswer?: (qid: string) => void
  /** h2 on its own, h3 inside a section ("What your document covers"). */
  level?: 2 | 3
  /** Where it is shown: Tell us (before the brief) or the Brief (before the decision). */
  at?: 'tell' | 'brief'
  id?: string
  className?: string
  /** "Record the decision" was pressed while this holds it (D57): come into view, focus the fix, say what to do. */
  nudge?: { at: number; line: string }
}

export function ThresholdPanel({ suf, onAnswer, level = 2, at = 'brief', id = 'threshold', className = '', nudge }: Props) {
  const section = useRef<HTMLElement>(null)
  const pressed = nudge?.at
  useEffect(() => {
    if (!pressed) return
    pointTo(section.current, document.getElementById(`${id}-fix`) ?? document.getElementById(`${id}-title`))
  }, [pressed, id])
  const met = suf.threshold.met
  const H = level === 2 ? 'h2' : 'h3'
  const fix = !met ? suf.gate.fix ?? suf.threshold.blocking[0] : undefined
  // Blocking questions first, so the fix is read before the list; then the rest in the script's order.
  const rows = [...suf.threshold.questions].sort((a, b) => Number(b.blocks) - Number(a.blocks) || qnum(a.qid) - qnum(b.qid))
  return (
    <section ref={section} aria-labelledby={`${id}-title`} className={className}>
      <H id={`${id}-title`} tabIndex={-1} className={(level === 2 ? 'text-h2' : 'text-h3') + ' font-bold text-anchor'}>
        {met ? 'The information threshold is met' : 'The information threshold is not met yet'}
      </H>
      <p className="prose-measure mt-3" role={met ? undefined : 'status'}>{thresholdLine(suf, at)}</p>
      <div aria-live="polite">{nudge && <WaitsLine id={`${id}-first`} lines={[nudge.line]} />}</div>
      {fix && onAnswer && (
        <Button id={`${id}-fix`} kind="secondary" className="mt-4" onClick={() => onAnswer(fix)} aria-describedby={nudge ? `${id}-first` : undefined}>Answer question {qnum(fix)}</Button>
      )}
      <ul aria-label="The ten questions" className="mt-6 max-w-[56rem] border-t border-rule">
        {rows.map((q) => {
          const look = STATUS[q.status]!
          const blocks = q.blocks
          const Icon = blocks ? CircleAlert : look.icon
          return (
            <li key={q.qid} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 border-b border-rule py-3">
              <span aria-hidden className="pt-0.5 font-bold text-anchor numerals">{qnum(q.qid)}</span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <span className="font-bold text-ink">
                    <span className="sr-only">Question {qnum(q.qid)}, </span>{shortName(q.qid)}
                    {q.core && <span className="ml-2 text-caption font-normal text-ink-quiet">Core question</span>}
                  </span>
                  <span className={`inline-flex items-center gap-1.5 text-caption font-bold ${blocks ? 'text-alert' : look.tone}`}>
                    <Icon aria-hidden size={16} className="shrink-0" />{look.word(q)}
                  </span>
                </p>
                <p className="mt-1 text-caption text-ink-quiet">{curly(q.why)}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Where "Record the decision" was sent (D57): what to do here first, as an icon and words in Dark Red, like a field's
 *  error. Shown in a live region, so it is announced; the control it points to names it too (aria-describedby). */
export function WaitsLine({ id, lines }: { id: string; lines: string[] }) {
  return (
    <p id={id} data-waits className="prose-measure mt-3 flex gap-2 font-bold text-alert">
      <CircleAlert aria-hidden size={20} className="mt-0.5 shrink-0" />
      <span>{lines.join(' ')}</span>
    </p>
  )
}
