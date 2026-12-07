// The viewer on documents shaped like the real spokes (D60, David's acceptance test of 0.2.0): D57's fixes were checked
// on a hub-shaped fixture only, and on the spokes (S1–S6) and the harness binding (1) a tag's word lost the space before
// it ("controller[draft]", "Components.[draft]", "From the source[draft]"), (2) a table cell's or a heading's raw tags,
// inline, wrapped and sat across each other, and (3) in a plain-text view a folder path broke inside its session ID.
// The fixture (src/bridge/fixtures/spoke_excerpt.md) is neutral text in the spokes' shape: field lines, a bold lead
// with its tag right after it, a sentence with two tags, list items, nested lists, a quote, an ordered list, headings
// and table cells with tags, a rule pattern in code, a fenced CSV header, and a folder path with a 32-character ID.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { Markdown } from '../src/components/Markdown'
import { breakParts } from '../src/components/longTokens'
import { FAST } from './checked'

afterEach(() => { cleanup(); window.history.replaceState(null, '', '/'); vi.unstubAllEnvs() })

const SPOKE = readFileSync(join(__dirname, '..', 'src', 'bridge', 'fixtures', 'spoke_excerpt.md'), 'utf8')

/** A block's words as they read: its text without the tooltips and without the column of raw tags (Details on). */
function reading(el: Element): string {
  const c = el.cloneNode(true) as Element
  c.querySelectorAll('[role="tooltip"], [data-prov-notes]').forEach((n) => n.remove())
  return (c.textContent ?? '').replace(/\s+/g, ' ').trim()
}
const blocks = (root: Element, sel: string) => [...root.querySelectorAll(sel)].map(reading)
const notesOf = (el: Element) => [...el.querySelectorAll('[data-prov-note]')].map((n) => n.textContent)

describe('1. a tag’s word keeps the space before it, Details off and on (D60)', () => {
  for (const details of [false, true]) {
    it(`Details ${details ? 'on' : 'off'}: after a word, a bold lead, a label, another tag, in a cell and a list item`, () => {
      const { container } = render(<Markdown provenance details={details} text={SPOKE} />)
      const ps = blocks(container, 'p')
      // A label's value, then a second tag's own word: "[draft] From the source", never "[draft]From the source".
      expect(ps).toContain('Tier: [draft] From the source · Sponsor: [open]')
      // A bold lead with its tag right after it: the lead is underlined and the bracket is not printed (B78, David,
      // 2026-11-16; was "Components. [draft] Every row"), and nothing runs together.
      expect(ps).toContain('Components. Every row is a design draft; the sources name only the lease administration system, the shared drive of abstracts and the review queue.')
      // A sentence with two tags: the second's word after the words, with the space; the full stop stays against it.
      expect(ps).toContain('Stop control. A person stops the agent at once by disabling its identity; packs due while it is stopped are built by hand as today. Who holds the stop control is open (sponsor not named).')
      // After an italic sentence.
      expect(ps.some((p) => p.endsWith('held as a draft for the AI Risk Officer.'))).toBe(true)
      // Table cells: "From the source [draft]", never "From the source[draft]".
      const cells = blocks(container, 'td:last-child')
      expect(cells).toEqual(['[draft]', 'From the source [draft]', 'From the source [draft]', '[draft]', 'From the source [draft]', 'From the source [draft]'])
      // A list item with two tags at its end, and a nested one.
      const lis = [...container.querySelectorAll('li')].map((li) => { const own = li.cloneNode(true) as Element; own.querySelectorAll('ul, ol').forEach((n) => n.remove()); return reading(own) })
      expect(lis.some((t) => t.endsWith('the vendor service register row is confirmed.'))).toBe(true)
      expect(lis.some((t) => t.endsWith('nothing else.'))).toBe(true)
      // Nowhere does a tag's word run into what is before or after it, and no space is put before punctuation.
      for (const t of [...ps, ...cells, ...blocks(container, 'li, h2, h3, th, blockquote')]) {
        expect(t, t).not.toMatch(/[^\s[(“"'‘]\[(draft|SRC|open)\b/)
        expect(t, t).not.toMatch(/\](?=[A-Za-z])/)
        expect(t, t).not.toMatch(/ [.,;:)]/)
      }
    })
  }

  it('adds no space the source does not have, and keeps the one before a pair of tags written together', () => {
    const { container } = render(<Markdown provenance text={'[draft] Starts the line.\n\n**Lead.**[draft] Joined in the source.\n\nTwo tags [SRC q1][draft] written together.'} />)
    expect(blocks(container, 'p')).toEqual(['[draft] Starts the line.', 'Lead. Joined in the source.', 'Two tags written together.'])
  })
})

describe('2. every raw tag goes to its block’s column, none inline (D60)', () => {
  it('list items, nested lists, a quote, an ordered list, headings, header and body cells', () => {
    const { container } = render(<Markdown provenance details text={SPOKE} />)
    const all = [...container.querySelectorAll('[data-prov-note]')]
    expect(all.length).toBeGreaterThan(40)
    // Each one a line of its own in the column of the block it came from; none left in the running text.
    for (const n of all) {
      expect(n.className).toMatch(/\bblock\b/)
      const column = n.closest('[data-prov-notes]')!
      expect(column).toBeTruthy()
      expect(column.parentElement!.hasAttribute('data-prov-row')).toBe(true)
    }
    const nested = [...container.querySelectorAll('li li')]
    expect(nested.length).toBe(2)
    expect(notesOf(nested[1]!)).toEqual(['[draft]'])
    expect(notesOf(nested[0]!.querySelector(':scope > [data-prov-row]')!)).toEqual(['[SRC Hub H3]', '[draft]'])
    expect(notesOf(container.querySelector('blockquote')!)).toEqual(['[SRC q3]', '[draft]'])
    expect(notesOf(container.querySelector('ol')!)).toEqual(['[draft]', '[SRC S3.5]', '[draft]', '[SRC q4, q5]', '[draft]'])
    expect(notesOf(container.querySelector('h3')!)).toEqual(['[draft]'])
    const th = [...container.querySelectorAll('th')].find((t) => /Draft rule pattern/.test(t.textContent ?? ''))!
    expect(notesOf(th)).toEqual(['[draft — verify at Gate 2]'])
    const cell = [...container.querySelectorAll('td')].find((t) => /^\[SRC q1, q3; SRC F2\]/.test(notesOf(t).join('')))!
    expect(notesOf(cell)).toEqual(['[SRC q1, q3; SRC F2]', '[draft]'])
    // A paragraph's and a heading's column sits beside the words from lg; a cell's is a list under them.
    expect(th.querySelector('[data-prov-row]')!.className).toBe('block')
    expect(container.querySelector('h3 [data-prov-row]')!.className).toMatch(/\blg:grid\b/)
  })

  it('Details off: no raw tag anywhere, and the blocks read the same', () => {
    const off = render(<Markdown provenance text={SPOKE} />).container
    expect(off.querySelector('[data-prov-note], [data-prov-notes], [data-prov-row]')).toBeNull()
    const offText = blocks(off, 'p, li, td, th, h2, h3')
    cleanup()
    const on = render(<Markdown provenance details text={SPOKE} />).container
    expect(blocks(on, 'p, li, td, th, h2, h3')).toEqual(offText)
  })
})

describe('3. a long path or ID breaks at its separators; a hash only where nothing else fits (D60)', () => {
  it('break places after / _ . : - and |, and before an opening bracket inside a token', () => {
    const path = '/Users/someone/Library/Application Support/PRD Builder/sessions/4f0c9a1e2b3d4c5e6f708192a3b4c5d6/runs/attempt-1'
    const parts = breakParts(path)!
    expect(parts.join('')).toBe(path)  // the text as written
    const pieces = parts.filter((p) => p !== null).join('|').split('|')
    expect(pieces).toContain('4f0c9a1e2b3d4c5e6f708192a3b4c5d6/')  // the session's ID kept whole
    expect(breakParts('pack.write(field=recommendation|approval|lease_status)')!.filter((p) => p !== null)).toEqual(['pack.', 'write', '(field=recommendation|', 'approval|', 'lease_', 'status)'])
    // No separator, no break place of its own: a hash breaks only where nothing else fits (the box's overflow-wrap).
    expect(breakParts('9c4e1f7a2b5d8e0c3f6a9b2d5e8f1c4a7b0d3e6f')).toBeUndefined()
    // Short words and tags are never given one.
    expect(breakParts('each "[draft — verify]", and two cells')).toBeUndefined()
  })

  it('in the document: inline code, a table cell and a fenced block get them; the hash and the tags do not', () => {
    const { container } = render(<Markdown provenance details text={SPOKE} />)
    const code = [...container.querySelectorAll('td code')].find((c) => /pack\.write/.test(c.textContent ?? ''))!
    expect(code.querySelectorAll('wbr').length).toBeGreaterThanOrEqual(5)
    const fenced = container.querySelector('pre')!
    expect(fenced.textContent).toContain('source_id,source_section,position,binding_target')
    expect(fenced.querySelectorAll('wbr').length).toBeGreaterThan(0)
    const run = [...container.querySelectorAll('p')].find((p) => /The run’s folder|The run's folder/.test(p.textContent ?? ''))!
    expect(run.textContent).toContain('4f0c9a1e2b3d4c5e6f708192a3b4c5d6')
    for (const w of run.querySelectorAll('wbr')) expect(w.previousSibling?.textContent).toMatch(/[/_.:|-]$/)
    for (const n of container.querySelectorAll('[data-prov-note]')) expect(n.querySelector('wbr') === null || /[/_.:|-]/.test(n.textContent ?? '')).toBe(true)
  })

  it('a fenced block keeps every space as written: indented YAML, a folder tree, JSON (review of D60)', () => {
    // Given break places, a block's pieces went through Markdown's text handling, which trims the spaces that begin each
    // line: a YAML block's nested fields looked top-level, a tree lost its shape, and a copy gave the flattened text.
    const blocks = [
      ['yaml', 'pack_record:\n  disagreements:\n    - field: critical_date\n      source_value: string   # lease_administration_system.critical_dates\n  portfolio_id: string'],
      ['', 'Project_Meridian_M/\n├── README.md\n└── specs/\n    ├── critical-date-extraction/\n    │   └── das.yaml\n    └── pack-boundary/spec.md'],
      ['json', '{\n  "set": "/Users/someone/sessions/4f0c9a1e2b3d4c5e6f708192a3b4c5d6/runs/attempt-1",\n  "gates": [\n    { "name": "id_audit", "findings": [] }\n  ]\n}']
    ] as const
    for (const [lang, body] of blocks) {
      const { container, unmount } = render(<Markdown provenance details text={'```' + lang + '\n' + body + '\n```'} />)
      const pre = container.querySelector('pre')!
      expect(pre.querySelectorAll('wbr').length, lang || 'tree').toBeGreaterThan(0)  // it does get break places
      expect(pre.textContent, lang || 'tree').toBe(body + '\n')  // and the text, as a copy gives it, is the source's
      unmount()
    }
    // The fixture's YAML and tree, in the document.
    const { container } = render(<Markdown provenance text={SPOKE} />)
    const fenced = [...container.querySelectorAll('pre')].map((p) => p.textContent ?? '')
    const yaml = SPOKE.slice(SPOKE.indexOf('```yaml\n') + 8, SPOKE.indexOf('\n```', SPOKE.indexOf('```yaml\n')) + 1)
    expect(fenced).toContain(yaml)
    expect(fenced.some((t) => t.includes('\n    ├── critical-date-extraction/\n    │   ├── spec.md\n'))).toBe(true)
  })

  it('a JSON file in the viewer: its folder path breaks after the slashes, never inside the session’s ID', async () => {
    window.history.replaceState(null, '', '/?seed=files')
    vi.stubEnv('MODE', 'web')
    setBridgeForTests(createMockBridge(FAST))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    for (const b of await screen.findAllByRole('button', { name: /^View the (\d+ files|file)$/ })) fireEvent.click(b)  // B49: folded
    fireEvent.click(await screen.findByRole('button', { name: 'Open Gate report (every check in full)' }))
    // B78: the report reads as checks; the file as written, with its path, is under Details.
    fireEvent.click(await screen.findByRole('switch', { name: 'Details' }))
    const pre = await screen.findByText((_, el) => el?.tagName === 'PRE' && /"set":/.test(el.textContent ?? ''))
    expect(pre.textContent).toContain('/sessions/4f0c9a1e2b3d4c5e6f708192a3b4c5d6/runs/')
    const before = [...pre.querySelectorAll('wbr')].map((w) => w.previousSibling?.textContent?.slice(-1))
    expect(before.length).toBeGreaterThan(5)
    for (const c of before) expect(c).toMatch(/[/_.:|-]/)
    expect([...pre.childNodes].some((n) => n.textContent === '4f0c9a1e2b3d4c5e6f708192a3b4c5d6/')).toBe(true)
  })
})
