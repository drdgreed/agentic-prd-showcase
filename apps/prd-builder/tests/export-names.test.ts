import { describe, expect, it } from 'vitest'
import { exportName, pageSizeFor, printTemplates, saveFolder, withNotice } from '../electron/main/export-names'

describe('saved file names and print layout', () => {
  it('opens the Save dialog in Downloads, else the home folder, else nowhere in particular: never fails for it', () => {
    expect(saveFolder((n) => (n === 'downloads' ? '/Users/x/Downloads' : '/Users/x'))).toBe('/Users/x/Downloads')
    // Windows, when the Downloads known folder does not resolve: Electron's getPath throws (the packaged check, PR #30).
    const noDownloads = (n: 'downloads' | 'home') => { if (n === 'downloads') throw new Error("Failed to get 'downloads' path"); return 'C:\\Users\\x' }
    expect(saveFolder(noDownloads)).toBe('C:\\Users\\x')
    expect(saveFolder(() => { throw new Error('no path') })).toBeUndefined()
  })

  it('names files <Product>_<file>.<ext>, PRACTICE_RUN_ first for a practice run (B27)', () => {
    expect(exportName('Vendor Invoice Triage', 'Decision memo', 'pdf', false)).toBe('Vendor_Invoice_Triage_Decision_memo.pdf')
    expect(exportName('Vendor Invoice Triage', 'Vendor_Invoice_Triage_H_Hub', 'md', true)).toBe('PRACTICE_RUN_Vendor_Invoice_Triage_H_Hub.md')
    expect(exportName('Crème / Brûlée?', '../../etc/passwd', 'docx', false)).toBe('Creme_Brulee_etc_passwd.docx')
    expect(exportName('', 'PRD_set', 'zip', true)).toBe('PRACTICE_RUN_PRD_set.zip')
    expect(exportName('Project Meridian', 'PRD_set', 'zip', false)).toBe('Project_Meridian_PRD_set.zip')
  })

  it('uses Letter where Letter is the norm, A4 elsewhere', () => {
    expect(pageSizeFor('US')).toBe('Letter')
    expect(pageSizeFor('ca')).toBe('Letter')
    expect(pageSizeFor('GB')).toBe('A4')
    expect(pageSizeFor('')).toBe('A4')
  })

  it('escapes the title in the PDF header and marks a rehearsal', () => {
    const t = printTemplates('<script>x</script> & co', true)
    expect(t.headerTemplate).toContain('&lt;script&gt;x&lt;/script&gt; &amp; co')
    expect(t.headerTemplate).not.toContain('<script>')
    expect(t.headerTemplate).toContain('PRACTICE RUN — not a real draft')
    expect(t.headerTemplate).not.toContain('REHEARSAL')
    expect(printTemplates('x', false).headerTemplate).not.toContain('PRACTICE RUN')
    expect(t.footerTemplate).toContain('class="pageNumber"')
  })

  it('puts the AI notice first in the Markdown a PDF is printed from, as one quoted line', () => {
    expect(withNotice('# Brief\n\nText', 'Drafted with *AI*.\nPeople confirm it.')).toBe('> Drafted with \\*AI\\*. People confirm it.\n\n# Brief\n\nText')
    expect(withNotice('# Brief', undefined)).toBe('# Brief')
    expect(withNotice('# Brief', '  ')).toBe('# Brief')
  })
})
