const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, ShadingType, AlignmentType, BorderStyle, LevelFormat, PageNumber,
  Footer, TableOfContents, PageBreak, TabStopType, ExternalHyperlink, ImageRun
} = require('docx');
const pathmod = require('path');

const src = process.argv[2];
const out = process.argv[3];
const FOOTER = process.argv[4] || 'Agentic PRD Standard v3 — Page ';
const WANT_TOC = (process.argv[5] || 'toc') === 'toc';
const md = fs.readFileSync(src, 'utf8').split('\n');

const PAGE_W = 12240, PAGE_H = 15840, MARGIN = 1440;
const TEXT_W = PAGE_W - 2 * MARGIN; // 9360
const BODY_FONT = 'Calibri';
const MONO_FONT = 'Consolas';
const NAVY = '1F3864';
const GREY = 'D9D9D9';
const LIGHT = 'F2F2F2';

// ---------- inline parsing ----------
function inline(text, base = {}) {
  const runs = [];
  const parts = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g);
  for (const p of parts) {
    if (!p) continue;
    const lm = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (lm) {
      let target = lm[2];
      if (!/^https?:/.test(target) && !target.startsWith('PCE_M/') && !target.includes('/PCE_M/')) target = target.replace(/\.md(#.*)?$/, '.docx$1');
      runs.push(new ExternalHyperlink({ link: target, children: [new TextRun({ text: lm[1].replace(/\*\*/g, ''), style: 'Hyperlink', ...base })] }));
    } else if (p.startsWith('**') && p.endsWith('**')) {
      runs.push(new TextRun({ text: p.slice(2, -2), bold: true, ...base }));
    } else if (p.startsWith('`') && p.endsWith('`')) {
      runs.push(new TextRun({ text: p.slice(1, -1), ...base, font: MONO_FONT, size: (base.size || 21) - 2 }));
    } else if (p.startsWith('*') && p.endsWith('*') && p.length > 2) {
      runs.push(new TextRun({ text: p.slice(1, -1), italics: true, ...base }));
    } else {
      runs.push(new TextRun({ text: p, ...base }));
    }
  }
  return runs;
}

// ---------- helpers ----------
const children = [];
let tocInserted = false;

function para(text, opts = {}) {
  return new Paragraph({ children: inline(text, opts.run || {}), spacing: { after: 120, line: 276 }, ...opts.p });
}

function heading(text, level) {
  const map = { 2: HeadingLevel.HEADING_1, 3: HeadingLevel.HEADING_2, 4: HeadingLevel.HEADING_3 };
  return new Paragraph({ text: text.replace(/\*/g, ''), heading: map[level], spacing: { before: level === 2 ? 360 : 240, after: 120 } });
}

function hr() {
  return new Paragraph({ border: { bottom: { color: 'BFBFBF', space: 1, style: BorderStyle.SINGLE, size: 6 } }, spacing: { after: 160 } });
}

function bullet(text, level = 0) {
  return new Paragraph({ children: inline(text), numbering: { reference: 'bullets', level }, spacing: { after: 60, line: 276 } });
}

function numbered(numText, text) {
  // keep the author's literal numbers; hanging indent
  return new Paragraph({
    children: [new TextRun({ text: numText + '\t' }), ...inline(text)],
    indent: { left: 540, hanging: 540 },
    tabStops: [{ type: TabStopType.LEFT, position: 540 }],
    spacing: { after: 60, line: 276 }
  });
}

function codeBlock(lines) {
  return lines.map(l => new Paragraph({
    children: [new TextRun({ text: l.length ? l : ' ', font: MONO_FONT, size: 17 })],
    shading: { type: ShadingType.CLEAR, fill: LIGHT, color: 'auto' },
    spacing: { after: 0, line: 240 },
    indent: { left: 200, right: 200 }
  }));
}

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map(c => c.trim());
}

function table(rows) {
  const header = rows[0];
  const body = rows.slice(1);
  const ncol = header.length;
  // width by max content length, min floor
  const maxLen = new Array(ncol).fill(10);
  for (const r of rows) r.forEach((c, i) => { if (i < ncol) maxLen[i] = Math.max(maxLen[i], Math.min(c.replace(/\*\*|`/g, '').length, 60)); });
  const total = maxLen.reduce((a, b) => a + b, 0);
  const widths = maxLen.map(l => Math.round(TEXT_W * l / total));
  const diff = TEXT_W - widths.reduce((a, b) => a + b, 0);
  widths[widths.length - 1] += diff;

  const cell = (text, i, isHeader) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA },
    shading: isHeader ? { type: ShadingType.CLEAR, fill: GREY, color: 'auto' } : undefined,
    margins: { top: 60, bottom: 60, left: 90, right: 90 },
    children: [new Paragraph({ children: inline(text, { size: 18, bold: isHeader || undefined }), spacing: { after: 0, line: 240 } })]
  });

  const mkRow = (r, isHeader) => new TableRow({
    tableHeader: isHeader,
    cantSplit: true,
    children: Array.from({ length: ncol }, (_, i) => cell(r[i] || '', i, isHeader))
  });

  return new Table({
    width: { size: TEXT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: [mkRow(header, true), ...body.map(r => mkRow(r, false))]
  });
}

// ---------- main pass ----------
let i = 0;
let titleDone = false;
let firstH1 = -1;
while (i < md.length) {
  const line = md[i];
  const t = line.trim();

  if (t.startsWith('```')) {
    const buf = [];
    i++;
    while (i < md.length && !md[i].trim().startsWith('```')) { buf.push(md[i]); i++; }
    i++;
    children.push(...codeBlock(buf));
    children.push(new Paragraph({ spacing: { after: 120 } }));
    continue;
  }

  const im = t.match(/^!\[([^\]]*)\]\(([^)]+)\)\s*$/);
  if (im) {
    let p = im[2].replace(/\.svg$/, '.png');
    p = pathmod.resolve(pathmod.dirname(src), p);
    if (fs.existsSync(p)) {
      const buf = fs.readFileSync(p);
      const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
      const W = 600, H = Math.round(h * W / w);
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, children: [new ImageRun({ type: 'png', data: buf, transformation: { width: W, height: H }, altText: { title: im[1], description: im[1], name: im[1] } })] }));
    } else {
      children.push(para('[missing image: ' + im[2] + ']'));
    }
    i++;
    continue;
  }

  if (t.startsWith('|')) {
    const rows = [];
    while (i < md.length && md[i].trim().startsWith('|')) {
      const cells = splitRow(md[i]);
      if (!cells.every(c => /^:?-{2,}:?$/.test(c))) rows.push(cells);
      i++;
    }
    if (rows.length) { children.push(table(rows)); children.push(new Paragraph({ spacing: { after: 120 } })); }
    continue;
  }

  if (t === '---') { children.push(hr()); i++; continue; }

  const h = t.match(/^(#{1,4})\s+(.*)$/);
  if (h) {
    const level = h[1].length;
    if (level === 1 && !titleDone) {
      titleDone = true;
      children.push(new Paragraph({ children: [new TextRun({ text: h[2], bold: true, size: 48, color: NAVY, font: BODY_FONT })], spacing: { after: 240 } }));
    } else {
      if (level === 2 && firstH1 < 0) firstH1 = children.length;
      children.push(heading(h[2], level));
    }
    i++;
    continue;
  }

  const b = t.match(/^[-*]\s+(.*)$/);
  if (b) { children.push(bullet(b[1], (line.length - line.trimStart().length) >= 2 ? 1 : 0)); i++; continue; }

  const n = t.match(/^(\d+)\.\s+(.*)$/);
  if (n) { children.push(numbered(n[1] + '.', n[2])); i++; continue; }

  if (t === '') { i++; continue; }

  // paragraph: join soft-wrapped lines until blank/structural
  let buf = [t];
  i++;
  while (i < md.length) {
    const nx = md[i].trim();
    if (/^\*\*[^*]+:\*\*/.test(nx) || /^\*\*[^*]+:\*\*/.test(t) || nx === '' || nx.startsWith('|') || nx.startsWith('#') || nx.startsWith('```') || nx === '---' || /^[-*]\s/.test(nx) || /^\d+\.\s/.test(nx)) break;
    buf.push(nx); i++;
  }
  children.push(para(buf.join(' ')));
}

// Insert a TOC after the first horizontal rule (end of front matter)
const firstHr = children.findIndex(c => c instanceof Paragraph && c.options && false);
const tocBlock = [
  new Paragraph({ text: 'Contents', heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 120 } }),
  new TableOfContents('Contents', { hyperlink: true, headingStyleRange: '1-2' }),
  new Paragraph({ children: [new PageBreak()] })
];
// place TOC before the first Heading 1 that follows the title (i.e., before "0. Document control")
let insertAt = firstH1 < 0 ? 0 : firstH1;
if (WANT_TOC) children.splice(insertAt, 0, ...tocBlock);

const doc = new Document({
  creator: 'David Reed, PhD',
  title: 'Agentic PRD Standard v3',
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: BODY_FONT, size: 21 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 30, bold: true, color: NAVY, font: BODY_FONT }, paragraph: { spacing: { before: 360, after: 120 }, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 25, bold: true, color: NAVY, font: BODY_FONT }, paragraph: { spacing: { before: 240, after: 100 }, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: 22, bold: true, color: '404040', font: BODY_FONT }, paragraph: { spacing: { before: 200, after: 80 }, outlineLevel: 2 } }
    ]
  },
  numbering: {
    config: [{
      reference: 'bullets',
      levels: [
        { level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } },
        { level: 1, format: LevelFormat.BULLET, text: '\u2013', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 270 } } } }
      ]
    }]
  },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ text: FOOTER, size: 16, color: '7F7F7F' }),
            new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '7F7F7F' })
          ]
        })]
      })
    },
    children
  }]
});

Packer.toBuffer(doc).then(buf => { fs.writeFileSync(out, buf); console.log('wrote', out, buf.length, 'bytes'); });
