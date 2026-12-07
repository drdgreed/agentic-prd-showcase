// The one IPC entry point, `prdb:invoke`. It answers only the app's own page, only
// methods on the contract's allowlist, and always with an Envelope: Electron carries
// only an Error's text across processes, so a thrown error would lose its code. The log
// file under the data root gets the method and the code — never the message, which may
// name a file or a person — and, for a fault inside PRD Builder, where in the code it was.
import { MAIN_METHODS, METHODS, type BridgeError, type Envelope, type Method } from '../../shared/bridge'
import type { SidecarMethod } from './adapt'
import { errorCode } from './log'
import { SidecarError } from './sidecar'

export const PLAIN = {
  notAllowed: (method: string) => `PRD Builder has no action called ${method}.`,
  wrongPage: 'PRD Builder answers only its own screens, so that request was refused.',
  internal: 'Something went wrong inside PRD Builder, so that did not finish. The details are in the log.'
}

export interface InvokeEvent { senderFrame?: { url: string } | null; sender?: unknown }
export type MainHandler = (params: unknown, sender: unknown) => Promise<unknown>

export interface InvokeDeps {
  isAppUrl: (url: string) => boolean
  sidecar: (method: SidecarMethod, params: unknown) => Promise<unknown>
  main: Partial<Record<Method, MainHandler>>
  log: (line: string) => void
  /** Told about each successful call (main keeps track of runs for sleep and quit). */
  observe?: (method: Method, params: unknown, result: unknown) => void
}

const allowed = new Set<string>(METHODS)
const mainOnly = new Set<string>(MAIN_METHODS)

/** Where in PRD Builder's code an error came from: the stack's frames, without the message line. */
const frames = (stack: unknown) => (typeof stack === 'string' ? stack.split('\n').filter((l) => /^\s+at /.test(l)).slice(0, 8).map((l) => l.trim()).join(' | ') : '')

/** Plain errors (the sidecar's, the adapter's own) pass as they are; anything else — a Node error that may
 *  carry a path, a bug — becomes one plain sentence, and its code and frames go to the log. */
export function toBridgeError(e: unknown, log: (line: string) => void, method: string): BridgeError {
  const x = e as { code?: unknown; message?: unknown; stack?: unknown }
  const plain = e instanceof SidecarError || (!!x && !(e instanceof Error) && typeof x === 'object')
  if (plain && typeof x.code === 'string' && typeof x.message === 'string') {
    log(`${method} -> ${x.code}`)
    return { code: x.code, message: x.message }
  }
  const at = frames(x?.stack)
  log(`${method} -> internal (${errorCode(e)})${at ? ' at ' + at : ''}`)
  return { code: 'internal', message: PLAIN.internal }
}

/** The scheme and host of a page, for the log: never its path, which may name a file. */
function pageOrigin(url: string): string {
  try {
    const u = new URL(url)
    return u.protocol + (u.host ? '//' + u.host : '')
  } catch {
    return 'an unknown page'
  }
}

export function makeInvoke(deps: InvokeDeps) {
  return async (event: InvokeEvent, method: unknown, params: unknown): Promise<Envelope> => {
    const url = event.senderFrame?.url ?? ''
    if (!deps.isAppUrl(url)) {
      deps.log(`refused a request from ${pageOrigin(url)}`)
      return { ok: false, error: { code: 'not_allowed', message: PLAIN.wrongPage } }
    }
    if (typeof method !== 'string' || !allowed.has(method)) {
      deps.log(`refused unknown method ${String(method).slice(0, 80)}`)
      return { ok: false, error: { code: 'not_allowed', message: PLAIN.notAllowed(String(method).slice(0, 80)) } }
    }
    try {
      const p = params ?? undefined
      let result: unknown
      if (mainOnly.has(method)) {
        const handler = deps.main[method as Method]
        if (!handler) throw { code: 'not_ready', message: PLAIN.internal }
        result = await handler(p, event.sender)
      } else result = await deps.sidecar(method as SidecarMethod, p)
      deps.observe?.(method as Method, p, result)
      return { ok: true, result: result ?? null }
    } catch (e) {
      return { ok: false, error: toBridgeError(e, deps.log, method) }
    }
  }
}

export function registerIpc(ipcMain: { handle(channel: string, fn: (event: InvokeEvent, ...args: any[]) => unknown): void }, deps: InvokeDeps): void {
  const invoke = makeInvoke(deps)
  ipcMain.handle('prdb:invoke', (event: InvokeEvent, method: unknown, params: unknown) => invoke(event, method, params))
}
