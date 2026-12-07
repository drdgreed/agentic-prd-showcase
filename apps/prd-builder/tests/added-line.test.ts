import { describe, expect, it } from 'vitest'
import { addedLine } from '../src/screens/intake/words'

describe('the line after documents are added', () => {
  it('names one document, or counts and names several added together', () => {
    expect(addedLine('Spec.docx', false)).toBe('Added Spec.docx. The brief will show what it covers too.')
    expect(addedLine(['Spec.docx', 'Flow.png'], false)).toBe('Added 2 documents (Spec.docx, Flow.png). The brief will show what it covers too.')
  })
})
