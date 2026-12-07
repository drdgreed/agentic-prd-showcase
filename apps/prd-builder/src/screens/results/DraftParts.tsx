// The Draft screen's parts: the confirm step, progress, time and cost, the phone
// strip, and the locked state. Draft.tsx holds the run and wires them together. B7: a bubble beside every control;
// B2: a rehearsal is called a practice run on these parts.
import type { ReactNode } from 'react'
import { ChevronDown, CircleStop, CircleX, Clock, Coins, Gauge } from 'lucide-react'
import type { Effort, Facts, FileEntry, RunFiles, RunMode, StageRow, StaleCause, StaleChange } from '../../../shared/bridge'
import { Band } from '../../components/Band'
import { countWord } from '../../components/Explainer'
import { Button } from '../../components/Button'
import { InfoBubble, WithBubble } from '../../components/InfoBubble'
import { useApp } from '../../app/context'
import type { BubbleId } from '../../help/bubbles'
import { capWarning, effortSentence, effortShort, estimated, expectedSentence, minutesOf, notMeasured, overCap, takes, unknownCapWarning, unknownOverCap } from './effort'
import { staleWords } from './decision'
import { afterRepairs, groupByState } from './files'
import { clock, plural, runCost, usd } from './format'
import type { RunView } from './runState'
import { runningRow } from './runState'
import { Stages } from './Stages'
import { InlineStatus, PageHead } from './ui'

export interface ConfirmProps {
  facts?: Facts; mode: RunMode; skipped: boolean; askLive: boolean
  /** A live session on a computer where a live draft can't run: the sidecar's plain words for why. */
  liveProblems?: string[]
  /** The effort a live draft would run at, and what it takes (preflight live.models.effort, D41). */
  effort?: Effort
  /** The session's door is a document one (B78), so the quote is for a draft made from documents, not answers only. */
  documents?: boolean
  /** The spending cap in dollars (Set up), named at the live confirmation. */
  cap?: number
  starting: boolean; error?: string; onStart: () => void; onLive: () => void; onBack: () => void
}

/** The run is the session's own mode (A1): a rehearsal session replays, a live session drafts for real. No choice is
 *  offered that the sidecar would refuse. */
export function Confirm({ facts, mode, skipped, askLive, liveProblems, effort, documents = false, cap, starting, error, onStart, onLive, onBack }: ConfirmProps) {
  const checks = facts ? `${facts.gates} quality checks` : 'the quality checks'
  const reader = facts ? `${facts.reader_questions} questions` : 'its questions'
  const blocked = mode === 'live' && !!liveProblems?.length
  const { view, setView } = useApp()
  // B78: a live draft stops once its cost reaches the cap, so a quote above it is said before the draft starts.
  const tooMuch = mode === 'live' && cap !== undefined && overCap(effort, documents, cap)
  // No figure at all above medium effort (answers only): the cap cannot be said to be enough, so that is said too.
  const unknownCost = mode === 'live' && cap !== undefined && !tooMuch && unknownOverCap(effort, documents)
  return (
    <>
      <PageHead title="Start the full draft">
        {/* B48 (David, 2026-10-27): what the quality checks and the fresh reader are, each in its own bubble. A bubble's
            panel is a block, so the line is a block too, not a <p> (review T-04). */}
        <div className="prose-measure mt-4">
          The Assembler drafts the full record from what was said, runs{' '}
          <span className="whitespace-nowrap">{checks}<InfoBubble id="draft.checks" className="ml-1 -my-2 align-middle" /></span>, then gives it to
          a <span className="whitespace-nowrap">fresh reader<InfoBubble id="draft.reader" className="ml-1 -my-2 align-middle" /></span> who answers {reader} from it.
        </div>
      </PageHead>
      {skipped && (
        <Band kind="instruction" className="mt-6">No decision is recorded. A practice run may skip it; a live draft needs a named person’s go-ahead first.</Band>
      )}
      <div className="mt-8 border-t border-rule pt-4">
        <h2 className="text-h3 text-ink-quiet">How it runs</h2>
        <p className="prose-measure mt-2 text-ui">
          {mode === 'rehearsal'
            ? <><b className="text-anchor">A practice run.</b> It replays a recorded run on stand-in models: no model runs and nothing is charged.</>
            : <><b className="text-anchor">A live draft.</b> The pinned models draft it for real{effort?.level ? ` at ${effort.level} effort` : ''}{takes(effort, documents) ? `: ${takes(effort, documents)}.` : `. ${notMeasured(effort)}`}</>}
        </p>
      </div>
      {(tooMuch || unknownCost) && (
        <Band kind="instruction" label="Over your spending cap" className="mt-6">
          <p>{tooMuch ? capWarning(cap!) : unknownCapWarning(cap!, effort?.level)}</p>
          <WithBubble id="setup.ceiling" className="mt-3">
            <Button onClick={() => setView({ name: 'settings', ...(view.name === 'session' ? { from: view.id } : {}) })}>Open Set up</Button>
          </WithBubble>
        </Band>
      )}
      {blocked && (
        <Band kind="error" className="mt-6">
          <p>A live draft can’t run on this computer yet. {liveProblems!.join(' ')}</p>
        </Band>
      )}
      {error && <Band kind="error" className="mt-6">{error}</Band>}
      {!askLive ? (
        <div className="mt-8">
          <WithBubble id="draft.start">
            <Button kind="primary" disabled={starting || blocked} onClick={onStart}>{starting ? 'Starting the full draft…' : 'Start the full draft'}</Button>
          </WithBubble>
        </div>
      ) : (
        <div className="mt-8 border-t-4 border-anchor pt-5">
          {/* C-0088: the spending cap is in dollars and PRD Builder stops the draft when its cost reaches it. */}
          <p className="prose-measure text-ui">
            <span className="font-bold text-anchor">Start a live draft? </span>
            {effortSentence(effort)} {expectedSentence(effort, documents)} It stops by itself once
            its cost reaches the spending cap{cap !== undefined ? `, ${usd(cap)},` : ''} set in Set up. The stage that is working when it is stopped is charged.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <WithBubble id="draft.startLive"><Button kind="primary" onClick={onLive}>Start the live draft</Button></WithBubble>
            <WithBubble id="draft.goBack"><Button onClick={onBack}>Go back</Button></WithBubble>
          </div>
        </div>
      )}
    </>
  )
}

interface ProgressProps {
  /** The session holds documents (B78 review), so a live draft's time is the documents quote. */
  documents?: boolean
  state: RunView; rehearsal: boolean; startedHere: boolean; onFiles: () => void; onAgain: () => void
  /** The decision no longer covers the session: what this draft was made from (review of D60), under the heading. */
  note?: string
  /** What a stopped or interrupted draft left (files.list, partial), and opening one of its files. */
  left?: RunFiles; onOpen?: (f: FileEntry) => void
  /** The Draft stop's "After this" line, shown above the button (B52). */
  after?: string
  /** The Stop control, shown under the heading while the draft runs so a phone reaches it without scrolling the stages. */
  control?: ReactNode
}

export function Progress({ documents = false, state, rehearsal, startedHere, onFiles, onAgain, left, onOpen, note, after, control }: ProgressProps) {
  // B52 (David, 2026-10-28): what comes next is read first, and the next action is last on the page.
  const next = after ? <Band kind="after" className="mt-10">{after}</Band> : null
  const said = note ? <p role="status" className="prose-measure mt-4 border-l-4 border-anchor pl-4 text-ui text-ink">{note}</p> : null
  const run = state.run!
  // elapsed_s can be a fraction: a rehearsal replays in well under a second.
  const took = run.elapsed_s < 1 ? 'under a second' : run.elapsed_s < 60 ? plural(Math.round(run.elapsed_s), 'second') : plural(Math.round(run.elapsed_s / 60), 'minute')
  if (state.phase === 'interrupted')
    return (
      <>
        <PageHead title="The draft was interrupted" />
        {said}
        <p className="prose-measure mt-4 flex gap-3">
          <CircleStop aria-hidden size={24} className="mt-0.5 shrink-0 text-ink" />
          <span>{run.stop_reason?.plain ?? 'The draft didn’t finish: PRD Builder or the computer closed while it ran. Nothing was guessed, and an interrupted draft is never picked up again. Start it again; it runs as a new attempt.'}</span>
        </p>
        <Stages rows={run.rows} finished={false} stopped />
        <TickNote rows={run.rows} />
        {left && <LeftBehind left={left} onOpen={onOpen} />}
        {state.error && <Band kind="error" className="mt-6">{state.error}</Band>}
        {next}
        <div className="mt-10"><AgainNote run={run} rehearsal={rehearsal} documents={documents} /><WithBubble id="draft.again"><Button kind="primary" onClick={onAgain}>Start the full draft again</Button></WithBubble></div>
      </>
    )
  if (state.phase === 'stopped')
    return (
      <>
        <PageHead title="The draft stopped" />
        {said}
        <p className="prose-measure mt-4 flex gap-3">
          {/* D46: Dark Red only when the Assembler ended the draft; a stop by a person or the watchdog is neutral. Who
              ended it is the sidecar's word (ended_by); a reply from before it is read from the rows. */}
          {(run.ended_by ? run.ended_by === 'assembler' : run.rows.some((r) => r.state === 'failed'))
            ? <CircleX aria-hidden size={24} className="mt-0.5 shrink-0 text-alert" />
            : <CircleStop aria-hidden size={24} className="mt-0.5 shrink-0 text-ink" />}
          <span>{run.stop_reason?.plain ?? 'The draft stopped before it finished, and nothing was guessed. Start the full draft again when you’re ready.'}</span>
        </p>
        <Stages rows={run.rows} finished={false} stopped />
        <TickNote rows={run.rows} />
        {left && <LeftBehind left={left} onOpen={onOpen} />}
        {state.error && <Band kind="error" className="mt-6">{state.error}</Band>}
        {next}
        <div className="mt-10"><AgainNote run={run} rehearsal={rehearsal} documents={documents} /><WithBubble id="draft.again"><Button kind="primary" onClick={onAgain}>Start the full draft again</Button></WithBubble></div>
      </>
    )
  const finished = state.phase === 'finished'
  const live = documents && run.effort?.documents ? 'With documents it can take about twice as long as a draft from answers.' : run.effort?.expected ? `About ${minutesOf(run.effort.expected)} minutes.` : undefined
  return (
    <>
      <PageHead title="Drafting the full record">
        <p className="prose-measure mt-4">
          {rehearsal ? 'A practice run replays a recorded run, so it takes under a minute.' : live ?? notMeasured(run.effort)} You can leave this screen; it keeps going.
        </p>
      </PageHead>
      {said}
      {startedHere && !finished && <InlineStatus className="mt-4">Full draft started.</InlineStatus>}
      {/* Said aloud, not shown: the stage that is working, and the end of the run (a polite live region). */}
      <div className="sr-only" aria-live="polite">{finished ? 'The full draft finished.' : runningRow(run)?.label ? `Working: ${runningRow(run)!.label}.` : ''}</div>
      {state.phase === 'running' && control && <div className="mt-6 max-w-[44rem]">{control}</div>}
      <Stages rows={run.rows} finished={finished} />
      {state.error && <Band kind="error" className="mt-6">{state.error}</Band>}
      {next}
      <div className="mt-10">
        {finished && <InlineStatus className="mb-4">Full draft finished in {took}.</InlineStatus>}
        <WithBubble id="draft.files">
          <Button kind="primary" aria-disabled={!finished} onClick={finished ? onFiles : undefined} className="aria-disabled:cursor-not-allowed aria-disabled:bg-rule-strong">
            Open your files
          </Button>
        </WithBubble>
        {!finished && <p className="mt-2 text-caption text-ink-quiet">Opens when the draft finishes.</p>}
      </div>
    </>
  )
}

/** Above "Start the full draft again": a restart is a new attempt from the beginning, charged again (B73). */
function AgainNote({ run, rehearsal, documents = false }: { run: NonNullable<RunView['run']>; rehearsal: boolean; documents?: boolean }) {
  const again = rehearsal ? 'A practice run costs nothing.' : `It is charged again${run.effort?.expected && !documents ? `, about ${run.effort.expected.cost} at list price` : ''}.`
  return <p className="prose-measure mb-4 text-ui">This starts a new attempt from the beginning; nothing is picked up from this one. {again} Files shows only the newest attempt, so save anything you want to keep from this one first.</p>
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** Under the route of a draft that stopped before the quality checks ran: what a tick does and does not mean (D43). */
function TickNote({ rows }: { rows: StageRow[] }) {
  const gates = rows.find((r) => r.key === 'GATES')
  if (gates && gates.state !== 'waiting' && gates.state !== 'skipped') return null
  return <p className="prose-measure mt-4 max-w-[44rem] text-caption text-ink-quiet">A tick means the stage wrote its files. Nothing is checked until the quality checks run.</p>
}

/** What the fresh reader did not answer: the question, the section it draws on, and whether it stopped the draft. */
function ReaderFound({ found, answers, onOpen }: { found: NonNullable<RunFiles['reader_found']>; answers?: FileEntry; onOpen?: (f: FileEntry) => void }) {
  const stops = found.filter((q) => q.verdict !== 'uncertain').length
  return (
    <section aria-labelledby="reader-found" className="mt-10 max-w-[44rem]">
      <h2 id="reader-found" className="text-h2 font-bold text-anchor">What the reader did not answer</h2>
      <p className="prose-measure mt-2">
        {stops ? 'A question the documents do not answer, or an answer the reader test could not read, stops the draft.' : 'The reader was unsure of these, so they go to Files as owed items and do not stop a draft.'}
      </p>
      <ul className="mt-3 border-t border-rule">
        {found.map((q) => (
          <li key={q.n} className="flex gap-3 border-b border-rule py-3 text-ui">
            {q.verdict !== 'uncertain' ? <CircleX aria-hidden size={20} className="mt-0.5 shrink-0 text-alert" /> : <CircleStop aria-hidden size={20} className="mt-0.5 shrink-0 text-ink" />}
            <span className="min-w-0">
              <span className="font-bold text-ink">Question {q.n}: {q.question}</span>
              <span className="block text-ink-quiet">{q.verdict === 'missing' ? 'Not answered' : q.verdict === 'unreadable' ? 'Answer could not be read' : 'Unsure, owed'}.{q.section ? ` It draws on ${q.section}.` : ''}</span>
            </span>
          </li>
        ))}
      </ul>
      {answers && onOpen && <div className="mt-4"><Button onClick={() => onOpen(answers)}>Open the reader’s answers</Button></div>}
    </section>
  )
}

/** A stopped draft: which checks still failed, the check results to open, and the files it left, grouped by what
 *  happened to each (D43): drafted by a stage that finished, checked, or cut off by the stop. */
function LeftBehind({ left, onOpen }: { left: RunFiles; onOpen?: (f: FileEntry) => void }) {
  const failed = left.checks.filter((c) => !c.pass && c.blocking)
  const report = left.files.find((f) => f.kind === 'json' && /gate report/i.test(f.name))
  const groups = groupByState(left.files, left.summary.checked_after_repairs)
  const cut = left.files.filter((f) => f.draft_state === 'cut_off').length
  return (
    <>
      {failed.length > 0 && (
        <section aria-labelledby="failed-checks" className="mt-10 max-w-[44rem]">
          <h2 id="failed-checks" className="text-h2 font-bold text-anchor">What the checks still found</h2>
          <p className="prose-measure mt-2">{failed.length === 1 ? 'One must-pass check' : `${cap(countWord(failed.length))} must-pass checks`} {left.summary.checked_after_repairs ? 'still ' : ''}found problems{afterRepairs(left.summary.checked_after_repairs)}:</p>
          <ul className="mt-3 border-t border-rule">
            {failed.map((c) => (
              <li key={c.name} className="flex gap-3 border-b border-rule py-3 text-ui">
                <CircleX aria-hidden size={20} className="mt-0.5 shrink-0 text-alert" />
                <span className="min-w-0"><span className="font-bold text-ink">{c.plain}</span><span className="text-ink-quiet">: {plural(c.findings, 'finding')}</span></span>
              </li>
            ))}
          </ul>
          {report && onOpen && <WithBubble id="draft.report" className="mt-4"><Button onClick={() => onOpen(report)}>Open the check results</Button></WithBubble>}
        </section>
      )}
      {!!left.reader_found?.length && <ReaderFound found={left.reader_found} answers={left.files.find((f) => /reader.s answers/i.test(f.name))} onOpen={onOpen} />}
      {left.files.length > 0 && (
        // The fold's bubble sits beside it, outside the summary, and before it in the tab order (B7; review U-10).
        <div data-bubble="draft.left" className="mt-8 flex max-w-[44rem] items-start gap-1 border-t border-rule pt-2">
          <InfoBubble id="draft.left" className="order-last" />
          <details className="group min-w-0 grow">
            <summary data-bubble-control="draft.left" className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-ui font-bold text-anchor">
              <span>What the stopped draft left: {plural(left.files.length, 'file')}{cut ? `, ${cut} of them cut off mid-stage` : ''}</span>
              <ChevronDown aria-hidden size={18} className="shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <p className="prose-measure text-caption text-ink-quiet">Files opens only when a draft finishes.</p>
            {groups.map((g) => (
              <section key={g.state} aria-label={g.label} className="mt-5">
                <h2 className="text-ui font-bold text-ink">{g.label}</h2>
                <p className="prose-measure text-caption text-ink-quiet">{g.means}</p>
                <ul className="mt-1 border-t border-rule">
                  {g.files.map((f) => (
                    <li key={f.id} className="flex items-center justify-between gap-4 border-b border-rule py-1 text-ui">
                      <span className="min-w-0">{f.name}</span>
                      {onOpen && f.kind !== 'dir' && <Button data-bubble-control="draft.left" kind="tertiary" aria-label={`Open ${f.name}`} onClick={() => onOpen(f)}>Open</Button>}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </details>
        </div>
      )}
    </>
  )
}

export function TimeAndCost({ state, rehearsal, effort: before, documents = false, className = '' }: { state: RunView; rehearsal: boolean; effort?: Effort; documents?: boolean; className?: string }) {
  const run = state.run
  // A run's own effort once it has started; before that, the one a live draft would run at (preflight).
  const effort = run?.effort ?? before
  // With documents (B78 review) the measured interview figures are not this draft's: the documents quote is.
  const d = !rehearsal && documents ? effort?.documents : undefined
  const x = d ? undefined : effort?.expected
  return (
    <div className={`space-y-3 text-ui ${className}`}>
      <p className="flex gap-3">
        <Clock aria-hidden size={20} className="mt-0.5 shrink-0 text-anchor" />
        <span>
          {run ? <>Elapsed <b className="numerals text-anchor">{clock(run.elapsed_s)}</b>{rehearsal ? '. A practice run takes under a minute.' : d ? '. With documents it can take about twice as long as a draft from answers.' : x ? ` of about ${minutesOf(x)} minutes${estimated(effort)}` : '. Not measured yet at this effort.'}</>
            : rehearsal ? 'A practice run takes under a minute.' : d ? 'With documents a live run can take about twice as long as one from answers.' : x ? `A live run takes about ${minutesOf(x)} minutes${estimated(effort)}.` : effort ? 'A live run’s time is not measured yet at this effort.' : 'A live run’s time is not known yet.'}
        </span>
      </p>
      <p className="flex gap-3">
        <Coins aria-hidden size={20} className="mt-0.5 shrink-0 text-anchor" />
        <span>
          {rehearsal ? (run ? <>Cost so far <b className="numerals text-anchor">{runCost(run)}</b>. A practice run costs nothing.</> : 'A practice run costs nothing.')
            : run ? <>Cost so far <b className="numerals text-anchor">{runCost(run)}</b>{x ? ` of ${x.cost}${estimated(effort)}` : d ? `, and with documents it can reach $${d.quote_usd} or more` : ''}, estimate at list price</>
              : d ? `With documents it can cost $${d.quote_usd} or more at list price, an estimate.` : x ? `It costs ${x.cost} at list price${estimated(effort)}, an estimate.` : effort ? 'Its cost is not measured yet at this effort.' : 'Its cost is not known yet.'}
        </span>
      </p>
      {!rehearsal && effort && (
        <p className="flex gap-3">
          <Gauge aria-hidden size={20} className="mt-0.5 shrink-0 text-anchor" />
          <span>Effort: <b className="text-anchor">{effortShort(effort).level}</b>{effortShort(effort).note}</span>
        </p>
      )}
    </div>
  )
}

// Phones: time and cost stay in view in a strip at the top while the page scrolls.
export function PhoneStrip({ state, rehearsal }: { state: RunView; rehearsal: boolean }) {
  const run = state.run!
  return (
    <div className="sticky top-0 z-20 -mx-[clamp(1rem,3vw,3rem)] mb-6 border-y border-rule bg-white px-[clamp(1rem,3vw,3rem)] py-2 text-caption md:hidden">
      <span className="numerals">Elapsed <b className="text-anchor">{clock(run.elapsed_s)}</b>. Cost so far <b className="text-anchor">{runCost(run)}</b>{rehearsal ? ', a practice run.' : ', estimate at list price.'}
        {!rehearsal && run.effort && <> Effort: <b className="text-anchor">{effortShort(run.effort, true).level}</b>{effortShort(run.effort, true).note}.</>}</span>
    </div>
  )
}

const LOCKED: Record<'none' | 'returned' | 'conflict' | 'stale', string> = {
  none: 'The full draft opens once a named person approves it and the Registrar records the decision.',
  returned: 'The decision was returned, so the full draft stays closed. Revise the answers with the requester, then ask for the decision again.',
  conflict: 'Two Board members recorded different outcomes for this gate, so the full draft stays closed. Once the Board has settled it, record the decision again.',
  stale: staleWords('changed', 'draft')
}

export function Locked({ state, cause, change, text, label, bubble, onDecision }: { state: keyof typeof LOCKED; cause?: StaleCause; change?: StaleChange; text?: string; label?: string; bubble?: BubbleId; onDecision: () => void }) {
  return (
    <section className="max-w-[76rem]">
      <PageHead title="Start the full draft" />
      <p className="prose-measure mt-4">{text ?? (state === 'stale' ? staleWords(cause, 'draft', change) : LOCKED[state])}</p>
      {/* Each label has its own bubble, titled as the button; a label of its own comes with its bubble (review X-07). */}
      <div className="mt-8"><WithBubble id={bubble ?? (state === 'returned' ? 'draft.see' : 'draft.record')}><Button kind="primary" onClick={onDecision}>{label ?? (state === 'returned' ? 'See the decision' : 'Record the decision')}</Button></WithBubble></div>
    </section>
  )
}
