// How the built renderer is served in production: from the app's own `app://prd-builder/`
// origin (registered standard + secure in security.ts), every response carrying the CSP
// header. No Electron import, so the tests can call it directly.
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'

export const APP_HOST = 'prd-builder'
export const APP_ORIGIN = `app://${APP_HOST}`
export const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.ico': 'image/x-icon'
}

/** The app's own pages: app://prd-builder/… in production, the Vite dev server's origin in development. */
export function isAppUrl(url: string, devUrl?: string): boolean {
  if (devUrl) {
    try {
      return new URL(url).origin === new URL(devUrl).origin
    } catch {
      return false
    }
  }
  return url.startsWith(APP_ORIGIN + '/')
}

/** What any page of the app may load: its own files, inline data images, and in development the dev server. */
export function allowedRequest(url: string, devUrl: string | undefined, packaged: boolean): boolean {
  if (url.startsWith('app:')) return url.startsWith(APP_ORIGIN + '/')
  if (url.startsWith('data:')) return true
  if (url.startsWith('devtools:') || url.startsWith('chrome-extension:')) return !packaged
  if (!devUrl) return false
  try {
    const u = new URL(url)
    return ['http:', 'ws:'].includes(u.protocol) && u.host === new URL(devUrl).host
  } catch {
    return false
  }
}

export function pageUrl(page: 'index' | 'print', devUrl?: string): string {
  return devUrl ? new URL(`${page}.html`, devUrl.endsWith('/') ? devUrl : devUrl + '/').toString() : `${APP_ORIGIN}/${page}.html`
}

const notFound = () => new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain', 'content-security-policy': CSP } })

/** Answer an app:// request from `root` (out/renderer). Nothing outside root is ever read. */
export async function appResponse(root: string, url: string): Promise<Response> {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return notFound()
  }
  if (u.protocol !== 'app:' || u.host !== APP_HOST) return notFound()
  let rel: string
  try {
    rel = decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)
  } catch {
    return notFound()
  }
  const base = resolve(root)
  const file = resolve(base, '.' + rel)
  if (!file.startsWith(base + sep) || rel.includes('\0')) return notFound()
  try {
    const body = await readFile(file)
    return new Response(new Uint8Array(body), {
      headers: {
        'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
        'content-security-policy': CSP,
        'x-content-type-options': 'nosniff',
        'cache-control': 'no-store'
      }
    })
  } catch {
    return notFound()
  }
}
