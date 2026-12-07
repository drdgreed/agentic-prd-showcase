// Log files under <data root>/logs/ (0700 folder, 0600 files). Errors and their details
// are written here, never sent to the renderer. What is logged is the method, the code and
// how long it took — never a reply, an answer, a name or a file's name (governance M7) —
// and the home folder is written as ~, so the file carries no user name.
import { appendFileSync, mkdirSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

/** `text` with the home folder written as ~. */
export function tildify(text: string, home: string = homedir()): string {
  return home && home !== '/' ? text.split(home).join('~') : text
}

/** A folder whose name at the start of a path is shown in its place, and what is shown instead. */
export interface HomeAlias { folder: string; as: string }

const realOf = (p: string): string => { try { return realpathSync.native(p) } catch { return p } }

/** The home folder as the screens name it (D44, D48): as the system gives it and as its real path (the sidecar stores
 *  real paths, and a home reached through a link has two), shown as ~, on Windows %USERPROFILE%; on Windows also a
 *  network home (HOMESHARE) and the home drive's folder (HOMEDRIVE + HOMEPATH), shown by those names. Longest first,
 *  so the most particular folder is the one named. The root, or a drive alone, names no one, so it is never one. */
export function homeAliases(home: string = homedir(), platform: NodeJS.Platform = process.platform, env: NodeJS.ProcessEnv = process.env,
  real: (p: string) => string = realOf): HomeAlias[] {
  const win = platform === 'win32'
  const own = win ? '%USERPROFILE%' : '~'
  const found: HomeAlias[] = home ? [{ folder: home, as: own }, { folder: real(home), as: own }] : []
  if (win && env['HOMESHARE']) found.push({ folder: env['HOMESHARE'], as: '%HOMESHARE%' })
  if (win && env['HOMEDRIVE'] && env['HOMEPATH']) found.push({ folder: env['HOMEDRIVE'] + env['HOMEPATH'], as: '%HOMEDRIVE%%HOMEPATH%' })
  const out: HomeAlias[] = []
  for (const a of found) {
    const folder = win ? a.folder.replace(/\//g, '\\').replace(/\\+$/, '') : a.folder.replace(/\/+$/, '')
    if (!folder || /^[A-Za-z]:$/.test(folder) || out.some((o) => (win ? o.folder.toLowerCase() === folder.toLowerCase() : o.folder === folder))) continue
    out.push({ folder, as: a.as })
  }
  return out.sort((x, y) => y.folder.length - x.folder.length)
}

/** A path as the screens say it: the home folder at its start as ~ (on Windows %USERPROFILE%, matched without regard
 *  to case or slash direction, as Windows does), or by the other names homeAliases gives it, so a screen shown to others
 *  carries no user name from the home folder. A path anywhere else is shown as it is. */
export function shownPath(path: string, home: string = homedir(), platform: NodeJS.Platform = process.platform, env: NodeJS.ProcessEnv = process.env,
  real: (p: string) => string = realOf): string {
  if (!path) return path
  const win = platform === 'win32'
  const p = win ? path.replace(/\//g, '\\') : path
  const sep = win ? '\\' : '/'
  for (const a of homeAliases(home, platform, env, real)) {
    const [at, folder] = win ? [p.toLowerCase(), a.folder.toLowerCase()] : [p, a.folder]
    if (at === folder) return a.as
    if (at.startsWith(folder + sep)) return a.as + p.slice(folder.length)
  }
  return path
}

/** Text that may hold paths anywhere in it (a stop reason: the orchestrator's own words, a Python list of paths), with
 *  every name of the home folder homeAliases gives written as the screens write it; on Windows also as Python's repr
 *  doubles its backslashes, and without regard to case. */
export function shownText(text: string, home: string = homedir(), platform: NodeJS.Platform = process.platform, env: NodeJS.ProcessEnv = process.env,
  real: (p: string) => string = realOf): string {
  if (!text) return text
  let out = text
  for (const a of homeAliases(home, platform, env, real)) {
    const forms = platform === 'win32' ? [a.folder, a.folder.replace(/\\/g, '\\\\'), a.folder.replace(/\\/g, '/')] : [a.folder]
    for (const f of forms.sort((x, y) => y.length - x.length)) {
      const rx = new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w.-])', platform === 'win32' ? 'gi' : 'g')
      out = out.replace(rx, a.as)
    }
  }
  return out
}

/** The code of an error, for a log line: never its message, which may carry a path or a name. */
export function errorCode(e: unknown): string {
  const x = e as { code?: unknown; name?: unknown } | null
  return typeof x?.code === 'string' || typeof x?.code === 'number' ? String(x.code) : typeof x?.name === 'string' ? x.name : typeof e
}

export function fileLog(dir: string, name: string, home: string = homedir()): { line: (text: string) => void; raw: (chunk: Buffer) => void } {
  const path = join(dir, name)
  let ready = false
  const write = (data: string) => {
    try {
      if (!ready) { mkdirSync(dir, { recursive: true, mode: 0o700 }); ready = true }
      appendFileSync(path, tildify(data, home), { mode: 0o600 })
    } catch {
      // Logging must never break the app.
    }
  }
  return { line: (text) => write(`${new Date().toISOString()} ${text}\n`), raw: (chunk) => write(chunk.toString('utf8')) }
}
