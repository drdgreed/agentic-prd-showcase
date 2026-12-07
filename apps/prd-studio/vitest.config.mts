import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // A fixed build stamp in place of the build's (shared/version.ts, D59), so the screens' version line is checked to the word.
  define: { __PRD_STUDIO_BUILT__: JSON.stringify({ date: '2026-10-04T12:00:00.000Z', commit: 'abc1234' }) },
  test: { environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'] }
})
