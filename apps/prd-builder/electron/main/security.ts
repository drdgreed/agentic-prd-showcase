// Window security (D10, D19). The renderer is served from app://prd-builder/ with a CSP
// header in production (the Vite URL in development); every web contents — the main
// window and the hidden print windows — is kept on the app's own pages, may not open
// windows or attach a webview, gets no permission, and may not reach the network.
// DevTools only in an unpackaged build.
import { app, protocol, session, type Event, type WebContents } from 'electron'
import { allowedRequest, appResponse, isAppUrl } from './serve'

/** Before `ready`: app:// behaves like a real origin (relative URLs, secure context). */
export function registerAppScheme(): void {
  protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true } }])
}

export function serveApp(rendererDir: string): void {
  protocol.handle('app', (request) => appResponse(rendererDir, request.url))
}

function guardContents(wc: WebContents, devUrl?: string): void {
  wc.setWindowOpenHandler(() => ({ action: 'deny' }))
  const stay = (e: Event, url: string) => { if (!isAppUrl(url, devUrl)) e.preventDefault() }
  wc.on('will-navigate', stay)
  wc.on('will-frame-navigate', (e) => { if (!isAppUrl(e.url, devUrl)) e.preventDefault() })
  wc.on('will-redirect', stay)
  wc.on('will-attach-webview', (e) => e.preventDefault())
  if (app.isPackaged) wc.on('devtools-opened', () => wc.closeDevTools())
}

/** After `ready`, before any window. */
export function lockDown(devUrl?: string): void {
  app.on('web-contents-created', (_e, wc) => guardContents(wc, devUrl))
  const s = session.defaultSession
  s.setPermissionRequestHandler((_wc, _permission, callback) => callback(false))
  s.setPermissionCheckHandler(() => false)
  s.webRequest.onBeforeRequest((details, callback) => callback({ cancel: !allowedRequest(details.url, devUrl, app.isPackaged) }))
}
