// The packaged app's checks (e2e/packaged.spec.ts), run by the prd-builder-package workflow after electron-builder:
// PRD_BUILDER_PACKAGED_APP names the smoke build's executable, PRD_BUILDER_SHIPPED_APP the shipped one's. No web server.
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  testMatch: /packaged\.spec\.ts/,
  outputDir: 'test-results/packaged',
  reporter: [['list']],
  workers: 1,
  timeout: 600_000
})
