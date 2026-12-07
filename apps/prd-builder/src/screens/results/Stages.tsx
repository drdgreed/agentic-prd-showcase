// The full draft's stages as a branch off the Draft stop, drawn like the route
// line (design record §6): heavy Indigo where the run has been, a thin Grey line
// ahead, the times printed like a timetable. Each state has its own icon and
// word, so colour is never the only signal. Working now uses the route line's
// "You are here" dot rather than Lucide's CircleDot, whose centre is too small to read.
// D46: a stage a person, the watchdog or an interruption stopped has the neutral Stopped mark (CircleStop, ink); the
// Dark Red Failed mark is only for a stage the Assembler stopped (its checks, a stage without its files, an error).
import { CircleCheck, CircleDashed, CircleStop, CircleX, PenLine } from 'lucide-react'
import type { StageRow } from '../../../shared/bridge'
import { STOPS, stopIndex } from '../../app/stops'
import { clock, usd } from './format'

type Shown = StageRow['state']
const WORD: Record<Shown, string> = { done: 'Done', running: 'Working', stopped: 'Stopped', failed: 'Failed', waiting: 'Waiting', skipped: 'Skipped' }
const TIMED: ReadonlySet<Shown> = new Set(['running', 'stopped'])
// Draft's place among the route's seven steps, Set up first (B7), counted as Home's small route counts them (F-06).
const STEP = `step ${stopIndex('draft') + 2} of ${STOPS.length + 1}`

export function Stages({ rows: given, finished, stopped = false }: { rows: StageRow[]; finished: boolean; stopped?: boolean }) {
  // A stage still marked working once the run has ended (a reply from before its end) reads as stopped there.
  const rows = given.map((r) => ({ ...r, state: (stopped && r.state === 'running' ? 'stopped' : r.state) as Shown }))
  return (
    <div className="mt-8 max-w-[44rem]">
      <div className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-3">
        <span aria-hidden className="grid size-8 place-items-center rounded-full bg-anchor text-white"><PenLine size={16} /></span>
        <p className="text-ui font-bold text-anchor">Draft<span className="font-normal text-ink-quiet">, {STEP}</span></p>
      </div>
      <ol aria-label="Stages of the full draft" className="relative">
        {rows.map((r, i) => {
          const reached = r.state !== 'waiting' && r.state !== 'skipped' || finished
          return (
            <li key={r.key} className="relative grid grid-cols-[2rem_minmax(0,1fr)_auto] gap-x-3 pt-5">
              <span aria-hidden className={'absolute top-0 h-5 ' + (reached ? 'left-[13px] w-1.5 bg-anchor' : 'left-[15px] w-0.5 bg-rule-strong')} />
              {i < rows.length - 1 && <Tail state={rows[i + 1]!.state} finished={finished} />}
              <span className="relative grid size-8 place-items-center"><Icon state={r.state} /></span>
              <span className="min-w-0 self-center">
                <span className={'block text-ui ' + (r.state === 'waiting' || r.state === 'skipped' ? 'text-ink-quiet' : 'font-bold text-anchor')}>{r.label}</span>
                {r.note && <span className="block text-caption text-ink-quiet">{r.note}</span>}
                {r.cost_usd !== undefined && <span className="block text-caption text-ink-quiet numerals">{usd(r.cost_usd)}</span>}
              </span>
              <span className="self-center text-right text-ui numerals text-ink">
                {r.state === 'done' ? clock(r.seconds ?? 0) : TIMED.has(r.state) ? `${WORD[r.state]}, ${clock(r.seconds ?? 0)}` : WORD[r.state]}
              </span>
              <span className="sr-only">{r.state === 'done' ? ', done' : r.state === 'running' ? ', working now' : `, ${WORD[r.state].toLowerCase()}`}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// The line below a stage leads to the next one: heavy if the run got there.
function Tail({ state, finished }: { state: Shown; finished: boolean }) {
  const reached = finished || (state !== 'waiting' && state !== 'skipped')
  return <span aria-hidden className={'absolute top-[3.25rem] bottom-0 ' + (reached ? 'left-[13px] w-1.5 bg-anchor' : 'left-[15px] w-0.5 bg-rule-strong')} />
}

function Icon({ state }: { state: Shown }) {
  if (state === 'done') return <CircleCheck aria-hidden size={28} strokeWidth={2.25} className="text-white" fill="var(--color-anchor)" />
  // Working now: the route line's own "You are here" dot, so the branch reads like the route.
  if (state === 'running')
    return <span aria-hidden className="grid size-6 place-items-center rounded-full bg-white ring-[3px] ring-anchor"><span className="size-3 rounded-full bg-action" /></span>
  if (state === 'stopped') return <CircleStop aria-hidden size={28} strokeWidth={2.25} className="rounded-full bg-white text-ink" />
  if (state === 'failed') return <CircleX aria-hidden size={28} strokeWidth={2.25} className="text-white" fill="var(--color-alert)" />
  return <CircleDashed aria-hidden size={28} strokeWidth={2} className="bg-white text-rule-strong rounded-full" />
}
