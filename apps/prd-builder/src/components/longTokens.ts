// A path, an ID or a file name ("Vendor_invoice_triage_00_Index.md", "apps/prd-builder/service/effort.py") has no
// space to wrap at, so in a table it widened its column past the page, and the table scrolled sideways (D57). This
// remark plugin gives each such token — 16 characters or more with a _ / \ . : - or | inside — a place to break after
// each of those separators, and before an opening bracket inside it ("write(field=…"): an empty <wbr> element of its
// own making, never HTML from the document (D19). Inline code and fenced blocks get the same, and so do the viewer's
// plain-text and JSON files (PlainText, D60), where a folder path broke inside its 32-character session ID on a phone. The token's
// text is unchanged (a copy reads the same), and ordinary words keep their shape. A token with no separator at all,
// such as a hash, still breaks, but only where nothing else fits (the viewer's overflow-wrap), never at a tag.

interface MdNode {
  type: string
  value?: string
  children?: MdNode[]
  data?: { hName?: string; hProperties?: Record<string, string>; hChildren?: HastNode[] }
}

/** The two hast nodes this plugin makes for code: text, and an empty <wbr>. */
type HastNode = { type: 'text'; value: string } | { type: 'element'; tagName: 'wbr'; properties: Record<string, never>; children: [] }

const LONG = /\S{16,}/g
const JOINED = /[_/\\.:|-].|.\(/
const AT = /(?<=[_/\\.:|-])(?=.)|(?<=.)(?=\()/

/** The text in parts, a break place (null) after each separator of each long token; undefined when it has none. */
export function breakParts(value: string): (string | null)[] | undefined {
  const out: (string | null)[] = []
  let last = 0
  for (const m of value.matchAll(LONG)) {
    if (!JOINED.test(m[0])) continue
    out.push(value.slice(last, m.index))
    m[0].split(AT).forEach((part, i) => { if (i) out.push(null); out.push(part) })
    last = m.index! + m[0].length
  }
  if (!out.length) return undefined
  out.push(value.slice(last))
  return out.filter((p) => p === null || p)
}

export function remarkLongTokens() {
  return (tree: MdNode) => mark(tree)
}

const wbr = (): MdNode => ({ type: 'wordBreak', data: { hName: 'wbr' } })

/** The text with a <wbr> at each break place; undefined when it has none. */
function broken(value: string): MdNode[] | undefined {
  return breakParts(value)?.map((p) => (p === null ? wbr() : { type: 'text', value: p }))
}

/** Code keeps every character as written, its indentation included: the pieces go straight to the code element as hast
 *  (data.hChildren), never through Markdown's text handling, which trims the spaces that begin each line (review of
 *  D60: a YAML block's fields, and a folder tree, lost their indentation). A copy reads exactly as the source. */
function codeChildren(value: string): HastNode[] | undefined {
  return breakParts(value)?.map((p): HastNode => (p === null ? { type: 'element', tagName: 'wbr', properties: {}, children: [] } : { type: 'text', value: p }))
}

function mark(node: MdNode): void {
  if (!node.children) return
  node.children = node.children.flatMap((c) => {
    if (c.type === 'inlineCode' && c.value) {
      const kids = codeChildren(c.value)
      return [kids ? { ...c, data: { ...c.data, hChildren: kids } } : c]
    }
    // A fenced block (a CSV header, a rule pattern) wraps in place, at its separators first (D60). The code element
    // ends with a line break, as Markdown's own does.
    if (c.type === 'code' && c.value) {
      const kids = codeChildren(c.value + '\n')
      return [kids ? { ...c, data: { ...c.data, hChildren: kids } } : c]
    }
    if (c.type !== 'text' || !c.value) { mark(c); return [c] }
    return broken(c.value) ?? [c]
  })
}
