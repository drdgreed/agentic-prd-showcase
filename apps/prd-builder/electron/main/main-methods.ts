// The methods main answers itself, because they need a dialog or a file on disk. The
// renderer never sends a path: main opens the dialog, and every path it reads comes
// from the dialog or from the sidecar (which checks it against the session folder).
import { app, BrowserWindow, dialog, type OpenDialogOptions, type SaveDialogOptions, type WebContents } from 'electron'
import { copyFile, readFile, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import type { ExportFormat, Params, Result } from '../../shared/bridge'
import { adapt, type Ctx } from './adapt'
import { markdownToDocx, setToDocx } from './docx'
import { exportName, pageSizeFor, saveFolder, withNotice } from './export-names'
import type { MainHandler } from './ipc'
import { shownPath } from './log'
import { renderPdf } from './pdf'
import { gatherSet, type SetFile } from './set-export'
import { zipFolder } from './zip'

export interface MainDeps {
  ctx: Ctx; printUrl: string; printPreload: string
  /** Whether this copy was built before the latest changes to its source (buildstamp.ts); never in a packaged app. */
  build?: () => { stale: boolean }
}

const parentOf = (sender: unknown) => (sender ? BrowserWindow.fromWebContents(sender as WebContents) ?? undefined : undefined)
const open = (win: BrowserWindow | undefined, o: OpenDialogOptions) => (win ? dialog.showOpenDialog(win, o) : dialog.showOpenDialog(o))
const bad = (message: string) => ({ code: 'bad_params', message })

// The Registrar store is the app's own (D23), so it is not offered here.
const PICK: Record<string, OpenDialogOptions> = {
  shared_folder: { title: 'Choose the shared folder for finished files', buttonLabel: 'Choose', properties: ['openDirectory', 'createDirectory'] },
  models_file: { title: 'Choose the models file', buttonLabel: 'Choose', properties: ['openFile'], filters: [{ name: 'Models file (.yaml)', extensions: ['yaml', 'yml'] }] }
}
const KINDS: Record<string, string> = { txt: 'Text', md: 'Markdown', pdf: 'PDF', docx: 'Word document', zip: 'Zip archive', json: 'JSON', csv: 'CSV', yaml: 'YAML' }
const AS: Record<ExportFormat, string> = { md: 'Markdown', pdf: 'PDF', docx: 'Word', zip: 'a zip', json: 'JSON', csv: 'CSV' }
const or = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`)
const notOffered = (name: string, formats: ExportFormat[]) => ({ code: 'format_not_offered',
  message: formats.length ? `“${name}” can be saved as ${or(formats.map((f) => AS[f]))}, so it was not saved.` : `“${name}” cannot be saved from here.` })

async function saveAs(win: BrowserWindow | undefined, name: string, write: (dest: string) => Promise<void>): Promise<Result<'exports.save'>> {
  const ext = extname(name).slice(1)
  const folder = saveFolder((n) => app.getPath(n))
  const o: SaveDialogOptions = { title: 'Save a copy', defaultPath: folder ? join(folder, name) : name, filters: [{ name: KINDS[ext] ?? ext.toUpperCase(), extensions: [ext] }] }
  const r = win ? await dialog.showSaveDialog(win, o) : await dialog.showSaveDialog(o)
  if (r.canceled || !r.filePath) return { saved: false }
  await write(r.filePath)
  // The folder as the screen says it: the home folder as ~ (%USERPROFILE% on Windows), so a shared screen shows no user name.
  return { saved: true, name: basename(r.filePath), folder: shownPath(dirname(r.filePath)) }
}

const firstHeading = (md: string) => /^#\s+(.+)$/m.exec(md)?.[1]?.replace(/[*_`]/g, '').trim()

/** The whole PRD set as one Word document or one PDF: the set's Markdown files in the Files stop's order, a contents list
 *  first, each file from a new page under its own title. A file that cannot be read or converted is left out and named. */
async function saveSetDocument(d: MainDeps, p: Params<'exports.save'>, win: BrowserWindow | undefined, product: string, rehearsal: boolean): Promise<Result<'exports.save'>> {
  const { files } = (await d.ctx.call('exports.setFiles', { session_id: p.id })) as { files: SetFile[] }
  const { parts, notices, skipped } = await gatherSet(files, async (f) => ({
    markdown: await readFile(f.path, 'utf8'), notice: (await adapt(d.ctx, 'files.read', { id: p.id, file_id: f.id })).notice
  }))
  if (!parts.length) throw { code: 'set_unreadable', message: 'None of the PRD set’s files could be read, so nothing was saved.' }
  const title = `${product}: the PRD set`
  const pageSize = pageSizeFor(app.getLocaleCountryCode())
  const notice = notices.join(' ') || undefined
  const name = exportName(product, 'PRD_set', p.format, rehearsal)
  const failed = [...skipped]
  const r = await saveAs(win, name, async (dest) => {
    if (p.format === 'pdf') {
      await writeFile(dest, await renderPdf({ markdown: withNotice('', notice).trim(), parts: parts.map((x) => ({ title: x.title, markdown: x.markdown })), title, rehearsal, pageSize, url: d.printUrl, preload: d.printPreload }))
      return
    }
    const out = await setToDocx(parts, { title, author: 'PRD Builder (drafted by the Assembler)', pageSize, rehearsal, notice,
      footer: `${product} — drafted by the Assembler for people to confirm — Page ` })
    failed.push(...out.failed)
    await writeFile(dest, out.buffer)
  })
  return failed.length ? { ...r, left_out: failed } : r
}

/** A file is saved only in the formats files.list offers for it; a set only as a zip. The PRACTICE_RUN_ name and the
 *  watermark follow the draft's own mode (files.list), not the session's flag. */
async function save(d: MainDeps, p: Params<'exports.save'>, win: BrowserWindow | undefined): Promise<Result<'exports.save'>> {
  if (!p?.id) throw bad('Choose a session first.')
  const s = await adapt(d.ctx, 'sessions.get', { id: p.id })
  const run = await adapt(d.ctx, 'files.list', { id: p.id })
  const rehearsal = run.mode !== 'live'
  if (p.bundle) {
    if (p.bundle !== 'set' && p.bundle !== 'all') throw bad('Choose the PRD set or all the files.')
    if (p.bundle === 'set' && (p.format === 'docx' || p.format === 'pdf')) return saveSetDocument(d, p, win, s.product, rehearsal)
    if (p.format !== 'zip') throw notOffered(p.bundle === 'set' ? 'The PRD set' : 'All the files', ['zip'])
    // include_intake: the operator's D22 toggle; the intake record is left out unless it is true.
    const { path } = (await d.ctx.call('exports.bundle', { session_id: p.id, bundle: p.bundle, include_intake: p.include_intake === true })) as { path: string }
    return saveAs(win, exportName(s.product, p.bundle === 'set' ? 'PRD_set' : 'all_files', 'zip', rehearsal), (dest) => copyFile(path, dest))
  }
  if (!p.file_id) throw bad('Choose a file to save.')
  const file = run.files.find((f) => f.id === p.file_id)
  if (!file) throw { code: 'not_found', message: 'That file is not in this draft.' }
  const formats = file.formats ?? []
  if (!formats.includes(p.format)) throw notOffered(file.name, formats)
  const { path } = (await d.ctx.call('files.path', { session_id: p.id, file_id: p.file_id })) as { path: string }
  const folder = (await stat(path)).isDirectory()
  const ext = folder ? 'zip' : extname(path).slice(1).toLowerCase()
  const stem = basename(path, folder ? '' : extname(path))
  const name = exportName(s.product, stem, p.format, rehearsal)
  if (p.format === 'zip' && folder) return saveAs(win, name, async (dest) => writeFile(dest, await zipFolder(path, stem)))
  if (p.format === ext) return saveAs(win, name, (dest) => copyFile(path, dest))
  if (ext !== 'md' || (p.format !== 'pdf' && p.format !== 'docx')) throw notOffered(file.name, formats.filter((f) => f === ext))
  const markdown = await readFile(path, 'utf8')
  const { notice } = await adapt(d.ctx, 'files.read', { id: p.id, file_id: p.file_id })
  const title = firstHeading(markdown) ?? stem
  const pageSize = pageSizeFor(app.getLocaleCountryCode())
  return saveAs(win, name, async (dest) => writeFile(dest, p.format === 'pdf'
    ? await renderPdf({ markdown: withNotice(markdown, notice), title, rehearsal, pageSize, url: d.printUrl, preload: d.printPreload })
    : await markdownToDocx(markdown, { title, author: 'PRD Builder (drafted by the Assembler)', pageSize, rehearsal, notice,
      footer: `${s.product} — drafted by the Assembler for people to confirm — Page ` })))
}

/** B82: the request to send the Board member, saved as a text file where the operator chooses. The sidecar builds the text
 *  from the decision it previewed (decision.request); a practice run has none. */
async function saveRequest(d: MainDeps, p: Params<'decision.saveRequest'>, win: BrowserWindow | undefined): Promise<Result<'decision.saveRequest'>> {
  if (!p?.id) throw bad('Choose a session first.')
  if (!p.instruction?.instruction_id) throw bad('Preview the decision first, so the request names exactly what will be recorded.')
  const r = await adapt(d.ctx, 'decision.request', p)
  if (r.practice || !r.text) throw { code: 'practice_run', message: 'A practice run has no Board approval to send.' }
  const text = r.text
  return saveAs(win, r.name || 'Board_approval_request.txt', (dest) => writeFile(dest, text, 'utf8'))
}

export function mainHandlers(d: MainDeps): Record<'app.build' | 'settings.pick' | 'sessions.addSources' | 'exports.save' | 'decision.saveRequest', MainHandler> {
  return {
    'app.build': async () => d.build?.() ?? { stale: false },
    'settings.pick': async (params, sender) => {
      const field = (params as Params<'settings.pick'>)?.field
      const spec = typeof field === 'string' ? PICK[field] : undefined
      if (!spec) throw bad('PRD Builder can choose only the shared folder or the models file here.')
      const r = await open(parentOf(sender), spec)
      const picked = !r.canceled && !!r.filePaths[0]
      if (picked) await d.ctx.call('settings.set', { key: field, value: r.filePaths[0] })
      return { ...(await adapt(d.ctx, 'settings.get', undefined)), picked }
    },
    'sessions.addSources': async (params, sender) => {
      const id = (params as Params<'sessions.addSources'>)?.id
      if (!id) throw bad('Choose a session first.')
      const r = await open(parentOf(sender), {
        title: 'Add documents', buttonLabel: 'Add', properties: ['openFile', 'multiSelections'],
        filters: [{ name: 'Documents and diagrams (.md, .docx, .pdf, .png)', extensions: ['md', 'docx', 'pdf', 'png'] }]
      })
      if (!r.canceled && r.filePaths.length) await d.ctx.call('sessions.addSources', { session_id: id, paths: r.filePaths })
      return adapt(d.ctx, 'sessions.get', { id })
    },
    'exports.save': (params, sender) => save(d, params as Params<'exports.save'>, parentOf(sender)),
    'decision.saveRequest': (params, sender) => saveRequest(d, params as Params<'decision.saveRequest'>, parentOf(sender))
  }
}
