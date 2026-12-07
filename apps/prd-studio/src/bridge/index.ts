// How the screens reach the bridge. In the desktop app the preload has already put
// `window.prdStudio` on the page. In the browser build (`npm run dev:web`, mode
// "web") the mock is loaded instead; it is never bundled into the desktop app.
import type { PrdStudioBridge } from '../../shared/bridge'

declare global {
  interface Window { prdStudio?: PrdStudioBridge }
}

let current: Promise<PrdStudioBridge> | undefined

export function getBridge(): Promise<PrdStudioBridge> {
  if (!current) {
    if (window.prdStudio) current = Promise.resolve(window.prdStudio)
    else if (import.meta.env.MODE === 'web') current = import('./mock').then((m) => m.createMockBridge())
    else current = Promise.reject({ code: 'no_bridge', message: 'PRD Studio started without its helper. Quit and open it again.' })
  }
  return current
}

// Tests supply their own bridge.
export function setBridgeForTests(bridge: PrdStudioBridge): void {
  current = Promise.resolve(bridge)
}
