// The session record (design record §7): what happened, in order, down a thin
// rule; the tamper check; the answers word for word (the requester's personal
// data, and said so); the receipt; IDs under Details; and delete, which asks for
// the working name and leaves a tombstone so the chain stays whole (D13).
import { useEffect, useState } from 'react'
import { CircleCheck, CircleStop, CircleX, IdCard } from 'lucide-react'
import type { OwnerStatus, RunProgress, Script, SessionEvent } from '../../shared/bridge'
import { useApp } from '../app/context'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { WithBubble } from '../components/InfoBubble'
import { Dialog } from './results/Dialog'
import { timeOfDay, when } from './results/format'
import { Receipt } from './results/Receipt'
import { timeline } from './results/record'
import { Field, Rows } from './results/ui'

const day = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toDateString() }
const dayName = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

export function Record() {
  const { bridge, session, view, setView, goFrom, details } = useApp()
  const [log, setLog] = useState<{ events: SessionEvent[]; chain_ok: boolean }>()
  const [script, setScript] = useState<Script>()
  const [run, setRun] = useState<RunProgress | null>()
  const [asking, setAsking] = useState(false)
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string>()
  // B70: only the owner can delete. The sidecar enforces it; this shows the Delete button only once unlocked.
  const [owner, setOwner] = useState<OwnerStatus>()
  const [pass, setPass] = useState('')
  const [ownerError, setOwnerError] = useState<string>()
  const id = view.name === 'session' ? view.id : undefined
  const ownerNow = () => bridge.invoke('owner.status').then(setOwner, () => setOwner({ has_passphrase: false, unlocked: false, retry_after: 0 }))

  useEffect(() => {
    if (!id) return
    void bridge.invoke('sessions.events', { id }).then(setLog)
    void bridge.invoke('interview.script').then(setScript)
    void bridge.invoke('runs.status', { id }).then(setRun)
    void ownerNow()
  }, [bridge, id])

  const entries = timeline(log?.events ?? [], run)
  const multiDay = new Set(entries.map((t) => day(t.ts))).size > 1
  if (!session || !id) return <p aria-busy className="text-ink-quiet">Opening the session record…</p>
  const s = session
  const remove = async () => {
    setError(undefined)
    try {
      await bridge.invoke('sessions.delete', { id, confirm_product: typed.trim() })
      setAsking(false)
      goFrom(view, { name: 'home' })
    } catch (e) {
      // Locked since the page opened (Lock, or the app was restarted): back to the unlock prompt, not a dead end.
      if ((e as { code?: string }).code === 'owner_only') { setAsking(false); void ownerNow() }
      setError((e as { message?: string }).message ?? 'The session was not deleted. Try again.')
    }
  }
  const unlock = async () => {
    setOwnerError(undefined)
    try {
      setOwner(await bridge.invoke('owner.unlock', { passphrase: pass }))
      setPass('')
    } catch (e) { setPass(''); setOwnerError((e as { message?: string }).message ?? 'The owner lock was not opened. Try again.'); void ownerNow() }
  }
  const lock = async () => {
    setOwnerError(undefined)
    try { setOwner(await bridge.invoke('owner.lock')) } catch (e) { setOwnerError((e as { message?: string }).message ?? 'The owner lock was not closed. Try again.') }
  }

  return (
    <div className="max-w-[76rem]">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-h1 font-bold text-anchor">Session record</h1>
          <p className="prose-measure mt-3">{s.product}, with {s.requester}. Started <span className="numerals">{when(s.created_at)}</span>.</p>
        </div>
        <WithBubble id="record.continue"><Button kind="primary" onClick={() => setView({ name: 'session', id })}>Continue the session</Button></WithBubble>
      </div>

      <div className="mt-10 grid gap-16 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
        <div className="min-w-0">
          <section aria-labelledby="happened">
            <h2 id="happened" className="text-h2 font-bold text-anchor">What happened</h2>
            {log && (log.chain_ok
              ? <p className="mt-3 flex items-center gap-2 text-ui"><CircleCheck aria-hidden size={20} className="text-success" />Tamper check: every event intact, in order.</p>
              : <p className="mt-3 flex gap-2 text-ui text-alert"><CircleX aria-hidden size={20} className="mt-0.5 shrink-0" />Tamper check: an event was changed or is missing. Tell the AI Product Owner before going on.</p>)}
            <ol className="mt-6 ml-[5px] border-l-2 border-rule">
              {entries.map((t, i) => (
                <li key={t.key} className={'relative pl-6 ' + (day(t.ts) !== day(entries[i - 1]?.ts ?? '') && multiDay ? 'pt-2 ' : '') + 'pb-5 last:pb-0'}>
                  {/* More than one day: the day is said where it changes, the times under it are of that day. */}
                  {multiDay && day(t.ts) !== day(entries[i - 1]?.ts ?? '') && <span className="mb-2 block text-ui font-bold text-anchor">{dayName(t.ts)}</span>}
                  {/* A run's end carries the Draft stop's mark (D46): Stopped, neutral; Failed, Dark Red. The label says the word. */}
                  {t.mark === 'stopped' ? <CircleStop aria-hidden size={18} strokeWidth={2.25} className="absolute top-[3px] -left-[10px] rounded-full bg-white text-ink" />
                    : t.mark === 'failed' ? <CircleX aria-hidden size={18} strokeWidth={2.25} className="absolute top-[3px] -left-[10px] rounded-full bg-white text-alert" />
                    : <span aria-hidden className="absolute top-[7px] -left-[7px] size-3 rounded-full border-2 border-white bg-anchor" />}
                  <span className="grid gap-x-4 sm:grid-cols-[4rem_minmax(0,1fr)]">
                    <time dateTime={t.ts} className="text-ui numerals text-ink-quiet">{timeOfDay(t.ts)}</time>
                    <span className="text-ui text-ink">{t.label}</span>
                    {t.note && <span className="text-caption text-ink-quiet sm:col-start-2">{t.note}</span>}
                    {details && t.events.map((e) => (
                      <span key={e.seq} className="text-caption break-all text-ink-quiet sm:col-start-2">#{e.seq} {e.kind}, by the {e.actor_role}: {JSON.stringify(e.payload)}</span>
                    ))}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="answers" className="mt-16">
            <h2 id="answers" className="text-h2 font-bold text-anchor">Answers, word for word</h2>
            <p className="prose-measure mt-3 flex gap-3 text-ui">
              <IdCard aria-hidden size={22} className="mt-0.5 shrink-0 text-anchor" />
              {/* B20 (David, 2026-10-26), applied here too: in a live session the AI models also read the answers. */}
              <span>These are the requester’s own words, and their personal data. They are kept on this computer; in a live session the AI models also read them, for the check and the draft. How long they are kept is for the Data Protection Officer to set. Only finished files go to the shared folder, and the intake record, which quotes these answers, only if you include it.</span>
            </p>
            {s.answers.length === 0 ? (
              <p className="prose-measure mt-6 border-t border-rule pt-4">No answers yet. They appear here as the requester gives them at Tell us.</p>
            ) : (
              <dl className="mt-6 border-t border-rule">
                {s.answers.map((a) => (
                  <div key={a.qid} className="grid gap-x-4 border-b border-rule py-4 sm:grid-cols-[2rem_minmax(0,1fr)]">
                    <dt className="contents">
                      <span className="text-ui numerals text-ink-quiet">{a.qid.replace(/^q/, '')}</span>
                      <span className="prose-measure text-caption text-ink-quiet">{script?.questions.find((q) => q.id === a.qid)?.text ?? `Question ${a.qid.replace(/^q/, '')}`}</span>
                    </dt>
                    <dd className="prose-measure mt-1 text-ink sm:col-start-2">{a.text}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        </div>

        <aside className="space-y-12 lg:border-l lg:border-rule lg:pl-10">
          {/* B31 (David, 2026-10-26): words for each state, and what deleting really removes and leaves. */}
          {s.decision ? <Receipt receipt={s.decision} practice={s.rehearsal} /> : s.decision_state === 'skipped'
            ? <p className="text-ui">No decision recorded: this practice run skipped it.</p>
            : <p className="text-ui">No decision recorded yet. It is recorded at the Decision stop.</p>}
          {details && (
            <Rows rows={[
              { label: 'Session ID', value: s.id },
              { label: 'Trace ID', value: s.trace_id },
              ...(run ? [{ label: 'Run ID', value: run.run_id }] : []),
              ...(s.decision ? [{ label: 'Record ID', value: s.decision.record_id }] : []),
              ...(s.decision?.board?.fingerprint ? [{ label: 'Request fingerprint', value: <span className="break-all font-mono">{s.decision.board.fingerprint}</span> }] : [])
            ]} />
          )}
          <section aria-labelledby="delete" className="border-t border-rule pt-6">
            <h2 id="delete" className="text-h3 text-ink-quiet">Delete this session</h2>
            <p className="mt-2 text-ui">Removes the requester’s answers and name, PRD Builder’s copies of your documents and the drafted files from this computer. The Registrar’s record, any shared copy and any copy you saved stay.</p>
            {owner?.unlocked ? (
              <div className="mt-4">
                <p className="prose-measure text-ui">Unlocked for the owner, until you lock it or close PRD Builder.</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <WithBubble id="record.delete"><Button onClick={() => { setTyped(''); setError(undefined); setAsking(true) }}>Delete this session</Button></WithBubble>
                  <WithBubble id="record.lock"><Button kind="tertiary" onClick={() => void lock()}>Lock</Button></WithBubble>
                </div>
              </div>
            ) : owner && !owner.has_passphrase ? (
              <div className="mt-4">
                <p className="text-ui font-bold text-anchor">Owner only</p>
                <p className="prose-measure mt-1 text-ui">Only the owner can delete sessions, and no owner passphrase is set yet. Set one in Set up, under Owner.</p>
                <WithBubble id="record.ownerSetUp" className="mt-3"><Button onClick={() => setView({ name: 'settings', from: s.id })}>Go to Set up</Button></WithBubble>
              </div>
            ) : owner?.damaged ? (
              <div className="mt-4">
                <p className="text-ui font-bold text-anchor">Owner only</p>
                <Band kind="error" className="mt-3">The owner passphrase record is damaged and can’t be checked, so nobody can delete a session. Set up says how to start again.</Band>
                <WithBubble id="record.ownerSetUp" className="mt-3"><Button onClick={() => setView({ name: 'settings', from: s.id })}>Go to Set up</Button></WithBubble>
              </div>
            ) : owner ? (
              <form className="mt-4" noValidate onSubmit={(e) => { e.preventDefault(); void unlock() }}>
                <p className="text-ui font-bold text-anchor">Owner only</p>
                <p className="prose-measure mt-1 text-ui">Only the owner can delete sessions. Type the owner passphrase to unlock deleting.</p>
                <Field className="mt-3 max-w-md" bubble="record.ownerPassphrase" label="Owner passphrase" secret autoComplete="current-password" value={pass} onChange={setPass} />
                {ownerError && <Band kind="error" className="mt-3">{ownerError}</Band>}
                <WithBubble id="record.unlock" className="mt-3"><Button type="submit" disabled={!pass}>Unlock</Button></WithBubble>
              </form>
            ) : null}
          </section>
        </aside>
      </div>

      <Dialog open={asking} onClose={() => setAsking(false)} title="Delete this session?">
        <p className="prose-measure mt-4 text-ui">This removes from this computer the requester’s answers and name, PRD Builder’s copies of the documents you added, and the files drafted for {s.product}. It can’t be undone.</p>
        <h3 className="mt-6 text-ui font-bold text-anchor">What stays</h3>
        <ul className="mt-2 border-t border-rule text-ui">
          <li className="prose-measure border-b border-rule py-2">The session record keeps a tombstone: one line saying the session was deleted and when, so its chain of records stays whole.</li>
          <li className="prose-measure border-b border-rule py-2">PRD Builder keeps the session’s working name, business line, way in and dates in its own records, marked as deleted.</li>
          {s.decision && (
            <li className="prose-measure border-b border-rule py-2">
              The Registrar’s record of the decision stays in its store, where records are never removed. It keeps the approver’s and the
              instructing Board member’s names{s.decision.conditions ? ', and the conditions' : s.decision.reason ? ', and the reason' : ''}.
            </li>
          )}
          <li className="prose-measure border-b border-rule py-2">Any copy already in the shared folder stays there. PRD Builder doesn’t remove it; whoever looks after that folder can.</li>
          <li className="prose-measure border-b border-rule py-2">Copies you saved with Save or Save all files, and your own documents, stay where they are.</li>
        </ul>
        <Field className="mt-6" bubble="record.confirmName" label="Type the idea’s working name to confirm" hint={`Type ${s.product}`} value={typed} onChange={setTyped} />
        {error && <Band kind="error" className="mt-6">{error}</Band>}
        <div className="mt-8 flex flex-wrap gap-3">
          <WithBubble id="record.deleteNow"><Button kind="primary" disabled={typed.trim() !== s.product.trim()} onClick={() => void remove()}>Delete this session</Button></WithBubble>
          <WithBubble id="record.keep"><Button onClick={() => setAsking(false)}>Keep the session</Button></WithBubble>
        </div>
      </Dialog>
    </div>
  )
}
