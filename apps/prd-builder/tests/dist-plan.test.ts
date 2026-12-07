// C-0091: signing and notarization are read from the environment, and skipped, said plainly, when it has none.
import { describe, expect, it } from 'vitest'
import { plan } from '../scripts/dist-plan.mjs'

describe('the installer build’s plan', () => {
  it('builds the Mac installers unsigned, and says so, with no credentials', () => {
    const p = plan('mac', {})
    expect(p.args).toEqual(['--mac', '--arm64', '--x64', '--publish', 'never'])
    expect(p.notes.join(' ')).toMatch(/Not signed with a Developer ID/)
  })
  it('signs with the named Developer ID, and notarizes only with Apple’s credentials too', () => {
    const named = { CSC_NAME: 'Developer ID Application: Example (TEAM)' }
    expect(plan('mac', named).args).toContain('-c.mac.identity=Developer ID Application: Example (TEAM)')
    expect(plan('mac', named).args).not.toContain('-c.mac.notarize=true')
    const full = { ...named, APPLE_ID: 'a', APPLE_APP_SPECIFIC_PASSWORD: 'b', APPLE_TEAM_ID: 'c' }
    expect(plan('mac', full).args).toContain('-c.mac.notarize=true')
  })
  it('skips notarization when there is no Developer ID signature to notarize', () => {
    const p = plan('mac', { APPLE_API_KEY: 'k', APPLE_API_KEY_ID: 'i', APPLE_API_ISSUER: 's' })
    expect(p.args.some((a) => a.includes('notarize'))).toBe(false)
    expect(p.notes.join(' ')).toMatch(/skipped/)
  })
  it('builds the Windows installer unsigned unless both certificate variables are set, and never prints their values', () => {
    expect(plan('win', {}).args).toEqual(['--win', 'nsis', '--x64', '--publish', 'never'])
    expect(plan('win', { WIN_CSC_LINK: 'secret-link' }).notes.join(' ')).toMatch(/Not signed/)
    const set = plan('win', { WIN_CSC_LINK: 'secret-link', WIN_CSC_KEY_PASSWORD: 'secret-pw' })
    expect(set.notes.join(' ')).toMatch(/Signing/)
    expect(JSON.stringify(set)).not.toMatch(/secret/)
  })
  it('refuses an unknown target', () => {
    expect(() => plan('linux', {})).toThrow(/mac or win/)
  })
})
