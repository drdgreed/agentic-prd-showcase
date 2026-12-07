// B78 (David, 2026-11-16, Viewer edit): the underline already says where a line came from, so the bracketed word beside
// it ("Personas. [draft]") is not printed with Details off. A tag on a label with nothing else underlined underlines the
// label (dotted for a draft). "[open]" stays: it stands for a missing value. Details on keeps the raw tags in the margin.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { Markdown } from '../src/components/Markdown'

afterEach(cleanup)
const TEXT = '### H5 Personas\n\n**Personas.** [draft] Three kinds of reader use this set.\n\n**Sources.** [SRC §3] The sources name two systems.\n\n**Sponsor:** [open]\n\nOwner (holder open) [draft] wrote it.'

describe('provenance words in the text', () => {
  it('Details off: a bold label is underlined (dotted for a draft), and no bracketed word is printed', () => {
    const { container } = render(<Markdown provenance text={TEXT} />)
    const t = container.textContent ?? ''
    expect(t).not.toContain('[draft]')
    expect(t).not.toContain('[SRC')
    const personas = container.querySelector('[data-prov="draft"]')!
    expect(personas.textContent).toContain('Personas.')
    expect(personas.className).toContain('decoration-dotted')
    const sources = [...container.querySelectorAll('[data-prov="src"]')].find((e) => /Sources\./.test(e.textContent ?? ''))!
    expect(sources.className).toContain('decoration-solid')
  })
  it('Details off: [open] is still shown, as the value itself', () => {
    const { container } = render(<Markdown provenance text={TEXT} />)
    expect(container.textContent).toContain('Sponsor: [open]')
    expect(container.querySelector('[data-prov="open"]')!.textContent).toMatch(/^\[open\]/)
  })
  it('a screen reader still hears where the label came from', () => {
    const { container } = render(<Markdown provenance text={TEXT} />)
    const personas = container.querySelector('[data-prov="draft"]')!
    const tip = container.querySelector('#' + CSS.escape(personas.getAttribute('aria-describedby')!))!
    expect(tip.textContent).toMatch(/^Drafted\./)
    expect(personas.getAttribute('tabindex')).toBe('0')
  })
  it('Details on: the raw tags are in the margin exactly as the source wrote them', () => {
    const { container } = render(<Markdown provenance details text={TEXT} />)
    const notes = [...container.querySelectorAll('[data-prov-note]')].map((n) => n.textContent)
    expect(notes).toEqual(['[draft]', '[SRC §3]', '[open]', '[draft]'])
  })
  it('a tag right after another is not printed either; the first one’s underline stays', () => {
    const { container } = render(<Markdown provenance text={'The vendor row is confirmed [SRC q2] [draft]'} />)
    expect(container.textContent).not.toContain('[draft]')
    expect(container.querySelectorAll('[data-prov]').length).toBeGreaterThan(0)
  })
})
