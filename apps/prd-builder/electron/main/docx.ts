// Markdown → Word, ported from workflow/md2docx.js as a function. Differences, all on
// purpose: no `features.updateFields` and no table of contents (Word asks to update
// fields on open); links become their text and images a "[image: …]" note, as in the
// app's viewer (D19); raw HTML is dropped; Arial and the colours; title, author and
// footer are parameters; page size follows the locale; the AI notice (files.read `notice`), when
// given, is the first line of the first page.
import {
  AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel, LevelFormat, Packer, PageNumber, Paragraph,
  ShadingType, Table, TableCell, TableRow, TabStopType, TextRun, WidthType
} from 'docx'

export interface DocxOptions { title: string; author: string; footer: string; pageSize?: 'A4' | 'Letter'; rehearsal?: boolean; notice?: string }

const FONT = 'Arial'
const MONO = 'Courier New'
const INDIGO = '1D1740'
const INK = '2A2C2C'
const QUIET = '545859'
const SURFACE = 'EAEBEB'
const RULE = 'D4D5D6'
const ALERT = '8E1000'
const PAGES = { Letter: { width: 12240, height: 15840 }, A4: { width: 11906, height: 16838 } }
const MARGIN = 1440

type Run = TextRun
type RunOpts = { size?: number; bold?: boolean; color?: string }

/** Text a reader sees: no HTML, links as their words, images as a note. */
export function plainInline(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/?[A-Za-z][^>]*>/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, (_m, alt: string) => (alt ? `[image: ${alt}]` : ''))
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
}

function inline(text: string, base: RunOpts = {}): Run[] {
  const runs: Run[] = []
  for (const p of plainInline(text).split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g)) {
    if (!p) continue
    if (p.startsWith('**') && p.endsWith('**')) runs.push(new TextRun({ text: p.slice(2, -2), ...base, bold: true }))
    else if (p.startsWith('`') && p.endsWith('`')) runs.push(new TextRun({ text: p.slice(1, -1), ...base, font: MONO, size: (base.size ?? 21) - 2 }))
    else if (p.startsWith('*') && p.endsWith('*') && p.length > 2) runs.push(new TextRun({ text: p.slice(1, -1), ...base, italics: true }))
    else runs.push(new TextRun({ text: p, ...base }))
  }
  return runs
}

const para = (text: string) => new Paragraph({ children: inline(text), spacing: { after: 120, line: 276 } })
const bullet = (text: string, level: number) => new Paragraph({ children: inline(text), numbering: { reference: 'bullets', level }, spacing: { after: 60, line: 276 } })
const numbered = (n: string, text: string) => new Paragraph({
  children: [new TextRun({ text: n + '\t' }), ...inline(text)], indent: { left: 540, hanging: 540 },
  tabStops: [{ type: TabStopType.LEFT, position: 540 }], spacing: { after: 60, line: 276 }
})
const hr = () => new Paragraph({ border: { bottom: { color: RULE, space: 1, style: BorderStyle.SINGLE, size: 6 } }, spacing: { after: 160 } })
const code = (lines: string[]) => lines.map((l) => new Paragraph({
  children: [new TextRun({ text: l.length ? l : ' ', font: MONO, size: 17 })],
  shading: { type: ShadingType.CLEAR, fill: SURFACE, color: 'auto' }, spacing: { after: 0, line: 240 }, indent: { left: 200, right: 200 }
}))

function heading(text: string, level: number): Paragraph {
  const h = level <= 2 ? HeadingLevel.HEADING_1 : level === 3 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3
  return new Paragraph({ text: plainInline(text).replace(/\*/g, ''), heading: h, spacing: { before: level <= 2 ? 360 : 240, after: 120 } })
}

function splitRow(line: string): string[] {
  let s = line.trim()
  if (s.startsWith('|')) s = s.slice(1)
  if (s.endsWith('|')) s = s.slice(0, -1)
  return s.split('|').map((c) => c.trim())
}

function table(rows: string[][], textWidth: number): Table {
  const ncol = rows[0]!.length
  const len = new Array<number>(ncol).fill(10)
  for (const r of rows) r.forEach((c, i) => { if (i < ncol) len[i] = Math.max(len[i]!, Math.min(c.replace(/\*\*|`/g, '').length, 60)) })
  const total = len.reduce((a, b) => a + b, 0)
  const widths = len.map((l) => Math.round((textWidth * l) / total))
  widths[widths.length - 1]! += textWidth - widths.reduce((a, b) => a + b, 0)
  const cell = (text: string, i: number, head: boolean) => new TableCell({
    width: { size: widths[i]!, type: WidthType.DXA }, margins: { top: 60, bottom: 60, left: 90, right: 90 },
    shading: head ? { type: ShadingType.CLEAR, fill: SURFACE, color: 'auto' } : undefined,
    children: [new Paragraph({ children: inline(text, head ? { size: 18, bold: true, color: INDIGO } : { size: 18 }), spacing: { after: 0, line: 240 } })]
  })
  const row = (r: string[], head: boolean) => new TableRow({ tableHeader: head, cantSplit: true, children: Array.from({ length: ncol }, (_, i) => cell(r[i] ?? '', i, head)) })
  return new Table({ width: { size: textWidth, type: WidthType.DXA }, columnWidths: widths, rows: [row(rows[0]!, true), ...rows.slice(1).map((r) => row(r, false))] })
}

function body(md: string[], textWidth: number, newPage = false): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = []
  let titleDone = false
  let i = 0
  while (i < md.length) {
    const line = md[i]!
    const t = line.trim()
    if (t.startsWith('```')) {
      const buf: string[] = []
      for (i++; i < md.length && !md[i]!.trim().startsWith('```'); i++) buf.push(md[i]!)
      i++
      out.push(...code(buf), new Paragraph({ spacing: { after: 120 } }))
      continue
    }
    if (t.startsWith('|')) {
      const rows: string[][] = []
      for (; i < md.length && md[i]!.trim().startsWith('|'); i++) {
        const cells = splitRow(md[i]!)
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells)
      }
      if (rows.length) out.push(table(rows, textWidth), new Paragraph({ spacing: { after: 120 } }))
      continue
    }
    if (t === '---' || t === '***') { out.push(hr()); i++; continue }
    const h = /^(#{1,6})\s+(.*)$/.exec(t)
    if (h) {
      if (h[1]!.length === 1 && !titleDone) {
        titleDone = true
        // In a set (newPage) each file's title starts a page and is an outline level 1 entry, so Word's navigation lists the files.
        out.push(new Paragraph({ children: [new TextRun({ text: plainInline(h[2]!), bold: true, size: 48, color: INDIGO, font: FONT })], spacing: { after: 240 },
          ...(newPage ? { pageBreakBefore: true, outlineLevel: 0 } : {}) }))
      } else out.push(heading(h[2]!, Math.max(2, h[1]!.length)))
      i++
      continue
    }
    const b = /^[-*+]\s+(.*)$/.exec(t)
    if (b) { out.push(bullet(b[1]!, line.length - line.trimStart().length >= 2 ? 1 : 0)); i++; continue }
    const n = /^(\d+)\.\s+(.*)$/.exec(t)
    if (n) { out.push(numbered(n[1]! + '.', n[2]!)); i++; continue }
    const q = /^>\s?(.*)$/.exec(t)
    if (q) { out.push(new Paragraph({ children: inline(q[1]!, { color: QUIET }), indent: { left: 360 }, spacing: { after: 80 } })); i++; continue }
    if (t === '' || !plainInline(t).trim()) { i++; continue }
    const buf = [t]
    for (i++; i < md.length; i++) {
      const nx = md[i]!.trim()
      if (nx === '' || /^(\||#|```|>|---$)/.test(nx) || /^[-*+]\s/.test(nx) || /^\d+\.\s/.test(nx) || /^\*\*[^*]+:\*\*/.test(nx) || /^\*\*[^*]+:\*\*/.test(t)) break
      buf.push(nx)
    }
    out.push(para(buf.join(' ')))
  }
  return out
}

/** The AI notice, set apart above everything else on the first page. */
const noticeLine = (text: string) => new Paragraph({
  children: [new TextRun({ text: text.replace(/\s+/g, ' ').trim(), italics: true, color: QUIET, size: 18 })],
  border: { left: { color: INDIGO, space: 8, style: BorderStyle.SINGLE, size: 18 } }, indent: { left: 160 }, spacing: { after: 240 }
})

function build(o: DocxOptions, children: (Paragraph | Table)[]): Promise<Buffer> {
  const page = PAGES[o.pageSize ?? 'Letter']
  const small = (text: string, color = QUIET, bold = false) => new TextRun({ text, size: 16, color, bold })
  const doc = new Document({
    creator: o.author,
    title: o.title,
    styles: {
      default: { document: { run: { font: FONT, size: 21, color: INK } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: 30, bold: true, color: INDIGO, font: FONT }, paragraph: { spacing: { before: 360, after: 120 }, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: 25, bold: true, color: INDIGO, font: FONT }, paragraph: { spacing: { before: 240, after: 100 }, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { size: 22, color: QUIET, font: FONT }, paragraph: { spacing: { before: 200, after: 80 }, outlineLevel: 2 } }
      ]
    },
    numbering: {
      config: [{
        reference: 'bullets',
        levels: [
          { level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } },
          { level: 1, format: LevelFormat.BULLET, text: '–', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 270 } } } }
        ]
      }]
    },
    sections: [{
      properties: { page: { size: page, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } },
      headers: {
        default: new Header({ children: [new Paragraph({ children: [small('the firm', INDIGO, true), ...(o.rehearsal ? [small('    PRACTICE RUN — not a real draft', ALERT, true)] : [])] })] })
      },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [small(o.footer), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: QUIET })] })] })
      },
      children
    }]
  })
  return Packer.toBuffer(doc)
}

const textWidth = (o: DocxOptions) => PAGES[o.pageSize ?? 'Letter'].width - 2 * MARGIN
const noticed = (o: DocxOptions) => (o.notice ? [noticeLine(o.notice)] : [])

export function markdownToDocx(markdown: string, o: DocxOptions): Promise<Buffer> {
  return build(o, [...noticed(o), ...body(markdown.split('\n'), textWidth(o))])
}

export interface SetPart { name: string; title: string; markdown: string }

/** The whole set as one Word document: a plain contents list first (the titles, in the set's order; no field, so Word
 *  does not ask to update it), then each file from a new page under its own title. A file that cannot be converted is
 *  left out and named in `failed`; the others are still saved. */
export async function setToDocx(parts: SetPart[], o: DocxOptions): Promise<{ buffer: Buffer; failed: string[] }> {
  const failed: string[] = []
  const done: { title: string; children: (Paragraph | Table)[] }[] = []
  for (const p of parts) {
    try { done.push({ title: p.title, children: body(p.markdown.split('\n'), textWidth(o), true) }) } catch { failed.push(p.name) }
  }
  if (!done.length) throw { code: 'set_unreadable', message: 'None of the PRD set’s files could be converted, so nothing was saved.' }
  const contents = [
    new Paragraph({ children: [new TextRun({ text: o.title, bold: true, size: 48, color: INDIGO, font: FONT })], spacing: { after: 240 } }),
    new Paragraph({ children: [new TextRun({ text: 'Contents', bold: true, size: 30, color: INDIGO, font: FONT })], spacing: { before: 240, after: 120 } }),
    ...done.map((d, i) => numbered(`${i + 1}.`, d.title))
  ]
  return { buffer: await build(o, [...noticed(o), ...contents, ...done.flatMap((d) => d.children)]), failed }
}
