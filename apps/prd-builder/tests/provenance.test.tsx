import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { Markdown } from '../src/components/Markdown'
import { parseTag } from '../src/components/provenance'

const marks = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[data-prov]')].map((s) => [s.dataset['prov'], s.firstChild?.textContent])
const tipOf = (el: HTMLElement) => el.querySelector('[role="tooltip"]')?.textContent

describe('provenance tags', () => {
  it('says where a tagged line came from, in plain words', () => {
    expect(parseTag('[SRC interview q4]').tip).toBe('From your answer to question 4')
    expect(parseTag('[SRC interview q1, q2]').tip).toBe('From your answers to questions 1 and 2')
    expect(parseTag('[SRC §5]').tip).toBe('From the source, section 5')
    expect(parseTag('[SRC W0 §W0-1]').tip).toBe('From the intake record, section W0-1')
    // A drafted statement is confirmed by a named person; the tip names one only when the tag does.
    expect(parseTag('[draft]').tip).toBe('Drafted. A named person confirms.')
    expect(parseTag('[draft; SRC interview q7]')).toMatchObject({ kind: 'draft', tip: 'Drafted from your answer to question 7. A named person confirms.' })
    expect(parseTag('[draft — Risk Officer confirms]').tip).toBe('Drafted. The Risk Officer confirms.')
    expect(parseTag('[draft — decided by the Risk Officer]').tip).toBe('Drafted. The Risk Officer decides.')
    expect(parseTag('[draft — q8: in the background]').tip).toBe('Drafted from your answer to question 8. A named person confirms.')
    expect(parseTag('[open — OQ-2]').kind).toBe('open')
  })

  it('underlines the tagged sentence and removes the tag from the running text', () => {
    const { container } = render(<Markdown provenance text={'Assemble the weekly pack [SRC W0 §W0-1]. The manager decides [SRC interview q2]. Nothing unsupported [draft].'} />)
    expect(marks(container)).toEqual([
      ['src', 'Assemble the weekly pack'],
      ['src', 'The manager decides'],
      ['draft', 'Nothing unsupported']
    ])
    expect(container.textContent).not.toContain('[SRC')
    expect(container.textContent).not.toContain('[draft]')
    expect(tipOf(container.querySelector('[data-prov]')!)).toBe('From the intake record, section W0-1')
  })

  it('does not reach back across a bold lead-in that ends a sentence, and keeps bold words inside a span', () => {
    const { container } = render(<Markdown provenance text={'**Safety property.** Nothing it writes is unsupported [draft].\n\n| Action | Allowed |\n|---|---|\n| Recommend | **No** [draft] |'} />)
    const spans = [...container.querySelectorAll<HTMLElement>('[data-prov]')]
    expect(spans[0]!.firstChild?.textContent).toBe('Nothing it writes is unsupported')
    expect(spans[1]!.querySelector('strong')?.textContent).toBe('No')
  })

  it('shows the tag word itself when the tag is the value, and leaves separators outside', () => {
    const { container } = render(<Markdown provenance text={'| Recommend | [draft] |\n|---|---|\n| x | y |\n\nT1 [draft] · T6 No [SRC interview q6]'} />)
    expect(marks(container)).toEqual([['draft', '[draft]'], ['draft', 'T1'], ['src', 'T6 No']])
  })

  it('keeps a label ending in ":" as written and shows [open] as its value, in every mode, with its own look', () => {
    for (const details of [false, true]) {
      const { container, unmount } = render(<Markdown provenance details={details} text={'Name: Meridian; sponsor: [open]; tier: [draft]'} />)
      expect(marks(container)).toEqual([['open', '[open]'], ['draft', '[draft]']])
      expect(container.textContent).toMatch(/^Name: Meridian; sponsor: \[open\]/)
      const open = container.querySelector<HTMLElement>('[data-prov="open"]')!
      const draft = container.querySelector<HTMLElement>('[data-prov="draft"]')!
      expect(open.className).not.toContain('decoration-dotted')
      expect(open.className).toContain('bg-surface-attention')
      expect(draft.className).toContain('decoration-dotted')
      unmount()
    }
  })

  it('shows the raw tags only with Details on', () => {
    const text = 'Assemble the pack [SRC §3].'
    expect(render(<Markdown provenance text={text} />).container.querySelector('[data-prov-note]')).toBeNull()
    const on = render(<Markdown provenance details text={text} />).container
    expect(on.querySelector('[data-prov-note]')?.textContent).toBe('[SRC §3]')
  })

  it('stays safe with tags: no HTML, no links, no images', () => {
    const { container } = render(<Markdown provenance details text={'<b onclick="x()">bold</b> [click](javascript:alert(1)) [draft] ![p](https://example.com/p.png) [SRC §1] <img src=x onerror=alert(1)>'} />)
    expect(container.querySelector('a')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('[onclick]')).toBeNull()
    expect(container.querySelector('[onerror]')).toBeNull()
    expect(container.querySelectorAll('[data-prov]').length).toBe(1)  // B78: the second tag's word is not printed after the first's underline
  })

  it('leaves tags as written when provenance is off', () => {
    const { container } = render(<Markdown text={'Assemble the pack [SRC §3].'} />)
    expect(container.textContent).toContain('[SRC §3]')
    expect(container.querySelector('[data-prov]')).toBeNull()
  })
})
