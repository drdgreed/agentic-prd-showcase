// What a decision is recorded against, shown where it is taken (C3, D16): on the interview doors the exact intake
// record, word for word, open by default and never behind Details; on the document doors the documents and answers
// the go-ahead's fingerprint covers. Shown at the Brief and in the Decision preview.
import { ChevronDown, FileText } from 'lucide-react'
import type { Preview, Session } from '../../../shared/bridge'
import { useApp } from '../../app/context'
import { Markdown } from '../../components/Markdown'
import { listed } from './format'

/** The agent's own "# Title" line becomes a heading under the page's, so the page keeps one h1. */
function split(md: string): { title?: string; body: string } {
  const m = /^#\s+(.+)\n/.exec(md.trimStart())
  return m ? { title: m[1]!.trim(), body: md.trimStart().slice(m[0].length) } : { body: md }
}

/** `followups`: how many follow-up questions of the check for missing information the fingerprint covers. */
export function DecidedOn({ session, preview, followups = 0, className = '' }: { session: Session; preview: Preview; followups?: number; className?: string }) {
  const { details } = useApp()
  if (preview.packet_md) {
    const packet = split(preview.packet_md)
    return (
      <details open className={`group border-t border-rule pt-4 ${className}`}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-h2 font-bold text-anchor">
          The intake record the decision is on
          <ChevronDown aria-hidden size={22} className="shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <p className="prose-measure mt-1 text-caption text-ink-quiet">
          Exactly what the approver decides on, word for word. Its fingerprint goes into the decision record.
          {details && preview.packet_sha256 && <> <span className="break-all text-ink numerals">{preview.packet_sha256}</span></>}
        </p>
        <div className="mt-4 border-l-4 border-rule-strong bg-surface-quiet px-4 py-4 sm:px-6">
          {packet.title && <h3 className="text-h3 text-ink">{packet.title}</h3>}
          <Markdown text={packet.body} />
        </div>
      </details>
    )
  }
  if (!preview.request_sha256) return null
  const answered = session.answers.map((a) => a.qid.replace(/^q/, ''))
  return (
    <section aria-labelledby="decided-on" className={`border-t border-rule pt-4 ${className}`}>
      <h2 id="decided-on" className="text-h2 font-bold text-anchor">What the go-ahead is on</h2>
      <p className="prose-measure mt-2">The go-ahead is recorded against these documents and answers. If either changes, it has to be given again.</p>
      <ul className="mt-3 max-w-[40rem] border-t border-rule">
        {session.sources.map((f) => (
          <li key={f.id} className="flex items-center gap-3 border-b border-rule py-2 text-ui">
            <FileText aria-hidden size={18} className="shrink-0 text-anchor" /><span className="min-w-0 break-words">{f.name}</span>
          </li>
        ))}
        {answered.length > 0 && <li className="border-b border-rule py-2 text-ui">Your answer{answered.length > 1 ? 's' : ''} to question{answered.length > 1 ? 's' : ''} {listed(answered)}</li>}
        {followups > 0 && <li className="border-b border-rule py-2 text-ui">The {followups === 1 ? 'follow-up question' : `${followups} follow-up questions`} of the check for missing information, and how {followups === 1 ? 'it was' : 'each was'} settled</li>}
      </ul>
      {details && <p className="mt-2 text-caption break-all text-ink-quiet numerals">Fingerprint: {preview.request_sha256}</p>}
    </section>
  )
}
