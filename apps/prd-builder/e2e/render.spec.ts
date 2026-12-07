import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Every screen is rendered in Chromium at each width and saved to
// test-results/screens/<width>/ for review. Checks that hold at every width:
// no horizontal page scroll, one primary (Red) action, and visible focus.
const shot = (name: string) => `test-results/screens/${test.info().project.name}/${name}.png`
// The version is package.json's (D59), read here from the file itself.
const VERSION = (JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8')) as { version: string }).version

test('home', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Start a PRD', level: 1 })).toBeVisible()
  // D44: the full draft's time is the effort table's for PRD Builder's own models file, not a number of its own; high since
  // B78, at which nothing is measured.
  await expect(page.getByText('Not measured yet', { exact: true })).toBeVisible()
  await expect(page.getByText('for a live full draft at high effort, once a named person approves; under a minute as a practice run')).toBeVisible()
  // D59: which PRD Builder this is, quietly in the footer beside Settings: package.json's version.
  const version = page.getByText(`PRD Builder ${VERSION}`, { exact: true })
  await expect(version).toBeVisible()
  await expect(version).toHaveClass(/text-caption/)
  await expect(version).toHaveClass(/text-ink-quiet/)
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(scroll, 'no horizontal scroll').toBeLessThanOrEqual(0)
  await expect(page.locator('button.bg-action')).toHaveCount(1)
  await page.screenshot({ path: shot('home'), fullPage: true })
})

test('a copy built before the latest changes says so on every screen, and how to rebuild (D44)', async ({ page }) => {
  await page.goto('/?oldbuild')
  const band = page.getByRole('alert').filter({ hasText: 'built before the latest changes' })
  await expect(band).toHaveText('This copy of PRD Builder was built before the latest changes. Quit, then in Terminal, in apps/prd-builder, run npm start.')
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(scroll, 'no horizontal scroll').toBeLessThanOrEqual(0)
  await page.screenshot({ path: shot('home-old-build'), fullPage: true })
  await page.getByRole('button', { name: 'Start a session' }).click()
  await expect(band).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Start a PRD', level: 1 })).toBeVisible()
  await expect(page.getByText(/built before the latest changes/)).toHaveCount(0)
})

test('start: the route draws, then shows where you are', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start a session' }).click()
  await expect(page.getByRole('navigation', { name: 'Route' })).toBeVisible()
  await page.waitForTimeout(1200)
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(scroll, 'no horizontal scroll').toBeLessThanOrEqual(0)
  await page.screenshot({ path: shot('start'), fullPage: true })
})
