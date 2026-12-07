// All on one page (design record §4): the same questions, all visible, as a ruled
// list. Each answer is checked and saved as you leave it; blanks are recorded as
// "I don't know" when the brief is made.
import type { Script } from '../../../shared/bridge'
import { Band } from '../../components/Band'
import { Button } from '../../components/Button'
import { blockedFor, saysYes } from './flow'
import { AddItNow, Counter, Notes, Unsaved } from './Notes'
import { ThresholdPanel } from './Threshold'
import type { useAnswers } from './useAnswers'
import { dictationHint, qnum } from './words'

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
          return (
            <li key={qid} className="grid gap-x-6 gap-y-2 border-b border-rule py-6 md:grid-cols-[3rem_minmax(0,1fr)]">
              <span aria-hidden className="text-h2 font-bold text-anchor numerals">{qnum(qid)}</span>
              <div className="min-w-0">
                <label htmlFor={`form-${qid}`} className="block max-w-[52ch] text-h3 text-ink">
                  <span className="sr-only">Question {qnum(qid)}. </span>{q?.text}
                </label>
                <textarea
                  id={`form-${qid}`}
                  rows={3}
                  value={draft}
                  onChange={(e) => dispatch({ type: 'type', qid, text: e.target.value })}
                  onBlur={() => a.leave(qid)}
                  aria-describedby={unsaved ? `form-${qid}-unsaved` : undefined}
                  aria-invalid={unsaved ? true : undefined}
                  className="mt-4 block w-full max-w-[66ch] rounded-control border border-rule-strong bg-white px-3 py-2 aria-invalid:border-2 aria-invalid:border-alert"
                />
                <div className="mt-2 flex max-w-[66ch] justify-end"><Counter text={draft} /></div>
                <Unsaved id={`form-${qid}-unsaved`} message={unsaved?.message} />
                {qid === 'q10' && (saysYes(draft) || a.sources.length > 0) && <AddItNow sources={a.sources} onAdd={a.addDocument} onRemove={a.removeDocument} busy={busy} added={a.added} changesDoor={a.changesDoor} />}
                <Notes note={note} />
              </div>
            </li>
          )
        })}
      </ol>
      <div className="mt-10 md:pl-[4.5rem]">
        <Button kind="primary" onClick={() => void a.finish()} disabled={busy} className="w-full sm:w-auto">Make the brief</Button>
        <div aria-live="polite">{a.hold && <p className="prose-measure mt-3 font-bold text-anchor">{a.hold}</p>}</div>
        {a.problem && <Band kind="error" className="mt-4">{a.problem}</Band>}
        {a.threshold && <ThresholdPanel suf={a.threshold} at="tell" onAnswer={a.answerFirst} className="mt-10" />}
      </div>
    </div>
  )
}
