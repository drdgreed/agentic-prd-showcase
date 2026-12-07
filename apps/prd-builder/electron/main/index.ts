// PRD Builder main process. Owns the window, dialogs, saving and printing, and the
// Python sidecar; the renderer reaches it only through prdb:invoke (ipc.ts).
import { app, BrowserWindow, ipcMain } from 'electron'
import { spawn } from 'node:child_process'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { EVENTS, type EventName, type RunProgress } from '../../shared/bridge'
import { logLine } from '../../shared/version'
import { adapt, adaptEvent, TIMEOUTS, type Ctx } from './adapt'
import { buildState } from './buildstamp'
import { registerIpc } from './ipc'
import { bundledPython, dataRoot, debugSwitches, findService, findWindowsPython, launchEnv, serviceCandidates, sidecarCommand } from './locate'
import { fileLog, shownPath, shownText } from './log'
import { markdownToDocx } from './docx'
import { pageSizeFor } from './export-names'
import { mainHandlers } from './main-methods'
import { registerPrint, renderPdf } from './pdf'
import { RunGuard } from './runguard'
import { lockDown, registerAppScheme, serveApp } from './security'
import { isAppUrl, pageUrl } from './serve'
import { MESSAGES, Sidecar } from './sidecar'

// A packaged app ignores the development overrides (the page's URL, the sidecar's location and its Python).
const env = launchEnv(process.env, app.isPackaged)
const devUrl = env['ELECTRON_RENDERER_URL']
const root = dataRoot(env, homedir())

// The window's security settings, in one place. Also left on the main process's
// global so the Playwright check can read exactly what the window was given.
const WEB_PREFERENCES = {
  contextIsolation: true,
  sandbox: true,
  nodeIntegration: false,
  webSecurity: true,
  webviewTag: false,
  spellcheck: true,
  devTools: !app.isPackaged
} as const
;(globalThis as Record<string, unknown>)['prdBuilderWebPreferences'] = WEB_PREFERENCES

// Chromium's own files live beside the app's data, so a test's PRD_BUILDER_HOME keeps them apart too.
app.setPath('userData', join(root, 'electron'))
registerAppScheme()

const log = fileLog(join(root, 'logs'), 'main.log')
const sidecarLog = fileLog(join(root, 'logs'), 'sidecar.log')
// Which PRD Builder this is (D59), first among each start's lines, so the log says which copy wrote what follows.
log.line(`${logLine()}; ${app.isPackaged ? 'packaged' : 'unpackaged'}`)
const events = new Set<string>(EVENTS)

// A packaged app never starts under a debugger: it would expose the sidecar and every session to it. The one exception
// is the build CI drives with Playwright, which needs the inspector (PRD_BUILDER_SMOKE_BUILD=1 at build time, with the
// inspect fuse on): it is never shipped, and in every other build __SMOKE_BUILD__ is false.
declare const __SMOKE_BUILD__: boolean
declare const __SOURCE_HASH__: string
if (app.isPackaged && !__SMOKE_BUILD__) {
  const switches = debugSwitches([...process.argv, ...process.execArgv], env['NODE_OPTIONS'])
  for (const s of ['inspect', 'inspect-brk', 'inspect-port', 'remote-debugging-port', 'remote-debugging-pipe']) if (app.commandLine.hasSwitch(s)) switches.push('--' + s)
  if (switches.length) {
    log.line(`refused to start: debugging switches ${[...new Set(switches)].join(' ')}`)
    process.exit(1)
  }
}

function broadcast(name: EventName, data: unknown): void {
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send(`prdb:event:${name}`, data)
}

// A packaged app's sidecar and Python are in its Resources (electron-builder.yml extraResources); see locate.ts.
const resources = app.isPackaged ? process.resourcesPath : undefined
const serviceMain = findService(serviceCandidates(env, __dirname, resources))
const cmd = serviceMain ? sidecarCommand(serviceMain, env, homedir(), process.platform, findWindowsPython, resources ? bundledPython(resources) : undefined) : undefined
const guard = new RunGuard((id) => adapt(ctx, 'runs.stop', { id }), log.line)
const sidecar = new Sidecar({
  // windowsHide: no console window for the sidecar on Windows (nothing changes elsewhere).
  spawn: () => spawn(cmd!.python, cmd!.args, { cwd: cmd!.cwd, env: cmd!.env, stdio: 'pipe', windowsHide: true }),
  onEvent: (name, data) => {
    if (name === 'sidecar.ready') return
    const shaped = adaptEvent(name, data, (t) => shownText(t)) as RunProgress | undefined
    if (!shaped || !events.has(name)) return log.line(`sidecar event ${name} kept in main`)
    if (shaped.session_id) (name === 'run.ended' ? guard.ended(shaped.session_id) : guard.started(shaped.session_id))
    broadcast(name as EventName, shaped)
  },
  onDown: (message) => broadcast('sidecar.down', { message }),
  log: (l) => log.line(`sidecar: ${l}`),
  onStderr: sidecarLog.raw,
  timeoutFor: (m) => TIMEOUTS[m] ?? 30_000
})
const ctx: Ctx = {
  call: (m, p) => sidecar.call(m, p),
  log: log.line,
  shown: (p) => shownPath(p),  // paths on screen with the home folder as ~ (%USERPROFILE% on Windows)
  shownText: (t) => shownText(t)  // and inside text that holds paths, such as a stop reason's raw words
}

// Whether this copy was built before the latest changes to the source beside it (D44, D48): unpackaged and run from its
// built files only, looked at once, when the screens first ask. The source is apps/prd-builder, two folders up from out/main.
let built: { stale: boolean } | undefined
const build = () => (built ??= buildState({ packaged: app.isPackaged, dev: !!devUrl, builtHash: __SOURCE_HASH__,
  root: env['PRD_BUILDER_SOURCE_ROOT'] || join(__dirname, '..', '..') }))

// The app's icon (build/icon.svg, rendered by scripts/make_icons.sh). A packaged app carries it in its bundle and its
// .exe; unpackaged, the window and the macOS Dock are given it here so PRD Builder isn't shown as Electron's atom.
const ICON = join(__dirname, '../../build/icon.png')

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    ...(app.isPackaged ? {} : { icon: ICON }),
    width: 1440,
    height: 900,
    minWidth: 360,
    minHeight: 640,
    show: false,
    title: 'PRD Builder',
    backgroundColor: '#FFFFFF',
    webPreferences: { preload: join(__dirname, '../preload/index.js'), ...WEB_PREFERENCES }
  })
  win.once('ready-to-show', () => win.show())
  void win.loadURL(pageUrl('index', devUrl))
  return win
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0]
    if (win) { if (win.isMinimized()) win.restore(); win.focus() }
  })

  app.whenReady().then(() => {
    if (process.platform === 'darwin' && !app.isPackaged) app.dock?.setIcon(ICON)
    lockDown(devUrl)
    if (!devUrl) serveApp(join(__dirname, '../renderer'))
    if (cmd) sidecar.start()
    else log.line(`no sidecar found; looked in ${serviceCandidates(env, __dirname, resources).join(', ')}`)
    registerPrint()
    registerIpc(ipcMain, {
      isAppUrl: (u) => isAppUrl(u, devUrl),
      sidecar: (m, p) => (cmd ? adapt(ctx, m, p as never) : Promise.reject({ code: 'sidecar_down', message: MESSAGES.gone })),
      main: mainHandlers({ ctx, printUrl: pageUrl('print', devUrl), printPreload: join(__dirname, '../preload/print.js'), build }),
      log: log.line,
      observe: (m, p) => {
        const id = (p as { id?: string } | undefined)?.id
        if (id && m === 'runs.start') guard.started(id)
        if (id && m === 'runs.stop') guard.ended(id)
      }
    })
    guard.install()
    // For the Playwright walk only (never in a packaged app; not reachable from any page): the PDF and Word
    // makers on a given Markdown text, so they can be checked before the runs module supplies real files.
    if (!app.isPackaged) {
      (globalThis as Record<string, unknown>)['prdBuilderTest'] = {
        pdf: (markdown: string, title: string, rehearsal: boolean) => renderPdf({ markdown, title, rehearsal, pageSize: pageSizeFor(app.getLocaleCountryCode()), url: pageUrl('print', devUrl), preload: join(__dirname, '../preload/print.js') }),
        docx: (markdown: string, title: string) => markdownToDocx(markdown, { title, author: 'PRD Builder', footer: 'PRD Builder test — Page ' })
      }
    }
    createWindow()
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
  })

  // The sidecar exits when its stdin closes; a run it started carries on, kept awake (caffeinate; on Windows a helper).
  let sidecarClosed = false
  app.on('will-quit', (e) => {
    if (sidecarClosed) return
    e.preventDefault()
    void sidecar.stop().finally(() => { sidecarClosed = true; app.quit() })
  })
}

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
