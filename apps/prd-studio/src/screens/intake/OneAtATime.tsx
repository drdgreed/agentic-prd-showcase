// One question at a time (design record §6): the question as the largest type, an
// answer box about 66 characters wide, "I don't know" as its own button. Answers so
// far sit in a side column from 1080px; below that they fold out under the buttons.
import { useEffect, useRef } from 'react'
import { ChevronDown, ChevronLeft } from 'lucide-react'
import type { Script } from '../../../shared/bridge'
import { Band } from '../../components/Band'
import { Button } from '../../components/Button'
import { blockedFor, recordedCount, saysYes, type Flow, type FlowAction } from './flow'
import { AddItNow, Counter, Notes, Unsaved } from './Notes'
import { ThresholdPanel } from './Threshold'
import type { useAnswers } from './useAnswers'
import { dictationHint, qnum, shortName } from './words'

type Answers = ReturnType<typeof useAnswers>

export function OneAtATime({ script, answers: a }: { script: Script; answers: Answers }) {
  const { flow, dispatch, busy } = a
  const qid = flow.order[flow.at]!
  const question = script.questions.find((q) => q.id === qid)
  const draft = flow.drafts[qid] ?? ''
  const note = flow.notes[qid]?.text === draft ? flow.notes[qid] : undefined
  const unsaved = blockedFor(flow, qid)
  const last = flow.at === flow.order.length - 1 || a.fixing
  const subset = flow.order.length < script.questions.length
  const label = useRef<HTMLLabelElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)

  // Each new question takes the focus, so the operator can keep typing.
  useEffect(() => {
    label.current?.scrollIntoView?.({ block: 'nearest' })
    box.current?.focus({ preventScroll: true })
  }, [flow.at])

  return (
    <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-16">
      <section aria-label="Question">
        {flow.at > 0 && (
          <Button kind="tertiary" className="-ml-1 mb-4" onClick={() => dispatch({ type: 'go', at: flow.at - 1 })} disabled={busy}>
            <ChevronLeft aria-hidden size={18} />Back
          </Button>
        )}
        <p className="text-ui text-ink-quiet numerals">
          Question {qnum(qid)}{subset ? `, ${flow.at + 1} of ${flow.order.length} to answer` : ` of ${flow.order.length}`}
        </p>
        <label ref={label} htmlFor="answer" className="mt-2 block max-w-[44ch] text-question text-ink">{question?.text}</label>
        <textarea
          ref={box}
          id="answer"
          rows={4}
          value={draft}
          onChange={(e) => dispatch({ type: 'type', qid, text: e.target.value })}
          aria-describedby={'answer-hint answer-dictation' + (unsaved ? ' answer-unsaved' : '')}
          aria-invalid={unsaved ? true : undefined}
          readOnly={busy}
          aria-busy={busy || undefined}
          className="mt-6 block w-full max-w-[66ch] rounded-control border border-rule-strong bg-white px-3 py-2 aria-invalid:border-2 aria-invalid:border-alert"
        />
        <div className="mt-2 flex max-w-[66ch] flex-wrap justify-between gap-x-6">
          <p id="answer-hint" className="text-caption text-ink-quiet">“I don’t know” is a fine answer.</p>
          <Counter text={draft} />
        </div>
        <p id="answer-dictation" className="mt-1 max-w-[66ch] text-caption text-ink-quiet">{dictationHint()}</p>
        <Unsaved id="answer-unsaved" message={unsaved?.message} />
        {qid === 'q10' && (saysYes(draft) || a.sources.length > 0) && <AddItNow sources={a.sources} onAdd={a.addDocument} onRemove={a.removeDocument} busy={busy} added={a.added} changesDoor={a.changesDoor} />}
        <Notes note={note} />
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button kind="primary" onClick={() => void a.next()} disabled={busy}>{last ? 'Make the brief' : 'Next question'}</Button>
          <Button kind="secondary" onClick={() => void a.next(true)} disabled={busy}>I don’t know</Button>
        </div>
        {a.problem && <Band kind="error" className="mt-4">{a.problem}</Band>}
        {a.threshold && <ThresholdPanel suf={a.threshold} at="tell" onAnswer={a.threshold.gate.fix && flow.order.includes(a.threshold.gate.fix) ? a.answerFirst : undefined} className="mt-10" />}
      </section>
      <AnswersSoFar flow={flow} dispatch={dispatch} busy={busy} />
    </div>
  )
}

function AnswersSoFar({ flow, dispatch, busy }: { flow: Flow; dispatch: (a: FlowAction) => void; busy: boolean }) {
  const count = recordedCount(flow)
  const list = (
    <ol className="mt-3 border-t border-rule">
      {flow.order.map((qid, i) => {
        const saved = flow.saved[qid]
        const now = i === flow.at
        const name = (
          <span className="min-w-0">
            <span className={'block ' + (now ? 'font-bold text-anchor' : saved !== undefined ? 'text-anchor underline decoration-link decoration-2 underline-offset-4' : 'text-ink-quiet')}>
              {shortName(qid)}{now && <span className="font-normal text-ink">, now</span>}
            </span>
            {saved !== undefined && !now && <span className="mt-0.5 line-clamp-2 text-caption text-ink-quiet">{saved}</span>}
          </span>
        )
        return (
          <li key={qid} className="border-b border-rule">
            {saved !== undefined && !now ? (
              <button type="button" disabled={busy} onClick={() => dispatch({ type: 'go', at: i })} className="flex min-h-11 w-full gap-3 py-2 text-left text-ui">
                <Num qid={qid} />{name}<span className="sr-only">. Go back to this question.</span>
              </button>
            ) : (
              <div aria-current={now ? 'step' : undefined} className="flex min-h-11 gap-3 py-2 text-ui">
                <Num qid={qid} now={now} />{name}
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
  return (
    <>
      <aside aria-labelledby="so-far" className="hidden border-t-4 border-anchor pt-4 lg:block">
        <h2 id="so-far" className="text-h3 text-ink-quiet">Answers so far</h2>
        <p className="text-caption text-ink-quiet numerals">{count} of {flow.order.length} recorded</p>
        {list}
      </aside>
      <details className="group border-t border-rule-strong pt-2 lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-ui font-bold text-anchor numerals">
          Answers so far ({count} of {flow.order.length})
          <ChevronDown aria-hidden size={18} className="transition-transform group-open:rotate-180" />
        </summary>
        {list}
      </details>
    </>
  )
}

function Num({ qid, now = false }: { qid: string; now?: boolean }) {
  return (
    <span className="relative w-7 shrink-0 font-bold text-anchor numerals">
      {now && <span aria-hidden className="absolute top-2 -left-3 size-2 rounded-full bg-action" />}
      {qnum(qid)}
    </span>
  )
}
