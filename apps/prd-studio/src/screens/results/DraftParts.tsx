// The Draft screen's parts: the confirm step, progress, time and cost, the phone
// strip, and the locked state. Draft.tsx holds the run and wires them together.
import { ChevronDown, CircleStop, CircleX, Clock, Coins, Gauge } from 'lucide-react'
import type { Effort, Facts, FileEntry, RunFiles, RunMode, StageRow, StaleCause, StaleChange } from '../../../shared/bridge'
import { Band } from '../../components/Band'
import { countWord } from '../../components/Explainer'
import { Button } from '../../components/Button'
import { effortSentence, effortShort, estimated, expectedSentence, minutesOf, notMeasured, takes } from './effort'
import { staleWords } from './decision'
import { afterRepairs, groupByState } from './files'
import { clock, plural, usd } from './format'
import type { RunView } from './runState'
import { Stages } from './Stages'
import { InlineStatus, PageHead } from './ui'

export interface ConfirmProps {
  facts?: Facts; mode: RunMode; skipped: boolean; askLive: boolean
  /** A live session on a computer where a live draft can't run: the sidecar's plain words for why. */
  liveProblems?: string[]
  /** The effort a live draft would run at, and what it takes (preflight live.models.effort, D41). */
  effort?: Effort
  /** The session has source documents, so the time may be longer than the table's (measured on the interview door). */
  documents?: boolean
  starting: boolean; error?: string; onStart: () => void; onLive: () => void; onBack: () => void
}

/** The run is the session's own mode (A1): a rehearsal session replays, a live session drafts for real. No choice is
 *  offered that the sidecar would refuse. */
export function Confirm({ facts, mode, skipped, askLive, liveProblems, effort, documents = false, starting, error, onStart, onLive, onBack }: ConfirmProps) {
  const checks = facts ? `${facts.gates} quality checks` : 'the quality checks'
  const reader = facts ? `${facts.reader_questions} questions` : 'its questions'
  const blocked = mode === 'live' && !!liveProblems?.length
  return (
    <>
      <PageHead title="Start the full draft">
        <p className="prose-measure mt-4">
          The Assembler drafts the full record from what was said, runs {checks}, then gives it to a fresh reader who answers {reader} from it.
        </p>
      </PageHead>
      {skipped && (
        <Band kind="instruction" className="mt-6">No decision is recorded. A rehearsal may skip it; a live draft needs a named person’s go-ahead first.</Band>
      )}
      <div className="mt-8 border-t border-rule pt-4">
        <h2 className="text-h3 text-ink-quiet">How it runs</h2>
        <p className="prose-measure mt-2 text-ui">
          {mode === 'rehearsal'
            ? <><b className="text-anchor">A rehearsal.</b> It replays a recorded run on stand-in models: no model runs and nothing is charged.</>
            : <><b className="text-anchor">A live draft.</b> The pinned models draft it for real{effort?.level ? ` at ${effort.level} effort` : ''}{takes(effort) ? `: ${takes(effort)}.` : `. ${notMeasured(effort)}`}</>}
        </p>
      </div>
      {blocked && (
        <Band kind="error" className="mt-6">
          <p>A live draft can’t run on this computer yet. {liveProblems!.join(' ')}</p>
        </Band>
      )}
      {error && <Band kind="error" className="mt-6">{error}</Band>}
      {!askLive ? (
        <div className="mt-8">
          <Button kind="primary" disabled={starting || blocked} onClick={onStart}>{starting ? 'Starting the full draft…' : 'Start the full draft'}</Button>
        </div>
      ) : (
        <div className="mt-8 border-t-4 border-anchor pt-5">
          <p className="prose-measure text-ui">
            <span className="font-bold text-anchor">Start a live draft? </span>
            {effortSentence(effort)} {expectedSentence(effort)} {documents ? 'Larger documents take longer. ' : ''}It stops by itself at the cost
            ceiling set in Settings.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button kind="primary" onClick={onLive}>Start the live draft</Button>
            <Button onClick={onBack}>Go back</Button>
          </div>
        </div>
      )}
    </>
  )
}

interface ProgressProps {
  state: RunView; rehearsal: boolean; startedHere: boolean; onFiles: () => void; onAgain: () => void
  /** The decision no longer covers the session: what this draft was made from (review of D60), under the heading. */
  note?: string
  /** What a stopped or interrupted draft left (files.list, partial), and opening one of its files. */
  left?: RunFiles; onOpen?: (f: FileEntry) => void
}

export function Progress({ state, rehearsal, startedHere, onFiles, onAgain, left, onOpen, note }: ProgressProps) {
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
          <span>{run.stop_reason?.plain ?? 'The draft didn’t finish: PRD Studio or the Mac closed while it ran. Nothing was guessed, and an interrupted draft is never picked up again. Start it again; it runs as a new attempt.'}</span>
        </p>
        <Stages rows={run.rows} finished={false} stopped />
        <TickNote rows={run.rows} />
        {left && <LeftBehind left={left} onOpen={onOpen} />}
        {state.error && <Band kind="error" className="mt-6">{state.error}</Band>}
        <div className="mt-10"><Button kind="primary" onClick={onAgain}>Start the full draft again</Button></div>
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
        <div className="mt-10"><Button kind="primary" onClick={onAgain}>Start the full draft again</Button></div>
      </>
    )
  const finished = state.phase === 'finished'
  const live = takes(run.effort)
  return (
    <>
      <PageHead title="Drafting the full record">
        <p className="prose-measure mt-4">
          {rehearsal ? 'A rehearsal replays a recorded run, so it takes under a minute.' : live ? `About ${minutesOf(run.effort!.expected!)} minutes.` : notMeasured(run.effort)} You can leave this screen; it keeps going.
        </p>
      </PageHead>
      {said}
      {startedHere && !finished && <InlineStatus className="mt-4">Full draft started.</InlineStatus>}
      <Stages rows={run.rows} finished={finished} />
      {state.error && <Band kind="error" className="mt-6">{state.error}</Band>}
      <div className="mt-10">
        {finished && <InlineStatus className="mb-4">Full draft finished in {took}.</InlineStatus>}
        <Button kind="primary" aria-disabled={!finished} onClick={finished ? onFiles : undefined} className="aria-disabled:cursor-not-allowed aria-disabled:bg-rule-strong">
          Open your files
        </Button>
        {!finished && <p className="mt-2 text-caption text-ink-quiet">Opens when the draft finishes.</p>}
      </div>
    </>
  )
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** Under the route of a draft that stopped before the quality checks ran: what a tick does and does not mean (D43). */
function TickNote({ rows }: { rows: StageRow[] }) {
  const gates = rows.find((r) => r.key === 'GATES')
  if (gates && gates.state !== 'waiting' && gates.state !== 'skipped') return null
  return <p className="prose-measure mt-4 max-w-[44rem] text-caption text-ink-quiet">A tick means the stage wrote its files. Nothing is checked until the quality checks run.</p>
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
          {report && onOpen && <Button className="mt-4" onClick={() => onOpen(report)}>Open the check results</Button>}
        </section>
      )}
      {left.files.length > 0 && (
        <details className="group mt-8 max-w-[44rem] border-t border-rule pt-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-ui font-bold text-anchor">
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
                    {onOpen && f.kind !== 'dir' && <Button kind="tertiary" aria-label={`Open ${f.name}`} onClick={() => onOpen(f)}>Open</Button>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </details>
      )}
    </>
  )
}

export function TimeAndCost({ state, rehearsal, effort: before, className = '' }: { state: RunView; rehearsal: boolean; effort?: Effort; className?: string }) {
  const run = state.run
  // A run's own effort once it has started; before that, the one a live draft would run at (preflight).
  const effort = run?.effort ?? before
  const x = effort?.expected
  return (
    <div className={`space-y-3 text-ui ${className}`}>
      <p className="flex gap-3">
        <Clock aria-hidden size={20} className="mt-0.5 shrink-0 text-anchor" />
        <span>
          {run ? <>Elapsed <b className="numerals text-anchor">{clock(run.elapsed_s)}</b>{rehearsal ? '. A rehearsal takes under a minute.' : x ? ` of about ${minutesOf(x)} minutes${estimated(effort)}` : '. Not measured yet at this effort.'}</>
            : rehearsal ? 'A rehearsal takes under a minute.' : x ? `A live run takes about ${minutesOf(x)} minutes${estimated(effort)}.` : effort ? 'A live run’s time is not measured yet at this effort.' : 'A live run’s time is not known yet.'}
        </span>
      </p>
      <p className="flex gap-3">
        <Coins aria-hidden size={20} className="mt-0.5 shrink-0 text-anchor" />
        <span>
          {rehearsal ? (run ? <>Cost so far <b className="numerals text-anchor">{usd(run.cost_usd)}</b>. A rehearsal costs nothing.</> : 'A rehearsal costs nothing.')
            : run ? <>Cost so far <b className="numerals text-anchor">{usd(run.cost_usd)}</b>{x ? ` of ${x.cost}${estimated(effort)}` : ''}, estimate at list price</>
              : x ? `It costs ${x.cost} at list price${estimated(effort)}, an estimate.` : effort ? 'Its cost is not measured yet at this effort.' : 'Its cost is not known yet.'}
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
      <span className="numerals">Elapsed <b className="text-anchor">{clock(run.elapsed_s)}</b>. Cost so far <b className="text-anchor">{usd(run.cost_usd)}</b>{rehearsal ? ', a rehearsal.' : ', estimate at list price.'}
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

export function Locked({ state, cause, change, text, label, onDecision }: { state: keyof typeof LOCKED; cause?: StaleCause; change?: StaleChange; text?: string; label?: string; onDecision: () => void }) {
  return (
    <section className="max-w-[76rem]">
      <PageHead title="Start the full draft" />
      <p className="prose-measure mt-4">{text ?? (state === 'stale' ? staleWords(cause, 'draft', change) : LOCKED[state])}</p>
      <div className="mt-8"><Button kind="primary" onClick={onDecision}>{label ?? (state === 'returned' ? 'See the decision' : 'Record the decision')}</Button></div>
    </section>
  )
}
