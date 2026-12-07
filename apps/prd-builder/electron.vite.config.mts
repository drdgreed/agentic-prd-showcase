import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { builtFrom, sourceHash } from './electron/main/buildstamp'

const here = import.meta.dirname
// When this build is made and from which commit (D59): one stamp for the main process and the screens alike.
const built = JSON.stringify(builtFrom(here))

// The shipped pages keep connect-src 'none' (as the app:// CSP header does). Only the dev server's copy lets the page
// reach Vite's hot-reload socket.
const devCsp = (): Plugin => ({
  name: 'prd-builder-dev-csp',
  apply: 'serve',
  transformIndexHtml: (html) => html.replace("connect-src 'none'", "connect-src 'self' ws://localhost:* ws://127.0.0.1:*")
})

export default defineConfig({
  // Electron 44: Node 24 in main and the preloads, Chromium 152 in the renderer.
  // docx is bundled into the main process, so the packaged app ships no node_modules (electron-builder.yml).
  // __SMOKE_BUILD__ is true only in the build CI drives with Playwright (PRD_BUILDER_SMOKE_BUILD=1): see index.ts.
  // __SOURCE_HASH__: the fingerprint of the source this build is made from, so an unpackaged app can say when the source
  // beside it has changed since (buildstamp.ts, D48).
  // __PRD_BUILDER_BUILT__: the build's date and commit, which Settings and main.log say with package.json's version (D59).
  main: {
    define: { __SMOKE_BUILD__: JSON.stringify(process.env['PRD_BUILDER_SMOKE_BUILD'] === '1'), __SOURCE_HASH__: JSON.stringify(sourceHash(here)), __PRD_BUILDER_BUILT__: built },
    build: { target: 'node24', externalizeDeps: { exclude: ['docx'] }, rollupOptions: { input: { index: resolve(here, 'electron/main/index.ts') } } }
  },
  preload: {
    build: { target: 'node24', rollupOptions: { input: { index: resolve(here, 'electron/preload/index.ts'), print: resolve(here, 'electron/preload/print.ts') } } }
  },
  renderer: {
    root: resolve(here, 'src'),
    define: { __PRD_BUILDER_BUILT__: built },
    build: { target: 'chrome152', rollupOptions: { input: { index: resolve(here, 'src/index.html'), print: resolve(here, 'src/print.html') } } },
    plugins: [react(), tailwindcss(), devCsp()]
  }
})
