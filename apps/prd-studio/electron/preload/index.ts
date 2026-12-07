// Runs in the sandboxed preload. Exposes exactly two functions to the page and
// refuses any method or event that is not on the contract's allowlist.
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { EVENTS, METHODS, type Envelope, type EventName, type Method, type PrdStudioBridge } from '../../shared/bridge'

const methods = new Set<string>(METHODS)
const events = new Set<string>(EVENTS)

const bridge: PrdStudioBridge = {
  invoke(method: Method, ...params: unknown[]) {
    if (!methods.has(method)) return Promise.reject({ code: 'not_allowed', message: `PRD Studio has no action called ${method}.` })
    // Main always answers with an envelope, because Electron passes only an Error's
    // text across processes; this keeps the error's code and plain-English message.
    return ipcRenderer.invoke('prd:invoke', method, params[0] ?? null).then((reply: Envelope) => {
      if (reply && reply.ok) return reply.result
      throw reply?.error ?? { code: 'no_reply', message: 'PRD Studio’s helper did not answer. Try again; if it keeps happening, quit and open PRD Studio again.' }
    })
  },
  on(event: EventName, cb: (data: never) => void) {
    if (!events.has(event)) throw new Error(`PRD Studio has no event called ${event}.`)
    const listener = (_e: IpcRendererEvent, data: unknown) => cb(data as never)
    ipcRenderer.on(`prd:event:${event}`, listener)
    return () => { ipcRenderer.removeListener(`prd:event:${event}`, listener) }
  }
} as PrdStudioBridge

contextBridge.exposeInMainWorld('prdStudio', bridge)
