// Render checks, as a user would see them (D26):
//  - "web" projects load the browser build (mock bridge) in Chromium at the four
//    widths the design names: phone, tablet, desktop, projector.
//  - the "electron" project launches the built desktop app itself: electron.spec.ts drives the bridge,
//    electron-journey.spec.ts clicks through the real screens against the real sidecar.
import { defineConfig } from '@playwright/test'

const widths = [
  { name: 'phone', viewport: { width: 375, height: 812 } },
  { name: 'tablet', viewport: { width: 820, height: 1180 } },
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'projector', viewport: { width: 1680, height: 1050 } }
]

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:5199', colorScheme: 'light' },
  projects: [
    ...widths.map((w) => ({ name: w.name, testMatch: /(render|screens-[a-z-]+)\.spec\.ts/, use: { viewport: w.viewport, deviceScaleFactor: 2 } })),
    { name: 'electron', testMatch: /electron(-journey|-board)?\.spec\.ts/ }
  ],
  webServer: {
    command: 'npm run build:web && npx vite preview --config vite.web.config.mts',
    url: 'http://127.0.0.1:5199',
    reuseExistingServer: false,
    timeout: 120_000
  }
})
