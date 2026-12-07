// The print page: main loads it in a hidden, sandboxed window and prints it to PDF.
// It renders a file's Markdown with the app's own safe renderer (D19: no raw HTML,
// links as text, no images), under the header. The Markdown comes from main
// through the print preload; this page never reads a file or a path.
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import '../styles.css'
import './print.css'
import logo from '../assets/logo-indigo.png'
import { Markdown } from '../components/Markdown'

interface PrintJob { markdown: string; title: string; rehearsal: boolean }
declare global {
  interface Window { prdPrint?: { job(): Promise<PrintJob>; rendered(): void } }
}

function Page({ job }: { job: PrintJob }) {
  return (
    <article className="print-page">
      <header className="flex items-center justify-between border-b-4 border-anchor pb-3">
        <img src={logo} alt="Agentic Governance" className="h-8 w-auto min-w-[72px]" />
        <span className="text-caption text-ink-quiet">{job.title}</span>
      </header>
      {job.rehearsal && (
        <p className="mt-3 border-l-4 border-alert bg-surface-alert px-3 py-1 text-caption font-bold text-alert">
          REHEARSAL — not a real draft.
        </p>
      )}
      <Markdown text={job.markdown} />
    </article>
  )
}

async function main() {
  const bridge = window.prdPrint
  const root = document.getElementById('root')
  if (!bridge || !root) return
  const job = await bridge.job()
  flushSync(() => createRoot(root).render(<Page job={job} />))
  await Promise.all([...document.images].map((i) => i.decode().catch(() => undefined)))
  await document.fonts.ready
  bridge.rendered()
}

void main()
