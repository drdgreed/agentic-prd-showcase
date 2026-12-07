// @vitest-environment node
// The whole set as one Word document or one PDF (exports.save with bundle 'set' and format docx or pdf).
import { inflateRawSync } from 'node:zlib'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ dest: '', pdf: [] as { parts?: { title: string; markdown: string }[]; markdown: string }[] }))
vi.mock('electron', () => ({
  app: { getPath: () => '/tmp', getLocaleCountryCode: () => 'US' },
  BrowserWindow: { fromWebContents: () => undefined },
  dialog: { showSaveDialog: async () => ({ canceled: false, filePath: state.dest }), showOpenDialog: async () => ({ canceled: true, filePaths: [] }) }
}))
vi.mock('../electron/main/pdf', () => ({
  renderPdf: async (o: { parts?: { title: string; markdown: string }[]; markdown: string }) => { state.pdf.push(o); return Buffer.from('%PDF-fake') }
}))
vi.mock('../electron/main/adapt', () => ({
  adapt: async (_ctx: unknown, m: string) => (m === 'sessions.get' ? { product: 'Demo' } : m === 'files.list' ? { mode: 'live' } : { notice: 'Drafted with AI.' })
}))

import { setToDocx } from '../electron/main/docx'
import { mainHandlers } from '../electron/main/main-methods'
import { gatherSet } from '../electron/main/set-export'

function unzip(buf: Buffer): Map<string, string> {
  const out = new Map<string, string>()
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  let p = buf.readUInt32LE(eocd + 16)
  for (let n = buf.readUInt16LE(eocd + 10); n > 0; n--) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20), nameLen = buf.readUInt16LE(p + 28)
    const extra = buf.readUInt16LE(p + 30), comment = buf.readUInt16LE(p + 32), local = buf.readUInt32LE(p + 42)
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString()
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
    const data = buf.subarray(start, start + size)
    out.set(name, (method === 8 ? inflateRawSync(data) : data).toString('utf8'))
    p += 46 + nameLen + extra + comment
  }
  return out
}
const O = { title: 'Demo: the PRD set', author: 'PRD Builder', footer: 'F ' }
const docOf = (b: Buffer) => unzip(b).get('word/document.xml')!
const inOrder = (d: string, xs: string[]) => xs.map((x) => d.indexOf(x)).every((n, i, a) => n > 0 && (i === 0 || n > a[i - 1]!))

describe('setToDocx', () => {
  it('puts a contents list first, then each file from a new page in the order given', async () => {
    const parts = [
      { name: 'Index', title: 'Alpha index', markdown: '# Alpha index\n\nOne.' },
      { name: 'Hub', title: 'Beta hub', markdown: '# Beta hub\n\n## Purpose\n\nTwo.' },
      { name: 'S1', title: 'Gamma spoke', markdown: '# Gamma spoke\n\nThree.' }
    ]
    const { buffer, failed } = await setToDocx(parts, O)
    const d = docOf(buffer)
    expect(failed).toEqual([])
    // the contents entries come first (each title appears there once, then again as the file's own title)
    expect(inOrder(d, ['Contents', 'Alpha index', 'Beta hub', 'Gamma spoke'])).toBe(true)
    expect(d.indexOf('Gamma spoke')).toBeLessThan(d.indexOf('One.'))
    expect(inOrder(d, ['One.', 'Two.', 'Three.'])).toBe(true)
    expect(d.split('<w:pageBreakBefore/>').length - 1).toBe(3)
    expect(d).not.toMatch(/TOC \\|w:fldSimple|updateFields/)
  })

  it('leaves out a file that cannot be converted, names it, and keeps the rest', async () => {
    const parts = [
      { name: 'Good', title: 'Good one', markdown: '# Good one\n\nFine.' },
      { name: 'Bad', title: 'Bad one', markdown: undefined as unknown as string },
      { name: 'Last', title: 'Last one', markdown: '# Last one\n\nAlso fine.' }
    ]
    const { buffer, failed } = await setToDocx(parts, O)
    const d = docOf(buffer)
    expect(failed).toEqual(['Bad'])
    expect(d).toContain('Fine.')
    expect(d).toContain('Also fine.')
    expect(d).not.toContain('Bad one')
  })

  it('saves nothing when every file fails to convert', async () => {
    const parts = [{ name: 'Bad', title: 'Bad one', markdown: undefined as unknown as string }]
    await expect(setToDocx(parts, O)).rejects.toMatchObject({ code: 'set_unreadable' })
  })
})

describe('gatherSet', () => {
  it('reads in the order given, titles a file that has none, and names a file it cannot read', async () => {
    const list = ['a', 'b', 'c'].map((n) => ({ id: n, name: `File ${n}`, path: n }))
    const g = await gatherSet(list, async (f) => {
      if (f.id === 'b') throw new Error('ENOENT')
      return { markdown: f.id === 'a' ? 'No title here.' : '# Real title\n\nBody.', notice: ' AI  notice. ' }
    })
    expect(g.parts.map((p) => p.title)).toEqual(['File a', 'Real title'])
    expect(g.parts[0]!.markdown.startsWith('# File a\n\n')).toBe(true)
    expect(g.skipped).toEqual(['File b'])
    expect(g.notices).toEqual(['AI notice.'])
  })
})

describe('exports.save of the whole set', () => {
  let dir: string
  const NAMES = ['Index of the set', 'PRD hub (H0–H14)', 'Design record (S1)', 'Operations (S5)']
  const handler = (files: { id: string; name: string; path: string }[], setFilesError?: { code: string; message: string }) => {
    const ctx = { call: async (m: string) => { if (m !== 'exports.setFiles') throw new Error('unexpected ' + m); if (setFilesError) throw setFilesError; return { files } } }
    return mainHandlers({ ctx: ctx as never, printUrl: 'u', printPreload: 'p' })['exports.save']
  }
  const made = () => NAMES.map((n, i) => {
    const path = join(dir, `f${i}.md`)
    writeFileSync(path, `# ${n} title\n\nBody ${i}.`)
    return { id: `id${i}`, name: n, path }
  })
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'setx-')); state.pdf.length = 0 })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('saves one Word document with the files in the set’s order', async () => {
    state.dest = join(dir, 'out.docx')
    const r = (await handler(made())({ id: 's', bundle: 'set', format: 'docx' }, undefined)) as { left_out?: string[] }
    expect(r).toMatchObject({ saved: true, name: 'out.docx' })
    expect(r.left_out).toBeUndefined()
    const d = docOf(readFileSync(state.dest))
    expect(inOrder(d, ['Contents', ...NAMES.map((n) => `${n} title`), 'Body 0.', 'Body 1.', 'Body 2.', 'Body 3.'])).toBe(true)
    expect(d).toContain('Drafted with AI.')
  })

  it('hands one PDF job every file in order, as parts', async () => {
    state.dest = join(dir, 'out.pdf')
    const r = await handler(made())({ id: 's', bundle: 'set', format: 'pdf' }, undefined)
    expect(r).toMatchObject({ saved: true })
    expect(state.pdf).toHaveLength(1)
    expect(state.pdf[0]!.parts!.map((p) => p.title)).toEqual(NAMES.map((n) => `${n} title`))
    expect(readFileSync(state.dest).toString()).toBe('%PDF-fake')
    expect(state.pdf[0]!.markdown).toContain('Drafted with AI.')
  })

  it('saves nothing for an empty set', async () => {
    state.dest = join(dir, 'none.docx')
    const h = handler([], { code: 'no_set_files', message: 'This draft has no PRD set files to put in one document.' })
    await expect(h({ id: 's', bundle: 'set', format: 'docx' }, undefined)).rejects.toMatchObject({ code: 'no_set_files' })
    expect(existsSync(state.dest)).toBe(false)
    expect(state.pdf).toHaveLength(0)
  })

  it('saves the rest and says which file was left out when one cannot be read', async () => {
    state.dest = join(dir, 'part.docx')
    const files = made()
    files[1] = { ...files[1]!, path: join(dir, 'missing.md') }
    const r = await handler(files)({ id: 's', bundle: 'set', format: 'docx' }, undefined)
    expect(r).toMatchObject({ saved: true, left_out: [NAMES[1]] })
    const d = docOf(readFileSync(state.dest))
    expect(d).toContain('Body 0.')
    expect(d).not.toContain(`${NAMES[1]} title`)
    expect(d).toContain('Body 3.')
  })

  it('saves nothing when no file can be read', async () => {
    state.dest = join(dir, 'all.pdf')
    const files = made().map((f) => ({ ...f, path: join(dir, 'gone.md') }))
    await expect(handler(files)({ id: 's', bundle: 'set', format: 'pdf' }, undefined)).rejects.toMatchObject({ code: 'set_unreadable' })
    expect(existsSync(state.dest)).toBe(false)
  })

  it('still refuses the set in any other format than zip, Word or PDF', async () => {
    await expect(handler(made())({ id: 's', bundle: 'set', format: 'md' }, undefined)).rejects.toMatchObject({ code: 'format_not_offered' })
  })
})
