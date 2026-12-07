// Is this copy of PRD Builder built from the source beside it (D44, D48)? `npx electron .` in apps/prd-builder runs whatever
// is in out/, which can be older than the source after a pull or an edit, and nothing said so. The build records a
// fingerprint of the source it was made from (__SOURCE_HASH__, electron.vite.config.mts, made by sourceHash below); an
// unpackaged app run from its built files makes the same fingerprint of the source beside it, and the screens show a
// band when the two differ. A fingerprint of the files' contents, not their times: a file touched but not changed, or an
// editor's backup beside it, is no change, and a change unpacked with an old date is one. A packaged app is never
// checked, and nor is `npm run dev`, whose screens are the live source.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'

/** What the build is made from, relative to apps/prd-builder. service/ is read at run time, not built, but the screens
 *  were built against its replies, so it counts. */
export const SOURCES = ['src', 'electron', 'shared', 'service', 'package.json', 'package-lock.json', 'electron.vite.config.mts'] as const

/** The kinds of file the source is: an editor's backup (`x.ts~`, `#x.ts#`, `x.ts.orig`, `x.ts___jb_tmp___`), a cache,
 *  a log or a screenshot is none of these, so it never counts. */
export const SOURCE_EXTENSIONS: ReadonlySet<string> = new Set(['.ts', '.tsx', '.mts', '.cts', '.js', '.mjs', '.cjs', '.css', '.html',
  '.json', '.py', '.yaml', '.yml', '.sql', '.md', '.png', '.svg'])

/** Folders that are not source: tests (the sidecar's), dependencies, caches and Python virtual environments; and every
 *  dot folder or file (.git, .venv, a Finder .DS_Store, an editor's lock file). A README is about the source, not of it. */
const SKIP = new Set(['tests', 'node_modules', '__pycache__', 'venv', 'env', 'site-packages'])
const skipped = (name: string) => name.startsWith('.') || SKIP.has(name) || /^readme(\.|$)/i.test(name)

/** The source files under `root`, as sorted '/'-separated paths relative to it. */
export function sourceFiles(root: string, sources: readonly string[] = SOURCES): string[] {
  const out: string[] = []
  const walk = (path: string, rel: string) => {
    let st
    try { st = statSync(path) } catch { return }
    if (st.isFile()) { if (SOURCE_EXTENSIONS.has(extname(path).toLowerCase())) out.push(rel); return }
    if (!st.isDirectory() || existsSync(join(path, 'pyvenv.cfg'))) return
    let names: string[]
    try { names = readdirSync(path) } catch { return }
    for (const name of names) if (!skipped(name)) walk(join(path, name), `${rel}/${name}`)
  }
  for (const s of sources) walk(join(root, s), s)
  return out.sort()
}

/** The source's fingerprint: sha256 over each source file's path and bytes, in order; '' when there is none to read. */
export function sourceHash(root: string, sources: readonly string[] = SOURCES): string {
  const files = sourceFiles(root, sources)
  if (!files.length) return ''
  const h = createHash('sha256')
  for (const rel of files) {
    let bytes: Buffer
    try { bytes = readFileSync(join(root, rel)) } catch { continue }
    h.update(`${rel}\0${bytes.length}\0`).update(bytes).update('\0')
  }
  return h.digest('hex')
}

export interface BuildFacts { packaged: boolean; dev: boolean; builtHash: string; root: string }

/** Whether the screens should say this copy was built before the latest changes: the source beside it is not the
 *  source it was built from. A build with no fingerprint, or a folder with no source to read, says nothing. */
export function buildState(f: BuildFacts, hash: (root: string) => string = sourceHash): { stale: boolean } {
  if (f.packaged || f.dev || !f.builtHash) return { stale: false }
  const now = hash(f.root)
  return { stale: !!now && now !== f.builtHash }
}

/** Run git in `root` and return what it prints; throws when git is not there or `root` is not in a repository. */
const gitIn = (root: string) => (args: string[]): string =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10_000, windowsHide: true })

/** When this build is made and from which commit (D59), stamped as __PRD_BUILDER_BUILT__ so Settings and main.log can say
 *  which copy this is: the time now as ISO 8601, and git's short commit of the source; '' when git or a repository is not
 *  there (a copy unpacked from an archive). */
export function builtFrom(root: string, now: Date = new Date(), git: (args: string[]) => string = gitIn(root)): { date: string; commit: string } {
  let commit = ''
  try { commit = git(['rev-parse', '--short=7', 'HEAD']).trim() } catch { /* no git, or not a repository */ }
  return { date: now.toISOString(), commit: /^[0-9a-f]{7,40}$/.test(commit) ? commit : '' }
}
