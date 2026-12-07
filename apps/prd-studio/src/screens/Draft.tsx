// Stop 5: confirm and start the full draft; its progress as a branch of the route;
// stop it; stopped, with what the checks still found; finished (design record §2, §6, D12, D16). The run is the
// session's own mode: a rehearsal session replays, a live one drafts for real after a second, explicit confirmation
// of time and cost. Whether the decision unlocks the draft is the sidecar's decision_state.
import { useEffect, useReducer, useState } from 'react'
import type { Effort, Facts, FileEntry, RunFiles, RunMode, RunProgress, Sufficiency } from '../../shared/bridge'
import { useApp } from '../app/context'
import { STOPS } from '../app/stops'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { Confirm, Locked, PhoneStrip, Progress, TimeAndCost } from './results/DraftParts'
import { initialRun, reduceRun, runningRow } from './results/runState'
import { Rows, Watermark } from './results/ui'
import { READERS } from './results/files'
import { Viewer } from './results/Viewer'
import { curly } from './intake/words'
import { SKIP_GONE } from './Decision'
import { staleRunWords } from './results/decision'

export function Draft() {
  const { bridge, session, view, setView, goFrom, refresh, details, preflight } = useApp()
  const s = session!
  const [state, dispatch] = useReducer(reduceRun, initialRun)
  // Whether the session's latest run has been read: until then a stale decision is not taken for "no draft".
  const [runKnown, setRunKnown] = useState(false)
  const mode: RunMode = s.rehearsal ? 'rehearsal' : 'live'
  // What a live draft takes, at once from the app's own preflight, then from this stop's fresh one (D60: until it was
  // back, "How it runs" named Claude Code's own setting for a moment, before the models file's medium).
  const [liveProblems, setLiveProblems] = useState<string[] | undefined>(() => (preflight ? (preflight.live.ready ? [] : preflight.live.problems) : undefined))
  const [liveEffort, setLiveEffort] = useState<Effort | undefined>(() => preflight?.live.models.effort)
  const [left, setLeft] = useState<RunFiles>()
  const [viewing, setViewing] = useState<FileEntry>()
  const [askLive, setAskLive] = useState(false)
  const [askStop, setAskStop] = useState(false)
  const [startedHere, setStartedHere] = useState(false)
  const [facts, setFacts] = useState<Facts>()
  // A rehearsal's skip covers the draft only while the gate it passed holds (stops.skip_block): read it before starting.
  const [skipGate, setSkipGate] = useState<Sufficiency['gate']>()
  useEffect(() => {
    if (s.decision_state !== 'skipped' || s.stop !== 'draft') return setSkipGate(undefined)
    let live = true
    bridge.invoke('sufficiency.state', { id: s.id }).then((f) => live && setSkipGate(f.gate), () => undefined)
    return () => { live = false }
  }, [bridge, s.id, s.decision_state, s.stop, s.updated_at])

  useEffect(() => {
    let live = true
    bridge.invoke('runs.status', { id: s.id }).then((run) => { if (live) { dispatch({ type: 'status', run }); setRunKnown(true) } }, () => live && setRunKnown(true))
    bridge.invoke('app.facts').then((f) => live && setFacts(f), () => undefined)
    // Not answered: the effort and what it takes say "not known yet" (no effort); the sidecar still refuses, when it is
    // started, a live draft that cannot run.
    if (!s.rehearsal) bridge.invoke('app.preflight').then((p) => { if (live) { setLiveProblems(p.live.ready ? [] : p.live.problems); setLiveEffort(p.live.models.effort) } },
      () => { if (live) { setLiveProblems([]); setLiveEffort(undefined) } })
    const mine = (run: { session_id?: string }) => !run.session_id || run.session_id === s.id
    const offProgress = bridge.on('run.progress', (run) => mine(run) && dispatch({ type: 'progress', run }))
    const offEnded = bridge.on('run.ended', (run) => mine(run) && dispatch({ type: 'ended', run }))
    return () => { live = false; offProgress(); offEnded() }
  }, [bridge, s.id])

  // Whether the decision still covers the session is the sidecar's word: read the session again on arriving here and on
  // coming back to the window, so an answer or a document changed after the decision shows as such at once (D60, E5).
  useEffect(() => {
    void refresh().catch(() => undefined)
    const back = () => { void refresh().catch(() => undefined) }
    window.addEventListener('focus', back)
    return () => window.removeEventListener('focus', back)
  }, [s.id])

  // A finished run moves the session to Files. Keep this stop in view so "Full draft
  // finished" is read before moving on, and read the session again so the route follows.
  useEffect(() => {
    if (state.phase !== 'finished') return
    setView({ name: 'session', id: s.id, stop: 'draft' })
    void refresh()
  }, [state.phase])

  // A stopped or interrupted draft: what it left, and what the checks still found (files.list, partial).
  useEffect(() => {
    if (state.phase !== 'stopped' && state.phase !== 'interrupted') return setLeft(undefined)
    let live = true
    bridge.invoke('files.list', { id: s.id }).then((f) => live && setLeft(f.partial ? f : undefined), () => live && setLeft(undefined))
    return () => { live = false }
  }, [bridge, s.id, state.phase, state.run?.run_id])

  const decision = s.decision
  const unlocked = s.decision_state === 'unlocks'
  // D16: a rehearsal may skip the decision; a decision recorded later always takes precedence (the sidecar says which).
  const skipped = s.decision_state === 'skipped'
  const run = state.run
  const rehearsal = run ? run.mode === 'rehearsal' : mode === 'rehearsal'
  const conditions = unlocked && decision?.outcome === 'approved with conditions' ? decision.conditions : undefined

  const start = async (m: RunMode) => {
    setAskLive(false)
    dispatch({ type: 'starting' })
    try {
      dispatch({ type: 'started', run: await bridge.invoke('runs.start', { id: s.id, mode: m }) })
      setStartedHere(true)
    } catch (e) {
      dispatch({ type: 'failed', message: (e as { message?: string }).message ?? 'The full draft did not start. Try again.' })
    }
  }
  const stop = async () => {
    setAskStop(false)
    try { dispatch({ type: 'ended', run: await bridge.invoke('runs.stop', { id: s.id }) }) }
    catch (e) { dispatch({ type: 'failed', message: (e as { message?: string }).message ?? 'The draft could not be stopped. Try again.' }) }
  }
  // Draft → Files is the sidecar's move, once the latest run completed.
  const openFiles = async () => {
    try {
      if (s.stop === 'draft') await bridge.invoke('sessions.advance', { id: s.id, to: 'files' })
      await refresh()
      goFrom(view, { name: 'session', id: s.id })
    } catch (e) {
      dispatch({ type: 'failed', message: (e as { message?: string }).message ?? 'Your files didn’t open. Try again.' })
    }
  }

  // A draft running or ended always shows first, with its Stop and its files, whatever the decision says now (review of
  // D60: an answer changed while a draft ran hid it behind "Start the full draft"); a line says what it was made from.
  const hasRun = !!run && state.phase !== 'confirm' && state.phase !== 'starting'
  const covers = unlocked || skipped
  if (!covers && !hasRun) {
    if (!runKnown) return <p aria-busy className="text-ink-quiet">Opening the full draft…</p>
    const why = s.decision_state === 'unlocks' || s.decision_state === 'skipped' ? 'none' : s.decision_state
    return <Locked state={why} cause={s.decision_stale_cause} change={s.decision_stale_change} onDecision={() => setView({ name: 'session', id: s.id, stop: 'decision' })} />
  }
  if (skipped && skipGate && !skipGate.ok && !state.run)
    return <Locked state="none" text={`${curly(skipGate.message)} ${SKIP_GONE}`} label="Go to the Decision stop" onDecision={() => setView({ name: 'session', id: s.id, stop: 'decision' })} />
  if (viewing)
    return <Viewer file={viewing} rehearsal={rehearsal} reader={READERS.find((r) => r.role === viewing.role)?.label ?? 'From the draft that stopped'}
      formats={viewing.formats ?? []} onBack={() => setViewing(undefined)} backLabel="Back to the draft"
      onSave={async (format) => {
        try {
          const r = await bridge.invoke('exports.save', { id: s.id, file_id: viewing.id, format })
          return r.saved ? { ok: true, text: `Saved to ${r.folder ?? 'the folder you chose'} as ${r.name}.` } : { ok: false, text: 'Not saved: the save was cancelled. Choose Save again when you’re ready.' }
        } catch (e) { return { ok: false, text: (e as { message?: string }).message ?? 'Not saved. Try again.' } }
      }} />

  const side = (
    <aside className="space-y-8 lg:border-l lg:border-rule lg:pl-10">
      <TimeAndCost state={state} rehearsal={rehearsal} effort={liveEffort} className={run ? 'hidden md:block' : ''} />
      {conditions && (
        <div className="border-l-4 border-anchor pl-4">
          <p className="text-ui font-bold text-anchor">Conditions from the decision</p>
          <p className="mt-1 text-ui">“{conditions}”</p>
        </div>
      )}
      <p className="prose-measure text-ui text-ink">If a check fails, it repairs itself up to twice, or stops rather than guess.</p>
      {state.phase === 'running' && (
        <div className="border-t border-rule pt-6">
          {!askStop ? (
            <Button onClick={() => setAskStop(true)}>Stop the draft</Button>
          ) : (
            <div>
              <p className="text-ui">{stopWords(run)}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button onClick={() => void stop()}>Stop the draft now</Button>
                <Button kind="tertiary" onClick={() => setAskStop(false)}>Keep drafting</Button>
              </div>
            </div>
          )}
        </div>
      )}
      {details && run && (
        <Rows rows={[
          { label: 'Run ID', value: run.run_id },
          { label: 'Attempt', value: String(run.attempt) },
          { label: 'Status', value: run.status },
          { label: 'Tokens', value: <span className="numerals">{run.tokens.toLocaleString('en-GB')} of {run.ceiling.toLocaleString('en-GB')}</span> },
          ...(run.stop_reason ? [{ label: 'Stop reason', value: run.stop_reason.raw }] : [])
        ]} />
      )}
    </aside>
  )

  return (
    <div className="max-w-[76rem]">
      {rehearsal && <Watermark />}
      {run && <PhoneStrip state={state} rehearsal={rehearsal} />}
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
        <section className="min-w-0">
          {state.phase === 'confirm' || state.phase === 'starting' ? (
            <Confirm
              facts={facts} mode={mode} skipped={skipped} askLive={askLive} liveProblems={liveProblems} effort={liveEffort} documents={s.sources.length > 0}
              starting={state.phase === 'starting'} error={state.error}
              onStart={() => (mode === 'live' ? setAskLive(true) : void start('rehearsal'))}
              onLive={() => void start('live')} onBack={() => setAskLive(false)}
            />
          ) : (
            <Progress state={state} rehearsal={rehearsal} startedHere={startedHere} onFiles={() => void openFiles()} onAgain={() => dispatch({ type: 'again' })}
              left={left} onOpen={(f) => { window.scrollTo(0, 0); setViewing(f) }}
              note={covers ? undefined : staleRunWords(s.decision_state, s.decision_stale_cause, s.decision_stale_change, state.phase === 'running')} />
          )}
        </section>
        {side}
      </div>
      <Band kind="after" className="mt-12">{STOPS[4]!.after}</Band>
    </div>
  )
}

const DRAFTING = new Set(['INGEST', 'W0', 'W1', 'W2', 'W3', 'W4'])

/** What stopping now keeps, by what is working (D43): a drafting stage's files so far are cut off; the checks, a
 *  self-repair, the reader test or the summaries each leave something else. */
export function stopWords(run?: RunProgress): string {
  const r = runningRow(run)
  if (!r || DRAFTING.has(r.key)) return 'Stop the draft? The stages still waiting won’t run. What the working stage has written so far is kept, marked as cut off mid-stage.'
  if (r.key === 'GATES')
    return r.note?.startsWith('Found problems')
      ? 'Stop the draft? A self-repair is working: the files it has changed so far are kept, marked as cut off mid-stage; the rest are kept with what the quality checks found.'
      : 'Stop the draft? The quality checks are running: the files are kept as the stages wrote them, not checked.'
  if (r.key === 'READER') return 'Stop the draft? The reader test is running: the files are kept with what the quality checks found; the reader test’s results are not.'
  return 'Stop the draft? The one-page summaries are being made: the files are kept with what the quality checks found; the summaries are not.'
}
