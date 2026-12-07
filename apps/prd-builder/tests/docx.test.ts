// @vitest-environment node
import { inflateRawSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { markdownToDocx, plainInline } from '../electron/main/docx'
import { folderFiles, zip, zipFolder } from '../electron/main/zip'

/** The entries of a zip, read from its central directory (no npm zip library, EX-03). */
function unzip(buf: Buffer): Map<string, string> {
  const out = new Map<string, string>()
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  let p = buf.readUInt32LE(eocd + 16)
  for (let n = buf.readUInt16LE(eocd + 10); n > 0; n--) {
    const method = buf.readUInt16LE(p + 10)
    const size = buf.readUInt32LE(p + 20)
    const nameLen = buf.readUInt16LE(p + 28)
    const extra = buf.readUInt16LE(p + 30)
    const comment = buf.readUInt16LE(p + 32)
    const local = buf.readUInt32LE(p + 42)
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString()
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
    const data = buf.subarray(start, start + size)
    out.set(name, (method === 8 ? inflateRawSync(data) : data).toString('utf8'))
    p += 46 + nameLen + extra + comment
  }
  return out
}

const MD = [
  '# Vendor Invoice Triage — The main record',
  '',
  'Drafted as a record for people to confirm. See [the hub](P_H_Hub.md#h3) and <b>bold html</b>.',
  '',
  '![diagram](flow.png)',
  '',
  '## H3 Purpose',
  '',
  '- Sort invoices; **never** pay one',
  '  - nested `code`',
  '1. First',
  '',
  '| Field | Value |',
  '|---|---|',
  '| Owner | [open] |',
  '',
  '```',
  'machine: readable',
  '```',
  '',
  '<!-- UNTRUSTED EVIDENCE -->',
  '> quoted words'
].join('\n')

describe('Word export (port of workflow/md2docx.js)', () => {
  it('makes a .docx Word opens without asking to update fields, with no links and no images', async () => {
    const buf = await markdownToDocx(MD, { title: 'The main record', author: 'PRD Builder', footer: 'Vendor Invoice Triage — Page ', pageSize: 'A4', rehearsal: true })
    expect(buf.subarray(0, 2).toString()).toBe('PK')
    const files = unzip(buf)
    const doc = files.get('word/document.xml')!
    expect(doc).toBeTruthy()
    const all = [...files.values()].join('\n')
    expect(all).not.toMatch(/updateFields/)
    expect(doc).not.toMatch(/w:hyperlink|w:drawing|w:fldSimple|TOC \\/)
    expect([...files.keys()].some((k) => k.startsWith('word/media/'))).toBe(false)
    expect(files.get('word/_rels/document.xml.rels') ?? '').not.toMatch(/hyperlink/)
    expect(doc).toContain('Vendor Invoice Triage — The main record')
    expect(doc).toContain('See the hub and bold html.')
    expect(doc).toContain('[image: diagram]')
    expect(doc).not.toMatch(/P_H_Hub|UNTRUSTED|&lt;b&gt;/)
    expect(doc).toContain('machine: readable')
    expect(doc).toMatch(/w:tbl>/)
    expect(doc).toContain('w:w="11906"')
    expect(files.get('word/styles.xml')).toMatch(/w:ascii="Arial"/)
    expect(files.get('word/styles.xml')).toContain('1D1740')
    const header = [...files.entries()].find(([k]) => /word\/header\d*\.xml/.test(k))?.[1] ?? ''
    expect(header).toContain('PRACTICE RUN — not a real draft')
    expect(files.get('docProps/core.xml')).toContain('<dc:title>The main record</dc:title>')
  })

  it('keeps what a reader should see of links, images and HTML', () => {
    expect(plainInline('a [b](https://x.test) ![c](d.png) ![](e.png) <i>f</i> <!-- g -->')).toBe('a b [image: c]  f ')
  })
})

describe('the AI notice on a Word copy', () => {
  it('is the first paragraph of the first page, before the title', async () => {
    const notice = 'This document was drafted with an AI system. People confirm each part before it is used.'
    const doc = unzip(await markdownToDocx(MD, { title: 'T', author: 'PRD Builder', footer: 'F ', notice })).get('word/document.xml')!
    const at = doc.indexOf(notice)
    expect(at).toBeGreaterThan(0)
    expect(at).toBeLessThan(doc.indexOf('Vendor Invoice Triage — The main record'))
    expect(unzip(await markdownToDocx(MD, { title: 'T', author: 'PRD Builder', footer: 'F ' })).get('word/document.xml')).not.toContain(notice)
  })
})

describe('a folder saved as a zip (no npm zip library)', () => {
  it('holds every regular file under the folder’s name, follows no link, and opens in Python’s zipfile', async () => {
    const base = mkdtempSync(join(tmpdir(), 'prd-builder-zip-'))
    try {
      const m = join(base, 'Vendor_M')
      mkdirSync(join(m, 'schemas'), { recursive: true })
      writeFileSync(join(m, 'spec.yaml'), 'name: café\n')
      writeFileSync(join(m, 'schemas', 'in.json'), '{"a":1}')
      writeFileSync(join(base, 'outside.txt'), 'secret')
      symlinkSync(join(base, 'outside.txt'), join(m, 'link.txt'))
      expect((await folderFiles(m)).map(([rel]) => rel)).toEqual(['schemas/in.json', 'spec.yaml'])
      const buf = await zipFolder(m, 'Vendor_M')
      expect([...unzip(buf).entries()]).toEqual([['Vendor_M/schemas/in.json', '{"a":1}'], ['Vendor_M/spec.yaml', 'name: café\n']])
      writeFileSync(join(base, 'm.zip'), buf)
      const py = process.env['PRD_BUILDER_PYTHON'] || '/usr/bin/python3'
      const said = execFileSync(py, ['-B', '-c', 'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);print(z.testzip(), z.namelist())', join(base, 'm.zip')]).toString().trim()
      expect(said).toBe("None ['Vendor_M/schemas/in.json', 'Vendor_M/spec.yaml']")
      expect(unzip(zip([])).size).toBe(0)
    } finally {
      rmSync(base, { recursive: true, force: true })
    }
  })
})
