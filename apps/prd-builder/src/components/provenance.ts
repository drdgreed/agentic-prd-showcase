// "Ink and pencil" (design record §7): where each line of an agent document came
// from. The Assembler tags every substantive statement `[SRC §x]` or `[draft]`
// (stage_runner.py), and leaves names it must not fill as `[open]`. This remark
// plugin finds those tags in text, wraps the words they tag — back to the start of
// the sentence, the previous tag, or the start of the block — in a span that says
// which it is, and removes the tag from the running text. Everything it makes is a
// span with data attributes and plain text children: no HTML, links or images.
//
// Three things it does so a document's opening reads as written (D57, David: "the text is mashed together"):
// - A tag that is mentioned, not used — "[SRC §x] = grounded in the source", or one with a placeholder such as
//   [SRC interview qN] — stays as written: the templates' Provenance line explains the tags with such examples.
// - Field lines ("**Version:** … [draft]", then "**Set index:** …" on the next line of the same paragraph) become a
//   paragraph each, as the template lays them out, instead of running together.
// - With Details on, a block's raw tags are gathered, in order, out of its words: a paragraph's (a list item's, a
//   quote's) or a heading's into one column beside it (a grid row), a table cell's into a stack under its words. There
//   they stack and wrap and can never overlap (D60: inline in a cell or a heading, a tag that wrapped sat over the next).
//
// A tag's word shown in the text ("[draft]" after another tag, or after a bold lead) keeps the space the source had
// before it: "controller [SRC q2] [draft]" reads "controller [draft]", never "controller[draft]" (D60).

export type ProvKind = 'src' | 'draft' | 'open'

export interface ProvTag { kind: ProvKind; raw: string; tip: string }

// [SRC …], [draft], [draft — q4], [draft; SRC interview q7], [open], [open — OQ-2]
export const TAG_RE = /\[(SRC|draft|open)(?:[\s;:,—–-][^\]\n]*)?\]/g

const questions = (s: string): string[] => [...s.matchAll(/\bq(\d+)\b/g)].map((m) => m[1]!)
const joined = (xs: string[]): string => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

export function parseTag(raw: string): ProvTag {
  const body = raw.slice(1, -1)
  if (body.startsWith('SRC')) {
    const rest = body.slice(3).trim()
    const qs = questions(rest)
    let tip = 'From the source'
    if (/interview/i.test(rest) && qs.length === 1) tip = `From your answer to question ${qs[0]}`
    else if (/interview/i.test(rest) && qs.length > 1) tip = `From your answers to questions ${joined(qs)}`
    else if (/interview/i.test(rest)) tip = 'From your answers'
    else {
      const section = rest.match(/§\s*([^\s,;\]]+)/)?.[1]
      if (section && /^W0\b/.test(rest)) tip = `From the intake record, section ${section}`
      else if (section) tip = `From the source, section ${section}`
    }
    return { kind: 'src', raw, tip }
  }
  if (body.startsWith('draft')) {
    const qs = questions(body)
    const from = qs.length === 1 ? ` from your answer to question ${qs[0]}` : qs.length > 1 ? ` from your answers to questions ${joined(qs)}` : ''
    return { kind: 'draft', raw, tip: `Drafted${from}. ${confirmer(body.slice(5))}` }
  }
  return { kind: 'open', raw, tip: 'Left open. A named person fills this in; the app never does.' }
}

/** Who confirms a drafted statement: the owner the tag names ("[draft — Risk Officer confirms]"), else a named person. */
function confirmer(rest: string): string {
  const confirms = /(?:^|[—–;:,-])\s*(?:the\s+)?([A-Z][A-Za-z ]*?)\s+confirms\b/.exec(rest)?.[1]
  const decides = /\b(?:decided|done|set|confirmed) by (?:the\s+)?([A-Z][A-Za-z ]*?)\s*(?=$|[;,.—–])/.exec(rest)?.[1]
  const owner = (confirms ?? decides)?.trim()
  if (!owner) return 'A named person confirms.'
  const who = /^(Legal|[A-Z]{2,})$/.test(owner) ? owner : `The ${owner}`
  return `${who} ${confirms ? 'confirms' : 'decides'}.`
}

// The small slice of mdast this plugin touches (the full types are a dependency of
// react-markdown; they are not imported so the plugin stands on its own).
interface MdNode {
  type: string
  value?: string
  children?: MdNode[]
  data?: { hName?: string; hProperties?: Record<string, string> }
}

/** Where a tag sits decides how its block lays out the raw tags with Details on: a column beside a paragraph or a
 *  heading (block, heading), or a stack under a table cell's words (table). */
export type ProvWhere = 'block' | 'table' | 'heading'

// A tag mentioned rather than used: followed by "=" (a definition), or holding a placeholder (§x, qN, FN, W0-N).
const DEFINES = /^\s*=/
const PLACEHOLDER = /§\s*[xN]\b|\b[qF]N\b|-N\b/
export const isMention = (raw: string, after: string): boolean => DEFINES.test(after) || PLACEHOLDER.test(raw)

// A tag that is the value itself — nothing before it, or a label ending in ':' ("Sponsor: [open]") — shows its own
// word inline, in every mode, so an open or drafted value is never hidden behind Details.
const TAG_WORD: Record<ProvKind, string> = { src: 'From the source', draft: '[draft]', open: '[open]' }
const SENTENCE_END = /[.!?]["”’')\]]*\s+/g
const LEAD = /^[\s·,;:—–-]+/

export function remarkProvenance() {
  return (tree: MdNode) => {
    fieldLines(tree)
    walk(tree, 'block')
    gather(tree)
  }
}

function walk(node: MdNode, where: ProvWhere): void {
  if (!node.children) return
  const here: ProvWhere = node.type === 'tableCell' ? 'table' : node.type === 'heading' ? 'heading' : where
  for (const child of node.children) walk(child, here)
  if (node.children.some((c) => c.type === 'text' && hasTag(c.value ?? ''))) node.children = wrap(node.children, here)
}

const TAG_TEST = new RegExp(TAG_RE.source)
const hasTag = (s: string): boolean => TAG_TEST.test(s)

/** A line break inside a paragraph followed by a bold label ("**Set index:**") starts a new paragraph: the field
 *  lines at the top of every document of the set are one paragraph in Markdown but separate lines in the template. */
function fieldLines(node: MdNode): void {
  if (!node.children) return
  node.children = node.children.flatMap((c) => (c.type === 'paragraph' ? splitFields(c) : [c]))
  for (const c of node.children) if (c.type !== 'paragraph') fieldLines(c)
}

const isLabel = (n: MdNode | undefined): boolean => n?.type === 'strong' && /:\s*$/.test(textOf(n))

function splitFields(p: MdNode): MdNode[] {
  const kids = p.children ?? []
  const groups: MdNode[][] = [[]]
  kids.forEach((c, i) => {
    const next = kids[i + 1]
    const value = c.value ?? ''
    if (c.type === 'text' && /\n\s*$/.test(value) && isLabel(next)) {
      const kept = value.replace(/\s*\n\s*$/, '')
      if (kept) groups.at(-1)!.push({ ...c, value: kept })
      groups.push([])
    } else if (c.type === 'break' && isLabel(next)) groups.push([])
    else groups.at(-1)!.push(c)
  })
  if (groups.length < 2) return [p]
  return groups.filter((g) => g.length).map((children, i) => ({
    ...p, children, ...(i > 0 ? { data: { ...(p.data ?? {}), hProperties: { ...(p.data?.hProperties ?? {}), dataLine: 'field' } } } : {})
  }))
}

// The blocks that hold words: every tag sits in one of them (a list item's or a quote's words are paragraphs).
const BLOCKS: Record<string, ProvWhere> = { paragraph: 'block', heading: 'heading', tableCell: 'table' }

/** With the tags wrapped, each block's raw tags leave the running text for one container after its words: the row is
 *  [the words, the tags], laid out by the viewer as two columns (a paragraph or a heading, Details on, wide screens)
 *  or the tags under the words (narrower, and always in a table cell). No raw tag is left inline, where one that wraps
 *  could sit over the next (D60). */
function gather(node: MdNode): void {
  if (!node.children) return
  for (const c of node.children) gather(c)
  const where = BLOCKS[node.type]
  if (!where) return
  const notes: MdNode[] = []
  const take = (n: MdNode): void => {
    if (!n.children) return
    n.children = n.children.filter((k) => {
      if (k.type === 'provenanceNote') { notes.push(k); return false }
      take(k)
      return true
    })
  }
  take(node)
  if (!notes.length) return
  const part = (type: string, prop: string, children: MdNode[]): MdNode => ({ type, children, data: { hName: 'span', hProperties: { [prop]: where } } })
  node.children = [part('provenanceRow', 'dataProvRow', [part('provenanceBody', 'dataProvBody', node.children ?? []), part('provenanceNotes', 'dataProvNotes', notes)])]
}

function wrap(children: MdNode[], where: ProvWhere): MdNode[] {
  const out: MdNode[] = []
  let start = 0
  for (const child of children) {
    const value = child.value ?? ''
    if (child.type !== 'text' || !hasTag(value)) { out.push(child); continue }
    let last = 0
    let gap = false
    for (const m of value.matchAll(TAG_RE)) {
      if (isMention(m[0], value.slice((m.index ?? 0) + m[0].length))) continue  // kept as written, in the text
      const between = value.slice(last, m.index)
      const before = between.replace(/\s+$/, '')
      // The source's space before the tag (or before the tag it is written against, "[SRC q1][draft]"): kept when the
      // tag's word stays in the text, so it never runs into the word, the bracket or the tag before it (D60).
      gap = between ? between.length > before.length : gap && last > 0
      if (before) out.push({ type: 'text', value: before })
      const tag = parseTag(m[0])
      const span = takeSpan(out, start)
      if (/:$/.test(span.map(textOf).join('').trim())) {
        out.push(...span, { type: 'text', value: ' ' })
        out.push(provNode([], tag, where))
      } else if (shownAsWord(span) && tag.kind !== 'open') {
        // B78 (David, 2026-11-16): the underline says it, so the bracketed word is not printed. A tag right after another
        // adds nothing to print; one after a label that ends a sentence ("**Personas.** [draft]") underlines the label.
        // With nothing before it, the tag is the value itself and shows its word, as [open] always does.
        const before = lastWords(out)
        if (before && (before.type === 'provenanceNote' || before.type === 'provenance') && !wordOnly(out[out.lastIndexOf(before) - (before.type === 'provenanceNote' ? 1 : 0)])) { /* its underline stays */ }
        else if (before && before.type !== 'text' && before.type !== 'break' && SENTENCE_LABEL.test(textOf(before))) {
          out.splice(out.lastIndexOf(before), 1)
          out.push(provNode([before], tag, where))
        } else {
          if (gap && !endsInSpace(out)) out.push({ type: 'text', value: ' ' })
          out.push(provNode(span, tag, where))
        }
      } else if (shownAsWord(span)) {
        if (gap && !endsInSpace(out)) out.push({ type: 'text', value: ' ' })
        out.push(provNode(span, tag, where))
      } else out.push(provNode(span, tag, where))
      out.push(noteNode(tag, where))
      start = out.length
      last = (m.index ?? 0) + m[0].length
    }
    const rest = value.slice(last)
    if (rest) out.push({ type: 'text', value: rest })
  }
  return out
}

// Remove and return the tail of `out` (not before `start`) that the tag covers:
// back to the last sentence end, or a node that itself ends a sentence.
function takeSpan(out: MdNode[], start: number): MdNode[] {
  let i = out.length
  while (i > start) {
    const node = out[i - 1]!
    if (node.type === 'text') {
      const v = node.value ?? ''
      let cut = -1
      for (const m of v.matchAll(SENTENCE_END)) cut = (m.index ?? 0) + m[0].length
      if (cut > 0) {
        out[i - 1] = { type: 'text', value: v.slice(0, cut) }
        const tail = v.slice(cut)
        const span = out.splice(i)
        return tail ? [{ type: 'text', value: tail }, ...span] : span
      }
    } else if (node.type === 'break' || /[.!?]["”’')\]]*$/.test(textOf(node))) break
    i -= 1
  }
  const span = out.splice(i)
  // Separators such as "·" or ", " left over from a previous tag stay outside the span.
  const first = span[0]
  if (first?.type === 'text') {
    const lead = (first.value ?? '').match(LEAD)?.[0] ?? ''
    if (lead) {
      out.push({ type: 'text', value: lead })
      const kept = (first.value ?? '').slice(lead.length)
      if (kept) span[0] = { type: 'text', value: kept }
      else span.shift()
    }
  }
  return span
}

const textOf = (n: MdNode): string => n.value ?? (n.children ?? []).map(textOf).join('')

/** No words of its own to mark: the tag shows its own word in the text (TAG_WORD). */
const shownAsWord = (span: MdNode[]): boolean => span.every((n) => !textOf(n).trim())

const SENTENCE_LABEL = /[.!?]["”’')\]]*$/

/** A tag whose own word is all it shows (a value, not underlined words): it carries nothing for the next tag to share. */
const wordOnly = (n: MdNode | undefined): boolean => n?.type === 'provenance' && (n.children ?? []).length === 1 && Object.values(TAG_WORD).includes(textOf(n))

/** The last node that holds words (a space alone does not). */
function lastWords(out: MdNode[]): MdNode | undefined {
  for (let i = out.length - 1; i >= 0; i -= 1) {
    const n = out[i]!
    if (n.type === 'text' && !(n.value ?? '').trim()) continue
    return n
  }
  return undefined
}

/** The text so far ends in a space, or there is none: nothing to keep apart. */
const endsInSpace = (out: MdNode[]): boolean => {
  const last = out.at(-1)
  return !last || /\s$/.test(textOf(last)) || last.type === 'break'
}

function provNode(span: MdNode[], tag: ProvTag, where: ProvWhere): MdNode {
  return {
    type: 'provenance',
    children: shownAsWord(span) ? [{ type: 'text', value: TAG_WORD[tag.kind] }] : span,
    data: { hName: 'span', hProperties: { dataProv: tag.kind, dataTip: tag.tip, dataWhere: where } }
  }
}

function noteNode(tag: ProvTag, where: ProvWhere): MdNode {
  return { type: 'provenanceNote', children: [{ type: 'text', value: tag.raw }], data: { hName: 'span', hProperties: { dataProvNote: tag.kind, dataWhere: where } } }
}
