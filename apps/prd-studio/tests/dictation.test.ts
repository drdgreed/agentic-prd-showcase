import { describe, expect, it } from 'vitest'
import { dictationHint, platformOf } from '../src/screens/intake/words'

// Dictation is an alternative way to type an answer, never a transcript: every hint asks for the words to be read back.
describe('dictation hint', () => {
  it('names each computer’s own dictation', () => {
    expect(platformOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Electron/44.5.1')).toBe('mac')
    expect(platformOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Electron/44.5.1')).toBe('windows')
    expect(platformOf('Mozilla/5.0 (X11; Linux x86_64)')).toBe('other')
    expect(dictationHint('mac')).toMatch(/Fn twice/)
    expect(dictationHint('windows')).toMatch(/Windows \+ H/)
    expect(dictationHint('windows')).toMatch(/Microsoft/)
  })
  it('always asks for the words to be read back', () => {
    for (const p of ['mac', 'windows', 'other'] as const) expect(dictationHint(p)).toMatch(/Read the words back before you go on\.$/)
  })
})
