// PDF export: the file's Markdown is drawn by the app's own safe renderer (src/print/)
// in a hidden, sandboxed window with no Node, then printed with printToPDF. The page
// gets its Markdown only through the print preload, keyed by its own web contents.
import { BrowserWindow, ipcMain } from 'electron'
import { printTemplates } from './export-names'

/** `parts`: a whole set (a contents list, then each file from a new page); `markdown` is then empty. */
export interface PdfPart { title: string; markdown: string }
interface Job { markdown: string; title: string; rehearsal: boolean; parts?: PdfPart[]; rendered: () => void }
const jobs = new Map<number, Job>()

export function registerPrint(): void {
  ipcMain.handle('prdb:print:job', (e) => {
    const j = jobs.get(e.sender.id)
    if (!j) throw new Error('no print job for this page')
    return { markdown: j.markdown, title: j.title, rehearsal: j.rehearsal, parts: j.parts }
  })
  ipcMain.on('prdb:print:rendered', (e) => jobs.get(e.sender.id)?.rendered())
}

export interface PdfOptions { markdown: string; parts?: PdfPart[]; title: string; rehearsal: boolean; pageSize: 'A4' | 'Letter'; url: string; preload: string }

// A minute: a long document on an older or emulated Mac (Intel under Rosetta in CI) can take well over 20 s to lay out.
export async function renderPdf(o: PdfOptions, timeoutMs = 60_000): Promise<Buffer> {
  const win = new BrowserWindow({
    show: false, width: 900, height: 1200,
    webPreferences: { preload: o.preload, contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true, webviewTag: false, devTools: false, spellcheck: false }
  })
  const id = win.webContents.id
  let timer: NodeJS.Timeout | undefined
  const rendered = new Promise<void>((resolve, reject) => {
    jobs.set(id, { markdown: o.markdown, title: o.title, rehearsal: o.rehearsal, parts: o.parts, rendered: resolve })
    timer = setTimeout(() => reject({ code: 'pdf_timeout', message: 'PRD Builder could not lay out the PDF within a minute. Try again, or save the file as Markdown or Word.' }), timeoutMs)
  })
  try {
    await win.loadURL(o.url)
    await rendered
    return await win.webContents.printToPDF({
      pageSize: o.pageSize, printBackground: true, displayHeaderFooter: true, ...printTemplates(o.title, o.rehearsal),
      margins: { top: 0.75, bottom: 0.7, left: 0.6, right: 0.6 }
    })
  } finally {
    clearTimeout(timer)
    jobs.delete(id)
    win.destroy()
  }
}
