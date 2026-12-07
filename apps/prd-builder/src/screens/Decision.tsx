// Stop 4: record the decision (D16). A named person decides; the operator types
// it on their instruction; the exact record is shown first; the Registrar writes
// it and returns a sealed receipt. The three outcomes look the same and none is
// chosen for you. Rehearsals may skip this stop, watermarked on the Draft screen.
// The session moves on only through sessions.advance: to Draft when the decision
// unlocks it (or a rehearsal skips it), back to Tell us when it is returned. The form is shown whenever the
// sidecar's decision_state says a decision is still to be made (none, returned, conflict, stale); a stale or
// conflicting decision on a session already at Draft moves it back here first (draft → decision).
// Before the form, the gate before a decision (change sufficiency-threshold, D50): the information threshold met, the
// check for missing information run on the session as it is now (or gone past with a reason after it failed twice),
// and its follow-ups settled. Until then the stop says what is missing, in the sidecar's words, and leads to the Brief.
// B7: a bubble beside every control; each group of the form is named by its own words (aria-labelledby), not a legend,
// so its bubble sits beside them. B2: a rehearsal is called a practice run on this screen.
import { useEffect, useState, type ReactNode } from 'react'
import { History } from 'lucide-react'
import type { BridgeError, GateInstruction, Preview, Receipt as ReceiptData, Session, Stop, Sufficiency } from '../../shared/bridge'
import { useApp } from '../app/context'
import { forgetDecision, keepDecision, keptDecision } from '../app/kept'
import { stopIndex } from '../app/stops'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { InfoBubble, WithBubble } from '../components/InfoBubble'
import { checkForm, instructionRows, NAMES_NOT_CHECKED, OUTCOMES, refusalText, staleWords, unlocksDraft, type DecisionForm, type FormErrors } from './results/decision'
import { approverStatus } from '../../shared/approvers'
import { ApproverChoice } from './results/ApproverChoice'
import { ApproverMark } from './results/ApproverMark'
import { BoardApprovalSection, boardBlocked } from './results/BoardApprovalSection'
import { listed, when } from './results/format'
import { Receipt } from './results/Receipt'
import { Choice, Field, FieldError, PageHead, Rows } from './results/ui'
import { curly } from './intake/words'

const FIELD_ORDER: (keyof DecisionForm)[] = ['name', 'role', 'instructor', 'outcome', 'note']
export const NO_OTHER_NAMES = 'Don’t name other people in the conditions or reason: the Registrar keeps its records permanently.'

/** Whether a decision is still to be made here: at Decision, or at Draft with a stale or conflicting one. A rehearsal
 *  that skipped the decision and came back to this stop decides (or skips) again. */
export function decidesHere(s: Session): boolean {
  const open = ['none', 'returned', 'conflict', 'stale'].includes(s.decision_state) || (s.decision_state === 'skipped' && s.stop === 'decision')
  return open && (s.stop === 'decision' || (s.stop === 'draft' && (s.decision_state === 'stale' || s.decision_state === 'conflict')))
}

/** A rehearsal's skip stood in for the decision only while the gate it passed holds (stops.skip_block). */
export const SKIP_GONE = 'The decision was skipped before this changed, so the skip no longer covers it: go back to the Decision stop, check again on the Brief, then skip the decision again.'

/** Why a decision is asked for again, in plain words, before the form. */
function Again({ s }: { s: Session }) {
  const words: Partial<Record<Session['decision_state'], ReactNode>> = {
    stale: staleWords(s.decision_stale_cause, 'decision', s.decision_stale_change),
    conflict: <>The Registrar recorded the last decision as a conflict: another Board member recorded a different outcome for this gate. Once the Board has settled it, record the decision it agreed.{s.decision?.notify?.length ? ` The Registrar lists who should be told: ${listed(s.decision.notify)}.` : ''}</>,
    returned: 'The last decision was returned, and the brief has been revised since. This records a new decision on it.'
  }
  const text = s.stop === 'decision' || s.decision_state !== 'returned' ? words[s.decision_state] : undefined
  if (!text) return null
  // What the earlier decision said, so the person deciding again sees what no longer covers the brief.
  const last = s.decision
  const said = last?.conditions ?? last?.reason
  const was = last && `${OUTCOMES.find((o) => o.value === last.outcome)?.label ?? last.outcome}${said ? ` (“${said}”)` : ''}${last.decided_by ? `, by ${last.decided_by}` : ''}, recorded ${when(last.written_at)}`
  return (
    <div className="mt-6 border-l-4 border-anchor pl-4">
      <p className="prose-measure text-ui"><b className="text-anchor">Decide again. </b>{text}</p>
      {was && <p className="prose-measure mt-2 text-ui">The earlier decision: {was}.</p>}
    </div>
  )
}

export function Decision() {
  const { bridge, session, view, setView, goFrom, refresh, details, stops, settings } = useApp()
  const s = session!
  // A decision half made, or previewed and not recorded, is kept for the session while PRD Builder is open, so leaving
  // the stop and coming back loses nothing (D47). Kept strictly under the session this screen was opened for.
  const [sid] = useState(() => (view.name === 'session' ? view.id : s.id))
  const [kept] = useState(() => (decidesHere(s) && s.id === sid ? keptDecision(sid) : undefined))
  // B46: who decided and the Board member come filled in, from Start and Set up; the outcome never does. A form is kept
  // (D47) only once it says more than what was filled in, so an untouched one comes back as the one line again.
  const prefill = { name: s.decider ?? '', role: s.decider_role ?? '', instructor: settings.board_member ?? '' }
  const namesChanged = (f: DecisionForm) => f.name !== prefill.name || f.role !== prefill.role || f.instructor !== prefill.instructor
  const [form, setForm] = useState<DecisionForm>(kept?.form ?? { ...prefill, note: '' })
  // B46: when all three are known they show as one line, with Change; the fields open when one is missing or asked for,
  // and on a kept form whose names were changed, which comes back as it was left (D47).
  const [namesOpen, setNamesOpen] = useState(() => (!!kept?.form && namesChanged(kept.form)) || !(form.name.trim() && form.role.trim() && form.instructor.trim()))
  const [errors, setErrors] = useState<FormErrors>({})
  const [preview, setPreview] = useState<GateInstruction | undefined>(kept?.preview)
  const [intake, setRecord] = useState<Preview | undefined>(kept?.intake)
  useEffect(() => {
    if (!decidesHere(s) || s.id !== sid) return
    const typed = namesChanged(form) || form.note || form.outcome
    if (typed || preview) keepDecision(sid, { form, ...(preview ? { preview } : {}), ...(intake ? { intake } : {}) })
    else forgetDecision(sid)
  }, [s.id, sid, form, preview, intake])
  // A kept preview is of the answers as they were: if they have changed since, it is set aside (the form stays) and the
  // record is previewed again, as the sidecar would refuse to write it (packet_changed, request_changed).
  const [previewGone, setPreviewGone] = useState(false)
  useEffect(() => {
    const was = kept?.preview?.payload
    if (!was) return
    let live = true
    bridge.invoke('sessions.preview', { id: sid }).then((pv) => {
      const same = was.packet_sha256 ? pv.packet_sha256 === was.packet_sha256 : pv.request_sha256 === was.request_sha256
      if (live && !same) { setPreview(undefined); setRecord(undefined); setPreviewGone(true) }
    }, () => undefined)
    return () => { live = false }
  }, [])
  // Still to decide (none, returned, conflict, stale): the form, not the last receipt.
  const [receipt, setReceipt] = useState<ReceiptData | undefined>(decidesHere(s) ? undefined : s.decision)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<{ text: string; openRecord: boolean }>()
  // The gate before a decision, read when a decision is to be made here.
  const [suf, setSuf] = useState<Sufficiency>()
  const skipped = s.decision_state === 'skipped' && !decidesHere(s)
  useEffect(() => {
    if (decidesHere(s) || skipped) bridge.invoke('sufficiency.state', { id: s.id }).then(setSuf, () => undefined)
  }, [bridge, s.id, s.updated_at])
  const set = (patch: Partial<DecisionForm>) => setForm((f) => ({ ...f, ...patch }))
  // B81: whether who is named is on the approver list in Set up. Marked only once all three are typed; with no list, always.
  const list = settings.approvers ?? []
  const mark = list.length === 0 ? approverStatus(list, '', '') : form.name.trim() && form.role.trim() && form.instructor.trim() ? approverStatus(list, `${form.name.trim()}, ${form.role.trim()}`, form.instructor.trim()) : undefined
  const openSetUp = () => setView({ name: 'settings', from: s.id })
  const openRecord = () => setView({ name: 'session', id: s.id, record: true })
  // Looked at again from Files: the way back says where it goes, as the Brief's does (D47).
  const past = stopIndex(s.stop) > stopIndex('draft')

  const previewIt = async () => {
    const e = checkForm(form)
    setErrors(e)
    const first = FIELD_ORDER.find((k) => e[k])
    if (first && !namesOpen && (first === 'name' || first === 'role' || first === 'instructor')) {
      setNamesOpen(true)
      return void setTimeout(() => document.getElementById(`decision-${first}`)?.focus())
    }
    if (first) return document.getElementById(`decision-${first}`)?.focus()
    setBusy(true)
    setFailure(undefined)
    try {
      // A stale or conflicting decision on a session at Draft is decided again at the Decision stop (A3).
      if (s.stop === 'draft') { await bridge.invoke('sessions.advance', { id: s.id, to: 'decision' }); await refresh() }
      setRecord(await bridge.invoke('sessions.preview', { id: s.id }))
      setPreview(await bridge.invoke('decision.preview', {
        id: s.id, outcome: form.outcome!, approver: `${form.name.trim()}, ${form.role.trim()}`,
        instructor_id: form.instructor.trim(),
        ...(form.outcome === 'approved with conditions' ? { conditions: form.note.trim() } : form.outcome === 'returned' ? { reason: form.note.trim() } : {})
      }))
      window.scrollTo(0, 0)
    } catch (err) {
      setFailure({ text: (err as BridgeError).message ?? 'The record could not be previewed. Try again.', openRecord: false })
    } finally { setBusy(false) }
  }

  const record = async () => {
    if (!preview) return
    setBusy(true)
    setFailure(undefined)
    try {
      const r = await bridge.invoke('decision.record', { id: s.id, instruction: preview,
        ...(s.rehearsal ? {} : { board: { ref: form.boardRef ?? '', date: form.boardDate ?? '' } }) })
      forgetDecision(s.id)
      goFrom(view, { name: 'session', id: s.id, stop: 'decision' }) // stay here to show the receipt
      await moveOn(r) // the route moves on before the receipt shows
      setReceipt(r)
      window.scrollTo(0, 0)
    } catch (err) {
      setFailure(refusalText(err as BridgeError, s.product))
    } finally { setBusy(false) }
  }

  /** After a recorded decision: to Draft if it unlocks it, back to Tell us if returned; a conflict stays here. */
  const moveOn = async (r: ReceiptData) => {
    const to: Stop | undefined = r.outcome === 'returned' ? 'tell' : unlocksDraft(r.outcome) && r.status !== 'CONFLICT' ? 'draft' : undefined
    try {
      if (to && s.stop === 'decision') await bridge.invoke('sessions.advance', { id: s.id, to })
    } catch (err) {
      setFailure({ text: (err as BridgeError).message ?? 'The decision is recorded, but the session didn’t move on. Try again.', openRecord: false })
    }
    await refresh()
  }

  const skip = async () => {
    setBusy(true)
    setFailure(undefined)
    try {
      await bridge.invoke('sessions.advance', { id: s.id, to: 'draft', skip: true })
      await refresh()
      goFrom(view, { name: 'session', id: s.id })
    } catch (err) {
      setFailure({ text: (err as BridgeError).message ?? 'The session didn’t move on to the draft. Try again.', openRecord: false })
      setBusy(false)
    }
  }

  /** Where the gate's fix is done. A stale decision on a session at Draft comes back to the Decision stop first, so the
   *  check can run again before the new decision (it runs before the decision only). */
  const toFix = async () => {
    setBusy(true)
    setFailure(undefined)
    try {
      if (s.stop === 'draft') { await bridge.invoke('sessions.advance', { id: s.id, to: 'decision' }); await refresh() }
      setView({ name: 'session', id: s.id, stop: suf?.gate.code === 'threshold_not_met' ? 'tell' : 'brief' })
    } catch (err) {
      setFailure({ text: (err as BridgeError).message ?? 'The session didn’t go back to the Decision stop. Try again.', openRecord: false })
      setBusy(false)
    }
  }

  // The way to the session record sits just after the band, outside its alert, so its bubble's panel is never read as
  // part of the alert (review W-09).
  const refused = failure && (
    <>
      <Band kind="error" className="mt-6">
        <p>{failure.text}</p>
      </Band>
      {failure.openRecord && (
        <WithBubble id="session.record" className="mt-2 -ml-1">
          <Button kind="tertiary" onClick={openRecord}><History aria-hidden size={18} />Open the session record</Button>
        </WithBubble>
      )}
    </>
  )

  if (receipt)
    return <Recorded receipt={receipt} problem={refused} past={past} practice={s.rehearsal} onNext={() => { const from = view; void moveOn(receipt).then(() => goFrom(from, { name: 'session', id: s.id })) }}
      onAgain={receipt.status === 'CONFLICT' && s.stop === 'decision' ? () => { setReceipt(undefined); setPreview(undefined) } : undefined} />
  // A skip whose gate no longer holds (an answer or a document changed since): back to the Brief, then skip again.
  if (skipped && suf && !suf.gate.ok && s.stop === 'draft')
    return (
      <div className="max-w-[76rem]">
        <PageHead title="Record the decision" />
        <h2 className="mt-8 text-h2 font-bold text-anchor">Before the decision</h2>
        <p className="prose-measure mt-3">{curly(suf.gate.message)} {SKIP_GONE}</p>
        <div className="mt-8"><WithBubble id="decision.fix"><Button kind="primary" disabled={busy} onClick={() => void toFix()}>
          {suf.gate.code === 'threshold_not_met' ? 'Go to Tell us' : 'Go to the Brief'}
        </Button></WithBubble></div>
        {refused}
      </div>
    )
  if (skipped)
    return (
      <div className="max-w-[76rem]">
        <PageHead title="Record the decision" />
        <p className="prose-measure mt-4">This practice run skipped the decision, so none is recorded. Its draft is watermarked and can only be a practice run.</p>
        <div className="mt-8"><WithBubble id={past ? 'decision.return' : 'decision.toDraft'}><Button kind="primary" onClick={() => setView({ name: 'session', id: s.id })}>{past ? 'Return to Files' : 'Go to the full draft'}</Button></WithBubble></div>
      </div>
    )

  // Not yet: the gate says what is missing, and the Brief is where it is done (the sidecar refuses the record until then).
  if (decidesHere(s) && suf && !suf.gate.ok)
    return (
      <div className="max-w-[76rem]">
        <PageHead title="Record the decision" />
        <h2 className="mt-8 text-h2 font-bold text-anchor">Before the decision</h2>
        <p className="prose-measure mt-3">{curly(suf.gate.message)}</p>
        <p className="prose-measure mt-2 text-caption text-ink-quiet">A decision is recorded only once the information threshold is met, the check for missing information has run on the answers and documents as they are now, and each of its follow-up questions is answered or dismissed with a reason.</p>
        <div className="mt-8"><WithBubble id="decision.fix"><Button kind="primary" disabled={busy} onClick={() => void toFix()}>
          {suf.gate.code === 'threshold_not_met' ? 'Go to Tell us' : 'Go to the Brief'}
        </Button></WithBubble></div>
        {refused}
        <Band kind="after" className="mt-12">{stops[3]!.after}</Band>
      </div>
    )

  if (preview)
    return (
      <div className="max-w-[76rem]">
        <PageHead title="Record the decision" />
        <h2 className="mt-8 text-h2 font-bold text-anchor">The record the Registrar will write</h2>
        <p className="prose-measure mt-3">
          Decided by {form.name.trim()}, {form.role.trim()}, on the instruction of {form.instructor.trim()}. Read the record to them.
          Once written it is sealed: a record is never changed, and never written twice.
        </p>
        <Band kind="unchecked" className="mt-4 max-w-[56rem]">{NAMES_NOT_CHECKED}</Band>
        <ApproverMark on={mark?.on_list} since={mark?.list_set_up} at="form" className="mt-3 max-w-[56rem]" />
        {/* B47 (David, 2026-10-27): only what a business user checks — the outcome (with its conditions or reason), who
            decided, the date, who instructed it and their role, the product — and whether the information was sufficient.
            The intake record is not repeated here. Everything the Registrar writes, its gate, ids and fingerprint
            included, is under Details, so the exact record is still shown before it is written (D16). */}
        <Rows rows={decisionRows(preview, s.product)} className="mt-6 max-w-[56rem]" />
        {details && (
          <section aria-labelledby="decision-full" className="mt-8 max-w-[56rem]">
            <h3 id="decision-full" className="text-h3 text-ink-quiet">Everything the Registrar writes</h3>
            <Rows rows={instructionRows(preview)} className="mt-3" />
            <pre className="mt-6 overflow-x-auto border-l-4 border-rule-strong bg-surface-quiet p-4 font-mono text-caption text-ink">{JSON.stringify(preview, null, 2)}</pre>
          </section>
        )}
        {/* What recording does, said before the button that does it: the approver and the operator both read it. */}
        <p className="prose-measure mt-6 border-l-4 border-anchor pl-4 text-ui"><b className="text-anchor">What happens next. </b>{NEXT[String((preview.payload as Record<string, unknown>)['outcome'])] ?? ''}</p>
        <BoardApprovalSection s={s} instruction={preview} value={{ ref: form.boardRef ?? '', date: form.boardDate ?? '' }} onChange={(v) => set({ boardRef: v.ref, boardDate: v.date })} />
        {refused}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <WithBubble id="decision.record">
            <Button kind="primary" disabled={busy || !!boardBlocked(s, form.boardRef ?? '')} onClick={() => void record()}>{busy ? 'Recording decision…' : 'Record decision'}</Button>
          </WithBubble>
          <WithBubble id="decision.change">
            <Button disabled={busy} onClick={() => { setPreview(undefined); setFailure(undefined) }}>Change the decision</Button>
          </WithBubble>
        </div>
      </div>
    )

  const needsNote = form.outcome === 'approved with conditions' || form.outcome === 'returned'
  // While no decision is recorded (a rehearsal that skipped before skips again).
  const canSkip = s.rehearsal && s.stop === 'decision' && (s.decision_state === 'none' || s.decision_state === 'skipped')
  return (
    <div className="max-w-[76rem]">
      <PageHead title="Record the decision">
        {/* B45 (David, 2026-10-27): plain words for business users. The named person decides; the Board member
            authorizes recording it; PRD Builder decides nothing and shows the exact record before it is written (D16). */}
        <p className="prose-measure mt-4">
          Let’s record the decision: who made it, their role, and the AI Governance Board member who authorized it.
          {s.door === 'document' || s.door === 'combined' ? ' On a document, the decision is a go-ahead to draft.' : ''}
          {' '}You’ll see the exact record before anything is saved.
        </p>
      </PageHead>
      {suf?.gate.ok && <Checked suf={suf} />}
      <Again s={s} />
      {previewGone && <p role="status" className="prose-measure mt-6 text-ui">The answers changed after the record was previewed, so that preview was set aside. The form is as you left it: preview the record again.</p>}

      <form className="mt-10 max-w-[48rem] space-y-10" noValidate onSubmit={(e) => { e.preventDefault(); void previewIt() }}>
        {!namesOpen ? (
          <section data-bubble="decision.approver" aria-labelledby="decision-by">
            <div className="text-h3 text-ink-quiet"><span id="decision-by">Decided by</span><InfoBubble id="decision.approver" className="ml-1 -my-2 align-middle" /></div>
            <p className="prose-measure mt-2 text-ui">
              <b className="text-anchor">{form.name.trim()}, {form.role.trim()}</b>, on the instruction of <b className="text-anchor">{form.instructor.trim()}</b>.
            </p>
            <p className="prose-measure mt-1 text-caption text-ink-quiet">Filled in from Start and Set up.</p>
            <Band kind="unchecked" className="mt-3">{NAMES_NOT_CHECKED}</Band>
            <ApproverMark on={mark?.on_list} since={mark?.list_set_up} at="form" onSetup={openSetUp} className="mt-3" />
            <Button kind="tertiary" data-bubble-control="decision.approver" className="mt-2 -ml-1" onClick={() => setNamesOpen(true)}>Change who decided</Button>
          </section>
        ) : (
          <>
            <fieldset data-bubble="decision.approver" aria-labelledby="decision-by">
              <div className="text-h3 text-ink-quiet"><span id="decision-by">Decided by</span><InfoBubble id="decision.approver" className="ml-1 -my-2 align-middle" /></div>
              <Band kind="unchecked" className="mt-3">{NAMES_NOT_CHECKED}</Band>
              {list.length > 0 && <ApproverChoice className="mt-4 max-w-[36rem]" list={list} name={form.name} role={form.role} instructor={form.instructor} onChoose={(a) => set({ name: a.name, role: a.role, instructor: a.board_id })} />}
              <div className="mt-4 grid gap-6 sm:grid-cols-2">
                <Field inputId="decision-name" control="decision.approver" label="Name" autoComplete="name" value={form.name} onChange={(v) => set({ name: v })} error={errors.name} />
                <Field inputId="decision-role" control="decision.approver" label="Role" value={form.role} onChange={(v) => set({ role: v })} error={errors.role} />
              </div>
            </fieldset>

            <Field
              inputId="decision-instructor" bubble="decision.instructor" label="On the instruction of" value={form.instructor} onChange={(v) => set({ instructor: v })} error={errors.instructor}
              hint="The Board member who gave the instruction, by the identifier the AI Governance Board uses for them."
            />
            <div className="-mt-4"><ApproverMark on={mark?.on_list} since={mark?.list_set_up} at="form" onSetup={openSetUp} /></div>
          </>
        )}

        <fieldset data-bubble="decision.outcome" aria-labelledby="decision-the" aria-describedby={errors.outcome ? 'decision-outcome-error' : undefined}>
          <div className="text-h3 text-ink-quiet"><span id="decision-the">The decision</span><InfoBubble id="decision.outcome" className="ml-1 -my-2 align-middle" /></div>
          <div id="decision-outcome" tabIndex={-1} className="mt-3 border-t border-rule">
            {OUTCOMES.map((o) => (
              <Choice key={o.value} name="outcome" control="decision.outcome" value={o.value} current={form.outcome} onChoose={(v) => set({ outcome: v })} label={o.label} means={o.means} />
            ))}
          </div>
          {errors.outcome && <FieldError id="decision-outcome-error">{errors.outcome}</FieldError>}
        </fieldset>

        {needsNote && (
          <Field
            inputId="decision-note" bubble="decision.note" value={form.note} onChange={(v) => set({ note: v })} error={errors.note}
            label={form.outcome === 'returned' ? 'Reason' : 'Conditions'}
            hint={`${form.outcome === 'returned' ? 'In the approver’s words, on one line. The requester sees it when they revise.' : 'In the approver’s words, on one line. They are shown with the full draft on Draft and Files, not written into its documents.'} ${NO_OTHER_NAMES}`}
          />
        )}

        {refused}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <WithBubble id="decision.preview">
            <Button kind="primary" type="submit" disabled={busy}>{busy ? 'Preparing the record…' : 'Preview the record'}</Button>
          </WithBubble>
          {canSkip && (
            <WithBubble id="decision.skip">
              <Button kind="tertiary" disabled={busy} onClick={() => void skip()}>Skip in a practice run</Button>
            </WithBubble>
          )}
        </div>
        {canSkip && <p className="prose-measure -mt-6 text-caption text-ink-quiet">This session is a practice run, so it may go on without a decision. The draft is then watermarked and can only be a practice run.</p>}
      </form>

      <Band kind="after" className="mt-12">{stops[3]!.after}</Band>
    </div>
  )
}

/** What the check for missing information came to, before the form: the decision is taken knowing it. */
/** B47: whether the information is sufficient, and nothing more; the form is shown only once it is. When the check
 *  for missing information was gone past with a reason (D55), that reason is said too, as it goes with the decision. */
function Checked({ suf }: { suf: Sufficiency }) {
  const text = suf.review.state === 'dismissed'
    ? `The information is sufficient for a decision. The check for missing information did not finish, and the operator went on with this reason: “${suf.review.reason}”`
    : 'The information is sufficient for a decision.'
  return <p className="prose-measure mt-4 text-ink-quiet">{text}</p>
}

/** What recording each outcome does, shown with the preview. */
const NEXT: Record<string, string> = {
  approved: 'Recording it lets the full draft start unless the Board has recorded a different outcome.',
  'approved with conditions': 'Recording it lets the full draft start unless the Board has recorded a different outcome. The conditions above are shown with it on Draft and Files.',
  returned: 'Recording it returns the draft with the reason above, so the answers can be revised with the requester.'
}

/** B47: the rows of the record a business user checks before it is written, in the record's own values. */
function decisionRows(inst: GateInstruction, product: string): { label: string; value: string }[] {
  const p = inst.payload as Record<string, unknown>
  const has = (k: string) => p[k] !== undefined && p[k] !== ''
  return [
    { label: 'Outcome', value: OUTCOMES.find((o) => o.value === p['outcome'])?.label ?? String(p['outcome']) },
    ...(has('conditions') ? [{ label: 'Conditions', value: `“${String(p['conditions'])}”` }] : []),
    ...(has('reason') ? [{ label: 'Reason', value: `“${String(p['reason'])}”` }] : []),
    ...(has('approver') ? [{ label: 'Decided by', value: String(p['approver']) }] : []),
    ...(has('date') ? [{ label: 'Date', value: String(p['date']) }] : []),
    { label: 'Instructed by', value: inst.instructor_id },
    { label: 'Their role', value: inst.instructor_role },
    { label: 'Product', value: product },
    { label: 'Information threshold', value: 'Sufficient' }
  ]
}

function Recorded({ receipt, problem, past = false, practice = false, onNext, onAgain }: { receipt: ReceiptData; problem?: React.ReactNode; past?: boolean; practice?: boolean; onNext: () => void; onAgain?: () => void }) {
  const { draft } = useApp()
  const returned = receipt.outcome === 'returned'
  return (
    <div className="max-w-[76rem]">
      <PageHead title="Record the decision" />
      <div className="mt-8 max-w-[56rem]"><Receipt receipt={receipt} practice={practice} /></div>
      {returned ? (
        <Band kind="after" className="mt-10">
          Returned: the session goes back to Tell us with the reason above. Revise the answers with the requester, make the brief again, then ask for a new decision.
        </Band>
      ) : unlocksDraft(receipt.outcome) && receipt.status !== 'CONFLICT' ? (
        <Band kind="after" className="mt-10">The full draft is open. It takes {draft.phrase}.{receipt.outcome === 'approved with conditions' && ' The conditions above are shown with it on Draft and Files.'}</Band>
      ) : null}
      {problem}
      <div className="mt-8">
        {onAgain
          ? <WithBubble id="decision.again"><Button kind="primary" onClick={onAgain}>Record the settled decision</Button></WithBubble>
          : <WithBubble id={returned ? 'decision.revise' : past ? 'decision.return' : 'decision.toDraft'}>
              <Button kind="primary" onClick={onNext}>{returned ? 'Revise the answers' : past ? 'Return to Files' : 'Go to the full draft'}</Button>
            </WithBubble>}
      </div>
    </div>
  )
}
