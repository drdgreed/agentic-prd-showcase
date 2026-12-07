// The environment every Electron spec starts PRD Builder with: never the whole of process.env (review of PR #30, after
// a check reached the real claude). It keeps only what an app needs to start, and makes a model call impossible:
//  - a development build's sidecar takes ASM_CLAUDE_BIN, here the checks' stand-in that refuses every call and logs it
//    (service/tests/claude_deny.py), so a live path taken by mistake reaches it, never claude;
//  - a packaged build ignores ASM_CLAUDE_BIN (locate.ts DEV_ONLY_ENV), so it gets a home folder of its own and a PATH
//    without the user's folders: the claude command in ~/.local/bin (or anywhere under the real home) is not there;
//  - Claude Code's folder is an empty one (CLAUDE_CONFIG_DIR), where the stand-in writes its log.
// Each spec then requires that log to be empty (denied()).
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, join } from 'node:path'

const APP_DIR = join(__dirname, '..')
export const DENY = join(APP_DIR, 'service', 'tests', 'claude_deny.py')
const KEEP = ['PATH', 'HOME', 'USER', 'LOGNAME', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TMPDIR', 'TMP', 'TEMP', 'SHELL', 'DISPLAY', 'XAUTHORITY',
  'PRD_BUILDER_PYTHON', 'CI', 'GITHUB_ACTIONS',
  // Windows: what a process needs to start at all, and the names Python's getpass and Electron read
  'SystemRoot', 'SYSTEMROOT', 'SystemDrive', 'windir', 'ComSpec', 'PATHEXT', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'ProgramFiles',
  'ProgramFiles(x86)', 'ProgramW6432', 'CommonProgramFiles', 'ProgramData', 'ALLUSERSPROFILE', 'PUBLIC', 'HOMEDRIVE', 'HOMEPATH',
  'USERNAME', 'USERDOMAIN', 'COMPUTERNAME', 'OS', 'NUMBER_OF_PROCESSORS', 'PROCESSOR_ARCHITECTURE']

const configOf = (home: string) => join(home, 'claude-config')

/** The env to start PRD Builder with, its data in `home`. `packaged`: a packaged build (see above). `extra` is added last
 *  (a spec that passes development overrides on purpose, to see a packaged app ignore them). */
/** The home folder a packaged app is given (packaged: true), where it looks for the claude command and finds none. */
export const ownHome = (home: string) => join(home, 'user-home')

export function appEnv(home: string, extra: Record<string, string> = {}, packaged = false): Record<string, string> {
  const env: Record<string, string> = {}
  for (const k of KEEP) if (process.env[k]) env[k] = process.env[k]!
  mkdirSync(configOf(home), { recursive: true })
  Object.assign(env, { PRD_BUILDER_HOME: home, CLAUDE_CONFIG_DIR: configOf(home), ASM_CLAUDE_BIN: DENY })
  if (packaged) {
    const own = ownHome(home)
    // The folders a user's home has, so the system can name them (on Windows the Downloads known folder resolves
    // through %USERPROFILE%, and Electron's getPath fails if it does not exist).
    for (const d of ['Downloads', 'Documents', 'Desktop', join('AppData', 'Roaming'), join('AppData', 'Local')]) mkdirSync(join(own, d), { recursive: true })
    const real = homedir()
    env['PATH'] = (process.env['PATH'] ?? '').split(delimiter).filter((p) => p && !p.toLowerCase().startsWith(real.toLowerCase())).join(delimiter)
    if (process.platform === 'win32') {
      Object.assign(env, { USERPROFILE: own, APPDATA: join(own, 'AppData', 'Roaming'), LOCALAPPDATA: join(own, 'AppData', 'Local') })
      delete env['HOMEDRIVE']
      delete env['HOMEPATH']
    } else env['HOME'] = own
  }
  return { ...env, ...extra }
}

/** The calls the stand-in refused for the app started on `home` (each a JSON line): [] unless a model call was tried. */
export function denied(home: string): unknown[] {
  const log = join(configOf(home), 'claude-deny.log')
  return existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []
}

/** The check for missing information runs in the background (D56): `sufficiency.review` answers at once with it
 *  running. Ask `state` until it has ended, and give that state. */
export async function whenEnded<T extends { review: { state: string } }>(state: () => Promise<T>, ms = 120_000): Promise<T> {
  const until = Date.now() + ms
  let st = await state()
  while (st.review.state === 'running') {
    if (Date.now() > until) throw new Error('the check for missing information did not end')
    await new Promise((r) => setTimeout(r, 250))
    st = await state()
  }
  return st
}
