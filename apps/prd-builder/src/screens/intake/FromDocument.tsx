// From a document (design record §4): add the file (main opens the dialog; the
// renderer never handles a path), read it, see what it covers, then answer only
// the questions it leaves open, question 6 always (D25). What it covers shows the
// information threshold too (change sufficiency-threshold): which of the ten questions
// the document covers and which still block; those are asked as well. Each control sits beside its information bubble (B7).
import { useEffect, useState, type ReactNode } from 'react'
import { FileText, Paperclip } from 'lucide-react'
import type { Coverage, FileEntry, Preflight, Script, Session, Sufficiency } from '../../../shared/bridge'
import { useApp } from '../../app/context'
import { stopIndex } from '../../app/stops'
import { Band } from '../../components/Band'
import { Button } from '../../components/Button'
import { countWord } from '../../components/Explainer'
import { InfoBubble, WithBubble } from '../../components/InfoBubble'
import { askOrder } from './coverage'
import { CoverageMap, Flagged } from './CoverageMap'
import { NoticeLine, Questions } from './Questions'
import { ThresholdPanel } from './Threshold'
import { listed, MODEL_LINE, qnum, readable } from './words'

const kb = (bytes: number) => `${Math.max(1, Math.round(bytes / 1024))} KB`
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function FromDocument({ script, session, banner }: { script: Script; session: Session; banner?: ReactNode }) {
  const { bridge, details, refresh, view } = useApp()
  const [sources, setSources] = useState(session.sources)
  const [coverage, setCoverage] = useState<Coverage>()
  const [suf, setSuf] = useState<Sufficiency>()
  const [asking, setAsking] = useState(false)
  const [extractors, setExtractors] = useState<Preflight['extractors']>()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string>()
  // A file Start's Add a document had refused: the reason, shown on arrival (the session was already made).
  const [problem, setProblem] = useState<string | undefined>(view.name === 'session' && view.id === session.id ? view.notice : undefined)
  const id = session.id
  const types = readable(extractors)
  // The sidecar lets a document go only before a draft is made from it.
  const canRemove = stopIndex(session.stop) < stopIndex('draft')

  useEffect(() => { bridge.invoke('app.preflight').then((p) => setExtractors(p.extractors), () => undefined) }, [bridge])

  // After a decision, a document added or taken out stales it: read the session again, so the Draft stop says so (D60).
  const reread = async () => { if (session.decision_state !== 'none') await refresh().catch(() => undefined) }

  async function run(work: () => Promise<void>, fallback: string) {
    setBusy(true)
    setProblem(undefined)
    try { await work() } catch (e) { setProblem((e as { message?: string })?.message ?? fallback) } finally { setBusy(false) }
  }

  const add = () => run(async () => {
    const s = await bridge.invoke('sessions.addSources', { id })
    if (s.sources.length > sources.length) {
      setSources(s.sources)
      setCoverage(undefined)
      setStatus(`Added ${s.sources.length - sources.length === 1 ? s.sources.at(-1)!.name : `${s.sources.length - sources.length} documents`}.`)
      await reread()
    }
  }, 'The document wasn’t added. Try again; if no window opened to choose it, restart PRD Builder.')

  const remove = (f: FileEntry) => run(async () => {
    setSources((await bridge.invoke('sessions.removeSource', { id, source_id: f.id })).sources)
    setCoverage(undefined)
    setStatus(`Removed ${f.name}.`)
    await reread()
  }, 'The document wasn’t removed. Try again.')

  const read = () => run(async () => {
    const p = await bridge.invoke('sessions.preview', { id })
    if (!p.coverage) throw { message: 'The document was read, but nothing came back about what it covers. Read it again; if that fails, restart PRD Builder.' }
    setSuf(await bridge.invoke('sufficiency.state', { id }))
    setCoverage(p.coverage)
    setStatus(`Document read: covers ${p.coverage.covered.length} of ${p.coverage.total} sections`)
  }, 'The document couldn’t be read. Check that it opens on this computer, then read it again.')

  // The questions the document leaves open (D25), and any the information threshold still needs (a section can be there
  // with too little in it), in the script's order.
  const askFor = (c: Coverage) => [...new Set([...askOrder(c), ...(suf?.threshold.blocking ?? [])])].sort((a, b) => qnum(a) - qnum(b))
  if (asking && coverage) {
    const ask = askFor(coverage)
    return (
      <Questions
        script={script} session={{ ...session, sources }} order={ask} start="guided" switchable={false} noticeScreen={false} banner={banner}
        title="The missing questions"
        intro={`Your document doesn’t answer these, so they’re asked here. ${cap(countWord(ask.length))} questions, a minute or two. ${MODEL_LINE}`}
      />
    )
  }

  const ask = coverage ? askFor(coverage) : []
  return (
    <>
      <NoticeLine text={script.notice} />
      {banner}
      <h1 className="mt-8 text-h1 font-bold text-anchor">Tell us about the idea</h1>
      <p className="prose-measure mt-3">Add the document the idea is written in. Reading it takes seconds; then only the questions it leaves open are asked.</p>

      <section aria-labelledby="doc-files" className="mt-10">
        {/* The list and its Remove buttons, with one bubble beside the heading; the buttons below have their own. */}
        <div data-bubble="tell.document">
          <div className="flex items-center gap-1">
            <h2 id="doc-files" className="text-h2 font-bold text-anchor">Your document</h2>
            <InfoBubble id="tell.document" className="-my-2.5" />
          </div>
          {sources.length === 0 ? (
            <p className="prose-measure mt-3 border-t border-rule pt-3">No document added yet. Add the {types.list} file the idea is written in; a window opens to choose it.</p>
          ) : (
            <ul className="mt-3 max-w-[52rem] border-t border-rule">
              {sources.map((f) => (
                <li key={f.id} className="flex items-center gap-3 border-b border-rule py-3">
                  <FileText aria-hidden size={20} className="shrink-0 text-anchor" />
                  <span className="min-w-0 font-bold break-words text-anchor">{f.name}</span>
                  <span className="ml-auto shrink-0 text-caption text-ink-quiet numerals">{kb(f.bytes)}</span>
                  {canRemove && <Button data-bubble-control="tell.document" kind="tertiary" className="shrink-0" aria-label={`Remove ${f.name}`} disabled={busy} onClick={() => void remove(f)}>Remove</Button>}
                </li>
              ))}
            </ul>
          )}
        </div>
        {extractors && types.cannot.map((t) => <p key={t} className="prose-measure mt-3 text-caption text-ink-quiet">{t}</p>)}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          {sources.length === 0 && <WithBubble id="tell.add"><Button kind="primary" onClick={() => void add()} disabled={busy}><Paperclip aria-hidden size={18} />Add a document</Button></WithBubble>}
          {sources.length > 0 && !coverage && <WithBubble id="tell.read"><Button kind="primary" onClick={() => void read()} disabled={busy}>Read document</Button></WithBubble>}
          {sources.length > 0 && <WithBubble id="tell.add"><Button kind="secondary" onClick={() => void add()} disabled={busy}><Paperclip aria-hidden size={18} />Add another document</Button></WithBubble>}
        </div>
        <div aria-live="polite">{status && <p className="mt-3 font-bold text-anchor">{status}</p>}</div>
        {problem && <Band kind="error" className="mt-4">{problem}</Band>}
      </section>

      {coverage && (
        <section aria-labelledby="doc-covers" className="mt-16">
          <h2 id="doc-covers" className="text-h2 font-bold text-anchor">What your document covers</h2>
          <p className="prose-measure mt-3">It covers {coverage.covered.length} of the {coverage.total} sections a PRD needs. The rest are shown with the question that fills each one, where there is one.</p>
          <div className="mt-8"><CoverageMap coverage={coverage} details={details} /></div>
          <Flagged anomalies={coverage.anomalies} />
          {suf && <ThresholdPanel suf={suf} level={3} at="tell" id="doc-threshold" bubble="tell.threshold" className="mt-12" />}
          <div className="mt-12">
            <p className="prose-measure">
              {cap(countWord(ask.length))} questions fill the gaps: question{ask.length > 1 ? 's' : ''} {listed(ask.map((q) => String(qnum(q))))}. Question 6, on decisions about people, is always asked.
            </p>
            <WithBubble id="tell.missing" className="mt-4 w-full sm:w-auto">
              <Button kind="primary" className="w-full sm:w-auto" onClick={() => setAsking(true)}>Answer the missing questions</Button>
            </WithBubble>
          </div>
        </section>
      )}
    </>
  )
}
