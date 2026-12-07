// The document viewer's layout rules from David's first live test (D57 items 5 and 6): a paragraph's raw tags stack
// in one column beside it, never placed on top of each other; a document's opening lines stay lines; a tag that is
// only mentioned stays as written; tables fit the reading width with no scroll box of their own, and on a phone
// scroll sideways only, with a scroll bar that stays and a line saying so. The text is neutral, in the real hub's shape.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { Markdown } from '../src/components/Markdown'
import { isMention } from '../src/components/provenance'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

const OPENING = [
  '# Lease pack — Agentic PRD (Hub)',
  '',
  '**Version:** 0.1 · **Date:** 2026-10-03 · **Form:** [open — AI Risk Officer decides] · **Class:** [open — AI Risk Officer decides] [draft]',
  '**Set index:** Lease_pack_00_Index.md [not yet written] [draft]',
  '**Provenance:** [SRC §x] = grounded in the source at that section · [draft] = written to satisfy the standard; to be confirmed. Sources: answers q1–q10 [SRC interview qN] and the W0 packet [SRC W0-N]. [draft]',
  '',
  '**Lineage.** Drafted from an interview [SRC interview q1, q2]. It decides nothing [draft].',
  '',
  '- **Analyst.** Reviews the queue [SRC interview q1; draft]',
  '',
  '## W0-1 Intended use [SRC interview q1]',
  '',
  '| Role | Task | Mode |',
  '|---|---|---|',
  '| Analyst [SRC interview q2] | Reviews Lease_pack_00_Index.md and apps/lease-pack/run_records [draft] | Approver [draft] |'
].join('\n')

const notesOf = (el: Element) => [...el.querySelectorAll('[data-prov-note]')].map((n) => n.textContent)

describe('5. the raw tags beside their paragraph (Details on)', () => {
  it('the opening\'s field lines stay a line each, the later ones close under the first', () => {
    const { container } = render(<Markdown provenance details text={OPENING} />)
    const ps = [...container.querySelectorAll('p')].slice(0, 3)
    expect(ps.map((p) => p.textContent?.match(/^(Version|Set index|Provenance):/)?.[1])).toEqual(['Version', 'Set index', 'Provenance'])
    expect(ps[0]!.className).toContain('mt-4')
    expect(ps[1]!.className).toContain('mt-1')
    expect(ps[2]!.className).toContain('mt-1')
  })

  it('gathers each paragraph\'s tags, in order, into one column: each its own line, none placed absolutely', () => {
    const { container } = render(<Markdown provenance details text={OPENING} />)
    const [version, index, provenance, lineage] = [...container.querySelectorAll('p')]
    expect(notesOf(version!)).toEqual(['[open — AI Risk Officer decides]', '[open — AI Risk Officer decides]', '[draft]'])
    expect(notesOf(index!)).toEqual(['[draft]'])
    expect(notesOf(provenance!)).toEqual(['[draft]'])  // the mentions are text, not tags
    expect(notesOf(lineage!)).toEqual(['[SRC interview q1, q2]', '[draft]'])
    for (const p of [version, index, provenance, lineage]) {
      expect(p!.querySelectorAll('[data-prov-notes]')).toHaveLength(1)
      const row = p!.querySelector('[data-prov-row]')!
      // From lg, two columns: the words, then the tags; the row grows to fit, so tags can never overlap.
      expect(row.className).toMatch(/\blg:grid\b/)
      expect(row.className).toContain('lg:grid-cols-[minmax(0,1fr)_12rem]')
      expect(row.lastElementChild!.hasAttribute('data-prov-notes')).toBe(true)
      expect(row.lastElementChild!.className).toMatch(/\bflex-col\b/)
    }
    for (const n of container.querySelectorAll('[data-prov-note]')) {
      expect(n.className).not.toMatch(/\babsolute\b/)
      expect(n.className).toContain('break-words')
    }
    // A list item's tags go beside it the same way.
    const li = container.querySelector('li')!
    expect(notesOf(li)).toEqual(['[SRC interview q1; draft]'])
    expect(li.querySelector('[data-prov-row]')).toBeTruthy()
  })

  it('a heading\'s tags go beside it like a paragraph\'s; a table cell\'s stack under its words (D60)', () => {
    const { container } = render(<Markdown provenance details text={OPENING} />)
    const h2 = container.querySelector('h2')!
    expect(notesOf(h2)).toEqual(['[SRC interview q1]'])
    expect(h2.querySelector('[data-prov-row]')!.className).toMatch(/\blg:grid\b/)
    // Inline, a tag that wrapped over two lines sat across the next one: in a cell they are a list under the words.
    const cells = [...container.querySelectorAll('td')]
    expect(cells.map(notesOf)).toEqual([['[SRC interview q2]'], ['[draft]'], ['[draft]']])
    for (const cell of cells) {
      const row = cell.querySelector('[data-prov-row]')!
      expect(row.className).not.toMatch(/grid/)
      expect(row.lastElementChild!.hasAttribute('data-prov-notes')).toBe(true)
      expect(row.lastElementChild!.className).toMatch(/\bflex-col\b/)
    }
    // No raw tag is left inline anywhere: every one is a line of its own in its block's column.
    for (const n of container.querySelectorAll('[data-prov-note]')) {
      expect(n.closest('[data-prov-notes]')).toBeTruthy()
      expect(n.className).toMatch(/\bblock\b/)
    }
  })

  it('Details off: no column, no raw tags, the words and their marks as before', () => {
    const { container } = render(<Markdown provenance text={OPENING} />)
    expect(container.querySelector('[data-prov-row], [data-prov-notes], [data-prov-note]')).toBeNull()
    expect(container.querySelectorAll('[data-prov]').length).toBeGreaterThan(0)
  })

  it('a tag only mentioned stays as written: a definition, or a placeholder', () => {
    const { container } = render(<Markdown provenance text={OPENING} />)
    const provenance = [...container.querySelectorAll('p')][2]!
    expect(provenance.textContent).toContain('[SRC §x] = grounded in the source at that section · [draft] = written to satisfy the standard')
    expect(provenance.textContent).toContain('[SRC interview qN]')
    expect(provenance.textContent).toContain('[SRC W0-N]')
    expect(provenance.textContent).not.toMatch(/From the source =/)
    expect(isMention('[SRC §x]', ' = grounded')).toBe(true)
    expect(isMention('[SRC interview follow-up FN]', ', and')).toBe(true)
    expect(isMention('[SRC interview q4]', '. Next')).toBe(false)
    expect(isMention('[SRC W0-12]', '')).toBe(false)
  })
})

describe('6. tables fit the reading width; no scroll box inside a document', () => {
  const table = (cols: number) => ['| ' + Array.from({ length: cols }, (_, i) => `H${i}`).join(' | ') + ' |', '|' + '---|'.repeat(cols), '| ' + Array.from({ length: cols }, () => 'x').join(' | ') + ' |'].join('\n')

  /** Layout the browser would give: the table wider than the reading width or not. */
  function layout({ over }: { over: boolean }) {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.tagName === 'TABLE' ? (over ? 600 : 300) : 300
    })
  }

  it('a table that fits has no scroll box: nothing to scroll either way, and no cue', () => {
    layout({ over: false })
    const { container } = render(<Markdown provenance details text={table(5)} />)
    const box = container.querySelector('[data-table-scroll]')!
    expect(box.className).not.toMatch(/overflow|table-scroll/)
    expect(box.getAttribute('role')).toBeNull()
    expect(container.textContent).not.toContain('Scroll sideways')
    // No column narrower than 5rem or its longest word; words wrap whole, never split anywhere.
    const t = container.querySelector('table')!
    expect(t.className).toContain('[&_td]:min-w-[5rem]')
    expect(t.className).toContain('[&_th]:min-w-[5rem]')
    expect(t.className).toContain('[&_td]:break-words')
    expect(t.className).not.toContain('anywhere')
  })

  it('a table that cannot fit scrolls sideways only, says so, keeps its bar, and is a region reachable with Tab', () => {
    layout({ over: true })
    const { container, getByText } = render(<Markdown provenance text={table(9)} />)
    const cue = getByText('Scroll sideways to see the whole table.')
    const box = container.querySelector('[data-table-scroll]')!
    expect(box.className).toMatch(/\boverflow-x-auto\b/)
    expect(box.className).toMatch(/\boverflow-y-hidden\b/)  // never a vertical scroll bar inside the document
    expect(box.getAttribute('role')).toBe('region')
    expect(box.getAttribute('aria-label')).toBe('Table, scrolls sideways')
    expect(box.getAttribute('tabindex')).toBe('0')
    expect(box.getAttribute('aria-describedby')).toBe(cue.closest('p')!.id)
    expect(box.className).toContain('table-scroll')
    expect(container.querySelector('table')!.className).not.toContain('anywhere')  // it scrolls rather than split words
    const css = readFileSync(join(__dirname, '..', 'src', 'styles.css'), 'utf8')
    expect(css).toMatch(/\.table-scroll::-webkit-scrollbar \{ height: 10px; \}/)  // a classic bar: it does not fade
    // The bar's thumb is Grey (ink-quiet) on Grey 25%: 4.90:1, not Grey 75%'s 2.63:1.
    expect(css).toMatch(/\.table-scroll::-webkit-scrollbar-thumb \{ background: var\(--color-ink-quiet\); \}/)
    expect(css).toMatch(/\.table-scroll::-webkit-scrollbar-track \{ background: var\(--color-rule\); \}/)
  })

  it('a path, an ID or a file name breaks only after its separators; ordinary words keep their shape', () => {
    layout({ over: false })
    const { container } = render(<Markdown provenance text={'| A | B | C |\n|---|---|---|\n| See Lease_pack_00_Index.md and apps/lease-pack/run_records | Responsibilities | x |\n\nAn ordinary sentence with Responsibilities in it.'} />)
    const cell = container.querySelector('td')!
    expect(cell.textContent).toBe('See Lease_pack_00_Index.md and apps/lease-pack/run_records')  // the words as written
    expect(cell.querySelectorAll('wbr')).toHaveLength(4 + 4)
    const before = [...cell.querySelectorAll('wbr')].map((w) => w.previousSibling?.textContent?.slice(-1))
    expect(new Set(before)).toEqual(new Set(['_', '.', '/', '-']))
    expect(container.querySelectorAll('td')[1]!.querySelector('wbr')).toBeNull()
    expect(container.querySelector('p')!.querySelector('wbr')).toBeNull()
    expect(container.querySelector('[data-long]')).toBeNull()
  })

  it('a fenced block wraps in place: no scroll box of its own', () => {
    const { container } = render(<Markdown text={'```\n' + 'a_very_long_identifier_without_any_spaces_at_all_'.repeat(4) + '\n```'} />)
    const pre = container.querySelector('pre')!
    expect(pre.className).toContain('whitespace-pre-wrap')
    expect(pre.className).toContain('[overflow-wrap:anywhere]')
    expect(pre.className).not.toMatch(/overflow-(x|y)?-?(auto|scroll)/)
    // And nothing the renderer makes can scroll up and down.
    for (const el of container.querySelectorAll('*')) expect(el.getAttribute('class') ?? '').not.toMatch(/\boverflow(-y)?-(auto|scroll)\b/)
  })
})
