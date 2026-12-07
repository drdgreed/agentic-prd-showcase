import { expect, test, type Page } from '@playwright/test'

// D60, from David's acceptance test of 0.2.0, at the four widths (phone, tablet, desktop, projector):
//  - the viewer on a spoke-shaped document (src/bridge/fixtures/spoke_excerpt.md, neutral text in the real spokes'
//    shape), Details off and on: no raw tag on or touching another (each line of each tag, and each tag's whole box),
//    a space before every tag's word in the text, no ordinary word split and a tag only after a separator inside it
//    (as the acceptance test reads it), a long path or ID broken only after a separator; nothing in the document scrolls from tablet width up, and on a phone only a table, sideways, under its
//    cue;
//  - the gate report (raw JSON): its folder path breaks after the slashes, never inside the session's 32-character ID;
//  - E5: an answer changed after the decision, from the route, and the Draft stop says the decision no longer covers
//    it as soon as it opens, with no Start the full draft to press first.
// Screenshots go to test-results/screens/<width>/spokes-<state>.png.

const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/screens/${test.info().project.name}/spokes-${name}.png` })
const phone = () => test.info().project.name === 'phone'

async function open(page: Page, seed: string) {
  await page.goto(`/?seed=${seed}`)
  await page.getByRole('button', { name: 'Project Meridian' }).click()
}

/** B49: each reader's files are folded behind one link. Open every fold (each one's name changes once it is open). */
async function unfold(page: Page) {
  await page.getByRole('heading', { name: 'What happens next' }).waitFor()
  const folded = page.getByRole('button', { name: /^View the (\d+ files|file)$/ })
  while (await folded.count()) await folded.first().click()
}

/** A stop on the route: on a phone, from the route sheet, opened. */
async function goTo(page: Page, stop: string) {
  const route = page.getByRole('navigation', { name: 'Route' })
  if (phone() && (await route.getByRole('button', { name: 'Route' }).getAttribute('aria-expanded')) !== 'true')
    await route.getByRole('button', { name: 'Route' }).click()
  await route.getByRole('button', { name: new RegExp(stop) }).filter({ visible: true }).first().click()
}

interface Measure {
  notes: number; overlaps: number; union: number; touching: number; glued: string[]
  scrollers: { table: boolean; x: boolean; y: boolean; cue: boolean }[]
  split: string[]; badIds: string[]; page: number
}

/** The document open in the viewer, as laid out now (the acceptance test's own measures, D60). */
function measure(page: Page): Promise<Measure> {
  return page.evaluate(() => {
    const art = document.querySelector('article')!
    const notes = [...art.querySelectorAll('[data-prov-note]')].filter((n) => n.getClientRects().length > 0)
    const over = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1
    // Each line of each tag, and each tag's whole box.
    const frags = notes.flatMap((n, k) => [...n.getClientRects()].filter((b) => b.width > 0).map((b) => ({ b, k })))
    let overlaps = 0, touching = 0
    for (let i = 0; i < frags.length; i++) for (let j = i + 1; j < frags.length; j++) {
      if (frags[i]!.k === frags[j]!.k) continue
      const a = frags[i]!.b, b = frags[j]!.b
      const xo = a.left < b.right - 1 && b.left < a.right - 1, yo = a.top < b.bottom - 1 && b.top < a.bottom - 1
      if (xo && yo) overlaps++
      else if ((yo && Math.min(Math.abs(a.left - b.right), Math.abs(b.left - a.right)) < 1) || (xo && Math.min(Math.abs(a.top - b.bottom), Math.abs(b.top - a.bottom)) < 1)) touching++
    }
    const boxes = notes.map((n) => n.getBoundingClientRect())
    let union = 0
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (over(boxes[i]!, boxes[j]!)) union++
    // A tag in the running text that runs into the word before it ("controller[draft]"), or the word after it.
    const text = (art as HTMLElement).innerText
    const glued = [...text.matchAll(/(\S{0,24}[^\s[(“"'‘])\[(draft|SRC|open)[^\]\n]{0,40}\]|\[(draft|SRC|open)[^\]\n]{0,40}\][A-Za-z]/g)].map((m) => m[0])
    const scrollers = [...art.querySelectorAll<HTMLElement>('*')].filter((el) => {
      const s = getComputedStyle(el)
      return (['auto', 'scroll'].includes(s.overflowX) && el.scrollWidth > el.clientWidth + 1) || (['auto', 'scroll'].includes(s.overflowY) && el.scrollHeight > el.clientHeight + 1)
    }).map((el) => ({ table: el.hasAttribute('data-table-scroll'), x: el.scrollWidth > el.clientWidth + 1, y: el.scrollHeight > el.clientHeight + 1,
      cue: /Scroll sideways to see the whole table\./.test((el.previousElementSibling as HTMLElement | null)?.innerText ?? '') }))
    // Words across two lines: an ordinary word or a tag never; a path or an ID only after a separator.
    const range = document.createRange()
    const top = (t: Text, i: number) => { range.setStart(t, i); range.setEnd(t, i + 1); const r = [...range.getClientRects()].find((x) => x.width > 0); return r ? Math.round(r.top) : null }
    const split: string[] = [], badIds: string[] = []
    const walk = document.createTreeWalker(art, NodeFilter.SHOW_TEXT)
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const t = n as Text
      if (!t.data.trim() || !t.parentElement || t.parentElement.closest('[role="tooltip"]')) continue
      for (const m of t.data.matchAll(/\S+/g)) {
        const w = m[0]
        if (w.length < 2) continue
        range.setStart(t, m.index!); range.setEnd(t, m.index! + w.length)
        if (new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size < 2) continue
        const t0 = top(t, m.index!)
        let k = 1
        for (; k < w.length; k++) { const tk = top(t, m.index! + k); if (tk !== null && t0 !== null && Math.abs(tk - t0) > 3) break }
        const shown = `${w.slice(0, k)}|${w.slice(k)}`
        if (k >= w.length) continue  // one text node's word split across elements: measured where they meet
        const atSeparator = /[/\-_.:|]/.test(w[k - 1] ?? '') || w[k] === '('
        // A tag only after a separator inside it ("[SRC W0 packet W0-|8]"), never next to its bracket or mid-word.
        if (/^\[|\]$/.test(w)) { if (!atSeparator || k < 2) split.push(shown) }
        else if (/^[“"‘(]?[A-Za-z’']+[.,;:!?)”’"]*$/.test(w)) split.push(shown)
        else if (!atSeparator) badIds.push(shown)
      }
    }
    return { notes: notes.length, overlaps, union, touching, glued, scrollers, split, badIds, page: document.documentElement.scrollWidth - document.documentElement.clientWidth }
  })
}

test('viewer: a spoke-shaped document, Details off and on — spaces before tags, every tag in its column, long IDs (D60)', async ({ page }) => {
  await open(page, 'files&working')
  await unfold(page)
  await page.getByRole('button', { name: 'Open Design record (S1)' }).click()
  await expect(page.getByRole('heading', { name: 'Where each line came from' })).toBeVisible()
  const doc = page.locator('article')
  await expect(doc.getByRole('heading', { name: /S1\.1 Architecture/ })).toBeVisible()
  for (const details of [false, true]) {
    const sw = page.getByRole('switch', { name: 'Details' })
    if ((await sw.isChecked()) !== details) await sw.click()
    if (details) await expect(doc.locator('[data-prov-note]').first()).toBeVisible()
    const m = await measure(page)
    const state = `Details ${details ? 'on' : 'off'}`
    if (details) expect(m.notes, `${state}: the raw tags show`).toBeGreaterThan(40)
    else expect(m.notes, `${state}: no raw tags`).toBe(0)
    expect(m.overlaps, `${state}: no tag on top of another`).toBe(0)
    expect(m.union, `${state}: no tag's box over another's`).toBe(0)
    expect(m.touching, `${state}: no two tags touching`).toBe(0)
    expect(m.glued, `${state}: a space before every tag's word`).toEqual([])
    expect(m.split, `${state}: no word or tag split`).toEqual([])
    expect(m.badIds, `${state}: a path or ID breaks only after a separator`).toEqual([])
    expect(m.page, `${state}: no horizontal page scroll`).toBeLessThanOrEqual(0)
    if (phone()) expect(m.scrollers.every((s) => s.table && s.x && !s.y && s.cue), `${state}: on a phone, only tables scroll, sideways, under the cue`).toBe(true)
    else expect(m.scrollers, `${state}: nothing in the document scrolls from tablet width up`).toEqual([])
    // The words as they read (without the tooltips and the column of raw tags): the bold lead's tag and a second tag's
    // word keep their spaces.
    const read = await doc.evaluate((el) => [...el.querySelectorAll('p, td')].map((b) => {
      const c = b.cloneNode(true) as Element
      c.querySelectorAll('[role="tooltip"], [data-prov-notes]').forEach((n) => n.remove())
      return (c.textContent ?? '').replace(/\s+/g, ' ').trim()
    }))
    expect(read.some((t) => t.startsWith('Components. Every row is a design draft;')), state).toBe(true)
    expect(read).toContain('Tier: [draft] From the source · Sponsor: [open]')
    expect(read).toContain('From the source [draft]')
    await page.evaluate(() => window.scrollTo(0, [...document.querySelectorAll('article h2')].find((h) => /S1\.1/.test(h.textContent ?? ''))!.getBoundingClientRect().top + window.scrollY - 16))
    await shot(page, `s1-details-${details ? 'on' : 'off'}`)
  }
})

test('viewer: the gate report’s folder path breaks after its slashes, never inside the session’s ID (D60)', async ({ page }) => {
  await open(page, 'files')
  await unfold(page)
  await page.getByRole('button', { name: 'Open Gate report (every check in full)' }).click()
  // B78: the report reads as checks, with no path; Details shows the file as written, and its path breaks as before.
  await expect(page.getByRole('heading', { name: /must-pass checks? (passed|failed)\./ })).toBeVisible()
  await expect(page.locator('article pre')).toHaveCount(0)
  await shot(page, 'gate-report-plain')
  const sw = page.getByRole('switch', { name: 'Details' })
  if (!(await sw.isChecked())) await sw.click()
  const pre = page.locator('article pre')
  await expect(pre).toContainText('/sessions/4f0c9a1e2b3d4c5e6f708192a3b4c5d6/runs/')
  const m = await measure(page)
  expect(m.badIds, 'a path or ID breaks only after a separator').toEqual([])
  expect(m.split, 'no word split').toEqual([])
  const id = await pre.evaluate((el) => {
    const t = [...el.childNodes].find((n) => n.textContent === '4f0c9a1e2b3d4c5e6f708192a3b4c5d6/') as Text
    const r = document.createRange(); r.selectNodeContents(t)
    return new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size
  })
  expect(id, 'the session ID on one line').toBe(1)
  await shot(page, 'gate-report')
})

test('draft: a draft running when an answer changes keeps its progress, Stop and files (review of D60)', async ({ page }) => {
  test.setTimeout(90_000)
  await open(page, 'draft')
  await page.getByRole('button', { name: 'Start the full draft' }).click()
  await expect(page.getByRole('heading', { name: 'Drafting the full record', level: 1 })).toBeVisible()
  // Start draft → route to Tell us → change an answer → Return to Draft.
  await goTo(page, 'Tell us')
  await expect(page.getByText(/^A full draft is running on the answers as they were when it started\./)).toBeVisible()
  await page.getByRole('button', { name: 'Show all on one page' }).click()
  await page.getByLabel(/^Question 9\. /).fill('No critical date is missed, and the packs go out each Monday.')
  await page.getByLabel(/^Question 1\. /).click()  // leave the box: it is checked and saved
  await page.getByRole('button', { name: 'Return to Draft' }).click()
  // The draft, its Stop, and what it was started on; never "Start the full draft" over a running draft.
  await expect(page.getByRole('heading', { name: 'Drafting the full record', level: 1 })).toBeVisible()
  await expect(page.getByText(/^An answer changed after the decision was recorded: this draft was started on the earlier answers, and goes on as it began\./)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start the full draft' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Stop the draft' }).first()).toBeVisible()
  await shot(page, 'draft-running-stale')
  // It finishes, and its files open, whatever the decision says now.
  await expect(page.getByText(/^Full draft finished in/)).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText(/^An answer changed after the decision was recorded: this draft was made from the earlier answers\./)).toBeVisible()
  await page.getByRole('button', { name: 'Open your files' }).click()
  await expect(page.getByRole('heading', { name: 'Your files', level: 1 })).toBeVisible()
})

test('draft: an answer changed after the decision, from the route — the Draft stop says so at once (D60, E5)', async ({ page }) => {
  await open(page, 'draft')
  await expect(page.getByRole('button', { name: 'Start the full draft' })).toBeVisible()
  await goTo(page, 'Tell us')
  await page.getByRole('button', { name: 'Show all on one page' }).click()
  const q9 = page.getByLabel(/^Question 9\. /)
  await q9.fill('Managers stop rebuilding the pack by hand, and no critical date is missed all year.')
  await page.getByLabel(/^Question 1\. /).click()  // leave the box: it is checked and saved
  await expect(page.getByRole('button', { name: 'Return to Draft' })).toBeVisible()
  await goTo(page, 'Draft')
  // At once: never Start the full draft first.
  await expect(page.getByText(/^An answer changed after the decision was recorded, so the decision no longer covers what the draft would be made from\./)).toBeVisible({ timeout: 1_000 })
  await expect(page.getByRole('button', { name: 'Start the full draft' })).toHaveCount(0)
  await shot(page, 'draft-stale-at-once')
  await page.getByRole('button', { name: 'Record the decision' }).click()
  await expect(page.getByRole('heading', { name: 'Record the decision', level: 1 })).toBeVisible()
})
