// What the Draft screen knows about the run, folded from the bridge's answers and
// its run.progress / run.ended events. Pure, so the ordering rules are tested:
// events for another run are ignored, and nothing arriving after the end reopens it.
import type { RunProgress, StageRow } from '../../../shared/bridge'

export type Phase = 'confirm' | 'starting' | 'running' | 'finished' | 'stopped' | 'interrupted'

export interface RunView {
  phase: Phase
  run?: RunProgress
  /** Plain-English message when the run could not be started or stopped. */
  error?: string
}

export type RunAction =
  | { type: 'status'; run: RunProgress | null }
  | { type: 'starting' }
  | { type: 'started'; run: RunProgress }
  | { type: 'progress'; run: RunProgress }
  | { type: 'ended'; run: RunProgress }
  | { type: 'failed'; message: string }
  | { type: 'again' }

// The sidecar's statuses, upper case: RUNNING, COMPLETE, STOPPED, INTERRUPTED (the app
// or the Mac closed while it ran; it is never resumed, only started again as a new
// attempt). PUSHED and DONE are the orchestrator's own words for a finished run.
const FINISHED = new Set(['PUSHED', 'COMPLETE', 'DONE'])
const ENDED: ReadonlySet<Phase> = new Set(['finished', 'stopped', 'interrupted'])

export function phaseOf(run: RunProgress): Phase {
  if (run.status === 'STOPPED') return 'stopped'
  if (run.status === 'INTERRUPTED') return 'interrupted'
  if (FINISHED.has(run.status)) return 'finished'
  return 'running'
}

export const initialRun: RunView = { phase: 'confirm' }

export function reduceRun(state: RunView, action: RunAction): RunView {
  switch (action.type) {
    case 'status':
      return action.run ? { phase: phaseOf(action.run), run: action.run } : state.phase === 'confirm' ? state : initialRun
    case 'starting':
      return { phase: 'starting' }
    case 'started':
      return { phase: phaseOf(action.run), run: action.run }
    case 'progress': {
      if (!accepts(state, action.run)) return state
      if (ENDED.has(state.phase)) return state
      if (state.run && action.run.elapsed_s < state.run.elapsed_s) return state
      return { phase: phaseOf(action.run), run: action.run }
    }
    case 'ended':
      if (!accepts(state, action.run)) return state
      return { phase: phaseOf(action.run) === 'running' ? 'stopped' : phaseOf(action.run), run: action.run }
    case 'failed':
      return { ...state, phase: state.run ? phaseOf(state.run) : 'confirm', error: action.message }
    case 'again':
      return initialRun
  }
}

// A screen follows only its own run (Draft.tsx drops another session's events first). The sidecar's run id is ''
// until the orchestrator has made its run folder, so until both have one the attempt number says which run it is.
function accepts(state: RunView, run: RunProgress): boolean {
  if (!state.run) return state.phase === 'starting'
  if (state.run.run_id && run.run_id) return state.run.run_id === run.run_id
  return state.run.attempt === run.attempt
}

export const runningRow = (run?: RunProgress): StageRow | undefined => run?.rows.find((r) => r.state === 'running')
export const failedRow = (run?: RunProgress): StageRow | undefined => run?.rows.find((r) => r.state === 'failed')
