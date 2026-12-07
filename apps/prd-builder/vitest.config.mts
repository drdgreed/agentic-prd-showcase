import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // A fixed build stamp in place of the build's (shared/version.ts, D59), so the screens' version line is checked to the word.
  define: { __PRD_BUILDER_BUILT__: JSON.stringify({ date: '2026-10-04T12:00:00.000Z', commit: 'abc1234' }) },
  // 15 seconds a test, and 4 for an element to appear (tests/vitest.setup.ts): a busy CI runner took 5 to 8 seconds over a test
  // that sweeps a screen, and the same tests pass in 3 to 4 on a laptop.
  test: { environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'], testTimeout: 15_000, setupFiles: ['./tests/vitest.setup.ts'] }
})
