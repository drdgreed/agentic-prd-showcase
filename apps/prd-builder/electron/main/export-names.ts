// Pure helpers for saving files: the names they are saved under, the page size for
// this Mac's region, and the PDF's header and footer. No Electron import.

const LETTER_COUNTRIES = new Set(['US', 'CA', 'MX', 'PH', 'CL', 'CO', 'VE', 'GT', 'CR', 'PA', 'DO', 'PR', 'SV', 'NI', 'HN', 'BO', 'PE'])

export function pageSizeFor(country: string): 'A4' | 'Letter' {
  return LETTER_COUNTRIES.has(country.toUpperCase()) ? 'Letter' : 'A4'
}

const safe = (t: string) => t.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9.-]+/g, '_').replace(/_+/g, '_').replace(/^[_.-]+|[_.-]+$/g, '')

/** `<Product>_<file>.<ext>`, `PRACTICE_RUN_` first for a practice run (B27); the product is not repeated if the file already starts with it. */
export function exportName(product: string, file: string, ext: string, rehearsal: boolean): string {
  const p = safe(product) || 'PRD'
  let f = safe(file)
  if (f.toLowerCase().startsWith(p.toLowerCase() + '_')) f = f.slice(p.length + 1)
  if (f.toLowerCase() === p.toLowerCase()) f = ''
  return `${rehearsal ? 'PRACTICE_RUN_' : ''}${p}${f ? '_' + f : ''}.${ext.replace(/^\./, '') || 'md'}`
}

/** Where the Save dialog opens: the Downloads folder, else the home folder, else wherever the dialog chooses (no
 *  folder). Electron's getPath throws when the system cannot say (on Windows when the Downloads known folder does
 *  not resolve, as with a profile folder that has none); saving must not fail for that. */
export function saveFolder(getPath: (name: 'downloads' | 'home') => string): string | undefined {
  for (const name of ['downloads', 'home'] as const) {
    try {
      const p = getPath(name)
      if (p) return p
    } catch { /* the next one */ }
  }
  return undefined
}

/** The Markdown a PDF is printed from: the AI notice (files.read `notice`) first, as a quoted line, then the file. */
export function withNotice(markdown: string, notice?: string): string {
  const line = notice?.replace(/\s+/g, ' ').trim()
  return line ? `> ${line.replace(/[\\`*_[\]<>|#]/g, '\\$&')}\n\n${markdown}` : markdown
}

export function escapeHtml(t: string): string {
  return t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

/** printToPDF header and footer: Indigo, Arial, page numbers; PRACTICE RUN on every page when it is one (B27). */
export function printTemplates(title: string, rehearsal: boolean): { headerTemplate: string; footerTemplate: string } {
  const row = 'font-family:Arial,sans-serif;font-size:8px;width:100%;margin:0 0.6in;display:flex;justify-content:space-between;'
  return {
    headerTemplate: `<div style="${row}color:#1D1740"><span style="font-weight:bold">PRD Builder</span>` +
      (rehearsal ? '<span style="color:#8E1000;font-weight:bold">PRACTICE RUN — not a real draft</span>' : '') +
      `<span>${escapeHtml(title)}</span></div>`,
    footerTemplate: `<div style="${row}color:#545859"><span>Drafted by the Assembler for people to confirm</span>` +
      '<span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>'
  }
}
