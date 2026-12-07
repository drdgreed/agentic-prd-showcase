import { getConfig } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

// A busy CI runner (Windows, or Intel under Rosetta) can take longer than vitest's 5 seconds for a test that sweeps a screen,
// or Testing Library's 1 second for an element to appear. Both are set in vitest.config.mts and tests/vitest.setup.ts, so a
// slow runner does not fail a test that is right. A test that is wrong still fails: it fails later.
describe('the test timeouts allow for a slow runner', () => {
  it('waits up to 4 seconds for an element to appear', () => {
    expect(getConfig().asyncUtilTimeout).toBe(4000)
  })
  it('gives a test 15 seconds', () => {
    // vitest passes its own limit to the running test through the suite
    expect((globalThis as { __vitest_worker__?: { config: { testTimeout: number } } }).__vitest_worker__?.config.testTimeout).toBe(15_000)
  })
})
