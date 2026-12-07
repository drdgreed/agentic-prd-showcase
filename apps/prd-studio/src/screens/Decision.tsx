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
import { useEffect, useState, type ReactNode } from 'react'
import { History } from 'lucide-react'
import type { BridgeError, GateInstruction, Preview, Receipt as ReceiptData, Session, Stop, Sufficiency } from '../../shared/bridge'
import { useApp } from '../app/context'
import { forgetDecision, keepDecision, keptDecision } from '../app/kept'
import { stopIndex } from '../app/stops'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { checkForm, instructionRows, OUTCOMES, refusalText, staleWords, unlocksDraft, type DecisionForm, type FormErrors } from './results/decision'
import { listed } from './results/format'
import { DecidedOn } from './results/DecidedOn'
import { Receipt } from './results/Receipt'
import { Choice, Field, FieldError, PageHead, Rows } from './results/ui'
import { curly } from './intake/words'

const FIELD_ORDER: (keyof DecisionForm)[] = ['name', 'role', 'instructor', 'outcome', 'note']
export const AS_TYPED = 'PRD Studio can’t check these names; they’re recorded as typed.'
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
  return text ? <p className="prose-measure mt-6 border-l-4 border-anchor pl-4 text-ui"><b className="text-anchor">Decide again. </b>{text}</p> : null
}

export function Decision() {
  const { bridge, session, view, setView, goFrom, refresh, details, stops } = useApp()
  const s = session!
  // A decision half made, or previewed and not recorded, is kept for the session while PRD Studio is open, so leaving
  // the stop and coming back loses nothing (D47). Kept strictly under the session this screen was opened for.
  const [sid] = useState(() => (view.name === 'session' ? view.id : s.id))
  const [kept] = useState(() => (decidesHere(s) && s.id === sid ? keptDecision(sid) : undefined))
  const [form, setForm] = useState<DecisionForm>(kept?.form ?? { name: '', role: '', instructor: '', note: '' })
  const [errors, setErrors] = useState<FormErrors>({})
  const [preview, setPreview] = useState<GateInstruction | undefined>(kept?.preview)
  const [intake, setRecord] = useState<Preview | undefined>(kept?.intake)
  useEffect(() => {
    if (!decidesHere(s) || s.id !== sid) return
    const typed = form.name || form.role || form.instructor || form.note || form.outcome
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
  const openRecord = () => setView({ name: 'session', id: s.id, record: true })
  // Looked at again from Files: the way back says where it goes, as the Brief's does (D47).
  const past = stopIndex(s.stop) > stopIndex('draft')

  const previewIt = async () => {
    const e = checkForm(form)
    setErrors(e)
    const first = FIELD_ORDER.find((k) => e[k])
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
      const r = await bridge.invoke('decision.record', { id: s.id, instruction: preview })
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

  const refused = failure && (
    <Band kind="error" className="mt-6">
      <p>{failure.text}</p>
      {failure.openRecord && <Button kind="tertiary" className="mt-2 -ml-1" onClick={openRecord}><History aria-hidden size={18} />Open the session record</Button>}
    </Band>
  )

  if (receipt)
    return <Recorded receipt={receipt} problem={refused} past={past} onNext={() => { const from = view; void moveOn(receipt).then(() => goFrom(from, { name: 'session', id: s.id })) }}
      onAgain={receipt.status === 'CONFLICT' && s.stop === 'decision' ? () => { setReceipt(undefined); setPreview(undefined) } : undefined} />
  // A skip whose gate no longer holds (an answer or a document changed since): back to the Brief, then skip again.
  if (skipped && suf && !suf.gate.ok && s.stop === 'draft')
    return (
      <div className="max-w-[76rem]">
        <PageHead title="Record the decision" />
        <h2 className="mt-8 text-h2 font-bold text-anchor">Before the decision</h2>
        <p className="prose-measure mt-3">{curly(suf.gate.message)} {SKIP_GONE}</p>
        <div className="mt-8"><Button kind="primary" disabled={busy} onClick={() => void toFix()}>
          {suf.gate.code === 'threshold_not_met' ? 'Go to Tell us' : 'Go to the Brief'}
        </Button></div>
        {refused}
      </div>
    )
  if (skipped)
    return (
      <div className="max-w-[76rem]">
        <PageHead title="Record the decision" />
        <p className="prose-measure mt-4">This rehearsal skipped the decision, so none is recorded. Its draft is watermarked and can only be a rehearsal.</p>
        <div className="mt-8"><Button kind="primary" onClick={() => setView({ name: 'session', id: s.id })}>{past ? 'Return to Files' : 'Go to the full draft'}</Button></div>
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
        <div className="mt-8"><Button kind="primary" disabled={busy} onClick={() => void toFix()}>
          {suf.gate.code === 'threshold_not_met' ? 'Go to Tell us' : 'Go to the Brief'}
        </Button></div>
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
        <p className="prose-measure mt-2 text-caption text-ink-quiet">{AS_TYPED}</p>
        <Rows rows={instructionRows(preview)} className="mt-6 max-w-[56rem]" />
        {intake && <DecidedOn session={s} preview={intake} followups={suf?.followups.filter((f) => f.current).length} className="mt-10 max-w-[56rem]" />}
        {details && (
          <pre className="mt-6 max-w-[56rem] overflow-x-auto border-l-4 border-rule-strong bg-surface-quiet p-4 font-mono text-caption text-ink">{JSON.stringify(preview, null, 2)}</pre>
        )}
        {refused}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button kind="primary" disabled={busy} onClick={() => void record()}>{busy ? 'Recording decision…' : 'Record decision'}</Button>
          <Button disabled={busy} onClick={() => { setPreview(undefined); setFailure(undefined) }}>Change the decision</Button>
        </div>
      </div>
    )

  const needsNote = form.outcome === 'approved with conditions' || form.outcome === 'returned'
  // While no decision is recorded (a rehearsal that skipped before skips again).
  const canSkip = s.rehearsal && s.stop === 'decision' && (s.decision_state === 'none' || s.decision_state === 'skipped')
  return (
    <div className="max-w-[76rem]">
      <PageHead title="Record the decision">
        <p className="prose-measure mt-4">
          A named person decides; the Registrar records it word for word. You type it on their instruction; the app decides nothing.
          {s.door === 'document' || s.door === 'combined' ? ' On a document, the decision is a go-ahead to draft.' : ' The decision is on the exact intake record behind the brief.'}
        </p>
      </PageHead>
      {suf?.gate.ok && <Checked suf={suf} document={s.door === 'document' || s.door === 'combined'} />}
      <Again s={s} />
      {previewGone && <p role="status" className="prose-measure mt-6 text-ui">The answers changed after the record was previewed, so that preview was set aside. The form is as you left it: preview the record again.</p>}

      <form className="mt-10 max-w-[48rem] space-y-10" noValidate onSubmit={(e) => { e.preventDefault(); void previewIt() }}>
        <fieldset>
          <legend className="text-h3 text-ink-quiet">Decided by</legend>
          <p className="prose-measure mt-1 text-caption text-ink-quiet">{AS_TYPED}</p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            <Field inputId="decision-name" label="Name" autoComplete="name" value={form.name} onChange={(v) => set({ name: v })} error={errors.name} />
            <Field inputId="decision-role" label="Role" value={form.role} onChange={(v) => set({ role: v })} error={errors.role} />
          </div>
        </fieldset>

        <Field
          inputId="decision-instructor" label="On the instruction of" value={form.instructor} onChange={(v) => set({ instructor: v })} error={errors.instructor}
          hint="The Board member who gave the instruction, by the identifier the AI Governance Board uses for them."
        />

        <fieldset aria-describedby={errors.outcome ? 'decision-outcome-error' : undefined}>
          <legend className="text-h3 text-ink-quiet">The decision</legend>
          <div id="decision-outcome" tabIndex={-1} className="mt-3 border-t border-rule">
            {OUTCOMES.map((o) => (
              <Choice key={o.value} name="outcome" value={o.value} current={form.outcome} onChoose={(v) => set({ outcome: v })} label={o.label} means={o.means} />
            ))}
          </div>
          {errors.outcome && <FieldError id="decision-outcome-error">{errors.outcome}</FieldError>}
        </fieldset>

        {needsNote && (
          <Field
            inputId="decision-note" value={form.note} onChange={(v) => set({ note: v })} error={errors.note}
            label={form.outcome === 'returned' ? 'Reason' : 'Conditions'}
            hint={`${form.outcome === 'returned' ? 'In the approver’s words, on one line. The requester sees it when they revise.' : 'In the approver’s words, on one line. They travel with the full draft.'} ${NO_OTHER_NAMES}`}
          />
        )}

        {refused}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button kind="primary" type="submit" disabled={busy}>{busy ? 'Preparing the record…' : 'Preview the record'}</Button>
          {canSkip && (
            <Button kind="tertiary" disabled={busy} onClick={() => void skip()}>Skip in rehearsal</Button>
          )}
        </div>
        {canSkip && <p className="prose-measure -mt-6 text-caption text-ink-quiet">This session is a rehearsal, so it may go on without a decision. The draft is then watermarked and can only be a rehearsal.</p>}
      </form>

      <Band kind="after" className="mt-12">{stops[3]!.after}</Band>
    </div>
  )
}

/** What the check for missing information came to, before the form: the decision is taken knowing it. */
function Checked({ suf, document }: { suf: Sufficiency; document: boolean }) {
  const fu = suf.followups.filter((f) => f.current)
  const answered = fu.filter((f) => f.status === 'answered').length
  const dismissed = fu.length - answered
  const text = suf.review.state === 'dismissed'
    ? `The check for missing information did not finish, and the operator went on with this reason: “${suf.review.reason}”`
    : !fu.length ? 'Checked for missing information: no follow-up questions.'
      : `Checked for missing information: ${fu.length} follow-up question${fu.length === 1 ? '' : 's'}, ${answered} answered by the requester${dismissed ? ` and ${dismissed} dismissed with a reason` : ''}. ${document ? 'The go-ahead covers them too.' : 'They are in the intake record the decision is on.'}`
  return <p className="prose-measure mt-4 text-ink-quiet">{text}</p>
}

function Recorded({ receipt, problem, past = false, onNext, onAgain }: { receipt: ReceiptData; problem?: React.ReactNode; past?: boolean; onNext: () => void; onAgain?: () => void }) {
  const { draft } = useApp()
  const returned = receipt.outcome === 'returned'
  return (
    <div className="max-w-[76rem]">
      <PageHead title="Record the decision" />
      <div className="mt-8 max-w-[56rem]"><Receipt receipt={receipt} /></div>
      {returned ? (
        <Band kind="after" className="mt-10">
          Returned: the session goes back to Tell us with the reason above. Revise the answers with the requester, make the brief again, then ask for a new decision.
        </Band>
      ) : unlocksDraft(receipt.outcome) && receipt.status !== 'CONFLICT' ? (
        <Band kind="after" className="mt-10">The full draft is open. It takes {draft.phrase}.</Band>
      ) : null}
      {problem}
      <div className="mt-8">
        {onAgain
          ? <Button kind="primary" onClick={onAgain}>Record the settled decision</Button>
          : <Button kind="primary" onClick={onNext}>{returned ? 'Revise the answers' : past ? 'Return to Files' : 'Go to the full draft'}</Button>}
      </div>
    </div>
  )
}
