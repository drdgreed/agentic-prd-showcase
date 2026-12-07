// The check for missing information (change sufficiency-threshold): once the information threshold is met, the operator
// runs the Assembler's review — one AI model call that reads what was said against its fixed rubric and only asks
// follow-up questions; it decides nothing and never judges the idea. Each follow-up is answered by the requester (typed
// by the operator; "I don't know" settles it) or dismissed by the operator with a reason, both recorded. The verb is the
// button's, and stays the same through the flow: "Check for missing information". In a rehearsal a stand-in answers,
// free; live, at medium effort, it took about 15 seconds and 4 cents, measured once on the interview door, 3 October (D58).
// The check runs in the background (D55): the sidecar answers other calls meanwhile, and its state says `running` until
// it ends, so leaving the Brief and coming back finds it still running, or its result. This screen polls while it runs.
// B7: the check has a bubble beside its heading, which its run buttons name; going on without it, each follow-up the
// operator can settle, and the folds of earlier follow-ups each have their own.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CircleCheck, CircleDashed, Scale } from 'lucide-react'
import type { BridgeError, Effort, FollowUp, FollowUpNotes, Session, Sufficiency } from '../../../shared/bridge'
import { useApp } from '../../app/context'
import { Band } from '../../components/Band'
import { InstructionWarning } from '../../components/InstructionWarning'
import { JumpToSummary } from '../../components/JumpToSummary'
import { Button } from '../../components/Button'
import { InfoBubble } from '../../components/InfoBubble'
import { checkTakes } from '../results/effort'
import { usd } from '../results/format'
import { followupLines, pointTo, type Nudge } from './pointTo'
import { WaitsLine } from './Threshold'
import { CONTINUE, curly, MAX_ANSWER, qnum, shortName } from './words'

export const VERB = 'Check for missing information'
// The Assembler screens follow-up answers too (interview.screen_t6): the intake record names this one for Legal and the DPO.
export const PEOPLE_NOTE = 'This mentions a decision about people, so Legal and the Data Protection Officer review this first: the intake record names this follow-up for them. If the answer to question 6 should change too, change it in Tell us.'

const plain = (e: unknown, fallback: string) => (e as BridgeError)?.message ?? fallback
const seconds = (s?: number) => (s === undefined ? '' : s < 1 ? ' in under a second' : ` in ${Math.round(s)} second${Math.round(s) === 1 ? '' : 's'}`)

/** How often the screen asks whether a running check has ended. */
export const POLL_MS = 1500

/** What the check takes, before it runs: a rehearsal's stand-in, or the live model at the models file's effort — what it
 *  took when measured (D58), else that it is not measured yet. The model's id is shown under Details only. */
export function expectLine(s: Session, effort?: Effort): string {
  // B2: a rehearsal is called a practice run on the screens; the sidecar's own messages keep their word.
  if (s.rehearsal) return 'In a practice run a stand-in answers the check, so nothing is charged and it takes a second or two.'
  const took = checkTakes(effort)
  return `It is one call to the review model the models file pins. ${took ? `It takes ${took}, ${effort!.check!.basis}.` : 'Its time and cost are not measured yet.'}`
}

/** What it took, once it ran (the sidecar's measured seconds and list-price estimate), and, live, what the session's
 *  checks have cost so far when more than this one made a call. */
export function tookLine(suf: Sufficiency): string {
  const r = suf.review
  const cost = r.mode === 'rehearsal' ? ', as a practice run, so nothing was charged' : typeof r.cost_usd === 'number' ? `, about ${usd(r.cost_usd)} at list price (an estimate)` : ''
  const all = suf.checks_cost_usd
  const total = r.mode === 'live' && typeof all === 'number' && all - (r.cost_usd ?? 0) >= 0.005
    ? ` The checks on this session have cost about ${usd(all)} in all.` : ''
  return `Checked for missing information${seconds(r.seconds)}${cost}.${total}`
}

/** Why the check is not run again on the same material (the sidecar refuses it as review_cap). */
export function capLine(r: Sufficiency['review']): string {
  return `The check has run ${r.cap} times on the answers and documents as they are now, so it is not run again on them. Change an answer or a document to check again${r.can_dismiss ? ', or go on without it below by recording why' : ''}.`
}

/** While it runs: it goes on if the operator leaves. */
export function runningLine(s: Session): string {
  return `Checking for missing information${s.rehearsal ? '; in a practice run it takes a second or two' : ''}. It runs in the background, so you may leave this screen: the result is here when you come back.`
}

interface Props {
  session: Session
  suf: Sufficiency
  onChange: (s: Sufficiency) => void
  /** Whether this section's run button is the screen's one primary action. */
  primary: boolean
  /** Before the decision only; looked at again later, it is read-only. */
  editable: boolean
  /** The review model a live check calls (app.preflight live.models.review). */
  model?: string
  /** "Record the decision" pressed while the check, or one of its follow-ups, holds it (D57). */
  nudge?: Nudge
}

export function CheckForMissing({ session, suf, onChange, primary, editable, model, nudge }: Props) {
  const { bridge, details, liveEffort } = useApp()
  const section = useRef<HTMLElement>(null)
  // Sent here because the check holds the decision: into view, focus on the run button (or the heading), one line.
  const toCheck = nudge?.to.kind === 'check' ? nudge : undefined
  const pressed = toCheck?.at
  useEffect(() => {
    if (!pressed) return
    pointTo(section.current, document.getElementById('check-run') ?? document.getElementById('missing-title'))
  }, [pressed])
  const [starting, setStarting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string>()
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string>()
  const r = suf.review
  const doc = suf.threshold.document.door
  const id = session.id
  const running = r.state === 'running'
  const capped = r.on_material >= r.cap
  const noCall = r.error_kind === 'not_ready'
  // While it runs, ask the sidecar now and then whether it has ended; the state it gives then replaces this one.
  const changed = useRef(onChange)
  changed.current = onChange
  useEffect(() => {
    if (!running) return
    let live = true
    const timer = setInterval(() => {
      bridge.invoke('sufficiency.state', { id }).then((s) => { if (live && s.review.state !== 'running') changed.current(s) }, () => undefined)
    }, POLL_MS)
    return () => { live = false; clearInterval(timer) }
  }, [bridge, id, running])

  async function run() {
    setStarting(true)
    setProblem(undefined)
    try { onChange(await bridge.invoke('sufficiency.review', { id })) } catch (e) {
      setProblem(plain(e, 'The check didn’t start. Try again.'))
      // Refused (running already, or run as often as it may be): the sidecar's state says why.
      bridge.invoke('sufficiency.state', { id }).then((s) => changed.current(s), () => undefined)
    } finally { setStarting(false) }
  }

  async function goOn() {
    if (!reason.trim()) { setReasonError('Type why you are going on without the check, on one line.'); return }
    setBusy(true)
    setReasonError(undefined)
    try { onChange(await bridge.invoke('sufficiency.dismissReview', { id, reason: reason.trim() })) } catch (e) { setReasonError(plain(e, 'The reason wasn’t recorded. Try again.')) } finally { setBusy(false) }
  }

  const runButton = (label: string) => editable && suf.threshold.met && (capped
    ? <p className="prose-measure mt-6 border-l-4 border-anchor pl-4">{capLine(r)}</p>
    : <Button id="check-run" data-bubble-control="brief.check" kind={primary ? 'primary' : 'secondary'} className="mt-6 w-full sm:w-auto" onClick={() => void run()} disabled={starting || busy}>
        {starting ? 'Checking for missing information…' : label}
      </Button>)
  const current = suf.followups.filter((f) => f.current)
  const earlier = suf.followups.filter((f) => !f.current)
  // Settled in other checks and not asked again: kept, and in the record; those of the out-of-date check shown above are
  // listed with it.
  const shownHere = (k: FollowUp) => earlier.some((f) => k.id === `R${r.review}.${f.id}`)
  const kept = (suf.kept ?? []).filter((k) => !shownHere(k))

  return (
    <section ref={section} aria-labelledby="missing-title" aria-busy={running || starting || busy || undefined} data-bubble="brief.check">
      <div className="flex items-center gap-1">
        <h2 id="missing-title" tabIndex={-1} className="text-h2 font-bold text-anchor">{VERB}</h2>
        <InfoBubble id="brief.check" className="-my-2.5" />
      </div>
      <p className="prose-measure mt-3">
        An AI model reads {doc ? 'the answers and the document' : 'the ten answers'} against the Assembler’s fixed list of what each question should cover,
        and asks follow-up questions where something is missing or vague. It decides nothing and does not judge the idea.
        The requester answers each follow-up, or you dismiss it with a reason.
      </p>
      {r.state !== 'current' && r.state !== 'dismissed' && <p className="prose-measure mt-2 text-caption text-ink-quiet">{expectLine(session, liveEffort)}</p>}
      {details && !session.rehearsal && model && r.state !== 'current' && <p className="mt-1 text-caption text-ink-quiet">Review model {model}.</p>}

      <div aria-live="polite">{toCheck?.to.kind === 'check' && <WaitsLine id="check-first" lines={[toCheck.to.line]} />}</div>
      {/* While it runs there is nothing to press here: the screen's one action is the decision, held until it ends. */}
      {running && <p role="status" className="prose-measure mt-6 border-l-4 border-anchor pl-4 font-bold text-anchor">{runningLine(session)}</p>}

      {r.state === 'none' && (suf.threshold.met
        ? runButton(VERB)
        : <p className="prose-measure mt-4 text-ink-quiet">It can run once the information threshold is met.</p>)}

      {r.state === 'stale' && (
        <>
          <p className="prose-measure mt-6 border-l-4 border-anchor pl-4"><b className="text-anchor">Out of date. </b>{suf.gate.code === 'review_stale' ? suf.gate.message : 'An answer or a document changed after the last check, so it is out of date.'}</p>
          {runButton(`${VERB} again`)}
        </>
      )}

      {r.state === 'failed' && (
        <>
          <Band kind="error" className="mt-6"><p>{noCall ? r.error : `The check for missing information did not finish. ${r.error ?? ''}`}</p></Band>
          {runButton(noCall ? `${VERB} again` : 'Try the check again')}
          {editable && r.can_dismiss && (
            <div data-bubble="brief.goOn" className="mt-8 max-w-[48rem] border-t border-rule pt-4">
              <div className="flex items-center gap-1">
                <h3 className="text-h3 text-ink-quiet">Go on without the check</h3>
                <InfoBubble id="brief.goOn" className="-my-2.5" />
              </div>
              <p className="prose-measure mt-1 text-caption text-ink-quiet">It has failed twice. You may go on to the decision only by recording why; the reason is kept with the session and named in its record.</p>
              <label htmlFor="review-reason" className="mt-4 block font-bold text-ink">Why you are going on without it</label>
              <input id="review-reason" data-bubble-control="brief.goOn" type="text" value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={!!reasonError}
                aria-describedby={reasonError ? 'review-reason-error' : undefined}
                className={`mt-2 block min-h-11 w-full rounded-control border bg-white px-3 py-2 ${reasonError ? 'border-2 border-alert' : 'border-rule-strong'}`} />
              {reasonError && <p id="review-reason-error" className="mt-2 font-bold text-alert">{reasonError}</p>}
              <Button data-bubble-control="brief.goOn" kind="secondary" className="mt-4" disabled={busy} onClick={() => void goOn()}>Go on without the check</Button>
            </div>
          )}
        </>
      )}

      {r.state === 'dismissed' && (
        <>
          <p className="prose-measure mt-6 border-l-4 border-anchor pl-4">
            <b className="text-anchor">Gone on without it. </b>The check did not finish twice, so you went on with this reason: “{r.reason}”
          </p>
          {editable && suf.threshold.met && !capped && <Button data-bubble-control="brief.check" kind="tertiary" className="mt-3 -ml-1" disabled={starting || busy} onClick={() => void run()}>Try the check again</Button>}
        </>
      )}

      {r.state === 'current' && (
        <p role="status" className="prose-measure mt-6 font-bold text-anchor">
          {tookLine(suf)} {current.length ? `${current.length} follow-up question${current.length === 1 ? '' : 's'}.` : 'No follow-up questions.'}
        </p>
      )}
      {r.state === 'current' && r.flagged && (
        <p className="prose-measure mt-3 border-l-4 border-attention pl-3">{r.flagged}</p>
      )}
      {r.state === 'current' && details && (
        <p className="mt-1 text-caption text-ink-quiet">Model {r.model_id ?? 'not named'}, rubric version {r.rubric_version ?? '?'}, check {r.review}.</p>
      )}
      {problem && <Band kind="error" className="mt-4">{problem}</Band>}

      {current.length > 0 && (
        <ol aria-label="Follow-up questions" className="mt-6 max-w-[56rem] border-t-4 border-anchor">
          {current.map((f) => <FollowUpItem key={f.id} session={session} f={f} editable={editable} onChange={onChange}
            nudged={nudge?.to.kind === 'followup' && nudge.to.id === f.id ? nudge.at : undefined} />)}
        </ol>
      )}
      {r.state !== 'current' && earlier.length > 0 && (
        <Fold count={earlier.length} title="The earlier check’s follow-up questions">
          <p className="prose-measure mt-1 text-caption text-ink-quiet">Those answered or dismissed are kept and go into the intake record; the next check does not ask them again.</p>
          <ol className="border-t border-rule">{earlier.map((f) => <FollowUpItem key={f.id} session={session} f={f} editable={false} onChange={onChange} />)}</ol>
        </Fold>
      )}
      {kept.length > 0 && (
        <Fold count={kept.length} title="Kept from earlier checks">
          <p className="prose-measure mt-1 text-caption text-ink-quiet">Answered or dismissed in an earlier check and not asked again, so they are kept: they go into the intake record too.</p>
          <ol className="border-t border-rule">{kept.map((f) => <FollowUpItem key={f.id} session={session} f={f} editable={false} onChange={onChange} />)}</ol>
        </Fold>
      )}
      <JumpToSummary id="review-end" />
    </section>
  )
}

/** A fold of follow-up questions from earlier checks, read-only, with its bubble beside it, outside the summary so the
 *  summary keeps its own name, and before it in the tab order (B7; review U-10). */
function Fold({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <div data-bubble="brief.earlier" className="mt-8 flex max-w-[56rem] items-start gap-1 border-t border-rule pt-2">
      <InfoBubble id="brief.earlier" className="order-last" />
      <details className="group min-w-0 grow">
        <summary data-bubble-control="brief.earlier" className="min-h-11 cursor-pointer py-2 text-ui font-bold text-anchor">{title} ({count})</summary>
        {children}
      </details>
    </div>
  )
}

/** One follow-up. `nudged`: "Record the decision" was pressed while this was the first still open (D57): it comes into
 *  view, its box takes the focus, and it says to answer or dismiss it, and whether words typed here are not saved yet. */
function FollowUpItem({ session, f, editable, onChange, nudged }: { session: Session; f: FollowUp; editable: boolean; onChange: (s: Sufficiency) => void; nudged?: number }) {
  const { bridge } = useApp()
  const [editing, setEditing] = useState(f.status === 'open')
  const [mode, setMode] = useState<'answer' | 'dismiss'>(f.status === 'dismissed' ? 'dismiss' : 'answer')
  const [text, setText] = useState(f.answer ?? '')
  const [reason, setReason] = useState(f.reason ?? '')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string>()
  const [notes, setNotes] = useState<FollowUpNotes>()
  const box = `fu-${f.id.replace('.', '-')}`
  const item = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (!nudged) return
    pointTo(item.current, document.getElementById(mode === 'answer' ? box : `${box}-reason`))
  }, [nudged])  // once per press, in the mode it is in then

  async function answer(dontKnow = false) {
    const t = dontKnow ? null : text.trim() || null
    if (t && t.length > MAX_ANSWER) { setProblem(`This answer is ${t.length.toLocaleString('en-GB')} characters, and the limit is ${MAX_ANSWER.toLocaleString('en-GB')}.`); return }
    setBusy(true)
    setProblem(undefined)
    try {
      const s = await bridge.invoke('sufficiency.answerFollowup', { id: session.id, followup_id: f.id, text: t })
      setNotes(s.notes)
      setEditing(false)
      onChange(s)
    } catch (e) { setProblem(plain(e, 'The answer wasn’t saved. Try again.')) } finally { setBusy(false) }
  }

  async function dismiss() {
    if (!reason.trim()) { setProblem('Type why you are dismissing it, on one line.'); return }
    setBusy(true)
    setProblem(undefined)
    try {
      onChange(await bridge.invoke('sufficiency.dismissFollowup', { id: session.id, followup_id: f.id, reason: reason.trim() }))
      setNotes(undefined)
      setEditing(false)
    } catch (e) { setProblem(plain(e, 'The reason wasn’t recorded. Try again.')) } finally { setBusy(false) }
  }

  const settled = f.status !== 'open' && !editing
  // Still to settle after a press of the held button: what to do, and words typed here but not yet saved.
  // Words in the box that differ from what is recorded: an answer not saved, or a reason not recorded.
  const typed = mode === 'answer' ? !!text.trim() && text.trim() !== (f.answer ?? '').trim() : !!reason.trim() && reason.trim() !== (f.reason ?? '').trim()
  const waits = nudged && editable && !settled ? followupLines(mode, typed) : undefined
  const waitsId = waits ? `${box}-first` : undefined
  return (
    <li ref={item} className="border-b border-rule py-5" aria-labelledby={`${box}-q`} data-bubble={editable ? 'brief.followup' : undefined}>
      <p className="text-caption text-ink-quiet">Follow-up {f.kept ? `${f.id.split('.')[1] ?? f.id} of check ${f.id.slice(1).split('.')[0]}` : f.id}, on question {qnum(f.qid)}: {shortName(f.qid)}</p>
      {/* The bubble follows the question's last word, outside the words that name the item (B7). */}
      <div className="mt-1 max-w-[52ch] text-h3 text-ink">
        <span id={`${box}-q`}>{curly(f.question)}</span>
        {editable && <InfoBubble id="brief.followup" className="ml-1 -my-2 align-middle" />}
      </div>
      <p className="prose-measure mt-1 text-caption text-ink-quiet">Why it is asked: {curly(f.why)}</p>

      {settled && f.status === 'answered' && (
        <p className="prose-measure mt-3 flex gap-2"><CircleCheck aria-hidden size={20} className="mt-0.5 shrink-0 text-anchor" />
          <span><b className="text-anchor">Answered by the requester: </b>“{shownAnswer(f.answer)}”</span></p>
      )}
      {settled && f.status === 'dismissed' && (
        <p className="prose-measure mt-3 flex gap-2"><CircleDashed aria-hidden size={20} className="mt-0.5 shrink-0 text-ink-quiet" />
          <span><b className="text-anchor">Dismissed by you: </b>“{f.reason}”</span></p>
      )}
      {settled && editable && <Button data-bubble-control="brief.followup" kind="tertiary" className="mt-2 -ml-1" onClick={() => setEditing(true)}>Change this</Button>}
      <div aria-live="polite">{waits && <WaitsLine id={`${box}-first`} lines={waits} />}</div>

      {editable && !settled && mode === 'answer' && (
        <div className="mt-4">
          <label htmlFor={box} className="block font-bold text-ink">The requester’s answer</label>
          <textarea id={box} data-bubble-control="brief.followup" rows={3} value={text} onChange={(e) => setText(e.target.value)} readOnly={busy} aria-describedby={waitsId}
            className="mt-2 block w-full max-w-[66ch] rounded-control border border-rule-strong bg-white px-3 py-2" />
          <p className="mt-1 text-caption text-ink-quiet">“I don’t know” is a fine answer, and settles it.</p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Button data-bubble-control="brief.followup" kind="secondary" disabled={busy} onClick={() => void answer()}>Save the answer</Button>
            <Button data-bubble-control="brief.followup" kind="secondary" disabled={busy} onClick={() => void answer(true)}>I don’t know</Button>
            <Button data-bubble-control="brief.followup" kind="tertiary" disabled={busy} onClick={() => { setMode('dismiss'); setProblem(undefined) }}>Dismiss it instead</Button>
          </div>
        </div>
      )}
      {editable && !settled && mode === 'dismiss' && (
        <div className="mt-4">
          <label htmlFor={`${box}-reason`} className="block font-bold text-ink">Why you are dismissing it</label>
          <p className="prose-measure text-caption text-ink-quiet">One line. It is recorded as your reason, never as the requester’s words.</p>
          <input id={`${box}-reason`} data-bubble-control="brief.followup" type="text" value={reason} onChange={(e) => setReason(e.target.value)} readOnly={busy} aria-describedby={waitsId}
            className="mt-2 block min-h-11 w-full max-w-[66ch] rounded-control border border-rule-strong bg-white px-3 py-2" />
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Button data-bubble-control="brief.followup" kind="secondary" disabled={busy} onClick={() => void dismiss()}>Dismiss with this reason</Button>
            <Button data-bubble-control="brief.followup" kind="tertiary" disabled={busy} onClick={() => { setMode('answer'); setProblem(undefined) }}>Answer it instead</Button>
          </div>
        </div>
      )}
      <div aria-live="polite">
        {notes && (notes.refusal || notes.instruction || notes.people) && (
          <div className="mt-4 space-y-3">
            {notes.refusal && <><Band kind="refusal">{curly(notes.refusal)}</Band><p className="font-bold text-anchor">{CONTINUE}</p></>}
            {notes.instruction && <InstructionWarning />}
            {notes.people && <p className="prose-measure flex gap-2 border-l-4 border-attention pl-3"><Scale aria-hidden size={20} className="mt-0.5 shrink-0 text-ink" />{PEOPLE_NOTE}</p>}
          </div>
        )}
      </div>
      {problem && <Band kind="error" className="mt-3">{problem}</Band>}
    </li>
  )
}

/** A settled follow-up's answer as typed, never retouched (12" stays 12"); only the words the I don't know button
 *  records, the Assembler's straight "I don't know", read in the screens' curly quotes (review of D60). */
export function shownAnswer(answer: string | undefined): string {
  return answer === "I don't know" ? 'I don’t know' : answer ?? ''
}
