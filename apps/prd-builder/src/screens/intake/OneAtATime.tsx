// One question at a time (design record §6): the question as the largest type, an
// answer box about 66 characters wide, "I don't know" as its own button. Answers so
// far sit in a side column from 1080px; below that they fold out under the buttons. After the question, its information
// bubble: what it asks, how to answer, what the answer does (B7; src/help/bubbles.ts). Every other control sits beside
// its own bubble; Answers so far has one for the list, beside its heading.
import { useEffect, useRef } from 'react'
import { ChevronDown, ChevronLeft } from 'lucide-react'
import type { Script } from '../../../shared/bridge'
import { Band } from '../../components/Band'
import { Button } from '../../components/Button'
import { InfoBubble, WithBubble } from '../../components/InfoBubble'
import { PlainTerms } from '../../components/PlainTerms'
import { questionBubble } from '../../help/bubbles'
import { blockedFor, isDontKnow, recordedCount, saysYes, type Flow, type FlowAction } from './flow'
import { AnswerSignal } from './AnswerSignal'
import { Counter, Notes, Unsaved } from './Notes'
import { ThresholdPanel } from './Threshold'
import type { useAnswers } from './useAnswers'
import { acknowledge, answerHint, CORE_QIDS, dictationHint, qnum, shortName } from './words'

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
  const bubble = questionBubble(qid)
  const prev = flow.order[flow.at - 1]
  const said = prev ? acknowledge(prev, flow.saved[prev], isDontKnow(flow.saved[prev] ?? '')) : undefined
  const label = useRef<HTMLLabelElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)

  // The block on the brief appears below the buttons: bring it into view, so nobody has to scroll to find why.
  const block = useRef<HTMLDivElement>(null)
  useEffect(() => { if (a.threshold) block.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' }) }, [a.threshold])

  // Each new question takes the focus, so the operator can keep typing.
  useEffect(() => {
    label.current?.scrollIntoView?.({ block: 'nearest' })
    box.current?.focus({ preventScroll: true })
  }, [flow.at])

  return (
    <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-16">
      <section aria-label="Question">
        {flow.at > 0 && (
          <WithBubble id="tell.back" className="-ml-1 mb-4">
            <Button kind="tertiary" onClick={() => dispatch({ type: 'go', at: flow.at - 1 })} disabled={busy}>
              <ChevronLeft aria-hidden size={18} />Back
            </Button>
          </WithBubble>
        )}
        <p className="text-ui text-ink-quiet numerals">
          Question {qnum(qid)}{subset ? `, ${flow.at + 1} of ${flow.order.length} to answer` : ` of ${flow.order.length}`}
        </p>
        {said && <p role="status" className="mt-2 text-ui text-ink-quiet">{said}</p>}
        <div data-bubble={bubble}>
        {/* The bubble follows the question's last word, in its line. */}
        <div className="mt-2 max-w-[44ch] text-question text-ink">
          <label ref={label} htmlFor="answer"><PlainTerms text={question?.text} /></label>
          {bubble && <InfoBubble id={bubble} className="ml-1 align-middle" />}
        </div>
        <textarea
          ref={box}
          id="answer"
          data-bubble-control={bubble}
          rows={4}
          value={draft}
          onChange={(e) => dispatch({ type: 'type', qid, text: e.target.value })}
          aria-describedby={'answer-hint answer-signal answer-dictation' + (unsaved ? ' answer-unsaved' : '')}
          aria-invalid={unsaved ? true : undefined}
          readOnly={busy}
          aria-busy={busy || undefined}
          className="mt-6 block w-full max-w-[66ch] rounded-control border border-rule-strong bg-white px-3 py-2 aria-invalid:border-2 aria-invalid:border-alert"
        />
        <div className="mt-2 flex max-w-[66ch] flex-wrap justify-between gap-x-6">
          <p id="answer-hint" className="text-caption text-ink-quiet">{answerHint(qid, subset)}</p>
          <Counter text={draft} />
        </div>
        <AnswerSignal id="answer-signal" qid={qid} text={draft} />
        <p id="answer-dictation" className="mt-1 max-w-[66ch] text-caption text-ink-quiet">{dictationHint()}</p>
        <Unsaved id="answer-unsaved" message={unsaved?.message} />
        <Notes note={note} />
        </div>
        {/* B42: on the last question, Make the brief comes after I don't know, under it, as the last step of Tell us in
            reading order (left to right, then down). The other questions keep Next question first, on one row. */}
        {last ? (
          <div className="mt-8 flex flex-col items-start gap-6">
            <WithBubble id="tell.dontKnow">
              <Button kind="secondary" onClick={() => void a.next(true)} disabled={busy}>I don’t know</Button>
            </WithBubble>
            <WithBubble id="tell.makeBrief">
              <Button kind="primary" onClick={() => void a.next()} disabled={busy}>Make the brief</Button>
            </WithBubble>
          </div>
        ) : (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <WithBubble id="tell.next">
              <Button kind="primary" onClick={() => void a.next()} disabled={busy}>Next question</Button>
            </WithBubble>
            <WithBubble id="tell.dontKnow">
              <Button kind="secondary" onClick={() => void a.next(true)} disabled={busy}>I don’t know</Button>
            </WithBubble>
          </div>
        )}
        {a.problem && <Band kind="error" className="mt-4">{a.problem}</Band>}
        {a.threshold && <div ref={block} className="scroll-mt-6"><ThresholdPanel suf={a.threshold} at="tell" bubble="tell.threshold" onAnswer={a.threshold.gate.fix && flow.order.includes(a.threshold.gate.fix) ? a.answerFirst : undefined} className="mt-10" /></div>}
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
            {saved !== undefined && !now && (CORE_QIDS as readonly string[]).includes(qid) && isDontKnow(saved) && <span className="mt-0.5 block text-caption font-bold text-alert">Needs a real answer before the brief</span>}
          </span>
        )
        return (
          <li key={qid} className="border-b border-rule">
            {saved !== undefined && !now ? (
              <button type="button" data-bubble-control="tell.soFar" disabled={busy} onClick={() => dispatch({ type: 'go', at: i })} className="flex min-h-11 w-full gap-3 py-2 text-left text-ui">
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
      <aside aria-labelledby="so-far" data-bubble="tell.soFar" className="hidden border-t-4 border-anchor pt-4 lg:block">
        <div className="flex items-center gap-1">
          <h2 id="so-far" className="text-h3 text-ink-quiet">Answers so far</h2>
          <InfoBubble id="tell.soFar" className="-my-2.5" />
        </div>
        <p className="text-caption text-ink-quiet numerals">{count} of {flow.order.length} recorded</p>
        {list}
      </aside>
      {/* In a narrow window the list folds out under the buttons; its bubble sits beside the fold, outside it, so the
          summary keeps its own name, and comes before it in the tab order, not after the open list (review U-10). */}
      <div data-bubble="tell.soFar" className="flex items-start gap-1 border-t border-rule-strong pt-2 lg:hidden">
        <InfoBubble id="tell.soFar" className="order-last" />
        <details className="group min-w-0 grow">
          <summary data-bubble-control="tell.soFar" className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-ui font-bold text-anchor numerals">
            Answers so far ({count} of {flow.order.length})
            <ChevronDown aria-hidden size={18} className="transition-transform group-open:rotate-180" />
          </summary>
          {list}
        </details>
      </div>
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
