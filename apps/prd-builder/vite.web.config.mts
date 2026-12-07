// Browser-only build of the screens against the mock bridge, for design work and
// Playwright render checks. Never shipped: the desktop app is built by electron-vite.
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { builtFrom } from './electron/main/buildstamp'

const here = import.meta.dirname

// As in electron.vite.config.mts: only the dev server's copy of the page may reach Vite's hot-reload socket.
const devCsp = (): Plugin => ({
  name: 'prd-builder-dev-csp',
  apply: 'serve',
  transformIndexHtml: (html) => html.replace("connect-src 'none'", "connect-src 'self' ws://localhost:* ws://127.0.0.1:*")
})

export default defineConfig({
  root: resolve(here, 'src'),
  mode: 'web',
  plugins: [react(), tailwindcss(), devCsp()],
  // The build's date and commit, as the desktop build stamps them (electron.vite.config.mts, D59).
  define: { __PRD_BUILDER_BUILT__: JSON.stringify(builtFrom(here)) },
  server: { host: '127.0.0.1', port: 5199, strictPort: true },
  preview: { host: '127.0.0.1', port: 5199, strictPort: true },
  build: { outDir: resolve(here, 'out/web'), emptyOutDir: true }
})
