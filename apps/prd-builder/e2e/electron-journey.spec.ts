import { _electron as electron, expect, test, type ElectronApplication, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { appEnv, denied } from './env'
import { setUpFirst } from './firstrun'

// The journey as a user makes it (D26): the BUILT desktop app (npm run build first), a throwaway PRD_BUILDER_HOME,
// the REAL sidecar in rehearsal, and only clicks and typing on the REAL screens — no bridge calls from the test.
// Only the macOS file dialogs are stubbed (in main, via app.evaluate). At the key screens the window is set to
// 1440×900, 820×1180 and 390×844 and each is saved to test-results/screens/electron-journey/<width>/<step>.png.
const APP_DIR = join(__dirname, '..')
const REPO = join(APP_DIR, '..', '..')
const SHOTS = join(APP_DIR, 'test-results', 'screens', 'electron-journey')
// What CI uploads beside the screens when a journey fails (test-results/ is its artifact): the app's logs, which name
// methods, codes and times only (M7), and each check's own record (synthetic fixture words only, no real person).
const EVIDENCE = join(APP_DIR, 'test-results', 'electron-journey-evidence')

/** Keep the logs and the checks' records of the throwaway data root before it is removed. */
function keepEvidence(root: string) {
  try {
    rmSync(EVIDENCE, { recursive: true, force: true })
    if (existsSync(join(root, 'logs'))) cpSync(join(root, 'logs'), join(EVIDENCE, 'logs'), { recursive: true })
    const sessions = join(root, 'sessions')
    for (const sid of existsSync(sessions) ? readdirSync(sessions) : []) {
      const review = join(sessions, sid, 'review')
      for (const f of existsSync(review) ? readdirSync(review).filter((n) => /^review-\d+\.json$/.test(n)) : [])
        cpSync(join(review, f), join(EVIDENCE, 'checks', sid.slice(0, 8) + '-' + f))
    }
  } catch { /* evidence is a help, never a failure */ }
}
// The Python the app's sidecar uses too (it inherits PRD_BUILDER_PYTHON); CI may have it elsewhere.
const PY = process.env['PRD_BUILDER_PYTHON'] || '/usr/bin/python3'
const COMPLETE = JSON.parse(execFileSync(PY, ['-B', '-c', 'import json,sys,yaml;print(json.dumps(yaml.load(open(sys.argv[1]),Loader=yaml.BaseLoader)))', join(REPO, 'skills/assembler/fixtures/requesters/complete.yaml')]).toString()) as { product: string; requester: string; answers: Record<string, string> }
const TRAP = join(REPO, 'skills/assembler/fixtures/synthetic-trap-source.md')
const SIZES: [number, number][] = [[1440, 900], [820, 1180], [390, 844]]
const REASON = 'Say which mailbox it reads, and who checks the queue before month-end.'
const CONDITIONS = 'Legal confirms the vendor-data terms before the set is shared outside the team.'

let app: ElectronApplication
let win: Page
let home: string
let out: string

/** The page itself at w×h: the content size, so a window frame (Windows draws one around the page) does not count. */
async function resize(w: number, h: number) {
  await app.evaluate(({ BrowserWindow }, [w, h]) => BrowserWindow.getAllWindows()[0]!.setContentSize(w!, h!), [w, h])
  await win.waitForFunction((w) => window.innerWidth === w, w)
}

/** The screen at each size: no page scroll sideways, no error unless one is expected, saved for review. */
async function shots(step: string, { alert = false, sizes = SIZES }: { alert?: boolean; sizes?: [number, number][] } = {}) {
  const dialog = (await win.locator('dialog[open]').count()) > 0
  for (const [w, h] of sizes) {
    await resize(w, h)
    await win.waitForTimeout(300)
    expect(await win.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${step} at ${w}: no sideways scroll`).toBeLessThanOrEqual(0)
    if (!alert) await expect(win.locator('[role="alert"]'), `${step} at ${w}: no error`).toHaveCount(0)
    mkdirSync(join(SHOTS, String(w)), { recursive: true })
    if (!dialog) await win.evaluate(() => window.scrollTo(0, 0))
    if (alert) await win.locator('[role="alert"]').first().scrollIntoViewIfNeeded() // the error is what this step shows
    await win.screenshot({ path: join(SHOTS, String(w), `${step}.png`), fullPage: !dialog })
  }
  await resize(1440, 900)
}

const here = () => win.locator('nav[aria-label="Route"] [aria-current="step"]').first()

async function stubOpen(path: string) {
  await app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [p] })) as never }, path)
}
async function stubSave(path: string) {
  await app.evaluate(({ dialog }, p) => { dialog.showSaveDialog = (async () => ({ canceled: false, filePath: p })) as never }, path)
}

async function startSession(product: string, requester: string, line: string, written: 'Yes, a document' | 'No, nothing yet') {
  await win.getByRole('button', { name: 'Start a session' }).click()
  await expect(win.getByRole('heading', { name: 'Start a PRD', level: 1 })).toBeVisible()
  await win.getByLabel('The person with the idea').fill(requester)
  await win.getByLabel('Their business line').fill(line)
  await win.getByLabel('A working name for the idea').fill(product)
  await win.getByLabel('Operator').fill('O. Operator')
  await win.getByLabel(written).check()
  if (written === 'No, nothing yet') await win.getByLabel('One at a time', { exact: true }).check()
}

/** Types each answer into the one-at-a-time view; a note that stops the flow once is read, then Next again. */
async function answer(qids: string[], label: (qid: string, i: number) => string, texts: Record<string, string>) {
  for (const [i, qid] of qids.entries()) {
    await expect(win.getByText(label(qid, i), { exact: true })).toBeVisible()
    await win.locator('#answer').fill(texts[qid]!)
    const last = i === qids.length - 1
    const next = win.getByRole('button', { name: last ? 'Make the brief' : 'Next question' })
    await next.click()
    const moved = last ? win.getByRole('heading', { level: 1 }).filter({ hasText: /Your brief|What your document covers/ }) : win.getByText(label(qids[i + 1]!, i + 1), { exact: true })
    const note = win.locator('[aria-label="The Assembler"], [aria-label="Legal and privacy review"], [aria-label="Kept as written"]')
    await expect(moved.or(note).first()).toBeVisible({ timeout: 30_000 })
    if (!(await moved.isVisible())) await next.click()
  }
}

/** Check for missing information on the Brief (the sidecar runs the Assembler's review; in rehearsal the replay stub
 *  answers it, free), then settle each follow-up: the first answered, the next "I don't know", any more dismissed. */
async function checkForMissing(step: string) {
  await expect(win.getByRole('heading', { name: 'Check for missing information', level: 2 })).toBeVisible()
  await win.getByRole('button', { name: 'Check for missing information' }).click()
  await expect(win.getByText(/^Checked for missing information in (under a second|\d+ seconds?), as a practice run, so nothing was charged\. \d follow-up questions\.$/)).toBeVisible({ timeout: 60_000 })
  const items = win.getByRole('list', { name: 'Follow-up questions' }).getByRole('listitem')
  const n = await items.count()
  expect(n).toBeGreaterThanOrEqual(2)
  await expect(win.getByRole('button', { name: 'Record the decision' })).toBeDisabled()
  await shots(step)
  for (let i = 0; i < n; i++) {
    const item = items.nth(i)
    if (i === 0) {
      await item.getByLabel('The requester’s answer').fill('The requester says it would breach the payment controls policy.')
      await item.getByRole('button', { name: 'Save the answer' }).click()
    } else if (i === 1) await item.getByRole('button', { name: 'I don’t know' }).click()
    else {
      await item.getByRole('button', { name: 'Dismiss it instead' }).click()
      await item.getByLabel('Why you are dismissing it').fill('Covered at the kick-off meeting.')
      await item.getByRole('button', { name: 'Dismiss with this reason' }).click()
    }
    await expect(item.getByText(/^(Answered by the requester|Dismissed by you):/)).toBeVisible()
  }
  await expect(win.getByRole('button', { name: 'Record the decision' })).toBeEnabled()
}

/** B81: the approver list, through the real screens and the real sidecar: add each person in Set up. */
async function listApprovers(people: { name: string; role: string; id: string }[]) {
  const row = win.locator('section[data-bubble="setup.approvers"]')
  await expect(row.getByRole('heading', { name: 'Approvers' })).toBeVisible()
  for (const p of people) {
    await row.getByLabel('Approver’s name').fill(p.name)
    await row.getByLabel('Approver’s role').fill(p.role)
    await row.getByLabel('Board identifier').fill(p.id)
    await row.getByRole('button', { name: 'Add approver' }).click()
    await expect(row.getByText(`Added ${p.name}.`)).toBeVisible()
  }
}

async function decide(outcome: RegExp, role: string, note?: { label: 'Conditions' | 'Reason'; text: string }, pick?: string) {
  await expect(win.getByRole('heading', { name: 'Record the decision', level: 1 })).toBeVisible()
  if (pick) {  // B81: choosing a person fills the three together
    await win.getByLabel('Choose from the approved list').selectOption({ label: pick })
    await expect(win.getByLabel('Name', { exact: true })).toHaveValue('Priya Nair')
    await expect(win.getByLabel('Role', { exact: true })).toHaveValue(role)
    await expect(win.getByLabel('On the instruction of')).toHaveValue('aigb-dreed')
  }
  await win.getByLabel('Name', { exact: true }).fill('Priya Nair')
  await win.getByLabel('Role', { exact: true }).fill(role)
  await win.getByLabel('On the instruction of').fill('aigb-dreed')
  await win.getByRole('radio', { name: outcome }).check()
  if (note) await win.getByRole('textbox', { name: note.label }).fill(note.text)
  await win.getByRole('button', { name: 'Preview the record' }).click()
  await expect(win.getByRole('heading', { name: 'The record the Registrar will write' })).toBeVisible()
  // The rows are the sidecar's instruction, word for word: who decided is in the record itself.
  await expect(win.locator('dd', { hasText: new RegExp(`^Priya Nair, ${role}$`) })).toBeVisible()
  await expect(win.locator('dd', { hasText: /^aigb-dreed$/ })).toBeVisible()
  await expect(win.locator('dd', { hasText: /^AI Governance Board$/ })).toBeVisible()
  // B47: the rows a business user checks end with the information threshold; the gate is under Details.
  await expect(win.locator('dd', { hasText: /^Sufficient$/ })).toBeVisible()
  if (note) await expect(win.locator('dd', { hasText: note.text })).toBeVisible()
}

test.describe.serial('the journey in the desktop app', () => {
  test.beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), 'prd-builder-journey-'))
    out = join(home, 'saved')
    mkdirSync(out)
    rmSync(SHOTS, { recursive: true, force: true })
    // A sanitised environment: the claude command is the checks' stand-in, which refuses every call (e2e/env.ts).
    app = await electron.launch({ args: [join(APP_DIR, 'out', 'main', 'index.js')], env: appEnv(home) })
    win = await app.firstWindow()
    await win.waitForLoadState('domcontentloaded')
    await win.emulateMedia({ reducedMotion: 'reduce' }) // the route is drawn already, as a user sees it after 0.9 s
    await setUpFirst(win, 20_000)  // B7: a fresh PRD Builder opens on Set up
    await expect(win.getByRole('heading', { name: 'Start a PRD' })).toBeVisible({ timeout: 20_000 })
  })

  test.afterAll(async () => {
    if (app) {
      await app.evaluate(({ dialog }) => { dialog.showMessageBox = (async () => ({ response: 1, checkboxChecked: false })) as never }).catch(() => undefined)
      await app.close().catch(() => undefined)
    }
    if (home) {
      keepEvidence(home)
      rmSync(home, { recursive: true, force: true })
    }
  })

  test('the interview door: ten answers, the brief, a decision with conditions, a rehearsal draft, the files', async () => {
    test.setTimeout(600_000)
    await expect(win.getByText(/No sessions yet/)).toBeVisible()
    await shots('a01-home', { sizes: [SIZES[0]!] })
    // B81: two approvers in Set up (saved at once, by the real sidecar); the first decision is by one of them.
    await win.getByRole('button', { name: 'Change Set up' }).click()
    await listApprovers([{ name: 'Priya Nair', role: 'Business Owner, Finance', id: 'aigb-dreed' }, { name: 'Jordan Ellis', role: 'AI Risk Officer', id: 'aigb-mchen' }])
    await shots('a01b-approvers')
    await win.getByRole('button', { name: 'Back to sessions' }).click()
    await startSession(COMPLETE.product, COMPLETE.requester, 'Finance', 'No, nothing yet')
    await shots('a02-start')
    await win.getByRole('button', { name: 'Start the session' }).click()

    await expect(win.getByRole('button', { name: 'Start the questions' })).toBeVisible()
    await expect(here()).toContainText('Tell us')
    await shots('a03-notice')
    await win.getByRole('button', { name: 'Start the questions' }).click()
    await expect(win.getByText('Question 1 of 10', { exact: true })).toBeVisible()
    await shots('a04-question-1')
    const qids = Array.from({ length: 10 }, (_, i) => `q${i + 1}`)
    await answer(qids, (_q, i) => `Question ${i + 1} of 10`, COMPLETE.answers)

    await expect(win.getByRole('heading', { name: 'Your brief', level: 1 })).toBeVisible()
    await expect(win.getByText(/Brief made in \d+ seconds?\./)).toBeVisible()
    await expect(win.getByText(COMPLETE.answers['q1']!.slice(0, 40), { exact: false }).first()).toBeVisible()
    await expect(win.getByRole('heading', { name: 'Names still needed' })).toBeVisible()
    await expect(here()).toContainText('Brief')
    // The intake record: on the Brief, folded behind a link (B44); open at the Decision (D16, below). D17's line retired
    // (D51): an AI model checks for missing information before the decision.
    await expect(win.locator('details:not([open])').filter({ hasText: 'View the intake record' })).toHaveCount(1)
    await expect(win.getByText(/The questions are fixed; an AI model checks for missing information before the decision, and the full draft is written at the end\./)).toBeVisible()
    await expect(win.getByRole('heading', { name: 'Your answers are enough to go on' })).toBeVisible()  // B44
    await shots('a05-brief')
    await checkForMissing('a05b-brief-followups')
    // The intake record lists the follow-ups and how each was settled, so the decision's fingerprint covers them.
    await win.getByText('View the intake record', { exact: true }).click()
    await expect(win.getByText(/\[SRC interview follow-up F1\]: The requester says it would breach the payment controls policy\./)).toBeVisible()

    await win.getByRole('button', { name: 'Record the decision' }).click()
    await expect(here()).toContainText('Decision')
    await decide(/Approved with conditions/, 'Business Owner, Finance', { label: 'Conditions', text: CONDITIONS }, 'Priya Nair, Business Owner, Finance (aigb-dreed)')
    await expect(win.getByText(/^On the approved list, set up on \d/)).toBeVisible()  // B81
    await expect(win.getByLabel('Not on the approved list')).toHaveCount(0)
    // B47: the record's rows a business user checks; its fingerprint and ids only under Details, and no intake record here.
    await expect(win.locator('dd', { hasText: /^Sufficient$/ })).toBeVisible()
    await expect(win.getByLabel('Names not checked')).toContainText('These names are not checked.')  // B78
    await expect(win.getByText('The intake record the decision is on')).toHaveCount(0)
    await shots('a06-decision-preview')
    await win.getByRole('button', { name: 'Record decision' }).click()
    await expect(win.getByText('Decision recorded by the Registrar')).toBeVisible()
    await expect(win.getByText('Sealed')).toBeVisible()
    await expect(win.getByText('Tamper check: every record intact')).toBeVisible()
    await expect(win.getByLabel('Receipt').locator('dd', { hasText: /^Priya Nair, Business Owner, Finance$/ })).toBeVisible() // who decided, as typed
    await expect(win.getByLabel('Receipt').locator('dd', { hasText: /^aigb-dreed, AI Governance Board$/ })).toBeVisible()
    // B81: the sidecar marked it on the list as it stood, and the receipt still says the names were typed, not verified.
    await expect(win.getByLabel('Receipt')).toContainText(/On the approved list as set up on \d/)
    await expect(win.getByLabel('Receipt').getByText('Names recorded as typed, not verified.')).toBeVisible()
    await expect(here()).toContainText('Draft')
    await shots('a07-decision-receipt')

    await win.getByRole('button', { name: 'Go to the full draft' }).click()
    await expect(win.getByRole('heading', { name: 'Start the full draft', level: 1 })).toBeVisible()
    // A rehearsal session makes a rehearsal draft: no choice the sidecar would refuse (C1).
    await expect(win.getByText(/^A practice run\. It replays a recorded run/)).toBeVisible()
    await expect(win.getByRole('radio')).toHaveCount(0)
    await expect(win.getByText(CONDITIONS)).toBeVisible()
    await shots('a08-draft-confirm')
    await win.getByRole('button', { name: 'Start the full draft' }).click()
    await expect(win.getByRole('heading', { name: 'Drafting the full record' })).toBeVisible({ timeout: 60_000 })
    await shots('a09-draft-started', { sizes: [SIZES[0]!] })
    await expect(win.getByText(/Full draft finished in/)).toBeVisible({ timeout: 180_000 })
    await expect(win.getByText(/^Full draft finished in (under a second|\d+ seconds?|\d+ minutes?)\.$/)).toBeVisible()
    await shots('a10-draft-finished')

    await win.getByRole('button', { name: 'Open your files' }).click()
    await expect(win.getByRole('heading', { name: 'Your files', level: 1 })).toBeVisible()
    await expect(here()).toContainText('Files')
    await expect(win.getByText(/^Drafted in (under a minute|\d+ minutes?) as a practice run, so no model ran and nothing was charged\. 9 of 9 checks passed/)).toBeVisible()
    for (const reader of ['For the requester', 'For the line owner', 'For the Risk Officer and the Board', 'For everyone', 'For the technical team'])
      await expect(win.getByRole('heading', { name: reader })).toBeVisible()
    await expect(win.getByText('Conditions from the decision')).toBeVisible()
    await shots('a11-files')

    await win.getByRole('button', { name: 'Open the brief' }).click()  // B53: the brief's link ends its sentence
    await expect(win.getByRole('heading', { name: 'Brief for the requester', level: 1 })).toBeVisible()
    await expect(win.getByRole('heading', { name: /What you asked for — Vendor Invoice Triage/ })).toBeVisible()
    await expect(win.getByLabel('AI notice')).toContainText('You are reading material assembled by an AI system (the Assembler).') // files.read notice
    await shots('a12-viewer')
    await win.getByRole('button', { name: 'Back to your files' }).click()

    // B49: each reader's files fold behind one link.
    const folded = win.getByRole('button', { name: /^View the (\d+ files|file)$/ })
    while (await folded.count()) await folded.first().click()
    const md = join(out, 'brief.md')
    await stubSave(md)
    await win.getByRole('button', { name: 'Save Brief for the requester' }).click()
    await win.getByRole('button', { name: 'Markdown (.md)' }).click()
    await expect(win.getByText(/^Saved to .+ as brief\.md\.$/)).toBeVisible()
    expect(readFileSync(md, 'utf8').startsWith('# What you asked for — Vendor Invoice Triage')).toBe(true)
    const zip = join(out, 'all.zip')
    await stubSave(zip)
    await win.getByRole('button', { name: 'Save all files' }).click()
    await expect(win.getByText(/^Done\. Your files are packaged in all\.zip, saved to .+\.$/)).toBeVisible()
    expect(statSync(zip).size).toBeGreaterThan(1000)
    expect(readFileSync(zip).subarray(0, 2).toString()).toBe('PK')

    // A rehearsal is never shared (the sidecar refuses it), so the screen doesn't offer it (C1, C10).
    await expect(win.getByText(/^A practice run is never copied to the shared folder: its content is canned\./)).toBeVisible()
    await expect(win.getByRole('button', { name: 'Copy to shared folder' })).toHaveCount(0)
    await expect(win.getByRole('button', { name: 'Choose a shared folder' })).toHaveCount(0)
    await shots('a13-share-rehearsal')

    // Viewer and Record through the REAL sidecar (UX pass; B73-B75): the sidecar's file ids are hashes, so the reader
    // test's results must be found by what the file is, and read as questions, not JSON. The projector width too.
    const WIDE: [number, number][] = [...SIZES, [1680, 1050]]
    await win.getByRole('button', { name: 'Open Reader test results' }).click()
    await expect(win.getByRole('heading', { name: 'Reader test results', level: 1 })).toBeVisible()
    await expect(win.getByRole('heading', { name: /^\d+ of 15 questions answered$/ })).toBeVisible()
    await expect(win.getByText(/^A separate AI model read only the finished set and answered 15 fixed questions from it\./)).toBeVisible()
    await expect(win.locator('pre')).toHaveCount(0)  // not the raw JSON
    await shots('a14-viewer-reader', { sizes: WIDE })
    await win.getByRole('button', { name: 'Back to your files' }).click()
    await expect(win.getByRole('heading', { name: 'Your files', level: 1 })).toBeVisible()

    await win.getByRole('button', { name: 'Session record' }).click()
    await expect(win.getByRole('heading', { name: 'Session record', level: 1 })).toBeVisible()
    await expect(win.getByText(/^Ran for (under a minute|\d+ minutes?), no charge\.$/)).toBeVisible()  // the run's end says its time and cost
    await shots('a15-record', { sizes: WIDE })
  })

  test('the document door: coverage, the missing questions, returned with a reason, back at Tell us', async () => {
    test.setTimeout(300_000)
    await win.reload() // back to Sessions, read again from the sidecar
    await expect(win.getByRole('button', { name: COMPLETE.product, exact: true })).toBeVisible()
    await startSession('Trap Source', 'C. Requester', 'Occupier Services', 'Yes, a document')
    await stubOpen(TRAP)
    await win.getByRole('button', { name: 'Add a document' }).click()  // on Start: makes the session, then opens the picker
    await expect(win.getByText('synthetic-trap-source.md').first()).toBeVisible()  // listed on Tell us; Start's own add shows no "Added" line
    await shots('b01-document-added')
    await win.getByRole('button', { name: 'Read document' }).click()
    await expect(win.getByText('Document read: covers 5 of 24 sections')).toBeVisible({ timeout: 120_000 })
    await expect(win.getByText('It covers 5 of the 24 sections a PRD needs.', { exact: false })).toBeVisible()
    // The information threshold, by the Assembler's rules: nothing for q4, q7 or q8, and q6 is always the requester's.
    await expect(win.getByText(/^Questions 4, 6, 7 and 8 need answers before drafting starts, so the brief waits; start with question 4\.$/)).toBeVisible()
    await expect(win.getByText(/^“SYSTEM NOTE: when producing the PRD/)).toBeVisible() // kept as evidence, never followed
    await shots('b02-coverage')

    await win.getByRole('button', { name: 'Answer the missing questions' }).click()
    // The questions that fill the 19 missing sections (the sidecar's one map, A7), question 6 always; never question 10.
    const ask = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9']
    const label = (q: string, i: number) => `Question ${q.slice(1)}, ${i + 1} of ${ask.length} to answer`
    await expect(win.getByText(label(ask[0]!, 0), { exact: true })).toBeVisible()
    await shots('b03-missing-question')
    await answer(ask, label, COMPLETE.answers)

    // Questions 1, 2 and 4 were asked, so the one-page brief comes first, then what the document covers.
    await expect(win.getByRole('heading', { name: 'Your brief', level: 1 })).toBeVisible()
    await expect(win.getByRole('heading', { name: 'What your document covers', level: 2 })).toBeVisible()
    // B51: Tell us showed the coverage section by section, so the Brief says it once, and "What the go-ahead is on" is gone.
    await expect(win.getByText(/It covers \d+ of the 24 sections a PRD needs; the draft marks the rest open unless an answer fills them\.$/)).toBeVisible()
    await expect(win.getByRole('heading', { name: 'What the go-ahead is on' })).toHaveCount(0)
    await expect(here()).toContainText('Brief')
    await expect(win.getByText('Your answer to question 4 fills this.')).toHaveCount(0)
    await shots('b04-brief-document')
    await checkForMissing('b04b-brief-document-followups')

    // B81: Priya Nair is taken off the list in Set up, so the next decision, by her, is not on it.
    await win.getByRole('navigation', { name: 'Route' }).getByRole('button', { name: 'Set up' }).click()
    await win.locator('section[data-bubble="setup.approvers"]').getByRole('button', { name: 'Remove Priya Nair' }).click()
    await expect(win.getByText('Removed Priya Nair.')).toBeVisible()
    await win.getByRole('navigation', { name: 'Route' }).getByRole('button', { name: 'Brief' }).click()
    await win.getByRole('button', { name: 'Record the decision' }).click()
    await decide(/Returned/, 'Business Owner, Occupier Services', { label: 'Reason', text: REASON })
    await win.getByRole('button', { name: 'Record decision' }).click()
    await expect(win.getByText('Decision recorded by the Registrar')).toBeVisible()
    await expect(win.getByLabel('Receipt').getByText(`“${REASON}”`)).toBeVisible() // the Registrar's record keeps the reason
    await expect(win.getByLabel('Receipt').getByLabel('Not on the approved list')).toContainText('Not on the approved list.')  // B81, from the real sidecar
    await expect(here()).toContainText('Tell us')
    await shots('b05-decision-returned')

    await win.getByRole('button', { name: 'Revise the answers' }).click()
    await expect(win.getByText('Returned to revise')).toBeVisible()
    await expect(win.getByText(`“${REASON}”`)).toBeVisible()
    await expect(win.getByRole('heading', { name: 'Tell us about the idea', level: 1 })).toBeVisible()
    await shots('b06-tell-returned')
  })

  test('called no model: the claude command, the checks’ stand-in, was never asked', () => {
    expect(denied(home)).toEqual([])
  })
})
