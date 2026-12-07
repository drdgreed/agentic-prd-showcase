// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { allowedRequest, appResponse, CSP, isAppUrl, pageUrl } from '../electron/main/serve'

const base = mkdtempSync(join(tmpdir(), 'prd-builder-serve-'))
const root = join(base, 'renderer')
mkdirSync(join(root, 'assets'), { recursive: true })
writeFileSync(join(root, 'index.html'), '<!doctype html><title>PRD Builder</title>')
writeFileSync(join(root, 'assets', 'a.js'), 'export {}')
writeFileSync(join(base, 'secret.txt'), 'outside the renderer')
afterAll(() => rmSync(base, { recursive: true, force: true }))

describe('app:// serving', () => {
  it('serves the renderer with the CSP header and the right type', async () => {
    const r = await appResponse(root, 'app://prd-builder/index.html')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-security-policy')).toBe(CSP)
    expect(r.headers.get('content-type')).toBe('text/html; charset=utf-8')
    expect(await r.text()).toMatch(/PRD Builder/)
    expect((await appResponse(root, 'app://prd-builder/')).status).toBe(200)
    expect((await appResponse(root, 'app://prd-builder/assets/a.js')).headers.get('content-type')).toBe('text/javascript; charset=utf-8')
  })

  it('never reads outside the renderer folder, and only for its own host', async () => {
    for (const url of ['app://prd-builder/../secret.txt', 'app://prd-builder/%2e%2e/secret.txt', 'app://prd-builder/assets/%2e%2e%2f%2e%2e%2fsecret.txt',
      'app://prd-builder/..%2fsecret.txt', 'app://other/index.html', 'app://prd-builder/missing.js', 'app://prd-builder/%E0%A4%A']) {
      const r = await appResponse(root, url)
      expect(r.status, url).toBe(404)
      expect(await r.text()).not.toMatch(/outside/)
    }
  })

  it('the pages as shipped carry the same strict CSP as the header; only the dev server relaxes connect-src', () => {
    for (const page of ['index.html', 'print.html']) {
      const meta = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(readFileSync(join(__dirname, '..', 'src', page), 'utf8'))?.[1]
      expect(meta, page).toBe(CSP)
    }
    const config = readFileSync(join(__dirname, '..', 'electron.vite.config.mts'), 'utf8')
    expect(config).toMatch(/apply: 'serve',\s+transformIndexHtml/)
  })

  it('the CSP forbids network, plugins, frames and inline script', () => {
    for (const d of ["default-src 'self'", "script-src 'self'", "connect-src 'none'", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"]) expect(CSP).toContain(d)
    expect(CSP).not.toMatch(/unsafe-eval|script-src[^;]*unsafe-inline/)
  })

  it('knows the app’s own pages, in production and in development', () => {
    expect(isAppUrl('app://prd-builder/index.html')).toBe(true)
    expect(isAppUrl('app://prd-builder.evil/index.html')).toBe(false)
    expect(isAppUrl('file:///x/index.html')).toBe(false)
    expect(isAppUrl('http://localhost:5173/print.html', 'http://localhost:5173')).toBe(true)
    expect(isAppUrl('http://localhost:5174/', 'http://localhost:5173')).toBe(false)
    expect(pageUrl('print')).toBe('app://prd-builder/print.html')
    expect(pageUrl('print', 'http://localhost:5173')).toBe('http://localhost:5173/print.html')
  })

  it('lets a page load only its own files and inline images', () => {
    expect(allowedRequest('app://prd-builder/assets/a.js', undefined, true)).toBe(true)
    expect(allowedRequest('data:image/png;base64,AA', undefined, true)).toBe(true)
    for (const u of ['https://example.com/x.js', 'http://127.0.0.1:8080/', 'file:///etc/passwd', 'app://other/x', 'devtools://devtools/x']) expect(allowedRequest(u, undefined, true), u).toBe(false)
    expect(allowedRequest('ws://localhost:5173/', 'http://localhost:5173', false)).toBe(true)
    expect(allowedRequest('https://example.com/', 'http://localhost:5173', false)).toBe(false)
  })
})
