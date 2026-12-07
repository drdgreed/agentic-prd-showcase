// How the screens reach the bridge. In the desktop app the preload has already put
// `window.prdBuilder` on the page. In the browser build (`npm run dev:web`, mode
// "web") the mock is loaded instead; it is never bundled into the desktop app.
import type { PrdBuilderBridge } from '../../shared/bridge'

declare global {
  interface Window { prdBuilder?: PrdBuilderBridge }
}

let current: Promise<PrdBuilderBridge> | undefined

export function getBridge(): Promise<PrdBuilderBridge> {
  if (!current) {
    if (window.prdBuilder) current = Promise.resolve(window.prdBuilder)
    else if (import.meta.env.MODE === 'web') current = import('./mock').then((m) => m.createMockBridge())
    else current = Promise.reject({ code: 'no_bridge', message: 'PRD Builder started without its helper. Quit and open it again.' })
  }
  return current
}

// Tests supply their own bridge.
export function setBridgeForTests(bridge: PrdBuilderBridge): void {
  current = Promise.resolve(bridge)
}
