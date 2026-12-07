// All on one page (design record §4): the same questions, all visible, as a ruled
// list. Each answer is checked and saved as you leave it; blanks are recorded as
// "I don't know" when the brief is made. After each question, its information bubble (B7; src/help/bubbles.ts). Under
// each answer box, the question's own rule, as one at a time says it (B41).
import type { Script } from '../../../shared/bridge'
import { Band } from '../../components/Band'
import { Button } from '../../components/Button'
import { InfoBubble, WithBubble } from '../../components/InfoBubble'
import { PlainTerms } from '../../components/PlainTerms'
import { questionBubble } from '../../help/bubbles'
import { blockedFor, saysYes } from './flow'
import { AnswerSignal } from './AnswerSignal'
import { Counter, Notes, Unsaved } from './Notes'
import { ThresholdPanel } from './Threshold'
import type { useAnswers } from './useAnswers'
import { answerHint, dictationHint, qnum } from './words'

type Answers = ReturnType<typeof useAnswers>

export function OnePage({ script, answers: a }: { script: Script; answers: Answers }) {
  const { flow, dispatch, busy } = a
  return (
    <div className="mt-10">
      <p className="prose-measure mb-4 text-caption text-ink-quiet">{dictationHint()}</p>
      <ol className="border-t-4 border-anchor">
        {flow.order.map((qid) => {
          const q = script.questions.find((x) => x.id === qid)
          const draft = flow.drafts[qid] ?? ''
          const note = flow.notes[qid]?.text === draft ? flow.notes[qid] : undefined
          const unsaved = blockedFor(flow, qid)
          const bubble = questionBubble(qid)
          return (
            <li key={qid} className="grid gap-x-6 gap-y-2 border-b border-rule py-6 md:grid-cols-[3rem_minmax(0,1fr)]">
              <span aria-hidden className="text-h2 font-bold text-anchor numerals">{qnum(qid)}</span>
              <div className="min-w-0" data-bubble={bubble}>
                {/* The bubble follows the question's last word, in its line; it overlaps the line's height, not the next line. */}
                <div className="max-w-[52ch] text-h3 text-ink">
                  <label htmlFor={`form-${qid}`}>
                    <span className="sr-only">Question {qnum(qid)}. </span><PlainTerms text={q?.text} />
                  </label>
                  {bubble && <InfoBubble id={bubble} className="ml-1 -my-2 align-middle" />}
                </div>
                <textarea
                  id={`form-${qid}`}
                  data-bubble-control={bubble}
                  rows={3}
                  value={draft}
                  onChange={(e) => dispatch({ type: 'type', qid, text: e.target.value })}
                  onBlur={() => a.leave(qid)}
                  aria-describedby={`form-${qid}-hint form-${qid}-signal` + (unsaved ? ` form-${qid}-unsaved` : '')}
                  aria-invalid={unsaved ? true : undefined}
                  className="mt-4 block w-full max-w-[66ch] rounded-control border border-rule-strong bg-white px-3 py-2 aria-invalid:border-2 aria-invalid:border-alert"
                />
                <div className="mt-2 flex max-w-[66ch] flex-wrap justify-between gap-x-6">
                  <p id={`form-${qid}-hint`} className="text-caption text-ink-quiet">{answerHint(qid)}</p>
                  <Counter text={draft} />
                </div>
                <AnswerSignal id={`form-${qid}-signal`} qid={qid} text={draft} />
                <Unsaved id={`form-${qid}-unsaved`} message={unsaved?.message} />
                <Notes note={note} />
              </div>
            </li>
          )
        })}
      </ol>
      <div className="mt-10 md:pl-[4.5rem]">
        <WithBubble id="tell.makeBrief" className="w-full sm:w-auto">
          <Button kind="primary" onClick={() => void a.finish()} disabled={busy} className="w-full sm:w-auto">Make the brief</Button>
        </WithBubble>
        <div aria-live="polite">{a.hold && <p className="prose-measure mt-3 font-bold text-anchor">{a.hold}</p>}</div>
        {a.problem && <Band kind="error" className="mt-4">{a.problem}</Band>}
        {a.threshold && <ThresholdPanel suf={a.threshold} at="tell" bubble="tell.threshold" onAnswer={a.answerFirst} className="mt-10" />}
      </div>
    </div>
  )
}
