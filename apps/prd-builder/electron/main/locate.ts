// Where the sidecar and the app's data live, and the exact command that starts the sidecar.
//
// Unpackaged (development, and the checks on the built files): the main bundle is apps/prd-builder/out/main/index.js,
// so the sidecar is ../../service/main.py from it, inside the repository it reads the agents from (service/paths.py
// finds the repository root from its own location), run by the computer's own Python.
// Packaged (electron-builder.yml): the sidecar is <resources>/repo/apps/prd-builder/service/main.py, inside a mirror of
// the repository files the agents read, so paths.py finds <resources>/repo the same way; and it is run by the app's
// own Python, <resources>/python (D34), never the computer's.
// PRD_BUILDER_SERVICE overrides the location; PRD_BUILDER_PYTHON the interpreter — in an unpackaged build only
// (launchEnv): a packaged app ignores both, and ELECTRON_RENDERER_URL, and refuses to start under a debugger.
// Every function that differs by platform takes it as its last argument (process.platform by default), so the tests
// can ask for Windows on a Mac: Windows' path rules, ';' between PATH entries, case-blind variable names, %APPDATA%.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, posix, win32 } from 'node:path'

export const DEFAULT_PYTHON = '/usr/bin/python3'
type Platform = NodeJS.Platform
const pathOf = (platform: Platform) => (platform === 'win32' ? win32 : posix)

/** A variable from `env`; on Windows its name is matched without regard to case, as Windows does (Path, PATH). */
export function envGet(env: NodeJS.ProcessEnv, key: string, platform: Platform = process.platform): string | undefined {
  if (env[key] !== undefined || platform !== 'win32') return env[key]
  const k = Object.keys(env).find((n) => n.toUpperCase() === key.toUpperCase())
  return k === undefined ? undefined : env[k]
}

/** What a Python on Windows and the claude command need from the environment to run at all (SYSTEMROOT above all),
 *  to find the user's folders, and to find Git Bash for Claude Code. */
export const WINDOWS_ENV = ['SYSTEMROOT', 'WINDIR', 'SYSTEMDRIVE', 'USERPROFILE', 'HOMEDRIVE', 'HOMEPATH', 'APPDATA', 'LOCALAPPDATA',
  'PROGRAMDATA', 'PROGRAMFILES', 'PROGRAMFILES(X86)', 'PROGRAMW6432', 'COMMONPROGRAMFILES', 'TEMP', 'TMP', 'USERNAME', 'USERDOMAIN',
  'COMPUTERNAME', 'PATHEXT', 'COMSPEC', 'PROCESSOR_ARCHITECTURE', 'NUMBER_OF_PROCESSORS', 'OS', 'CLAUDE_CODE_GIT_BASH_PATH'] as const

/** Runs a candidate Python and returns what it printed, or undefined if it did not run. */
export type Probe = (command: string, args: string[]) => string | undefined
const probe: Probe = (command, args) => {
  try {
    return execFileSync(command, args, { encoding: 'utf8', timeout: 15_000, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).trim() || undefined
  } catch {
    return undefined
  }
}

/** Windows: the Python the py launcher picks (py -3), else python or python3 on PATH, as the path it reports for itself
 *  (sys.executable). The Microsoft Store's python.exe alias, when no Python is installed, prints nothing and is passed over. */
export function findWindowsPython(run: Probe = probe): string | undefined {
  const ask = ['-c', 'import sys; sys.stdout.write(sys.executable)']
  for (const [command, args] of [['py', ['-3']], ['python', []], ['python3', []]] as const) {
    const out = run(command, [...args, ...ask])
    if (out && win32.isAbsolute(out)) return out
  }
  return undefined
}

/** Development overrides: where the page, the sidecar and its Python come from. */
// PRD_BUILDER_SOURCE_ROOT: the folder whose source the build is compared with (buildstamp.ts), for the checks.
// ASM_CLAUDE_BIN: the claude command the sidecar uses (the checks point it at a stand-in that refuses every call).
export const DEV_ONLY_ENV = ['ELECTRON_RENDERER_URL', 'PRD_BUILDER_SERVICE', 'PRD_BUILDER_PYTHON', 'PRD_BUILDER_SOURCE_ROOT', 'ASM_CLAUDE_BIN'] as const

/** The environment main acts on: a packaged app drops the development overrides (dependency review M1). */
export function launchEnv(env: NodeJS.ProcessEnv, packaged: boolean): NodeJS.ProcessEnv {
  if (!packaged) return env
  const out = { ...env }
  for (const key of DEV_ONLY_ENV) delete out[key]
  return out
}

const DEBUG_SWITCH = /^--(inspect(-brk|-port|-wait|-publish-uid)?|remote-debugging-(port|pipe)|debug(-brk|-port)?)(=|$)/

/** The switches that would open the app to a debugger, from its arguments and NODE_OPTIONS. */
export function debugSwitches(args: readonly string[], nodeOptions = ''): string[] {
  return [...args, ...nodeOptions.split(/\s+/)].filter((a) => DEBUG_SWITCH.test(a)).map((a) => a.split('=')[0]!)
}

/** Passed to the sidecar so a live draft's claude works behind a company proxy (with its own certificates). */
export const NETWORK_ENV = ['HTTPS_PROXY', 'HTTP_PROXY', 'NO_PROXY', 'ALL_PROXY', 'https_proxy', 'http_proxy', 'no_proxy', 'all_proxy',
  'NODE_EXTRA_CA_CERTS', 'SSL_CERT_FILE', 'REQUESTS_CA_BUNDLE'] as const

/** Where the sidecar may be: a packaged app's `resources` (process.resourcesPath) holds it, and nothing else is looked
 *  at; unpackaged, the override, then the repository's service/ beside the built main bundle. */
export function serviceCandidates(env: NodeJS.ProcessEnv, mainDir: string, resources?: string): string[] {
  if (resources) return [join(resources, 'repo', 'apps', 'prd-builder', 'service', 'main.py')]
  return [env['PRD_BUILDER_SERVICE'], join(mainDir, '..', '..', 'service', 'main.py')].filter((p): p is string => !!p)
}

/** The packaged app's own Python (scripts/fetch_python.mjs puts it at <resources>/python), and the folder its
 *  commands are in. */
export interface Bundled { python: string; bin: string }
export function bundledPython(resources: string, platform: Platform = process.platform): Bundled {
  const p = pathOf(platform)
  const root = p.join(resources, 'python')
  return platform === 'win32' ? { python: p.join(root, 'python.exe'), bin: root } : { python: p.join(root, 'bin', 'python3'), bin: p.join(root, 'bin') }
}

export function findService(candidates: string[], exists: (p: string) => boolean = existsSync): string | undefined {
  return candidates.find((p) => exists(p))
}

/** The app's data root; the sidecar computes the same one (service/oscompat.py default_data_root): on a Mac
 *  ~/Library/Application Support/PRD Builder, on Windows %APPDATA%\PRD Builder, on Linux $XDG_DATA_HOME or ~/.local/share. */
export function dataRoot(env: NodeJS.ProcessEnv, home: string, platform: Platform = process.platform): string {
  const set = envGet(env, 'PRD_BUILDER_HOME', platform)
  if (set) return set
  if (platform === 'win32') return win32.join(envGet(env, 'APPDATA', platform) || win32.join(home, 'AppData', 'Roaming'), 'PRD Builder')
  if (platform === 'darwin') return posix.join(home, 'Library', 'Application Support', 'PRD Builder')
  const xdg = env['XDG_DATA_HOME']
  return posix.join(xdg && posix.isAbsolute(xdg) ? xdg : posix.join(home, '.local', 'share'), 'PRD Builder')
}

/** An absolute PATH that finds `claude` and pandoc even when the app is opened from the Finder; on Windows
 *  ~/.local/bin (where claude.exe installs) first, then the user's own PATH, joined with ';'. */
export function searchPath(env: NodeJS.ProcessEnv, home: string, platform: Platform = process.platform): string {
  const p = pathOf(platform)
  const sep = platform === 'win32' ? ';' : ':'
  const fixed = platform === 'win32' ? [win32.join(home, '.local', 'bin')]
    : [posix.join(home, '.local', 'bin'), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin']
  const extra = (envGet(env, 'PATH', platform) ?? '').split(sep).filter((d) => p.isAbsolute(d) && !fixed.includes(d))
  return [...fixed, ...extra].join(sep)
}

export interface SidecarCommand { python: string; args: string[]; cwd: string; env: Record<string, string> }

/** The command that starts the sidecar. `bundled` (a packaged app): the app's own Python runs it, reading only its own
 *  site-packages (PYTHONNOUSERSITE=1: never a user's PyYAML), and on a Mac its bin folder comes first on PATH, so the
 *  rehearsal stub's `#!/usr/bin/env python3` is that Python too (a Mac without the developer tools has no other). */
export function sidecarCommand(serviceMain: string, env: NodeJS.ProcessEnv, home: string, platform: Platform = process.platform,
  findPython: () => string | undefined = findWindowsPython, bundled?: Bundled): SidecarCommand {
  // PYTHONUTF8=1: the sidecar and every child it starts read and write UTF-8, whatever Windows' code page is.
  const path = searchPath(env, home, platform)
  const out: Record<string, string> = { HOME: home, PATH: bundled && platform !== 'win32' ? `${bundled.bin}:${path}` : path, PYTHONDONTWRITEBYTECODE: '1', PYTHONUTF8: '1' }
  if (bundled) out['PYTHONNOUSERSITE'] = '1'
  // CLAUDE_CONFIG_DIR: Claude Code's own folder, when one is set (effort.py reads it; claude uses it). ASM_CLAUDE_BIN,
  // unpackaged only: the claude command the sidecar uses, which PRD Builder's checks point at a stand-in that refuses.
  for (const key of ['PRD_BUILDER_HOME', 'TMPDIR', 'USER', 'LOGNAME', 'LANG', 'CLAUDE_CONFIG_DIR', ...(bundled ? [] : ['ASM_CLAUDE_BIN']),
    ...NETWORK_ENV, ...(platform === 'win32' ? WINDOWS_ENV : [])]) {
    const v = envGet(env, key, platform)
    const taken = platform === 'win32' && Object.keys(out).some((k) => k.toUpperCase() === key.toUpperCase()) // https_proxy is HTTPS_PROXY there
    if (v && !taken) out[key] = v
  }
  const python = bundled?.python ?? (envGet(env, 'PRD_BUILDER_PYTHON', platform) || (platform === 'win32' ? findPython() ?? 'python.exe' : DEFAULT_PYTHON))
  // -B: no .pyc anywhere. Never -I or -s: the computer's own Python finds PyYAML in the user's site-packages.
  return { python, args: ['-B', serviceMain], cwd: pathOf(platform).dirname(serviceMain), env: out }
}
