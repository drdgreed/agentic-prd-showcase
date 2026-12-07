// The document viewer, opened from Files. Agent output is untrusted, so Markdown
// goes through the safe renderer (D19) with "ink and pencil" on: a legend at the
// top says how to read the underlines, and Details shows the raw tags in the margin.
import { useEffect, useState } from 'react'
import { ChevronLeft, CircleDashed, PencilLine, Quote } from 'lucide-react'
import type { CheckRow, ExportFormat, FileEntry, Result } from '../../../shared/bridge'
import { useApp } from '../../app/context'
import { Band } from '../../components/Band'
import { JumpToSummary } from '../../components/JumpToSummary'
import { Button } from '../../components/Button'
import { WithBubble } from '../../components/InfoBubble'
import { Markdown } from '../../components/Markdown'
import { breakParts } from '../../components/longTokens'
import { TAG_RE } from '../../components/provenance'
import { DRAFT_STATES, exampleFile, formatsOf } from './files'
import { SaveMenu, type SaveFormat } from './SaveMenu'
import { GateReport, isGateReport, parseGate } from './GateReport'
import { isReaderTest, parseReader, ReaderReport } from './ReaderReport'
import { FieldError, InlineStatus, Watermark } from './ui'

interface Props {
  file: FileEntry
  reader: string
  rehearsal: boolean
  /** What Save may offer for this file. */
  formats?: readonly ExportFormat[]
  onBack: () => void
  /** Where Back goes, in words. */
  backLabel?: string
  onSave: (format: SaveFormat) => Promise<{ ok: boolean; text: string }>
  /** Where it was opened from, which its Back and Save bubbles say (B7). */
  from?: 'files' | 'draft'
  /** The draft's quality checks, whose plain names the gate report uses (the same ones the Checks section shows). */
  checks?: readonly CheckRow[]
}

export function Viewer({ file, reader, rehearsal, formats, onBack, backLabel = 'Back to your files', onSave, from = 'files', checks }: Props) {
  const { bridge, session, details, setNested } = useApp()
  // Its own way back, one level up, stands in for the app's Back to sessions while it is open (D47).
  useEffect(() => { setNested(true); return () => setNested(false) }, [setNested])
  const [doc, setDoc] = useState<Result<'files.read'>>()
  const [error, setError] = useState<string>()
  const [status, setStatus] = useState<{ ok: boolean; text: string }>()

  useEffect(() => {
    window.scrollTo(0, 0)
    bridge.invoke('files.read', { id: session!.id, file_id: file.id }).then(setDoc, (e: { message?: string }) => setError(e.message ?? 'This file could not be opened. Go back to your files and open it again.'))
  }, [bridge, session, file.id])

  // The reader test's results read as questions and verdicts, not JSON, when the whole file is the Assembler's shape.
  // Found by its name: the sidecar's file ids are hashes, so only the mock has a fixed one.
  const readerTest = doc && doc.kind === 'json' && !doc.truncated && isReaderTest(file) ? parseReader(doc.text) : undefined

  // The gate report reads as checks the same way (B78); it too is found by its name, and a file of another shape is shown as written.
  const gateReport = doc && doc.kind === 'json' && !doc.truncated && isGateReport(file) ? parseGate(doc.text) : undefined
  // Details shows the file as written under the plain view (the reader test has none: its words carry all it holds).
  const raw = <pre className="max-w-full border-l-4 border-rule-strong bg-surface-quiet p-4 text-caption whitespace-pre-wrap [overflow-wrap:anywhere] text-ink"><PlainText text={doc?.text ?? ''} /></pre>

  return (
    <article className="max-w-[76rem]" aria-labelledby="viewer-title">
      {rehearsal && <Watermark />}
      <WithBubble id={from === 'draft' ? 'draft.viewBack' : 'files.viewBack'} className="-ml-1">
        <Button kind="tertiary" onClick={onBack}><ChevronLeft aria-hidden size={18} />{backLabel}</Button>
      </WithBubble>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h1 id="viewer-title" className="text-h1 font-bold text-anchor">{file.name}</h1>
          <p className="mt-2 text-ui text-ink-quiet">{reader}.{rehearsal ? ` ${exampleFile(file, session!.product, session!.door)}` : ''}{file.partial ? ` ${stoppedWords(file)}` : ''}</p>
        </div>
        {(formats ?? formatsOf(file)).length > 0 && <SaveMenu formats={formats ?? formatsOf(file)} kind="primary" what={file.name} bubble={from === 'draft' ? 'draft.viewSave' : 'files.viewSave'} onSave={(f) => void onSave(f).then(setStatus)} />}
      </div>
      {status && (status.ok ? <InlineStatus className="mt-3">{status.text}</InlineStatus> : <FieldError>{status.text}</FieldError>)}

      {/* views.py's notice opens every document, as it opens every export (A11, B3). */}
      {doc?.notice && <Band kind="notice" className="mt-6"><p>{doc.notice}</p></Band>}
      {/* The legend explains underlines, so only a document that has tags gets it (the reader's answers have none). */}
      {doc?.kind === 'md' && new RegExp(TAG_RE.source).test(doc.text) && <Legend details={details} />}
      {error && <Band kind="error" className="mt-8">{error}</Band>}
      {!doc && !error && <p aria-busy className="mt-8 text-ink-quiet">Opening {file.name}…</p>}
      {doc && (
        <div className={'mt-6 overflow-x-clip ' + (details && doc.kind === 'md' ? 'lg:pr-60' : '')}>
          {readerTest ? <ReaderReport data={readerTest} details={details} /> : gateReport
            ? <>
                <GateReport data={gateReport} plain={(n) => checks?.find((c) => c.name === n)?.plain} details={details} />
                {details && <div className="mt-10 max-w-[56rem]"><h2 className="text-ui font-bold text-anchor">The file as written</h2><div className="mt-2">{raw}</div></div>}
              </>
            : doc.kind === 'md'
              ? <Markdown provenance details={details} text={doc.text} />
              : raw}
        </div>
      )}
      {doc?.truncated && <p className="prose-measure mt-8 border-t border-rule pt-4 text-ui">This is the start of a long file. Save it to read the rest.</p>}
      <JumpToSummary id="viewer-end" />
    </article>
  )
}

function Legend({ details }: { details: boolean }) {
  return (
    <section aria-label="How to read this document" className="mt-8 max-w-[56rem] border-y border-rule py-4">
      <h2 className="text-ui font-bold text-anchor">Where each line came from</h2>
      <ul className="mt-2 grid gap-2 text-ui md:grid-cols-2 md:gap-x-8 xl:grid-cols-3">
        <li className="flex gap-3">
          <Quote aria-hidden size={20} className="mt-0.5 shrink-0 text-anchor" />
          <span><span className="underline decoration-link decoration-2 underline-offset-[5px]">Solid underline</span>: from your answers or a source document.</span>
        </li>
        <li className="flex gap-3">
          <PencilLine aria-hidden size={20} className="mt-0.5 shrink-0 text-anchor" />
          <span><span className="underline decoration-rule-strong decoration-dotted decoration-2 underline-offset-[5px]">Dotted underline</span>: drafted, for a named person to confirm.</span>
        </li>
        <li className="flex gap-3">
          <CircleDashed aria-hidden size={20} className="mt-0.5 shrink-0 text-anchor" />
          <span><span className="rounded-control bg-surface-attention px-1">[open]</span>: left open. A named person fills it in; the app never does.</span>
        </li>
      </ul>
      <p className="mt-3 text-caption text-ink-quiet">
        Point at an underlined line, or move to it with Tab, to see which answer or section it came from.
        {details ? ' The raw tags are in the margin.' : ' With Details on, the raw tags show in the margin.'}
      </p>
    </section>
  )
}

/** A plain-text or JSON file as written, with a place to break after each separator of a long path or ID (D60): on a
 *  phone, a folder path broke inside its 32-character session ID. A token with no separator breaks only where nothing
 *  else fits (the box's overflow-wrap). */
function PlainText({ text }: { text: string }) {
  const parts = breakParts(text)
  if (!parts) return <>{text}</>
  return <>{parts.map((p, i) => (p === null ? <wbr key={i} /> : p))}</>
}

/** A file of a draft that stopped: what happened to it (D43), else only that the draft stopped. */
function stoppedWords(file: FileEntry): string {
  const d = DRAFT_STATES.find((x) => x.state === file.draft_state)
  return d ? `${d.label}. ${d.one}` : 'From a draft that stopped before it finished.'
}
