import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { Markdown } from '../src/components/Markdown'

// Agent output is untrusted (D19): nothing in it may run, navigate or load.
describe('Markdown', () => {
  it('drops raw HTML, script and event handlers', () => {
    const { container } = render(<Markdown text={'Hello <script>alert(1)</script> <img src=x onerror=alert(1)> <b onclick="x()">bold</b>'} />)
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('[onerror]')).toBeNull()
    expect(container.querySelector('[onclick]')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
  })
  it('shows links as text and never as anchors', () => {
    const { container } = render(<Markdown text={'[click](javascript:alert(1)) and [site](https://example.com)'} />)
    expect(container.querySelector('a')).toBeNull()
    expect(container.textContent).toContain('click')
  })
  it('does not load Markdown images', () => {
    const { container } = render(<Markdown text={'![tracker](https://example.com/p.png)'} />)
    expect(container.querySelector('img')).toBeNull()
  })
  it('keeps tables', () => {
    const { container } = render(<Markdown text={'| a | b |\n|---|---|\n| 1 | 2 |'} />)
    expect(container.querySelectorAll('td')).toHaveLength(2)
  })
})
