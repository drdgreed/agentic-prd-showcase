// Renders agent-written Markdown safely (D19, OWASP LLM05). The Assembler's output
// is untrusted: raw HTML is dropped, links are shown as their text (never followed),
// and images are not loaded. Tables (GFM) are kept because the sets are full of them.
//
// With `provenance` on, the Assembler's [SRC …] / [draft] / [open] tags become "ink
// and pencil" (design record §7): a solid underline on words from a source, a dotted
// one on drafted words, a Yellow mark on what is left open, a tooltip on hover or
// focus saying which, and — only with Details on — the raw tags beside their paragraph or
// heading, stacked in one column (D57: one per line, each wrapping, never overlapping),
// and under a table cell's words (D60). A tag that is the value itself shows its word
// ([open], [draft]) inline, after the space the source had before it. See provenance.ts.
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { MoveHorizontal } from 'lucide-react'
import { remarkLongTokens } from './longTokens'
import { remarkProvenance, type ProvKind } from './provenance'

const base: Components = {
  a: ({ children }) => <span className="underline decoration-rule-strong decoration-1 underline-offset-4">{children}</span>,
  img: ({ alt }) => (alt ? <span className="text-ink-quiet">[image: {alt}]</span> : null),
  h1: ({ children }) => <h1 className="relative mt-2 text-h1 font-bold text-anchor">{children}</h1>,
  h2: ({ children }) => <h2 className="relative mt-10 border-t border-rule pt-6 text-h2 font-bold text-anchor">{children}</h2>,
  h3: ({ children }) => <h3 className="relative mt-8 text-h3 text-ink-quiet">{children}</h3>,
  // A field line (the second and later lines of a document's opening, provenance.ts) sits close under the first.
  p: ({ node, children }) => <p className={'prose-measure relative break-words ' + (node?.properties?.['dataLine'] === 'field' ? 'mt-1' : 'mt-4')}>{children}</p>,
  ul: ({ children }) => <ul className="prose-measure mt-4 list-disc space-y-1 break-words pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="prose-measure mt-4 list-decimal space-y-1 break-words pl-6">{children}</ol>,
  li: ({ children }) => <li className="relative">{children}</li>,
  table: ({ children }) => <Table>{children}</Table>,
  // The last column keeps no space after it: a table no wider than the page did not fit by those 16px (D60).
  th: ({ children }) => <th className="border-b border-rule-strong py-2 pr-4 align-bottom font-bold text-anchor last:pr-0">{children}</th>,
  td: ({ children }) => <td className="border-b border-rule py-2 pr-4 align-top last:pr-0">{children}</td>,
  // A long path, ID or file name in code breaks only after its separators (remarkLongTokens), never mid-word (D57).
  code: ({ children }) => <code className="rounded-control bg-surface-quiet px-1 break-words">{children}</code>,
  // A fenced block wraps in place: no scroll box of its own inside the document (D57).
  pre: ({ children }) => <pre className="mt-4 max-w-full border-l-4 border-rule-strong bg-surface-quiet p-4 text-caption whitespace-pre-wrap [overflow-wrap:anywhere] [&>code]:bg-transparent [&>code]:p-0">{children}</pre>,
  blockquote: ({ children }) => <blockquote className="prose-measure mt-4 break-words border-l-4 border-rule-strong pl-4 text-ink-quiet">{children}</blockquote>
}

/** Sideways scroll only where it cannot be helped (D57). David: "there appear to be sliders, both horizontal and
 *  vertical, but they are not persistent or consistent". A table sat in a box that scrolled both ways: wider than the
 *  page it scrolled sideways behind an overlay scroll bar that showed only while scrolling, and a tooltip in its last
 *  row grew a vertical one. Now a table is laid out to the reading width with no scroll box: its words wrap, a long
 *  path, ID or file name breaks only after its separators (remarkLongTokens), and no column is narrower than 5rem or
 *  its longest word, so ordinary words are never split. Only a table that cannot fit even so — most often on a phone,
 *  a wide one at tablet width — scrolls, and only sideways: its scroll bar always shows (styles.css .table-scroll), a
 *  line above says "Scroll sideways to see the whole table.", and the box is a named region reachable with Tab. */
function Table({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(false)
  const cue = useId()
  useLayoutEffect(() => {
    const el = box.current
    const table = el?.firstElementChild as HTMLElement | null
    if (!el || !table) return
    // The table's own width against the reading width; making the box scroll does not change either.
    const look = () => setWide(table.offsetWidth > el.clientWidth + 1)
    look()
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(look) : undefined
    watch?.observe(el)
    watch?.observe(table)
    window.addEventListener('resize', look)
    return () => { watch?.disconnect(); window.removeEventListener('resize', look) }
  }, [])
  return (
    <div className="mt-6">
      {wide && (
        <p id={cue} className="mb-2 flex items-center gap-2 text-caption text-ink-quiet">
          <MoveHorizontal aria-hidden size={16} className="shrink-0" />Scroll sideways to see the whole table.
        </p>
      )}
      <div
        ref={box}
        data-table-scroll
        className={'max-w-full ' + (wide ? 'table-scroll overflow-x-auto overflow-y-hidden' : '')}
        {...(wide ? { role: 'region', tabIndex: 0, 'aria-label': 'Table, scrolls sideways', 'aria-describedby': cue } : {})}
      >
        <table className="w-full border-t-2 border-anchor text-left text-ui [&_td]:min-w-[5rem] [&_td]:break-words [&_th]:min-w-[5rem] [&_th]:break-words">
          {children}
        </table>
      </div>
    </div>
  )
}
// In a side panel (Help's guides, B32), a document's headings sit under the panel's title and the guide's own: ## is an
// h4, ### an h5.
const inPanel: Components = {
  h2: ({ children }) => <h4 className="mt-8 border-t border-rule pt-4 text-ui font-bold text-anchor">{children}</h4>,
  h3: ({ children }) => <h5 className="mt-6 text-ui font-bold text-ink">{children}</h5>
}

interface Props {
  text: string
  /** Show where each line came from (the document viewer). Off by default, so tags stay as written elsewhere. */
  provenance?: boolean
  /** With provenance, show each raw tag in the margin (Details on). */
  details?: boolean
  /** In a side panel: headings one level under the panel's (B32). */
  panel?: boolean
}

export function Markdown({ text, provenance = false, details = false, panel = false }: Props) {
  const components: Components = provenance
    ? {
        ...base,
        span: ({ node, children }) => {
          const p = node?.properties ?? {}
          if (typeof p['dataProv'] === 'string') return <Prov kind={p['dataProv'] as ProvKind} tip={String(p['dataTip'] ?? '')}>{children}</Prov>
          if (typeof p['dataProvNote'] === 'string') return details ? <span data-prov-note className="block break-words">{children}</span> : null
          // A block with tags: [its words, its tags]. Details off, the words alone, as before.
          const cell = p['dataProvRow'] === 'table' || p['dataProvNotes'] === 'table'
          if ('dataProvRow' in p) return details ? <span data-prov-row className={cell ? 'block' : ROW}>{children}</span> : <>{children}</>
          if ('dataProvBody' in p) return details ? <span className="min-w-0">{children}</span> : <>{children}</>
          if ('dataProvNotes' in p) return details ? <span data-prov-notes className={cell ? CELL_NOTES : NOTES}>{children}</span> : null
          return <span>{children}</span>
        }
      }
    : panel ? { ...base, ...inPanel } : base
  return (
    <div className="text-ink">
      <ReactMarkdown remarkPlugins={provenance ? [remarkGfm, remarkProvenance, remarkLongTokens] : [remarkGfm, remarkLongTokens]} skipHtml urlTransform={() => ''} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  )
}

// Ink and pencil (design record §7), and a third look for what is left open: a Yellow 25% mark with Charcoal text,
// no underline, so an open value never reads as drafted.
const MARK: Record<ProvKind, string> = {
  src: 'underline decoration-2 underline-offset-[5px] decoration-link decoration-solid',
  draft: 'underline decoration-2 underline-offset-[5px] decoration-rule-strong decoration-dotted',
  open: 'rounded-control bg-surface-attention px-1 text-ink'
}

function Prov({ kind, tip, children }: { kind: ProvKind; tip: string; children: ReactNode }) {
  const id = useId()
  return (
    <span
      tabIndex={0}
      aria-describedby={id}
      data-prov={kind}
      className={`group relative outline-offset-1 ${MARK[kind]}`}
    >
      {children}
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none absolute left-0 top-full z-10 mt-1 hidden w-max max-w-[min(20rem,80vw)] rounded-control bg-anchor px-2 py-1 text-caption font-normal text-white no-underline group-hover:block group-focus-visible:block"
      >
        {tip}
      </span>
    </span>
  )
}

// With Details on, a paragraph's raw tags were each placed absolutely in the margin at the height of their own line,
// so two on one line, or a paragraph's many, sat on top of each other (D57). Now they are gathered into one column
// beside the paragraph (a list item's, a quote's) or the heading: from lg, a second grid column 12rem wide, reaching
// into the margin the viewer keeps (lg:pr-60); narrower, a ruled list under the words. Each tag is its own line and
// wraps (a path or ID in it breaks after its separators); the row grows to fit them, so nothing overlaps and nothing
// runs together. A table cell's tags are a ruled list under its words: inline, a tag that wrapped over two lines sat
// across the next one (D60).
const ROW = 'block lg:-mr-[13.5rem] lg:grid lg:grid-cols-[minmax(0,1fr)_12rem] lg:gap-x-6'
const NOTES = 'mt-2 flex flex-col gap-1 border-l border-rule pl-3 text-caption font-normal text-ink-quiet no-underline lg:mt-0 lg:self-start'
const CELL_NOTES = 'mt-1 flex flex-col gap-1 border-l border-rule pl-2 text-caption font-normal text-ink-quiet no-underline'
