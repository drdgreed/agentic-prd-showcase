// The whole set as one Word document or one PDF: which files, read in the set's order (exports.setFiles), each with its
// own title. A file that cannot be read is left out and named, and the rest are still saved. Pure but for `read`.
import type { SetPart } from './docx'

export interface SetFile { id: string; name: string; path: string }
export interface Gathered { parts: SetPart[]; notices: string[]; skipped: string[] }

const titleOf = (md: string) => /^#\s+(.+)$/m.exec(md)?.[1]?.replace(/[*_`]/g, '').trim()

/** Each file's Markdown, in the order given. A file without a "# title" line gets one from its name, so every file in
 *  the document starts with its title. The AI notice (files.read `notice`) is kept once per distinct wording. */
export async function gatherSet(listed: SetFile[], read: (f: SetFile) => Promise<{ markdown: string; notice?: string }>): Promise<Gathered> {
  const parts: SetPart[] = []
  const notices: string[] = []
  const skipped: string[] = []
  for (const f of listed) {
    try {
      const { markdown, notice } = await read(f)
      const title = titleOf(markdown) ?? f.name
      parts.push({ name: f.name, title, markdown: titleOf(markdown) ? markdown : `# ${title}\n\n${markdown}` })
      const n = notice?.replace(/\s+/g, ' ').trim()
      if (n && !notices.includes(n)) notices.push(n)
    } catch { skipped.push(f.name) }
  }
  return { parts, notices, skipped }
}
