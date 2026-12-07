import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { localDay } from '../shared/board'

// The results screens (stops 4–6, the viewer, the session record, Settings),
// rendered in Chromium at each width as a user sees them (D26). Each test opens
// the browser build with `/?seed=<stop>` (src/bridge/mockSeed.ts), which puts one
// session at that stop, then goes there from the Sessions list like a user.
// Full-page screenshots go to test-results/screens/<width>/results-<screen>-<state>.png.
// At every width and state: no horizontal page scroll, exactly one primary (Red)
// button — inside an open modal dialog, the dialog is the screen — keyboard Tab
// reaches it with a visible focus ring, and rehearsal runs carry the watermark.

// The version is package.json's (D59), read here from the file itself.
const VERSION = (JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8')) as { version: string }).version
const VERSION_RX = VERSION.replace(/\./g, '\\.')

// From the top of the page, so sticky and fixed parts sit where a user first sees them.
// A modal dialog is shot as the viewport shows it: it is the screen while it is open.
async function shot(page: Page, name: string) {
  const dialog = (await page.locator('dialog[open]').count()) > 0
  if (!dialog) await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: `test-results/screens/${test.info().project.name}/results-${name}.png`, fullPage: !dialog })
}

async function screenChecks(page: Page, { rehearsal }: { rehearsal?: boolean } = {}) {
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(scroll, 'no horizontal page scroll').toBeLessThanOrEqual(0)
  const scope = (await page.locator('dialog[open]').count()) ? page.locator('dialog[open]') : page.locator('body')
  const primary = scope.locator('button.bg-action')
  await expect(primary, 'exactly one primary action').toHaveCount(1)
  let reached = false
  for (let i = 0; i < 120 && !reached; i++) {
    await page.keyboard.press('Tab')
    reached = await primary.evaluate((el) => el === document.activeElement)
  }
  expect(reached, 'Tab reaches the primary action').toBe(true)
  const ring = await primary.evaluate((el) => { const s = getComputedStyle(el); return `${s.outlineStyle} ${s.outlineWidth}` })
  expect(ring, 'visible focus ring').toBe('solid 2px')
  if (rehearsal !== undefined) await expect(page.locator('[data-watermark="rehearsal"]')).toHaveCount(rehearsal ? 1 : 0)
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
}

/** The Draft stop's time on the route: the wide timetable, or the phone's "Step 6 of 7" line (Set up is step 1, B7). */
function routeTime(page: Page) {
  const route = page.getByRole('navigation', { name: 'Route' })
  return test.info().project.name === 'phone' ? route.getByText(/^Step \d of 7:/) : route.getByRole('listitem').filter({ hasText: 'Draft' })
}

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

test('decision: form, errors, preview, receipt', async ({ page }) => {
  await open(page, 'decision')
  await expect(page.getByRole('heading', { name: 'Record the decision', level: 1 })).toBeVisible()
  const outcomes = page.getByRole('radio')
  await expect(outcomes).toHaveCount(3)
  for (const r of await outcomes.all()) await expect(r).not.toBeChecked()
  await screenChecks(page)
  await shot(page, 'decision-form')

  // B46: who decided and the Board member come filled in, as one line; Change who decided opens them. Emptied, the
  // name is asked for again.
  await expect(page.getByText('Priya Nair, Business Owner, on the instruction of aigb-dreed.')).toBeVisible()
  await expect(page.getByLabel('Names not checked')).toBeVisible()  // B78: shown with the names, loudly
  await page.getByRole('button', { name: 'Change who decided' }).click()
  await expect(page.getByLabel('Names not checked')).toBeVisible()  // and while they are edited
  await page.getByLabel('Name', { exact: true }).fill('')
  await page.getByRole('button', { name: 'Preview the record' }).click()
  await expect(page.getByText('Type the name of the person who decided.')).toBeVisible()
  await shot(page, 'decision-errors')

  await page.getByLabel('Name', { exact: true }).fill('Priya Nair')
  await page.getByLabel('Role', { exact: true }).fill('Business Owner, Occupier Services')
  await page.getByLabel('On the instruction of').fill('aigb-dreed')
  await page.getByRole('radio', { name: /Approved with conditions/ }).check()
  await page.getByRole('textbox', { name: 'Conditions' }).fill('Legal confirms the client-data terms before the set is shared outside the team.')
  await page.getByRole('button', { name: 'Preview the record' }).click()
  await expect(page.getByRole('heading', { name: 'The record the Registrar will write' })).toBeVisible()
  await expect(page.getByText(/^Decided by Priya Nair, Business Owner, Occupier Services, on the instruction of aigb-dreed\./)).toBeVisible()
  await expect(page.locator('dd', { hasText: /^aigb-dreed$/ })).toBeVisible()
  // B78: the warning is a band, not small grey text.
  await expect(page.getByLabel('Names not checked')).toContainText('These names are not checked. Whoever is at this keyboard can type any name. The receipt and the Session record will say they were typed and not verified.')
  // B47: only the outcome, its conditions, who decided, the date, who instructed it and their role, the product, and
  // whether the information was sufficient; no intake record here, and the record's ids and fingerprint only under Details.
  await expect(page.locator('main dt')).toHaveText(['Outcome', 'Conditions', 'Decided by', 'Date', 'Instructed by', 'Their role', 'Product', 'Information threshold'])
  await expect(page.locator('dd', { hasText: /^Sufficient$/ })).toBeVisible()
  await expect(page.getByText('The intake record the decision is on')).toHaveCount(0)
  await expect(page.locator('dd', { hasText: /^[0-9a-f]{64}$/ })).toHaveCount(0)
  // Before the button that records it, what recording does: here, with conditions, they travel with the draft.
  await expect(page.getByText('What happens next. Recording it lets the full draft start unless the Board has recorded a different outcome. The conditions above are shown with it on Draft and Files.')).toBeVisible()
  await screenChecks(page)
  await shot(page, 'decision-preview')

  await page.getByRole('button', { name: 'Record decision' }).click()
  await expect(page.getByText('Decision recorded by the Registrar')).toBeVisible()
  await expect(page.getByText('Sealed')).toBeVisible()
  await expect(page.getByText('Tamper check: every record intact')).toBeVisible()
  await expect(page.locator('dd', { hasText: /^Priya Nair, Business Owner, Occupier Services$/ })).toBeVisible()
  await expect(page.locator('dd', { hasText: /^aigb-dreed, AI Governance Board$/ })).toBeVisible()
  await expect(page.getByLabel('Receipt').getByText('Names recorded as typed, not verified.')).toBeVisible()  // B78
  await expect(page.getByRole('navigation', { name: 'Route' }).locator('[aria-current="step"]').first()).toContainText('Draft')
  // A rehearsal session: the full draft's time is a rehearsal's, on the route and here (D41).
  await expect(page.getByText('The full draft is open. It takes under a minute, as a practice run.')).toBeVisible()  // B2
  await expect(routeTime(page)).toContainText('Under a minute')
  await expect(page.getByText('The conditions above are shown with it on Draft and Files.')).toBeVisible()
  await screenChecks(page)
  await shot(page, 'decision-receipt')
})

// B82 (David Reed, 2026-11-18): the Board member's approval is given outside PRD Builder.
async function previewApproved(page: Page, seed: string) {
  await open(page, seed)
  await expect(page.getByRole('heading', { name: 'Record the decision', level: 1 })).toBeVisible()
  await page.getByRole('radio', { name: /^Approved(?! with)/ }).check()
  await page.getByRole('button', { name: 'Preview the record' }).click()
  await expect(page.getByRole('heading', { name: 'The record the Registrar will write' })).toBeVisible()
}

test('decision: a real run asks where the Board member’s approval is, and marks it when it is not given (B82)', async ({ page }) => {
  await previewApproved(page, 'decision&live&liveready')
  const head = page.getByRole('heading', { name: 'Board approval, given outside PRD Builder' })
  await expect(head).toBeVisible()
  await expect(page.getByText('PRD Builder cannot check who approves.')).toBeVisible()
  await expect(page.getByLabel('Board approval not confirmed')).toContainText('The decision will record with this mark.')
  await screenChecks(page, { rehearsal: false })
  await shot(page, 'decision-board-blank')

  // Keyboard: the buttons, then the two boxes, then Record decision, in that order.
  await page.getByRole('button', { name: 'Save the request' }).focus()
  const seen: string[] = []
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab')
    seen.push(await page.evaluate(() => { const el = document.activeElement as HTMLElement; return el.id || el.textContent?.trim() || '' }))
  }
  const at = ['Copy the request', 'board-ref', 'board-date', 'Record decision'].map((x) => seen.indexOf(x))
  expect(at.every((n) => n >= 0) && at.every((n, i) => i === 0 || n > at[i - 1]!), `Tab order ${seen.join(' > ')}`).toBe(true)

  await page.getByLabel('Where the approval is').fill('Email from aigb-dreed, “approved”')
  await page.getByLabel('Date they approved').fill(localDay(new Date()))
  await expect(page.getByLabel('Board approval not confirmed')).toHaveCount(0)
  await expect(page.getByText(/^Board approval will be recorded as confirmed: Email from aigb-dreed/)).toBeVisible()
  await shot(page, 'decision-board-confirmed')
  await page.getByRole('button', { name: 'Record decision' }).click()
  await expect(page.getByText('Decision recorded by the Registrar')).toBeVisible()
  await expect(page.getByLabel('Receipt').getByText(/^Board approval confirmed: Email from aigb-dreed, “approved” \(/)).toBeVisible()
  await expect(page.getByLabel('Receipt').getByText('PRD Builder cannot check who approved.')).toBeVisible()
  await screenChecks(page, { rehearsal: false })
  await shot(page, 'decision-board-receipt')
})

test('decision: a real run recorded with no reference says the approval was not confirmed (B82)', async ({ page }) => {
  await previewApproved(page, 'decision&live&liveready')
  await page.getByRole('button', { name: 'Record decision' }).click()
  await expect(page.getByText('Decision recorded by the Registrar')).toBeVisible()
  await expect(page.getByLabel('Receipt').getByLabel('Board approval not confirmed')).toBeVisible()
  await shot(page, 'decision-board-receipt-unconfirmed')
})

// B84 (David Reed, 2026-11-22): the day he typed as asked was refused on the receipt. Both go all the way: Preview, Record,
// and the Receipt (an earlier check looked only at the preview).
test('decision: a day typed with the hint’s full stop after it is read as the day, and confirmed on the receipt (B84)', async ({ page }) => {
  await previewApproved(page, 'decision&live&liveready')
  await page.getByLabel('Where the approval is').fill('Email from aigb-dreed, “approved”')
  await page.getByLabel('Date they approved').fill(`${localDay(new Date())}.`)
  await expect(page.getByLabel('Board approval not confirmed')).toHaveCount(0)
  await expect(page.getByText(/^Board approval will be recorded as confirmed: Email from aigb-dreed/)).toBeVisible()
  await page.getByRole('button', { name: 'Record decision' }).click()
  await expect(page.getByText('Decision recorded by the Registrar')).toBeVisible()
  await expect(page.getByLabel('Receipt').getByText(/^Board approval confirmed: Email from aigb-dreed, “approved” \(\d{1,2} [A-Z][a-z]+ \d{4}\)/)).toBeVisible()
  await expect(page.getByLabel('Receipt').getByLabel('Board approval not confirmed')).toHaveCount(0)
  await shot(page, 'decision-board-receipt-slip')
})

test('decision: a day written day first says what was read and that dates are written year first, on the form and the receipt (B84)', async ({ page }) => {
  await previewApproved(page, 'decision&live&liveready')
  await page.getByLabel('Where the approval is').fill('Email from aigb-dreed')
  await page.getByLabel('Date they approved').fill('22-11-2026')
  const words = `I read \u201c22-11-2026\u201d as the date. Dates are written year first: write it as YYYY-MM-DD, for example ${localDay(new Date())}, so the approval is not confirmed.`
  await expect(page.getByLabel('Board approval not confirmed')).toContainText(words)
  await screenChecks(page, { rehearsal: false })
  await shot(page, 'decision-board-year-first')
  await page.getByRole('button', { name: 'Record decision' }).click()
  await expect(page.getByText('Decision recorded by the Registrar')).toBeVisible()
  await expect(page.getByLabel('Receipt').getByLabel('Board approval not confirmed')).toContainText(words)
  await screenChecks(page, { rehearsal: false })
})

test('decision: a practice run asks for no Board approval (B82)', async ({ page }) => {
  await previewApproved(page, 'decision')
  await expect(page.getByRole('heading', { name: 'Board approval, given outside PRD Builder' })).toBeVisible()
  await expect(page.getByText('Practice run: no approval needed.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save the request' })).toHaveCount(0)
  await expect(page.getByLabel('Where the approval is')).toHaveCount(0)
  await screenChecks(page)
  await shot(page, 'decision-board-practice')
})

test('decision: a conflict and a stale go-ahead are decided again, and say why', async ({ page }) => {
  await open(page, 'decision&conflict')
  await expect(page.getByRole('heading', { name: 'Record the decision', level: 1 })).toBeVisible()
  await expect(page.getByText(/^Decide again\. The Registrar recorded the last decision as a conflict/)).toBeVisible()
  await expect(page.getByText(/The Registrar lists who should be told: aigb-dreed, aigb-mchen and AI Risk Officer\./)).toBeVisible()
  await expect(page.getByText('Don’t name other people in the conditions or reason: the Registrar keeps its records permanently.', { exact: false })).toHaveCount(0)
  // The person deciding again sees what the earlier decision said.
  await expect(page.getByText(/^The earlier decision: Approved with conditions \(“Legal confirms .*”\), by Priya Nair, Business Owner, recorded /)).toBeVisible()
  await expect(page.getByLabel('Names not checked')).toBeVisible()  // B78: also when deciding again
  await screenChecks(page)
  await shot(page, 'decision-conflict')

  await open(page, 'draft&stale')
  // The seed changed question 7's answer: the screen names an answer, as the sidecar does (D48).
  await expect(page.getByText(/^An answer changed after the decision was recorded/)).toBeVisible()
  await screenChecks(page)
  await shot(page, 'draft-stale')
  await page.getByRole('button', { name: 'Record the decision' }).click()
  // The changed answer also put the check for missing information out of date: run again before the decision (D50).
  await expect(page.getByRole('heading', { name: 'Before the decision', level: 2 })).toBeVisible()
  await expect(page.getByText('An answer changed after the check for missing information, so it is out of date. Check for missing information again.')).toBeVisible()
  await screenChecks(page)
  await shot(page, 'decision-gate-stale')
  await page.getByRole('button', { name: 'Go to the Brief' }).click()
  await expect(page.getByRole('heading', { name: 'Your brief', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Check for missing information again' }).click()
  // It asks the same three questions, already settled before: the answers and the reason carry over, never dropped (the
  // requester is not asked twice).
  const list = page.getByRole('list', { name: 'Follow-up questions' })
  await expect(list.getByRole('listitem')).toHaveCount(3)
  await expect(list.getByText(/^Answered by the requester:/)).toHaveCount(2)
  await expect(list.getByText(/^Dismissed by you:/)).toHaveCount(1)
  await page.getByRole('button', { name: 'Record the decision' }).click()
  await expect(page.getByText(/^Decide again\. An answer changed after the last decision/)).toBeVisible()
  await page.getByRole('button', { name: 'Change who decided' }).click()  // B46: filled in, opened to type them
  await page.getByLabel('Name', { exact: true }).fill('Priya Nair')
  await page.getByLabel('Role', { exact: true }).fill('Business Owner')
  await page.getByLabel('On the instruction of').fill('aigb-dreed')
  await page.getByRole('radio', { name: /Approved with conditions/ }).check()
  await expect(page.getByText(/Don’t name other people in the conditions or reason/)).toBeVisible()
  await screenChecks(page)
  await shot(page, 'decision-stale')
  await page.getByRole('textbox', { name: 'Conditions' }).fill('Legal confirms the UK-only scope before the set is shared.')
  await page.getByRole('button', { name: 'Preview the record' }).click()
  // The session went back from Draft to Decision to decide again (draft → decision).
  await expect(page.getByRole('heading', { name: 'The record the Registrar will write' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Route' }).locator('[aria-current="step"]').first()).toContainText('Decision')
  await page.getByRole('button', { name: 'Record decision' }).click()
  await expect(page.getByText('Decision recorded by the Registrar')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Route' }).locator('[aria-current="step"]').first()).toContainText('Draft')
})

test('decision: an intake record the Assembler now words differently is decided again, and says so (D45)', async ({ page }) => {
  // Each step waits for the screen the last one leads to, all its reads done, before acting or checking it: under load the
  // mock's replies (and the Decision stop's read of the gate) arrive later, never in another order.
  const settled = { timeout: 15_000 }
  await open(page, 'draft&intake_wording')
  await expect(page.getByText('The Assembler’s intake record has been worded differently since the decision was recorded, though no answer changed, so the decision no longer covers the intake record as it is now. Record the decision again on the new intake record.')).toBeVisible(settled)
  await expect(page.getByText(/An answer or a document changed/)).toHaveCount(0)
  await screenChecks(page)
  await shot(page, 'draft-intake-wording')
  await page.getByRole('button', { name: 'Record the decision' }).click()
  await expect(page.getByText('Decide again. The Assembler’s intake record has been worded differently since the last decision was recorded, though no answer changed. Record the decision again on the intake record as it is now.')).toBeVisible(settled)
  // The gate has been read (its line is shown) before the form is checked and filled.
  await expect(page.getByText('The information is sufficient for a decision.')).toBeVisible(settled)  // B47
  await expect(page.getByRole('button', { name: 'Preview the record' })).toBeEnabled(settled)
  await screenChecks(page)
  await shot(page, 'decision-intake-wording')
  await page.getByRole('button', { name: 'Change who decided' }).click()  // B46: filled in, opened to type them
  await page.getByLabel('Name', { exact: true }).fill('Priya Nair')
  await page.getByLabel('Role', { exact: true }).fill('Business Owner')
  await page.getByLabel('On the instruction of').fill('aigb-dreed')
  await page.getByRole('radio', { name: /^Approved/ }).first().check()
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Priya Nair')
  await page.getByRole('button', { name: 'Preview the record' }).click()
  await expect(page.getByRole('heading', { name: 'The record the Registrar will write', level: 2 })).toBeVisible(settled)
  await page.getByRole('button', { name: 'Record decision' }).click()
  await expect(page.getByText('Decision recorded by the Registrar')).toBeVisible(settled)
  await page.getByRole('button', { name: 'Go to the full draft' }).click()
  await expect(page.getByRole('heading', { name: 'Start the full draft', level: 1 })).toBeVisible(settled)
  await expect(page.getByText(/worded differently/)).toHaveCount(0)
})

test('tell us: below the information threshold the brief waits; each fix makes it again from there', async ({ page }) => {
  // The seed: question 4 "I don't know" and question 7 "TBD", both core questions (change sufficiency-threshold).
  await open(page, 'tell&below')
  await expect(page.getByText('Question 10 of 10')).toBeVisible()
  await page.getByRole('button', { name: 'Make the brief' }).click()
  // In the rules' own terms ("before drafting starts"), with what waits here; the Assembler's words shown with the app's quotes.
  await expect(page.getByRole('status').filter({ hasText: /^Questions 4 and 7 need answers before drafting starts, so the brief waits; start with question 4\.$/ })).toBeVisible()
  await expect(page.getByText(/^The requester answered “I don’t know”\. This is a core question, so it needs an answer before drafting starts: what it must never do/)).toBeVisible()
  await expect(page.getByText('Core question', { exact: true })).toHaveCount(5)
  await screenChecks(page)
  await shot(page, 'tell-threshold')
  await page.getByRole('button', { name: 'Answer question 4' }).click()
  await page.locator('#answer').fill('It must never send anything to a client or a landlord.')
  await page.getByRole('button', { name: 'Make the brief' }).click()
  await expect(page.getByRole('status').filter({ hasText: /^Question 7 needs an answer before drafting starts, so the brief waits\.$/ })).toBeVisible()
  // "TBD" is "I don't know" in one of its forms (rules version 2).
  await expect(page.getByText(/^The requester answered “I don’t know”\. This is a core question, so it needs an answer before drafting starts: where it runs/)).toBeVisible()
  await page.getByRole('button', { name: 'Answer question 7' }).click()
  await page.locator('#answer').fill('The UK and Ireland; only our clients’ lease data.')
  await page.getByRole('button', { name: 'Make the brief' }).click()
  await expect(page.getByRole('heading', { name: 'Your brief', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Your answers are enough to go on' })).toBeVisible()  // B44
})

test('brief: check for missing information, then each follow-up answered, “I don’t know” or dismissed with a reason', async ({ page }) => {
  await open(page, 'brief&reviewed')
  await expect(page.getByRole('heading', { name: 'Your brief', level: 1 })).toBeVisible()
  const list = page.getByRole('list', { name: 'Follow-up questions' })
  await expect(list.getByRole('listitem')).toHaveCount(3)
  await expect(list.getByText('What rule, contract term or harm makes the action you named unacceptable?')).toBeVisible()
  await expect(list.getByText(/^Why it is asked: The answer names an action it must never take/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Record the decision' })).toBeDisabled()
  await screenChecks(page)
  await shot(page, 'brief-followups-open')
  const [f1, f2, f3] = [0, 1, 2].map((i) => list.getByRole('listitem').nth(i))
  await f1!.getByLabel('The requester’s answer').fill('Sending to a landlord would breach the client’s confidentiality terms.')
  await f1!.getByRole('button', { name: 'Save the answer' }).click()
  await expect(f1!.getByText('Answered by the requester:')).toBeVisible()
  await f2!.getByRole('button', { name: 'I don’t know' }).click()
  await expect(f2!.getByText('“I don’t know”', { exact: false })).toBeVisible()
  await f3!.getByRole('button', { name: 'Dismiss it instead' }).click()
  await f3!.getByRole('button', { name: 'Dismiss with this reason' }).click()
  await expect(f3!.getByRole('alert')).toContainText('Type why you are dismissing it, on one line.')
  await f3!.getByLabel('Why you are dismissing it').fill('No figure exists yet; the Eval Owner will set one.')
  await f3!.getByRole('button', { name: 'Dismiss with this reason' }).click()
  await expect(f3!.getByText('Dismissed by you:')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Record the decision' })).toBeEnabled()
  await screenChecks(page)
  await shot(page, 'brief-followups-settled')
  // The intake record the decision is on lists them, and how each was settled; on the Brief it is folded (B44).
  await page.getByText('View the intake record', { exact: true }).click()
  await expect(page.getByText(/Dismissed by the operator, not answered by the requester \[SRC operator dismissal F3\]: No figure exists yet/)).toBeVisible()
  await page.getByRole('button', { name: 'Record the decision' }).click()
  await expect(page.getByText('The information is sufficient for a decision.')).toBeVisible()  // B47
})

test('brief: "Record the decision", held, goes to the first follow-up still open and says what to do (D57)', async ({ page }) => {
  // David's first live test: a follow-up typed but not saved, and the decision pressed at the foot of the page.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, 'brief&reviewed')
  const list = page.getByRole('list', { name: 'Follow-up questions' })
  const f1 = list.getByRole('listitem').first()
  const box = f1.getByLabel('The requester’s answer')
  await box.fill('About forty packs a week.')  // not saved
  const decide = page.getByRole('button', { name: 'Record the decision' })
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))  // the foot of the page
  await expect(decide).toBeInViewport()
  await expect(decide).toHaveAttribute('aria-disabled', 'true')  // held, but a person can still press it
  const before = await page.evaluate(() => window.scrollY)
  await decide.click({ force: true })  // Playwright will not click an aria-disabled button by itself; a person can
  const line = f1.getByText('Answer or dismiss this follow-up first. Your answer isn’t saved yet: click Save the answer.')
  await expect(line).toBeInViewport()
  await expect(box).toBeFocused()
  await expect(box).toBeInViewport()
  expect(await page.evaluate(() => window.scrollY), 'it scrolled up to the follow-up').toBeLessThan(before)
  await expect(box).toHaveAttribute('aria-describedby', await line.locator('xpath=ancestor-or-self::p[1]').getAttribute('id') ?? 'none')
  await expect(page.getByRole('heading', { name: 'Record the decision', level: 1 })).toHaveCount(0)  // the gate holds
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(scroll, 'no horizontal page scroll').toBeLessThanOrEqual(0)
  await page.screenshot({ path: `test-results/screens/${test.info().project.name}/results-brief-held-followup.png` })  // the window as the user sees it then
  // Saved, the line goes; the next press goes to the next one still open.
  await f1.getByRole('button', { name: 'Save the answer' }).click()
  await expect(f1.getByText('Answered by the requester:')).toBeVisible()
  await decide.focus()
  await page.keyboard.press('Enter')  // from the keyboard too
  const f2 = list.getByRole('listitem').nth(1)
  await expect(f2.getByText('Answer or dismiss this follow-up first.', { exact: true })).toBeInViewport()
  await expect(f2.getByLabel('The requester’s answer')).toBeFocused()
})

test('brief: a check that fails is tried again, then gone past only with a reason', async ({ page }) => {
  await open(page, 'brief&reviewfail')
  await expect(page.getByRole('alert')).toContainText('The check for missing information did not finish. The rehearsal’s stand-in did not answer the check.')
  await expect(page.getByRole('button', { name: 'Try the check again' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Go on without the check' })).toBeVisible()
  await screenChecks(page)
  await shot(page, 'brief-check-failed')
  await page.getByRole('button', { name: 'Go on without the check' }).click()
  await expect(page.getByText('Type why you are going on without the check, on one line.')).toBeVisible()
  await page.getByLabel('Why you are going on without it').fill('The model is down today; the AI Product Owner agreed to go on.')
  await page.getByRole('button', { name: 'Go on without the check' }).click()
  await expect(page.getByText(/^Gone on without it\. The check did not finish twice, so you went on with this reason: “The model is down today/)).toBeVisible()
  // The brief says it was not run (never the reason, which the intake record gives the approver), as the Assembler writes it.
  await expect(page.getByText(/It was not run: it did not finish, and the operator went on without it\./)).toBeVisible()
  await page.getByRole('button', { name: 'Record the decision' }).click()
  await expect(page.getByText('The check for missing information did not finish, and the operator went on with this reason: “The model is down today; the AI Product Owner agreed to go on.”')).toBeVisible()
})

test('decision: the gate says what comes first, and leads there', async ({ page }) => {
  await open(page, 'decision&unchecked')
  await expect(page.getByRole('heading', { name: 'Before the decision', level: 2 })).toBeVisible()
  await expect(page.getByText('Check for missing information before the decision: an AI model reads what was said and may ask follow-up questions.')).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(0)  // no form, and no skip, until the gate passes
  await expect(page.getByRole('button', { name: 'Skip in a practice run' })).toHaveCount(0)
  await screenChecks(page)
  await shot(page, 'decision-gate')
  await page.getByRole('button', { name: 'Go to the Brief' }).click()
  await page.getByRole('button', { name: 'Check for missing information' }).click()
  const list = page.getByRole('list', { name: 'Follow-up questions' })
  for (let i = 0; i < 3; i++) await list.getByRole('listitem').nth(i).getByRole('button', { name: 'I don’t know' }).click()
  await page.getByRole('button', { name: 'Record the decision' }).click()
  await expect(page.getByRole('radio')).toHaveCount(3)
})

test('brief: a slow live check runs in the background; leaving and coming back finds it running, then its questions', async ({ page }) => {
  // A live session on a computer where the claude command is found (the mock answers as the stand-in would), whose check
  // takes six seconds: the sidecar runs it in the background (review of PR #30).
  await open(page, 'brief&live&liveready&slowcheck')
  // The models file now pins high effort; the check was measured once, at medium (D58), so at high it says it is not measured (B78).
  await expect(page.getByText('It is one call to the review model the models file pins. Its time and cost are not measured yet.')).toBeVisible()
  await expect(page.getByText(/claude-sonnet-5-5/)).toHaveCount(0)  // the model's id is under Details only
  if (test.info().project.name !== 'phone')
    await expect(page.getByRole('navigation', { name: 'Route' }).getByRole('listitem').filter({ hasText: 'Brief' })).toContainText('Not measured yet')
  await page.getByRole('button', { name: 'Check for missing information' }).click()
  const running = page.getByRole('status').filter({ hasText: /^Checking for missing information\. It runs in the background, so you may leave this screen/ })
  await expect(running).toBeVisible()
  await expect(page.getByRole('button', { name: 'Check for missing information' })).toHaveCount(0)  // never twice at once
  await expect(page.getByText(/^The decision opens once this is done\. The check for missing information is running\./)).toBeVisible()
  await screenChecks(page, { rehearsal: false })
  await shot(page, 'brief-check-running')
  // Leave, and come back: still running (the sidecar's state, not the screen's), then its follow-up questions.
  await page.getByRole('button', { name: 'Back to sessions' }).first().click()
  await page.getByRole('button', { name: 'Project Meridian' }).click()
  await expect(running).toBeVisible()
  // Pressed while it runs, the held decision says so; once the check has finished, that line goes (review of D57).
  await page.getByRole('button', { name: 'Record the decision' }).click({ force: true })
  const stillRunning = page.getByText(/^The check for missing information is still running\. The decision opens/)
  await expect(stillRunning).toBeVisible()
  await expect(page.getByRole('list', { name: 'Follow-up questions' }).getByRole('listitem')).toHaveCount(3, { timeout: 15_000 })
  await expect(page.getByText(/^Checked for missing information in under a second\. 3 follow-up questions\.$/)).toBeVisible()
  await expect(stillRunning).toHaveCount(0)
})

test('decision: returned goes back to Tell us with the reason', async ({ page }) => {
  await open(page, 'decision')
  await page.getByRole('button', { name: 'Change who decided' }).click()  // B46: filled in, opened to type them
  await page.getByLabel('Name', { exact: true }).fill('Priya Nair')
  await page.getByLabel('Role', { exact: true }).fill('Business Owner')
  await page.getByLabel('On the instruction of').fill('aigb-dreed')
  await page.getByRole('radio', { name: /Returned/ }).check()
  await page.getByRole('textbox', { name: 'Reason' }).fill('Say which client data it reads, and who checks each pack before it goes out.')
  await page.getByRole('button', { name: 'Preview the record' }).click()
  await page.getByRole('button', { name: 'Record decision' }).click()
  await expect(page.getByRole('button', { name: 'Revise the answers' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Route' }).locator('[aria-current="step"]').first()).toContainText('Tell us')
  await screenChecks(page)
  await shot(page, 'decision-returned')
})

test('draft: confirm, running, stopped; a rehearsal session offers only a rehearsal', async ({ page }) => {
  await open(page, 'draft')
  await expect(page.getByRole('heading', { name: 'Start the full draft', level: 1 })).toBeVisible()
  await expect(page.getByText(/^A practice run\. It replays a recorded run/)).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(0)
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'draft-confirm')

  await page.getByRole('button', { name: 'Start the full draft' }).click()
  await expect(page.getByRole('heading', { name: 'Drafting the full record' })).toBeVisible()
  await expect(page.getByText('Full draft started.')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Stages of the full draft' }).getByText('Working,')).toBeVisible()
  await page.waitForTimeout(6000)
  if (test.info().project.name === 'phone') await expect(page.getByText(/^Elapsed \d+:\d\d\. Cost so far/)).toBeVisible()
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'draft-running')

  await page.getByRole('button', { name: 'Stop the draft' }).click()
  await page.getByRole('button', { name: 'Stop the draft now' }).click()
  await expect(page.getByRole('heading', { name: 'The draft stopped' })).toBeVisible()
  // D43: what is kept is said as it is, and each file left says what happened to it.
  await expect(page.getByText('You stopped the draft. The files it wrote so far are kept below; none has been checked.')).toBeVisible()
  await expect(page.getByText('A tick means the stage wrote its files. Nothing is checked until the quality checks run.')).toBeVisible()
  await expect(page.getByText(/^What the stopped draft left: \d+ files?(, \d+ of them cut off mid-stage)?$/)).toBeVisible()
  await expect(page.getByText(/unfinished/i)).toHaveCount(0)
  // D44: the stages as the sidecar says them: its labels, the stage working "Stopped before it finished", the rest skipped.
  const stages = page.getByRole('list', { name: 'Stages of the full draft' })
  await expect(stages.getByText('The PRD hub (H0–H14)', { exact: true })).toBeVisible()
  await expect(stages.getByText('Stopped before it finished')).toBeVisible()
  await expect(stages.getByText('Skipped', { exact: true }).first()).toBeVisible()
  await expect(stages.getByText('Waiting', { exact: true })).toHaveCount(0)
  // D46: stopped by you is the neutral Stopped mark (icon and word, ink), never the Dark Red Failed mark.
  await expect(stages.getByText(/^Stopped, \d+:\d\d$/)).toBeVisible()
  await expect(stages.locator('svg.lucide-circle-stop')).toHaveCount(1)
  await expect(stages.getByText('Failed', { exact: true })).toHaveCount(0)
  await expect(stages.locator('[fill="var(--color-alert)"]')).toHaveCount(0)
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'draft-stopped')
})

test('draft: a draft the watchdog stopped in W3 says what each file it left is', async ({ page }) => {
  await open(page, 'draft&live&stopped')
  await expect(page.getByRole('heading', { name: 'The draft stopped', level: 1 })).toBeVisible()
  // The run has stopped, so the route shows what the next attempt takes: the models file in use, high (D41, B78: not yet
  // measured); the side column keeps describing the run that ended, at Claude Code's own xhigh (not pinned: a 30-minute idle limit, D42).
  await expect(routeTime(page)).toContainText('Not measured yet')
  await expect(page.getByText(/^PRD Builder stopped the draft because nothing new happened for 30 minutes: no stage wrote a file or a line, so it looked stuck\. The files it wrote so far are kept below; none has been checked\.$/)).toBeVisible()
  await expect(page.getByText('A tick means the stage wrote its files. Nothing is checked until the quality checks run.')).toBeVisible()
  // D46: the watchdog's stop is the neutral Stopped mark too.
  const marks = page.getByRole('list', { name: 'Stages of the full draft' })
  await expect(marks.getByRole('listitem').filter({ hasText: 'Evaluation, operations, machine spec' })).toContainText(/Stopped, \d+:\d\d/)
  await expect(marks.getByText('Failed', { exact: true })).toHaveCount(0)
  const left = page.getByText('What the stopped draft left: 10 files, 4 of them cut off mid-stage')
  await expect(left).toBeVisible()
  await left.click()
  const drafted = page.getByRole('region', { name: 'Drafted, not checked' })
  const cut = page.getByRole('region', { name: 'Cut off mid-stage' })
  await expect(drafted.getByText('Written by stages that finished, before the quality checks ran on them.')).toBeVisible()
  for (const name of ['PRD hub (H0–H14)', 'Design record (S1)', 'Identity, access and security (S3)']) await expect(drafted.getByText(name, { exact: true })).toBeVisible()
  // The interview door's intake record is the requester's own words, not drafted (D43).
  await expect(page.getByRole('region', { name: 'From the interview, not checked' }).getByText('Intake record (W0 packet)', { exact: true })).toBeVisible()
  for (const name of ['Evaluation specification (S2)', 'Operations (S5)', 'Machine spec folder (M)']) await expect(cut.getByText(name, { exact: true })).toBeVisible()
  await expect(cut.getByText('PRD hub (H0–H14)')).toHaveCount(0)
  // The effort the run had, Claude Code's own, said as not pinned and how to pin it (D41): the side column, or the phone strip.
  await expect(page.getByText(test.info().project.name === 'phone' ? /Effort: xhigh — not pinned \(this computer’s Claude Code setting\); pin it in Set up → Models file\.$/
    : /^Effort: xhigh — not pinned; this computer’s Claude Code setting\. To pin it, choose a models file with an effort line in Set up → Models file\.$/)).toBeVisible()
  if (test.info().project.name !== 'phone') await expect(page.getByText(/^Elapsed \d+:\d\d of about 70 minutes \(estimated\)$/)).toBeVisible()
  await screenChecks(page, { rehearsal: false })
  await page.waitForTimeout(400) // the chevron's turn as the list opens
  await shot(page, 'draft-stopped-midstage')
  await cut.getByRole('button', { name: 'Open Evaluation specification (S2)' }).click()
  await expect(page.getByText(/Cut off mid-stage\. Written by the stage that was still working when the draft stopped, so it may be incomplete\.$/)).toBeVisible()
  await expect(page.getByText(/^Opening /)).toHaveCount(0)  // the file has loaded
  await expect(page.getByRole('region', { name: 'How to read this document' })).toBeVisible()
  await shot(page, 'draft-stopped-viewer')
})

test('draft: a live session asks once more with time and cost, and says what a live draft needs where it can’t run', async ({ page }) => {
  await open(page, 'draft&live')
  await expect(page.getByText(/^A live draft can’t run on this computer yet\. The claude command was not found on this Mac, so a live draft cannot start\./)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start the full draft' })).toBeDisabled()
  await shot(page, 'draft-live-not-ready')

  await open(page, 'draft&live&liveready')
  await expect(page.getByText(/^A live draft\. The pinned models draft it for real at high effort\. The time and cost at high effort are not yet measured; expect more than at medium effort\.$/)).toBeVisible()
  await expect(routeTime(page)).toContainText('Not measured yet')
  await page.getByRole('button', { name: 'Start the full draft' }).click()
  // D41: the effort, and the time and cost it takes, from the sidecar's one table.
  await expect(page.getByText(/Effort: high, pinned in the models file\. The time and cost at high effort are not yet measured; expect more than at medium effort\. It stops by itself/)).toBeVisible()
  // B78: an interview session is answers only, so the documents run is not quoted and nothing is above the $10 cap.
  await expect(page.getByText(/With documents/)).toHaveCount(0)
  await expect(page.getByText(/This draft can cost more than your cap/)).toHaveCount(0)
  await screenChecks(page, { rehearsal: false })
  await shot(page, 'draft-live-confirm')
  await page.getByRole('button', { name: 'Go back' }).click()
  await expect(page.getByRole('button', { name: 'Start the full draft' })).toBeEnabled()
})

test('draft: a session made from documents is quoted the documents run, and warned when that is above the spending cap (B78)', async ({ page }) => {
  await open(page, 'draft&live&liveready&docs')
  await expect(page.getByText(/^A live draft\. The pinned models draft it for real at high effort: it can take about twice as long and cost \$20 or more at list price \(one measured run: 45\.5 minutes and \$17\.31 at medium effort, which stopped before it finished; not measured at high effort\)\.$/)).toBeVisible()
  await expect(routeTime(page)).toContainText('About twice as long')
  await expect(page.getByText('This draft can cost more than your cap of $10, so it may stop before it finishes. Raise the cap in Set up first.')).toBeVisible()
  await page.getByRole('button', { name: 'Start the full draft' }).click()
  await expect(page.getByText(/With documents it can take about twice as long and cost \$20 or more at list price/)).toBeVisible()
  await screenChecks(page, { rehearsal: false })
  await shot(page, 'draft-live-confirm-documents-over-cap')
  await page.getByRole('button', { name: 'Open Set up' }).click()
  await expect(page.getByRole('heading', { name: 'Set up', level: 1 })).toBeVisible()
  await page.getByLabel('US dollars').fill('25')
  await page.getByRole('button', { name: 'Save settings' }).click()
  await expect(page.getByText('Settings saved.')).toBeVisible()
})

test('draft: a live draft running shows its effort beside the time and cost', async ({ page }) => {
  await open(page, 'draft&live&liveready')
  await page.getByRole('button', { name: 'Start the full draft' }).click()
  await page.getByRole('button', { name: 'Start the live draft' }).click()
  await expect(page.getByRole('heading', { name: 'Drafting the full record' })).toBeVisible()
  await expect(page.getByText(/^The time and cost at high effort are not yet measured; expect more than at medium effort\. You can leave this screen; it keeps going\.$/)).toBeVisible()
  await page.waitForTimeout(3000)
  if (test.info().project.name === 'phone') await expect(page.getByText(/^Elapsed \d+:\d\d\. Cost so far \$[\d.]+, estimate at list price\. Effort: high\.$/)).toBeVisible()
  else {
    await expect(page.getByText(/^Elapsed \d+:\d\d\. Not measured yet at this effort\.$/)).toBeVisible()
    await expect(page.getByText(/^Cost so far \$[\d.]+, estimate at list price$/)).toBeVisible()
    await expect(page.getByText('Effort: high', { exact: true })).toBeVisible()
  }
  await screenChecks(page, { rehearsal: false })
  await shot(page, 'draft-live-running')
  await page.getByRole('button', { name: 'Stop the draft' }).click()
  await expect(page.getByText('Stop the draft? The stages still waiting won’t run. What the working stage has written so far is kept, marked as cut off mid-stage.')).toBeVisible()
  await page.getByRole('button', { name: 'Stop the draft now' }).click()
  await expect(page.getByRole('heading', { name: 'The draft stopped' })).toBeVisible()
})

test('draft: a rehearsal finishes and opens the files', async ({ page }) => {
  test.setTimeout(60_000)
  await open(page, 'draft')
  await page.getByRole('button', { name: 'Start the full draft' }).click()
  await expect(page.getByText(/Full draft finished in/)).toBeVisible({ timeout: 35_000 })
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'draft-finished')
  await page.getByRole('button', { name: 'Open your files' }).click()
  await expect(page.getByRole('heading', { name: 'Your files', level: 1 })).toBeVisible()
})

test('draft: the checks still fail after two self-repairs, so it stops', async ({ page }) => {
  test.setTimeout(60_000)
  await open(page, 'draft&fail')
  await page.getByRole('button', { name: 'Start the full draft' }).click()
  await expect(page.getByText(/still found problems after two self-repairs/).first()).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('heading', { name: 'What the checks still found' })).toBeVisible()
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'draft-failed')
})

test('draft: a stopped draft lists the checks that failed and opens the check results', async ({ page }) => {
  await open(page, 'draft&fail&stopped')
  await expect(page.getByRole('heading', { name: 'The draft stopped' })).toBeVisible()
  const found = page.getByRole('region', { name: 'What the checks still found' })
  await expect(found.getByText('Every line says where it came from')).toBeVisible()
  await expect(found.getByText(': 3 findings')).toBeVisible()
  await expect(found.getByText('Every “never” has a test')).toBeVisible()
  // D46: the Assembler stopped it (its checks), so the quality gates' stage is Failed, in Dark Red; nothing is "Stopped".
  const gates = page.getByRole('list', { name: 'Stages of the full draft' }).getByRole('listitem').filter({ hasText: 'Quality gates' })
  await expect(gates).toContainText('Failed')
  await expect(gates.locator('[fill="var(--color-alert)"]')).toHaveCount(1)
  await expect(page.getByRole('list', { name: 'Stages of the full draft' }).locator('svg.lucide-circle-stop')).toHaveCount(0)
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'draft-failed-checks')
  await page.getByRole('button', { name: 'Open the check results' }).click()
  await expect(page.getByRole('heading', { name: 'Gate report (every check in full)', level: 1 })).toBeVisible()
  await expect(page.getByText(/^For the Risk Officer and the Board\. An example file from a practice run: it describes another agent, the Registrar, not Project Meridian\. From a draft that stopped before it finished\.$/)).toBeVisible()
  await expect(page.getByRole('heading', { name: /^2 must-pass checks failed\./ })).toBeVisible()  // B78: read as checks, not as the file's JSON
  await expect(page.getByText('Every line says where it came from')).toBeVisible()
  await expect(page.getByText(/"name": "provenance"/)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Save Gate report (every check in full) as a .json' })).toBeVisible()
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'draft-check-results')
  await page.getByRole('button', { name: 'Back to the draft' }).click()
  await expect(page.getByRole('heading', { name: 'The draft stopped' })).toBeVisible()
})

test('files: board, checks, owed, conditions; a rehearsal is never shared', async ({ page }) => {
  await open(page, 'files&folder')
  await expect(page.getByRole('heading', { name: 'Your files', level: 1 })).toBeVisible()
  await expect(page.getByText(/^Drafted in under a minute as a practice run/)).toBeVisible()  // as a real rehearsal, never a live draft's time
  for (const reader of ['For the requester', 'For the line owner', 'For the Risk Officer and the Board', 'For everyone', 'For the technical team'])
    await expect(page.getByRole('heading', { name: reader })).toBeVisible()
  await expect(page.getByText('Decisions still owed (5)')).toBeVisible()
  await expect(page.getByText('Conditions from the decision')).toBeVisible()
  await expect(page.getByText('Save all files makes one .zip of every file except the intake record.')).toBeVisible()
  await expect(page.getByText(/^A practice run is never copied to the shared folder/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copy to shared folder' })).toHaveCount(0)
  // D44: said once, at the top, that these are examples about another agent, not about the idea.
  await expect(page.getByText('These are example files. A practice run replays the PRD set of another agent, the Registrar, so these files describe it, not Project Meridian; only the intake record is made from this session’s answers.')).toBeVisible()
  await expect(page.getByText(/example file/i)).toHaveCount(1)
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'files')
  // B49: the set's next step is said after the decisions still owed; a practice run goes no further.
  await expect(page.getByText(/^A practice run goes no further\./)).toBeVisible()

  await unfold(page)
  await page.getByRole('button', { name: 'Save Decision memo' }).click()
  await expect(page.getByRole('button', { name: 'Word document (.docx)' })).toBeVisible()
  await shot(page, 'files-save-menu')
  await page.getByRole('button', { name: 'Word document (.docx)' }).click()
  await expect(page.getByText('Saved to ~/Downloads as PRACTICE_RUN_Project_Meridian_decision_memo.docx.')).toBeVisible()
  // A .json saves as it is: one format, no menu.
  await page.getByRole('button', { name: 'Save Reader test results as a .json' }).click()
  await expect(page.getByText('Saved to ~/Downloads as PRACTICE_RUN_Project_Meridian_reader_test.json.')).toBeVisible()

  // The route ends with the next idea: a new session at Start, this one kept under Sessions.
  await expect(page.getByRole('heading', { name: 'Another PRD' })).toBeVisible()
  await page.getByRole('button', { name: 'Start another PRD' }).click()
  await expect(page.getByRole('heading', { name: 'Start a PRD', level: 1 })).toBeVisible()
  await expect(page.getByLabel('A working name for the idea')).toHaveValue('')
})

test('files: a live draft’s share dialog lists exactly what the copy holds and leaves out', async ({ page }) => {
  await open(page, 'files&folder&live')
  await expect(page.getByText(/^Drafted in 21 minutes, \$6\.27 at list price/)).toBeVisible()
  await expect(page.getByText(/example files/)).toHaveCount(0)
  await expect(page.getByText('Your PRD set is complete and goes to the AI Product Owner for review.')).toBeVisible()
  await screenChecks(page, { rehearsal: false })
  await page.getByRole('button', { name: 'Copy to shared folder' }).click()
  const dialog = page.locator('dialog[open]')
  await expect(dialog.getByRole('heading', { name: 'Copy to the shared folder' })).toBeVisible()
  await expect(dialog.getByRole('switch', { name: /Include the intake record/ })).not.toBeChecked()
  await expect(dialog.getByText('Every file in the set is drafted from the requester’s words and may quote them.')).toBeVisible()
  await expect(dialog.getByText('The intake record (it quotes the requester)')).toBeVisible()
  await expect(dialog.getByText('Intake record (W0 packet)')).toHaveCount(0)
  await expect(dialog.getByText(/^This copies 20 files to/)).toBeVisible()
  await screenChecks(page)
  await shot(page, 'files-share')
  await dialog.getByRole('switch', { name: /Include the intake record/ }).check()
  await expect(dialog.getByText('Intake record (W0 packet)')).toBeVisible()
  await expect(dialog.getByText(/^This copies 21 files to/)).toBeVisible()
  await shot(page, 'files-share-intake')
  await dialog.getByRole('switch', { name: /Include the intake record/ }).uncheck()
  await expect(dialog.getByText(/^This copies 20 files to/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Copy to shared folder' }).click()
  await expect(page.getByText(/^Copied to shared folder: 20 files to /)).toBeVisible()
  await expect(page.getByText(/Left out: the intake record \(it quotes the requester\), /)).toBeVisible()
  await shot(page, 'files-shared')
})

test('viewer: ink and pencil, Details off and on', async ({ page }) => {
  await open(page, 'files&working')
  await unfold(page)
  await page.getByRole('button', { name: 'Open PRD hub (H0–H14)' }).click()
  await expect(page.getByRole('heading', { name: 'Where each line came from' })).toBeVisible()
  // views.py's notice opens every document (C11).
  await expect(page.getByLabel('AI notice')).toContainText('You are reading material assembled by an AI system (the Assembler).')
  await expect(page.locator('[data-prov]').first()).toBeVisible()
  await expect(page.locator('[data-prov-note]')).toHaveCount(0)
  await expect(page.getByText('For the technical team. An example file from a practice run: it describes another agent, the Registrar, not Project Meridian.')).toBeVisible()
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'viewer')

  // A tag that is the value shows its word inline, in every mode, and [open] has its own mark (C2).
  await expect(page.locator('[data-prov="open"]').filter({ hasText: '[open]' }).first()).toBeVisible()
  await expect(page.locator('[data-prov="draft"]').filter({ hasText: '[draft]' }).first()).toBeVisible()
  await page.locator('[data-prov="src"]').filter({ hasText: 'Assemble the weekly lease-status evidence pack' }).focus()
  await expect(page.getByRole('tooltip', { name: /From the intake record, section W0-1/ })).toBeVisible()
  await shot(page, 'viewer-tooltip')

  await page.getByRole('switch', { name: 'Details' }).check()
  await expect(page.locator('[data-prov-note]').first()).toBeVisible()
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'viewer-details')
})

test('viewer: the hub’s opening and its tables, as in David’s first live test (D57)', async ({ page }) => {
  // The mock's hub has the real hub's shape (src/bridge/fixtures/hub_excerpt.md), with neutral content.
  const phone = test.info().project.name === 'phone'
  const wide = ['desktop', 'projector'].includes(test.info().project.name)
  await open(page, 'files&working')
  await unfold(page)
  await page.getByRole('button', { name: 'Open PRD hub (H0–H14)' }).click()
  await expect(page.getByRole('heading', { name: 'Where each line came from' })).toBeVisible()
  const doc = page.locator('article')
  // The opening's field lines stay lines; the Provenance line's examples stay as written.
  for (const label of ['Version:', 'Set index:', 'Provenance:']) await expect(doc.locator('p').filter({ hasText: new RegExp('^' + label) })).toHaveCount(1)
  await expect(doc.getByText(/\[SRC §x\] = grounded in the source at that section · \[draft\] = written to satisfy the standard/)).toBeVisible()

  /** No tag on top of another, none past the window, nothing in the document that scrolls but a phone's table, sideways. */
  async function laidOut(step: string) {
    const r = await page.evaluate(() => {
      const art = document.querySelector('article')!
      const notes = [...art.querySelectorAll('[data-prov-note]')].map((n) => n.getBoundingClientRect()).filter((b) => b.width > 0)
      // Past the window only inside a table a phone scrolls sideways.
      const outside = [...art.querySelectorAll('[data-prov-note]')].filter((n) => !n.closest('[role="region"][data-table-scroll]')).map((n) => n.getBoundingClientRect()).filter((b) => b.width > 0)
      let overlaps = 0
      for (let i = 0; i < notes.length; i++) for (let j = i + 1; j < notes.length; j++) {
        const a = notes[i]!, b = notes[j]!
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlaps++
      }
      const scrollers = [...art.querySelectorAll<HTMLElement>('*')].filter((el) => {
        const s = getComputedStyle(el)
        return (['auto', 'scroll'].includes(s.overflowX) && el.scrollWidth > el.clientWidth + 1) || (['auto', 'scroll'].includes(s.overflowY) && el.scrollHeight > el.clientHeight + 1)
      }).map((el) => ({ table: el.hasAttribute('data-table-scroll'), x: el.scrollWidth > el.clientWidth + 1, y: el.scrollHeight > el.clientHeight + 1 }))
      return { overlaps, past: outside.filter((b) => b.right > window.innerWidth + 1).length, scrollers,
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth }
    })
    expect(r.overlaps, `${step}: no tag on top of another`).toBe(0)
    expect(r.past, `${step}: no tag past the window`).toBe(0)
    expect(r.page, `${step}: no horizontal page scroll`).toBeLessThanOrEqual(0)
    // Only a table that cannot fit scrolls, and only sideways; on a desktop or a projector none of these needs to.
    expect(r.scrollers.every((s) => s.table && s.x && !s.y), `${step}: only tables scroll, and only sideways`).toBe(true)
    if (wide) expect(r.scrollers, `${step}: nothing in the document scrolls`).toEqual([])
  }

  const opening = async (name: string) => {
    await page.evaluate(() => window.scrollTo(0, (document.querySelector('article h1:not(#viewer-title)') as HTMLElement).getBoundingClientRect().top + window.scrollY - 16))
    await page.screenshot({ path: `test-results/screens/${test.info().project.name}/results-${name}.png` })
  }
  const roleImpact = doc.locator('table').filter({ hasText: 'Reviewer capacity' })
  const h5 = async (name: string) => {
    await page.evaluate(() => window.scrollTo(0, [...document.querySelectorAll('article h2')].find((h) => /^H5/.test(h.textContent ?? ''))!.getBoundingClientRect().top + window.scrollY - 16))
    await page.screenshot({ path: `test-results/screens/${test.info().project.name}/results-${name}.png` })
  }
  await laidOut('details off')
  await opening('viewer-hub-opening')
  await h5('viewer-hub-h5')

  await page.getByRole('switch', { name: 'Details' }).check()
  await expect(doc.locator('[data-prov-note]').first()).toBeVisible()
  // The opening line's three tags stack, in order, in one column beside it (under it on a phone).
  const version = doc.locator('p').filter({ hasText: /^Version:/ })
  await expect(version.locator('[data-prov-notes] [data-prov-note]')).toHaveText(['[open — AI Risk Officer decides]', '[open — AI Risk Officer decides]', '[draft]'])
  await laidOut('details on')
  // A tooltip in a table's last row grows no scroll bar.
  await roleImpact.locator('tbody tr').last().locator('[data-prov]').first().hover()
  await laidOut('details on, a tooltip open')
  if (phone) {
    // Sideways only where it can't be helped: said above the table, a region reachable with Tab.
    await expect(page.getByText('Scroll sideways to see the whole table.').first()).toBeVisible()
    await expect(page.getByRole('region', { name: 'Table, scrolls sideways' }).first()).toBeVisible()
  } else if (wide) await expect(page.getByText('Scroll sideways to see the whole table.')).toHaveCount(0)
  await opening('viewer-hub-opening-details')
  await h5('viewer-hub-h5-details')
  await screenChecks(page, { rehearsal: true })
})

/** B70: deleting is for the owner only. From a session record with no passphrase yet: set one in Set up (which unlocks
 *  deleting), then come back to the record. */
async function unlockAsOwner(page: Page) {
  await page.getByRole('button', { name: 'Go to Set up' }).click()
  await page.getByLabel('Passphrase', { exact: true }).fill('owner e2e passphrase')
  await page.getByRole('button', { name: 'Set passphrase' }).click()
  await expect(page.getByText(/^Passphrase set\./)).toBeVisible()
  if (test.info().project.name === 'phone') await page.getByRole('button', { name: 'Route' }).click()  // the phone's route is one button that opens a sheet of steps
  await page.getByRole('navigation', { name: 'Route' }).getByRole('button', { name: 'Files' }).first().click()
  await page.getByRole('button', { name: 'Session record' }).click()
  await expect(page.getByRole('button', { name: 'Lock' })).toBeVisible()
}

test('session record, and delete with the working name', async ({ page }) => {
  await open(page, 'files')
  await page.getByRole('button', { name: 'Session record' }).click()
  await expect(page.getByRole('heading', { name: 'Session record', level: 1 })).toBeVisible()
  await expect(page.getByText('Tamper check: every event intact, in order.')).toBeVisible()
  await expect(page.getByText(/their personal data/)).toBeVisible()
  await expect(page.getByLabel('Receipt').getByText('Names recorded as typed, not verified.')).toBeVisible()  // B78
  await screenChecks(page)
  await shot(page, 'record')

  await expect(page.getByRole('button', { name: 'Delete this session' })).toHaveCount(0)  // locked: no passphrase yet
  await unlockAsOwner(page)
  await page.getByRole('button', { name: 'Delete this session' }).click()
  const dialog = page.locator('dialog[open]')
  await expect(dialog.getByText(/keeps a tombstone/)).toBeVisible()
  await expect(dialog.getByText(/It keeps the approver’s and the instructing Board member’s names, and the conditions\./)).toBeVisible()
  await expect(dialog.getByText(/Any copy already in the shared folder stays there\./)).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Delete this session' })).toBeDisabled()
  await dialog.getByLabel('Type the idea’s working name to confirm').fill('  Project Meridian ')
  await screenChecks(page)
  await shot(page, 'record-delete')
  await dialog.getByRole('button', { name: 'Delete this session' }).click()
  await expect(page.getByText(/No sessions yet/)).toBeVisible()
})

test('session record: a run’s end has the Draft stop’s mark, Stopped or Failed (D46)', async ({ page }) => {
  await open(page, 'draft&stopped')
  await page.getByRole('button', { name: 'Session record' }).click()
  const stopped = page.getByRole('listitem').filter({ hasText: 'Full draft stopped by PRD Builder: nothing new happened for too long' })
  await expect(stopped).toBeVisible()
  await expect(stopped).toContainText('Ran for under a minute, no charge.')  // the run's own time and cost, under its end
  await expect(stopped.locator('svg.lucide-circle-stop.text-ink')).toHaveCount(1)  // neutral, in ink (D46)
  await expect(stopped.locator('.text-alert')).toHaveCount(0)
  await screenChecks(page)
  await shot(page, 'record-stopped')
  await open(page, 'draft&fail&stopped')
  await page.getByRole('button', { name: 'Session record' }).click()
  const failed = page.getByRole('listitem').filter({ hasText: 'Full draft failed: the Assembler stopped it before it finished' })
  await expect(failed).toBeVisible()
  await expect(failed.locator('svg.lucide-circle-x.text-alert')).toHaveCount(1)
  await expect(page.getByText(/stopped by|by checks/)).toHaveCount(0)
})

test('a bubble inside the copy dialog: Escape closes the bubble only, then the dialog (review Y-07)', async ({ page }) => {
  await open(page, 'files&live&folder')
  await page.getByRole('button', { name: 'Copy to shared folder' }).click()
  const dialog = page.getByRole('dialog', { name: 'Copy to the shared folder' })
  await dialog.getByRole('heading', { name: 'Included' }).waitFor()
  const more = dialog.locator('[data-info-bubble="files.cancel"] > button')
  await more.click()
  await expect(more).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await expect(more).toBeFocused()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('the delete question opens on the working name, not on a bubble (review Z-01)', async ({ page }) => {
  await open(page, 'files')
  await page.getByRole('button', { name: 'Session record' }).click()
  await unlockAsOwner(page)
  await page.getByRole('button', { name: 'Delete this session' }).click()
  const dialog = page.getByRole('dialog', { name: 'Delete this session?' })
  await expect(dialog.getByRole('textbox', { name: 'Type the idea’s working name to confirm' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

test('settings', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Change Set up' }).click()
  await expect(page.getByRole('heading', { name: 'Set up', level: 1 })).toBeVisible()
  await expect(page.getByText('The app’s own store, on this computer.')).toBeVisible()
  await expect(page.getByText(/^Python 3\.9\.6/)).toBeVisible()
  await expect(page.getByText(/^10 questions, 9 quality checks/)).toBeVisible()  // the counts have loaded before the picture
  await expect(page.getByText(/^A live draft can’t run on this computer yet\. The claude command was not found on this Mac, so a live draft cannot start\./)).toBeVisible()
  // No models file chosen: PRD Builder's own (D37); a file chosen replaces it.
  await expect(page.getByText('PRD Builder’s own: every stage pinned to claude-opus-5-5; the check for missing information to claude-sonnet-5-5.')).toBeVisible()
  // B78: the file pins high; nothing is measured at it, the documents run is quoted beside it.
  await expect(page.getByText('Effort: high, pinned in the models file. The time and cost at high effort are not yet measured; expect more than at medium effort. '
    + 'With documents it can take about twice as long and cost $20 or more at list price (one measured run: 45.5 minutes and $17.31 at medium effort, which stopped before it finished; not measured at high effort). The check for missing information’s time and cost are not measured yet at this effort.')).toBeVisible()
  // Nothing to go back to while PRD Builder's own is in use.
  await expect(page.getByRole('button', { name: 'Use PRD Builder’s own' })).toHaveCount(0)
  // D59: which PRD Builder this is: package.json's version and the build's date; the commit only under Details.
  await expect(page.getByText(new RegExp(`^PRD Builder ${VERSION_RX}, built \\d{1,2} [A-Z][a-z]+ \\d{4}$`))).toBeVisible()
  await expect(page.getByText(/^Built from commit/)).toHaveCount(0)
  // B78: Role's hint sits on its label's line, so the Name and Role boxes start at the same height wherever they are side by side.
  const [nameBox, roleBox] = [await page.getByLabel('Name', { exact: true }).boundingBox(), await page.getByLabel('Role', { exact: true }).boundingBox()]
  if (test.info().project.name !== 'phone') expect(Math.abs(nameBox!.y - roleBox!.y)).toBeLessThan(1)
  await screenChecks(page)
  await shot(page, 'settings')
  await page.getByRole('button', { name: 'Choose a file' }).click()
  await expect(page.getByText('Models file chosen and saved.')).toBeVisible()
  await expect(page.getByText('~/PRD Builder/models.pinned.yaml')).toBeVisible()
  await expect(page.getByText(/^PRD Builder’s own: every stage pinned to claude-opus-5-5/)).toHaveCount(0)
  // A file that sets no effort: Claude Code's own setting is named, with what it takes (D41).
  await expect(page.getByText('Effort: xhigh — not pinned; this computer’s Claude Code setting. To pin it, choose a models file with an effort line in Set up → Models file. It takes about 70 minutes and costs about $19 at list price, estimated from one run on the interview door, 1 October.')).toBeVisible()
  await screenChecks(page)
  await shot(page, 'settings-chosen-models')
  // D44: a way back to PRD Builder's own file, which says what happened.
  await page.getByRole('button', { name: 'Use PRD Builder’s own' }).click()
  await expect(page.getByText('Using PRD Builder’s own models file.')).toBeVisible()
  await expect(page.getByText('PRD Builder’s own: every stage pinned to claude-opus-5-5; the check for missing information to claude-sonnet-5-5.')).toBeVisible()
  await expect(page.getByText('~/PRD Builder/models.pinned.yaml')).toHaveCount(0)
  await expect(page.getByText(/^Effort: high, pinned in the models file\./)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Use PRD Builder’s own' })).toHaveCount(0)
  await shot(page, 'settings-own-models-again')
  await page.goto('/?liveready')
  await page.getByRole('button', { name: 'Change Set up' }).click()
  await expect(page.getByText(/^A live draft can run on this computer\./)).toBeVisible()
  // One density (B3): the spending cap is always there, with no Sharing / Working choice to make first.
  await expect(page.getByRole('radio', { name: /Working/ })).toHaveCount(0)
  await expect(page.getByLabel('US dollars')).toBeVisible()
  // The cap field says its bounds before an error does (B71).
  await expect(page.getByLabel('US dollars')).toHaveAccessibleDescription('More than 0, up to 25. The cap starts at 10.')
  await page.getByRole('button', { name: 'Choose a folder' }).click()
  await expect(page.getByText('Shared folder chosen and saved.')).toBeVisible()
  await page.getByRole('button', { name: 'Save settings' }).click()
  await expect(page.getByText('Settings saved.')).toBeVisible()
  await screenChecks(page)
  await shot(page, 'settings-saved')
  // Details shows the commit this copy was built from (D59), on every screen (B3).
  await page.getByRole('switch', { name: 'Details' }).check()
  await expect(page.getByText(/^Built from commit [0-9a-f]{7,40}\.$/)).toBeVisible()
  await screenChecks(page)
  await shot(page, 'settings-details')
})

// B81 (David Reed, 2026-11-17): the approver list in Set up. Each change saves at once; the Decision uses it.
test('settings: the approver list is added to, changed and taken from, and each change is saved at once', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Change Set up' }).click()
  const row = page.locator('section[data-bubble="setup.approvers"]')
  await expect(row.getByRole('heading', { name: 'Approvers' })).toBeVisible()
  await expect(row.getByText('No one is listed yet.')).toBeVisible()
  await row.getByRole('button', { name: 'Add approver' }).click()
  await expect(row.getByText('Type the approver’s name.')).toBeVisible()
  await shot(page, 'settings-approvers-errors')
  await row.getByLabel('Approver’s name').fill('Priya Nair')
  await row.getByLabel('Approver’s role').fill('Business Owner')
  await row.getByLabel('Board identifier').fill('aigb-dreed')
  await row.getByRole('button', { name: 'Add approver' }).click()
  await expect(row.getByText('Added Priya Nair.')).toBeVisible()
  await row.getByLabel('Approver’s name').fill('Jordan Ellis')
  await row.getByLabel('Approver’s role').fill('AI Risk Officer')
  await row.getByLabel('Board identifier').fill('aigb-mchen')
  await row.getByRole('button', { name: 'Add approver' }).click()
  await expect(row.getByText('Added Jordan Ellis.')).toBeVisible()
  await expect(row.getByRole('listitem')).toHaveCount(2)
  await expect(row.getByRole('listitem').first()).toContainText('Board identifier aigb-dreed. Set up on ')
  await screenChecks(page)
  await shot(page, 'settings-approvers')
  await row.getByRole('button', { name: 'Edit Jordan Ellis' }).click()
  await expect(row.getByLabel('Approver’s role')).toHaveValue('AI Risk Officer')
  await row.getByLabel('Approver’s role').fill('Chief Risk Officer')
  await shot(page, 'settings-approvers-editing')
  await row.getByRole('button', { name: 'Save changes' }).click()
  await expect(row.getByText('Saved the changes to Jordan Ellis.')).toBeVisible()
  await expect(row.getByRole('listitem').nth(1)).toContainText('Jordan Ellis, Chief Risk Officer')
  // Saved at once: Set up asks the helper again when it is opened, so leaving it and coming back finds them there.
  await page.getByRole('button', { name: 'Back to sessions' }).click()
  await page.getByRole('button', { name: 'Change Set up' }).click()
  await expect(page.locator('section[data-bubble="setup.approvers"]').getByRole('listitem')).toHaveCount(2)
  await page.locator('section[data-bubble="setup.approvers"]').getByRole('button', { name: 'Remove Jordan Ellis' }).click()
  await expect(page.getByText('Removed Jordan Ellis.')).toBeVisible()
  await expect(page.locator('section[data-bubble="setup.approvers"]').getByRole('listitem')).toHaveCount(1)
})

test('decision: with no approver list, one calm line points to Set up and nothing is marked', async ({ page }) => {
  await open(page, 'decision')
  await expect(page.getByText(/^No approvers are listed in Set up yet\./)).toBeVisible()
  await expect(page.getByLabel('Not on the approved list')).toHaveCount(0)
  await expect(page.getByLabel('Names not checked')).toBeVisible()
  await screenChecks(page)
  await shot(page, 'decision-no-list')
  await page.getByRole('button', { name: 'Go to Set up' }).click()
  await expect(page.getByRole('heading', { name: 'Approvers' })).toBeVisible()
})

test('decision: a decider on the approver list is said to be, and still not verified; choosing fills the three together', async ({ page }) => {
  await open(page, 'decision&approvers')
  await expect(page.getByText(/^On the approved list, set up on \d/)).toBeVisible()
  await expect(page.getByLabel('Not on the approved list')).toHaveCount(0)
  await expect(page.getByLabel('Names not checked')).toBeVisible()
  await screenChecks(page)
  await shot(page, 'decision-listed')
  await page.getByRole('button', { name: 'Change who decided' }).click()
  const pick = page.getByLabel('Choose from the approved list')
  await pick.selectOption({ label: 'Jordan Ellis, AI Risk Officer (aigb-mchen)' })
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Jordan Ellis')
  await expect(page.getByLabel('Role', { exact: true })).toHaveValue('AI Risk Officer')
  await expect(page.getByLabel('On the instruction of')).toHaveValue('aigb-mchen')
  await shot(page, 'decision-listed-choosing')
  await pick.selectOption({ label: 'Priya Nair, Business Owner (aigb-dreed)' })
  await page.getByRole('radio', { name: /^Approved(?! with)/ }).check()
  await page.getByRole('button', { name: 'Preview the record' }).click()
  await expect(page.getByText(/^On the approved list, set up on \d/)).toBeVisible()
  await page.getByRole('button', { name: 'Record decision' }).click()
  await expect(page.getByText('Decision recorded by the Registrar')).toBeVisible()
  const receipt = page.getByLabel('Receipt')
  await expect(receipt).toContainText(/On the approved list as set up on \d/)
  await expect(receipt.getByText('Names recorded as typed, not verified.')).toBeVisible()
  await expect(receipt.getByLabel('Not on the approved list')).toHaveCount(0)
  await screenChecks(page)
  await shot(page, 'decision-listed-receipt')
})

test('decision: a decider not on the approver list is marked loudly on the form, the preview, the receipt and the Session record, and can still be recorded', async ({ page }) => {
  await open(page, 'decision&approvers=other')
  const loud = page.getByLabel('Not on the approved list')
  await expect(loud).toContainText('Not on the approved list.')
  await expect(page.getByLabel('Names not checked')).toBeVisible()
  await screenChecks(page)
  await shot(page, 'decision-unlisted')
  await page.getByRole('button', { name: 'Change who decided' }).click()
  await expect(loud).toBeVisible()
  await shot(page, 'decision-unlisted-editing')
  await page.getByRole('radio', { name: /^Approved(?! with)/ }).check()
  await page.getByRole('button', { name: 'Preview the record' }).click()
  await expect(loud).toBeVisible()
  await shot(page, 'decision-unlisted-preview')
  await page.getByRole('button', { name: 'Record decision' }).click()
  await expect(page.getByText('Decision recorded by the Registrar')).toBeVisible()
  const receipt = page.getByLabel('Receipt')
  await expect(receipt.getByLabel('Not on the approved list')).toContainText('Not on the approved list.')
  await expect(receipt.getByText('Names recorded as typed, not verified.')).toBeVisible()
  await screenChecks(page)
  await shot(page, 'decision-unlisted-receipt')
  await page.getByRole('button', { name: 'Session record' }).click()
  await expect(page.getByRole('heading', { name: 'Session record', level: 1 })).toBeVisible()
  await expect(page.getByLabel('Receipt').getByLabel('Not on the approved list')).toBeVisible()
  await shot(page, 'session-record-unlisted')
})

test('set up, the first time: PRD Builder opens on it, a name is needed, then on to Sessions (B7)', async ({ page }) => {
  await page.goto('/?newuser')
  await expect(page.getByRole('heading', { name: 'Set up', level: 1 })).toBeVisible()
  await expect(page.getByText(/^Welcome to PRD Builder\./)).toBeVisible()
  // One density (B3): 16px text, though the mock stores Sharing, PRD Studio's 18px.
  expect(await page.evaluate(() => getComputedStyle(document.body).fontSize)).toBe('16px')
  await screenChecks(page)
  await shot(page, 'set-up-first-run')
  await page.getByRole('button', { name: 'Save and continue' }).click()
  await expect(page.getByText('Type your name. Each session records who typed it in.')).toBeVisible()
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused()
  await page.getByLabel('Name', { exact: true }).fill('Dana Whitfield')
  await page.getByRole('button', { name: 'Save and continue' }).click()
  await expect(page.getByRole('heading', { name: 'Start a PRD', level: 1 })).toBeVisible()
})

test('the helper stops: a Dark Red band on every screen says how to recover', async ({ page }) => {
  await page.goto('/?seed=files&down')
  await page.getByRole('button', { name: 'Project Meridian' }).click()
  const band = page.getByRole('alert').filter({ hasText: 'helper stopped' })
  await expect(band).toHaveText('PRD Builder’s helper stopped. Quit PRD Builder and open it again; your sessions are kept.')
  const look = await band.evaluate((el) => ({ bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color }))
  expect(look).toEqual({ bg: 'rgb(241, 226, 224)', color: 'rgb(142, 16, 0)' })
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'helper-stopped')
  await page.getByRole('button', { name: 'Session record' }).click()
  await expect(band).toBeVisible()
})

/** The reader test's results and the gate report, opened from Files: what a business person sees of the JSON files. */
test('viewer: the reader test results and the gate report, as a person reads them', async ({ page }) => {
  await open(page, 'files&working')
  await unfold(page)
  await page.getByRole('button', { name: 'Open Reader test results' }).click()
  await expect(page.getByRole('heading', { name: 'Reader test results', level: 1 })).toBeVisible()
  await expect(page.locator('[aria-busy]')).toHaveCount(0)
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'viewer-reader')
  await page.getByRole('button', { name: 'Back to your files' }).click()
  await unfold(page)
  await page.getByRole('button', { name: 'Open Gate report (every check in full)' }).click()
  await expect(page.getByRole('heading', { name: 'Gate report (every check in full)', level: 1 })).toBeVisible()
  await expect(page.locator('[aria-busy]')).toHaveCount(0)
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'viewer-gates')
  // The reader's answers carry no tags, so the legend of underlines, which would explain nothing there, is left out.
  await page.getByRole('button', { name: 'Back to your files' }).click()
  await unfold(page)
  await page.getByRole('button', { name: 'Open Reader’s answers' }).click()
  await expect(page.getByRole('heading', { name: 'Reader’s answers', level: 1 })).toBeVisible()
  await expect(page.locator('[aria-busy]')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Where each line came from' })).toHaveCount(0)
  await screenChecks(page, { rehearsal: true })
  await shot(page, 'viewer-answers')
})
