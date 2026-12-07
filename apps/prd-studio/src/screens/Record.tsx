// The session record (design record §7): what happened, in order, down a thin
// rule; the tamper check; the answers word for word (the requester's personal
// data, and said so); the receipt; IDs under Details; and delete, which asks for
// the working name and leaves a tombstone so the chain stays whole (D13).
import { useEffect, useState } from 'react'
import { CircleCheck, CircleStop, CircleX, IdCard } from 'lucide-react'
import type { RunProgress, Script, SessionEvent } from '../../shared/bridge'
import { useApp } from '../app/context'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { Dialog } from './results/Dialog'
import { timeOfDay, when } from './results/format'
import { Receipt } from './results/Receipt'
import { timeline } from './results/record'
import { Field, Rows } from './results/ui'

export function Record() {
  const { bridge, session, view, setView, goFrom, details } = useApp()
  const [log, setLog] = useState<{ events: SessionEvent[]; chain_ok: boolean }>()
  const [script, setScript] = useState<Script>()
  const [run, setRun] = useState<RunProgress | null>()
  const [asking, setAsking] = useState(false)
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string>()
  const id = view.name === 'session' ? view.id : undefined

  useEffect(() => {
    if (!id) return
    void bridge.invoke('sessions.events', { id }).then(setLog)
    void bridge.invoke('interview.script').then(setScript)
    void bridge.invoke('runs.status', { id }).then(setRun)
  }, [bridge, id])

  if (!session || !id) return <p aria-busy className="text-ink-quiet">Opening the session record…</p>
  const s = session
  const remove = async () => {
    setError(undefined)
    try {
      await bridge.invoke('sessions.delete', { id, confirm_product: typed.trim() })
      setAsking(false)
      goFrom(view, { name: 'home' })
    } catch (e) { setError((e as { message?: string }).message ?? 'The session was not deleted. Try again.') }
  }

  return (
    <div className="max-w-[76rem]">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-h1 font-bold text-anchor">Session record</h1>
          <p className="prose-measure mt-3">{s.product}, with {s.requester}. Started <span className="numerals">{when(s.created_at)}</span>.</p>
        </div>
        <Button kind="primary" onClick={() => setView({ name: 'session', id })}>Continue the session</Button>
      </div>

      <div className="mt-10 grid gap-16 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
        <div className="min-w-0">
          <section aria-labelledby="happened">
            <h2 id="happened" className="text-h2 font-bold text-anchor">What happened</h2>
            {log && (log.chain_ok
              ? <p className="mt-3 flex items-center gap-2 text-ui"><CircleCheck aria-hidden size={20} className="text-success" />Tamper check: every event intact, in order.</p>
              : <p className="mt-3 flex gap-2 text-ui text-alert"><CircleX aria-hidden size={20} className="mt-0.5 shrink-0" />Tamper check: an event was changed or is missing. Tell the AI Product Owner before going on.</p>)}
            <ol className="mt-6 ml-[5px] border-l-2 border-rule">
              {timeline(log?.events ?? []).map((t) => (
                <li key={t.key} className="relative pb-5 pl-6 last:pb-0">
                  {/* A run's end carries the Draft stop's mark (D46): Stopped, neutral; Failed, Dark Red. The label says the word. */}
                  {t.mark === 'stopped' ? <CircleStop aria-hidden size={18} strokeWidth={2.25} className="absolute top-[3px] -left-[10px] rounded-full bg-white text-ink" />
                    : t.mark === 'failed' ? <CircleX aria-hidden size={18} strokeWidth={2.25} className="absolute top-[3px] -left-[10px] rounded-full bg-white text-alert" />
                    : <span aria-hidden className="absolute top-[7px] -left-[7px] size-3 rounded-full border-2 border-white bg-anchor" />}
                  <span className="grid gap-x-4 sm:grid-cols-[4rem_minmax(0,1fr)]">
                    <time dateTime={t.ts} className="text-ui numerals text-ink-quiet">{timeOfDay(t.ts)}</time>
                    <span className="text-ui text-ink">{t.label}</span>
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
              <span>These are the requester’s own words, and their personal data. They stay on this computer; how long they are kept is open for the Data Protection Officer. Only finished files go to the shared folder.</span>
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
          {s.decision ? <Receipt receipt={s.decision} /> : <p className="text-ui">No decision recorded yet. It is recorded at the Decision stop.</p>}
          {details && (
            <Rows rows={[
              { label: 'Session ID', value: s.id },
              { label: 'Trace ID', value: s.trace_id },
              ...(run ? [{ label: 'Run ID', value: run.run_id }] : []),
              ...(s.decision ? [{ label: 'Record ID', value: s.decision.record_id }] : [])
            ]} />
          )}
          <section aria-labelledby="delete" className="border-t border-rule pt-6">
            <h2 id="delete" className="text-h3 text-ink-quiet">Delete this session</h2>
            <p className="mt-2 text-ui">Removes the answers, names, documents and drafted files from this computer. The Registrar’s record and any shared copy stay.</p>
            <Button className="mt-4" onClick={() => { setTyped(''); setError(undefined); setAsking(true) }}>Delete this session</Button>
          </section>
        </aside>
      </div>

      <Dialog open={asking} onClose={() => setAsking(false)} title="Delete this session?">
        <p className="prose-measure mt-4 text-ui">This removes from this computer the requester’s answers and name, the documents you added, and the files drafted for {s.product}. It can’t be undone.</p>
        <h3 className="mt-6 text-ui font-bold text-anchor">What stays</h3>
        <ul className="mt-2 border-t border-rule text-ui">
          <li className="prose-measure border-b border-rule py-2">The session record keeps a tombstone: one line saying the session was deleted and when, so its chain of records stays whole.</li>
          {s.decision && (
            <li className="prose-measure border-b border-rule py-2">
              The Registrar’s record of the decision stays in its store, where records are never removed. It keeps the approver’s and the
              instructing Board member’s names{s.decision.conditions ? ', and the conditions' : ''}.
            </li>
          )}
          <li className="prose-measure border-b border-rule py-2">Any copy already in the shared folder stays there. PRD Studio doesn’t remove it; whoever looks after that folder can.</li>
        </ul>
        <Field className="mt-6" label="Type the idea’s working name to confirm" hint={`Type ${s.product}`} value={typed} onChange={setTyped} />
        {error && <Band kind="error" className="mt-6">{error}</Band>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Button kind="primary" disabled={typed.trim() !== s.product.trim()} onClick={() => void remove()}>Delete this session</Button>
          <Button onClick={() => setAsking(false)}>Keep the session</Button>
        </div>
      </Dialog>
    </div>
  )
}
