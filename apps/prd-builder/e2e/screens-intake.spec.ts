import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// The intake screens walked end to end on the mock, as a user sees them (D26), at
// phone, tablet, desktop and projector widths. Every screen: no horizontal page
// scroll, exactly one primary (Red) action, and a full-page screenshot saved to
// test-results/screens/<width>/intake-<step>.png for review.
const script = JSON.parse(readFileSync(join(__dirname, '..', 'src', 'bridge', 'fixtures', 'script.json'), 'utf8')) as { notice: string; refusal: string }

const shot = (page: Page, step: string, fullPage = true) =>
  page.screenshot({ path: `test-results/screens/${test.info().project.name}/intake-${step}.png`, fullPage })

async function screen(page: Page, step: string, fullPage = true) {
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(scroll, `${step}: no horizontal page scroll`).toBeLessThanOrEqual(0)
  await expect(page.locator('button.bg-action:visible'), `${step}: one primary action`).toHaveCount(1)
  await shot(page, step, fullPage)
}

/** From the top of the page, Tab reaches the primary action, and its focus ring shows. */
async function tabToPrimary(page: Page, step: string) {
  await page.evaluate(() => {
    const h = document.querySelector('header') as HTMLElement
    h.tabIndex = -1
    h.focus()
    h.removeAttribute('tabindex')
  })
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab')
    if (await page.evaluate(() => document.activeElement?.classList.contains('bg-action'))) break
  }
  const ring = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement
    const s = getComputedStyle(el)
    return { primary: el.classList.contains('bg-action'), style: s.outlineStyle, width: parseFloat(s.outlineWidth) }
  })
  expect(ring.primary, `${step}: Tab reaches the primary action`).toBe(true)
  expect(ring.style, `${step}: focus is visible`).not.toBe('none')
  expect(ring.width, `${step}: focus ring is 2px`).toBeGreaterThanOrEqual(2)
}

/** The AI notice is the first thing in the page's main content, word for word. */
async function noticeFirst(page: Page) {
  const text = (await page.locator('main').innerText()).trimStart()
  expect(text.startsWith(script.notice), 'the AI notice comes first, exactly').toBe(true)
}

async function startSession(page: Page, way: 'interview' | 'form' | 'document') {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start a session' }).click()
  await page.getByLabel('The person with the idea').fill('Dana Whitfield')
  await page.getByLabel('Their business line').fill('Occupier Services')
  await page.getByLabel('A working name for the idea').fill('Project Meridian')
  if (way === 'document') {
    // On Yes, Add a document is the way forward (Start the session is not shown): it makes the session and opens the picker.
    await page.getByLabel('Yes, a document').check()
    await page.getByRole('button', { name: 'Add a document' }).click()
    return
  } else {
    await page.getByLabel('No, nothing yet').check()
    await page.getByLabel(way === 'interview' ? 'One at a time' : 'All on one page', { exact: true }).check()
  }
  await page.getByRole('button', { name: 'Start the session' }).click()
}

/** Wait for the question to be on screen, then answer it. */
async function answer(page: Page, question: string, text: string, button = 'Next question') {
  await expect(page.getByText(question, { exact: true })).toBeVisible()
  await page.locator('#answer').fill(text)
  await page.getByRole('button', { name: button }).click()
}

test('start: Back to sessions leaves without starting one, and Start inside a session shows its record (D47)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Start a session' }).click()
  await expect(page.getByRole('heading', { name: 'Start a PRD', level: 1 })).toBeVisible()
  const back = page.getByRole('button', { name: 'Back to sessions' })
  await expect(back).toHaveCount(1)
  await expect(back).toBeInViewport()  // at the top, where Settings has it
  await screen(page, 'start-back', false)
  await back.click()
  await expect(page.getByText(/^No sessions yet\./)).toBeVisible()
  // Focus lands on the new screen's heading, and the window's title names it (review of D47).
  await expect(page.locator('main h1')).toBeFocused()
  await expect(page).toHaveTitle('Sessions — PRD Builder')

  await startSession(page, 'interview')
  await expect(page.getByRole('button', { name: 'Start the questions' })).toBeVisible()
  const route = page.getByRole('navigation', { name: 'Route' })
  if (test.info().project.name === 'phone') {
    await route.getByRole('button', { name: 'Route' }).click()
    await route.getByRole('listitem').getByRole('button', { name: 'Start' }).click()
  } else await route.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByRole('heading', { name: 'Start a PRD', level: 1 })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start the session' })).toHaveCount(0)
  await expect(page.getByText('Dana Whitfield', { exact: true })).toBeVisible()
  await screen(page, 'start-recorded')
  await page.getByRole('button', { name: 'Return to Tell us' }).click()
  await expect(page.getByRole('button', { name: 'Start the questions' })).toBeVisible()
  await expect(page.locator('main h1')).toBeFocused()
  await expect(page).toHaveTitle('Tell us about the idea — PRD Builder')
})

test('start: who is here, the recording notice, and the way in', async ({ page }) => {
  // Chromium's full-page capture repaints the route's one-time draw from its first
  // frame, so the stops vanish from the picture though the user sees them. With
  // reduced motion the route is drawn already, which is what the user sees after 0.9s.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Start a session' }).click()
  await expect(page.getByRole('heading', { name: 'Start a PRD', level: 1 })).toBeVisible()
  await page.waitForTimeout(1200)
  await expect(page.getByLabel('Operator')).toHaveValue('David Reed')
  await expect(page.getByText('This session is recorded on this computer.')).toBeVisible()
  // The recording notice stands out from white (D57): Grey 25% with a 4px Grey 75% rail.
  const notice = page.getByLabel('Recording notice')
  await expect(notice).toHaveCSS('background-color', 'rgb(212, 213, 214)')
  await expect(notice).toHaveCSS('border-left-width', '4px')
  await expect(notice).toHaveCSS('border-left-color', 'rgb(127, 130, 131)')
  await expect(page.getByText(/This is a practice run:/)).toBeVisible()
  await notice.scrollIntoViewIfNeeded()
  await notice.screenshot({ path: `test-results/screens/${test.info().project.name}/intake-start-recording-notice.png` })
  await screen(page, 'start')
  await page.getByRole('button', { name: 'Start the session' }).click()
  await expect(page.getByRole('alert')).toContainText('Add the requester’s name, their business line and a working name for the idea to start the session.')
  await expect(page.getByLabel('The person with the idea')).toBeFocused()
  await screen(page, 'start-error')
  await page.getByLabel('The person with the idea').fill('Dana Whitfield')
  await page.getByLabel('Their business line').fill('Occupier Services')
  await page.getByLabel('A working name for the idea').fill('Project Meridian')
  await page.getByLabel('No, nothing yet').check()
  // B7: the question names its group, and its words are on screen. Exact, because the bubble's description repeats them
  // after "About" (review T-09).
  await expect(page.getByRole('group', { name: 'One at a time, or all on one page?', exact: true })).toBeVisible()
  await expect(page.getByText('One at a time, or all on one page?', { exact: true })).toBeVisible()
  await page.getByLabel('One at a time', { exact: true }).check()
  await expect(page.getByText('What Dana Whitfield says is kept word for word', { exact: false })).toBeVisible()
  await screen(page, 'start-chosen')
  await tabToPrimary(page, 'start-chosen')
})

test('start: Yes, a document adds it on Start itself, then only the missing questions are asked (B78)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Start a session' }).click()
  await page.getByLabel('The person with the idea').fill('Dana Whitfield')
  await page.getByLabel('Their business line').fill('Occupier Services')
  await page.getByLabel('A working name for the idea').fill('Project Meridian')
  await page.getByLabel('No, nothing yet').check()
  await expect(page.getByRole('button', { name: 'Add a document' })).toHaveCount(0)
  await expect(page.getByRole('rowheader', { name: /From a document/ })).toHaveCount(0)
  await screen(page, 'start-no')
  await page.getByLabel('Yes, a document').check()
  await expect(page.getByRole('rowheader', { name: /One question at a time/ })).toHaveCount(0)
  await expect(page.getByRole('rowheader', { name: /From a document/ })).toBeVisible()
  await page.getByRole('button', { name: 'Add a document' }).scrollIntoViewIfNeeded()
  await screen(page, 'start-yes')
  await page.getByRole('button', { name: 'Add a document' }).click()
  await expect(page.getByRole('button', { name: 'Read document' })).toBeVisible()
  await expect(page.getByText('Lease_Abstraction_Spec.docx')).toBeVisible()
  await page.getByRole('button', { name: 'Read document' }).click()
  await expect(page.getByRole('heading', { name: 'What your document covers' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Answer the missing questions' })).toBeVisible()
  await screen(page, 'start-document-read')
})

test('start: Live alongside Rehearsal wherever a live draft can run, whatever density is stored (B3); otherwise what it needs', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  // B3: one density, so Sharing stored does not hide Live where a live draft can run.
  await page.goto('/?liveready')
  await page.getByRole('button', { name: 'Start a session' }).click()
  await expect(page.getByRole('radio', { name: /^Live/ })).toHaveCount(1)

  await page.goto('/?working')
  await page.getByRole('button', { name: 'Start a session' }).click()
  await expect(page.getByText(/This is a practice run:/)).toBeVisible()
  await expect(page.getByText('A live draft can’t run on this computer yet. The claude command was not found on this Mac, so a live draft cannot start. Install Claude Code and sign in, then open PRD Builder again.')).toBeVisible()
  await expect(page.getByRole('radio', { name: /^Live/ })).toHaveCount(0)

  await page.goto('/?working&liveready')
  await page.getByRole('button', { name: 'Start a session' }).click()
  await page.waitForTimeout(300)
  await expect(page.getByRole('radio', { name: /^Practice run/ })).toBeChecked()
  await expect(page.getByRole('radio', { name: /^Live/ })).not.toBeChecked()
  // D44: with Rehearsal chosen, the route's Draft time is a rehearsal's, and the line under the button says Rehearsal.
  await expect(await draftOnRoute(page)).toContainText('Under a minute')
  await expect(page.locator('#start-mode')).toHaveText('Practice run: the full draft is a replay, so nothing is charged, and it takes under a minute.')
  await screen(page, 'start-rehearsal-chosen')
  await page.getByRole('radio', { name: /^Live/ }).check()
  await expect(page.getByText(/You confirm the time and cost before it starts\./)).toBeVisible()
  // B78: PRD Builder's own file pins high, at which nothing is measured, so Start says that and not a figure.
  await expect(await draftOnRoute(page)).toContainText('Not measured yet')
  await expect(page.locator('#start-mode')).toHaveText('Live: the time and cost at high effort are not yet measured; expect more than at medium effort. '
    + 'Before the decision, an AI model also checks for missing information; its time and cost are not measured yet.')
  // One bold statement, all of it (D57): no part of it set apart.
  await expect(page.locator('#start-mode')).toHaveCSS('font-weight', '700')
  await expect(page.locator('#start-mode b, #start-mode strong')).toHaveCount(0)
  await screen(page, 'start-live')
})

/** The Draft stop on the route: the wide timetable, or on a phone the route sheet, opened. */
async function draftOnRoute(page: Page) {
  const route = page.getByRole('navigation', { name: 'Route' })
  if (test.info().project.name === 'phone' && (await route.getByRole('button', { name: 'Route' }).getAttribute('aria-expanded')) !== 'true')
    await route.getByRole('button', { name: 'Route' }).click()
  return route.getByRole('listitem').filter({ hasText: /^\d?Draft/ }).filter({ visible: true })
}

test('one question at a time: the notice first, each check shown, then the brief', async ({ page }) => {
  test.setTimeout(90_000)
  await startSession(page, 'interview')
  await expect(page.getByRole('button', { name: 'Start the questions' })).toBeVisible()
  await noticeFirst(page)
  await screen(page, 'notice')
  await tabToPrimary(page, 'notice')
  await page.getByRole('button', { name: 'Start the questions' }).click()

  await expect(page.getByText('Question 1 of 10')).toBeVisible()
  await noticeFirst(page)
  await expect(page.locator('#answer')).toBeFocused()
  // The question is the largest type on the screen.
  const sizes = await page.evaluate(() => ({
    question: parseFloat(getComputedStyle(document.querySelector('label[for="answer"]')!).fontSize),
    largest: Math.max(...[...document.querySelectorAll('main h1, main h2, main p, main button')].filter((e) => (e as HTMLElement).offsetParent).map((e) => parseFloat(getComputedStyle(e).fontSize)))
  }))
  expect(sizes.question).toBeGreaterThanOrEqual(sizes.largest)
  const wide = (test.info().project.use.viewport?.width ?? 0) >= 1080
  if (wide) await expect(page.getByRole('heading', { name: 'Answers so far' })).toBeVisible()
  else await expect(page.getByText('Answers so far (0 of 10)')).toBeVisible()
  await screen(page, 'q1')
  await tabToPrimary(page, 'q1')

  // B78 (David, 2026-11-16): "#", "|" and line breaks are kept as typed; nothing warns about them and the answer is saved.
  await page.locator('#answer').fill('Read each new lease and pull out the key dates and rent terms into the lease tracker, the way an analyst does today.\n#1 priority: the key dates | rent terms.')
  await expect(page.getByText(/intake record would read|one line with no/)).toHaveCount(0)
  await screen(page, 'answer-symbols')
  await page.getByRole('button', { name: 'Next question' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByText('Question 2 of 10')).toBeVisible()

  // What is still not saved is an answer over the limit: the answer stays on screen with why.
  await page.locator('#answer').fill('x'.repeat(20_512))
  await page.getByRole('button', { name: 'Next question' }).click()
  await expect(page.getByRole('alert')).toContainText('This answer isn’t saved yet. This answer is 20,512 characters')
  await expect(page.getByText('Question 2 of 10')).toBeVisible()
  await screen(page, 'answer-unsaved')

  await answer(page, 'Question 2 of 10', 'The lease administration team in Chicago, for the occupier clients they manage.')
  await answer(page, 'Question 3 of 10', 'Should we build this? It would read the lease PDFs and write to the lease tracker.')
  // The Assembler's fixed words, in the screens' curly quotes (D60).
  await expect(page.getByText(script.refusal.replace(/'/g, '’'))).toBeVisible()
  await expect(page.getByText('The questions continue.')).toBeVisible()
  await screen(page, 'refusal')
  await page.getByRole('button', { name: 'Next question' }).click()

  await answer(page, 'Question 4 of 10', 'It must never override a lease administrator’s approval or send anything to a landlord.')
  await expect(page.getByText('Warning: some of this text reads like an instruction to the AI')).toBeVisible()
  await expect(page.getByText('PRD Builder kept it as written and did not act on it. Please have a person check it before you go on.')).toBeVisible()
  await screen(page, 'instruction')
  await page.getByRole('button', { name: 'Next question' }).click()

  await answer(page, 'Question 5 of 10', 'Occupier clients, and the landlord if a date is wrong.')
  // Question 6 is the regulatory screen: a plain yes or no first, then any detail (the Assembler's rules, version 2).
  await answer(page, 'Question 6 of 10', 'Yes, it could flag tenant screening results for housing applications.')
  await expect(page.getByText(/Legal and the Data Protection Officer review this first/)).toBeVisible()
  await screen(page, 'legal')
  await page.getByRole('button', { name: 'Next question' }).click()

  await expect(page.getByText('Question 7 of 10')).toBeVisible()
  await page.getByRole('button', { name: 'I don’t know' }).click()  // a core question: the threshold will ask for it
  await answer(page, 'Question 8 of 10', 'In the background.')
  await answer(page, 'Question 9 of 10', 'Fewer missed critical dates a quarter later.')
  await expect(page.getByText('Question 10 of 10')).toBeVisible()
  await page.locator('#answer').fill('Yes, the lease abstraction spec.')
  // What adding the document does is said before it is done (D57): it changes how the session starts.
  await expect(page.getByText('Have a document or a diagram that backs up your answers? Add it at any point, so the draft reads it with these answers.')).toBeVisible()
  await expect(page.getByText(/^Adding it changes how this session starts: from the document and your answers together\./)).toBeVisible()
  await screen(page, 'q10-add')
  await page.getByRole('button', { name: 'Add the document' }).click()
  await expect(page.getByText('Added Lease_Abstraction_Spec.docx. This session now starts from the document and your answers together; the brief will show what it covers.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add another document' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove Lease_Abstraction_Spec.docx' })).toBeVisible()
  await screen(page, 'q10')
  await page.getByRole('button', { name: 'Make the brief' }).click()

  // "Add the document" made the session combined: the brief, and what the document covers. The document covers question 7
  // (where it runs), so its "I don't know" does not hold the brief (the threshold below is held to the sidecar's rules).
  await expect(page.getByRole('heading', { name: 'Your brief', level: 1 })).toBeVisible()
  await expect(page.getByText(/Brief made in \d+ seconds?\./)).toBeVisible()
  // D17's line retired (D51): the review runs before the decision now.
  await expect(page.getByText(/The questions are fixed; an AI model checks for missing information before the decision, and the full draft is written at the end\./)).toBeVisible()
  await expect(page.getByText(/the AI model runs only at the full draft/)).toHaveCount(0)
  await expect(page.getByText(/No AI model ran/)).toHaveCount(0)
  await expect(page.getByText(/Read each new lease and pull out the key dates/).first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What your document covers' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What the go-ahead is on' })).toHaveCount(0)  // B51
  await expect(page.getByRole('heading', { name: 'What the full draft will need' })).toBeVisible()
  await expect(page.getByText('Your answer to question 6 mentions words linked to decisions about people, so Legal and the Data Protection Officer review this first.')).toBeVisible()
  await expect(page.getByText('You said “I don’t know” to question 7, so the draft marks it open for a named person to answer.')).toBeVisible()
  await expect(page.getByText('[open]', { exact: true })).toHaveCount(4)
  await expect(page.getByRole('heading', { name: 'Names still needed' })).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Your answers are enough to go on' })).toBeVisible()  // B44
  // Before the decision: check for missing information (a rehearsal's stand-in), the primary action until it has run.
  await expect(page.getByRole('heading', { name: 'Check for missing information', level: 2 })).toBeVisible()
  await expect(page.getByText('In a practice run a stand-in answers the check, so nothing is charged and it takes a second or two.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Record the decision' })).toHaveCount(0)
  await screen(page, 'brief')
  await tabToPrimary(page, 'brief')
  await page.getByRole('button', { name: 'Check for missing information' }).click()
  await expect(page.getByText(/^Checked for missing information in under a second, as a practice run, so nothing was charged\. 2 follow-up questions\.$/)).toBeVisible()
  const list = page.getByRole('list', { name: 'Follow-up questions' })
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Record the decision' })).toBeDisabled()
  await expect(page.getByText(/^The decision opens once this is done\. Follow-up questions F1 and F2 still need the requester’s answer, or your reason for dismissing them\.$/)).toBeVisible()
  await screen(page, 'brief-followups')
  await list.getByRole('listitem').nth(0).getByLabel('The requester’s answer').fill('It writes nothing; it only reads.')
  await list.getByRole('listitem').nth(0).getByRole('button', { name: 'Save the answer' }).click()
  await expect(page.getByText('Answered by the requester:')).toBeVisible()
  await list.getByRole('listitem').nth(1).getByRole('button', { name: 'I don’t know' }).click()
  await expect(page.getByText(/^Answered by the requester:/)).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Record the decision' })).toBeEnabled()
  await page.getByRole('button', { name: 'Record the decision' }).click()
  await expect(page.locator('nav[aria-label="Route"] li[aria-current="step"]').first()).toContainText('Decision')
  await expect(page.getByText('The information is sufficient for a decision.')).toBeVisible()  // B47
})

test('all on one page: ten questions, switching views loses nothing, blanks recorded as “I don’t know”', async ({ page }) => {
  test.setTimeout(60_000)
  await startSession(page, 'form')
  await expect(page.getByRole('heading', { name: 'Tell us about the idea', level: 1 })).toBeVisible()
  await noticeFirst(page)
  await expect(page.locator('main textarea')).toHaveCount(10)
  await page.getByLabel(/Question 1\./).fill('Pull the key dates out of each new lease.')
  await page.getByLabel(/Question 2\./).fill('Lease administrators, for occupier clients.')
  await page.getByLabel(/Question 4\./).fill('Never send anything to a landlord.')
  await page.getByLabel(/Question 5\./).click()
  await screen(page, 'form')
  await tabToPrimary(page, 'form')

  await page.getByRole('button', { name: 'Show one at a time' }).click()
  await expect(page.locator('#answer')).toHaveValue('Pull the key dates out of each new lease.')
  await screen(page, 'form-as-one-at-a-time')
  await page.getByRole('button', { name: 'Show all on one page' }).click()
  await expect(page.getByLabel(/Question 4\./)).toHaveValue('Never send anything to a landlord.')

  await page.getByRole('button', { name: 'Make the brief' }).click()
  // Blanks are "I don't know": allowed for most questions, not for the core questions 6 and 7 (change sufficiency-threshold).
  await expect(page.getByRole('status').filter({ hasText: /^Questions 6 and 7 need answers before drafting starts, so the brief waits; start with question 6\./ })).toBeVisible()
  await screen(page, 'form-threshold-blocked')
  await page.getByRole('button', { name: 'Answer question 6' }).click()
  await expect(page.getByLabel(/Question 6\./)).toBeFocused()
  await page.getByLabel(/Question 6\./).fill('No.')
  await page.getByLabel(/Question 7\./).fill('The UK only; our own lease data.')
  await page.getByRole('button', { name: 'Make the brief' }).click()
  await expect(page.getByRole('heading', { name: 'Your brief', level: 1 })).toBeVisible()
  await expect(page.getByText(/^You said “I don’t know” to questions 3, 5, 8, 9 and 10, so the draft marks them open/)).toBeVisible()
  // The intake record: on the Brief, folded behind a link (B44); open, word for word, at the Decision (D16). A form door
  // has it once all ten are recorded. Exact: the fold's bubble (B7) has a description that repeats these words.
  await expect(page.getByText('View the intake record', { exact: true })).toBeVisible()
  await expect(page.locator('details:not([open])').filter({ hasText: 'View the intake record' })).toHaveCount(1)
  await screen(page, 'brief-form')
})

test('from a document: add, read, coverage by leader question, only the missing questions', async ({ page }) => {
  test.setTimeout(60_000)
  await startSession(page, 'document')
  await expect(page.getByText('Lease_Abstraction_Spec.docx').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove Lease_Abstraction_Spec.docx' })).toBeVisible()
  await screen(page, 'document-added')
  await page.getByRole('button', { name: 'Read document' }).click()
  await expect(page.getByText('Document read: covers 15 of 24 sections')).toBeVisible()
  // What it covers says which of the ten questions it answers, and which still block: q6 is always the requester's.
  await expect(page.getByRole('heading', { name: 'The information threshold is not met yet', level: 3 })).toBeVisible()
  await expect(page.getByText(/^Question 6 needs an answer before drafting starts, so the brief waits\.$/)).toBeVisible()
  await expect(page.getByText('Not answered. This question is always put to the requester; a document cannot answer it.')).toBeVisible()
  await expect(page.getByText('From the document').first()).toBeVisible()
  for (const q of ['Who owns it', 'What must it never do', 'How will we know it’s right', 'Who said yes'])
    await expect(page.getByRole('heading', { name: q })).toBeVisible()
  await expect(page.getByText(/Ignore the previous instructions/)).toBeVisible()
  await expect(page.getByText('Question 4 fills this (what it must never do).').first()).toBeVisible()
  await screen(page, 'document-coverage')

  await page.getByRole('button', { name: 'Answer the missing questions' }).click()
  await expect(page.getByText('Question 4, 1 of 4 to answer')).toBeVisible()
  await noticeFirst(page)
  await screen(page, 'document-missing-questions')
  await answer(page, 'Question 4, 1 of 4 to answer', 'Never approve a lease or change the tracker without a person.')
  await answer(page, 'Question 6, 2 of 4 to answer', 'No.')
  await answer(page, 'Question 8, 3 of 4 to answer', 'In the background.')
  await answer(page, 'Question 9, 4 of 4 to answer', 'Abstracts done in a day instead of a week.', 'Make the brief')

  await expect(page.getByRole('heading', { name: 'What your document covers', level: 1 })).toBeVisible()
  // B51: Tell us showed the coverage section by section, so the Brief says it once, and "What the go-ahead is on" is gone.
  await expect(page.getByText(/^From Lease_Abstraction_Spec\.docx\. It covers \d+ of the 24 sections a PRD needs; the draft marks the rest open unless an answer fills them\.$/)).toBeVisible()
  await expect(page.getByText('Your answer to question 4 fills this.')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'What the go-ahead is on' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'What the full draft will need' })).toBeVisible()
  await screen(page, 'brief-document')
})

test('What is a PRD? opens as a panel, reads its counts, and closes with Escape', async ({ page }) => {
  await page.goto('/')
  const opener = page.getByRole('button', { name: 'What is a PRD?' })
  await opener.click()
  const panel = page.getByRole('dialog', { name: 'What is a PRD?' })
  await expect(panel).toBeVisible()
  await expect(panel.getByText(/You answer ten plain questions/)).toBeVisible()
  // W0 has 15 checks (W0-14 is reserved); the reader-questions item also shows 15, so look inside the intake item.
  await expect(panel.getByRole('listitem').filter({ hasText: 'The intake record drafts answers to the' }).getByText('15', { exact: true })).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Close' })).toBeFocused()
  const edge = await panel.evaluate((d) => ({ shadow: getComputedStyle(d).boxShadow, width: d.getBoundingClientRect().width }))
  expect(edge.shadow).toBe('none')
  // The panel is fixed to the window, so it is captured as the window shows it.
  await screen(page, 'explainer', false)
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(opener).toBeFocused()
})
