import { _electron as electron, expect, test, type ElectronApplication, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { localDay } from '../shared/board'
import { appEnv, denied, whenEnded } from './env'
import { setUpFirst } from './firstrun'

// B82 (David Reed, 2026-11-18): the Board member's approval, given outside PRD Builder, in a REAL run (not a practice run)
// on the BUILT desktop app and the REAL sidecar. A real run's check for missing information calls the claude command; here
// that is the checks' stand-in, which refuses every call (e2e/env.ts), so each session's check fails twice and the operator
// goes on with a reason, exactly as the sidecar's own tests do. No model is ever called. The Decision itself is driven only
// by clicks and typing on the real screens; only the save dialog is stubbed (in main, via app.evaluate).
const APP_DIR = join(__dirname, '..')
const REPO = join(APP_DIR, '..', '..')
const SHOTS = join(APP_DIR, 'test-results', 'screens', 'electron-board')
const PY = process.env['PRD_BUILDER_PYTHON'] || '/usr/bin/python3'
const COMPLETE = JSON.parse(execFileSync(PY, ['-B', '-c', 'import json,sys,yaml;print(json.dumps(yaml.load(open(sys.argv[1]),Loader=yaml.BaseLoader)))', join(REPO, 'skills/assembler/fixtures/requesters/complete.yaml')]).toString()) as { product: string; requester: string; answers: Record<string, string> }
const REF = 'Email from aigb-dreed, “approved”'

type Reply = { ok: true; result: any } | { ok: false; error: { code: string; message: string } }
let app: ElectronApplication
let win: Page
let home: string

async function invoke(method: string, params?: unknown): Promise<Reply> {
  return win.evaluate(async ([m, p]) => {
    try {
      const b = (window as unknown as { prdBuilder: { invoke: (m: string, p?: unknown) => Promise<unknown> } }).prdBuilder
      return { ok: true, result: await b.invoke(m as string, p ?? undefined) }
    } catch (e) {
      return { ok: false, error: e as { code: string; message: string } }
    }
  }, [method, params] as const) as Promise<Reply>
}
async function ok(method: string, params?: unknown) {
  const r = await invoke(method, params)
  if (!r.ok) throw new Error(`${method} failed: ${r.error.code}: ${r.error.message}`)
  return r.result
}
async function shot(name: string) {
  await win.waitForTimeout(300)
  await win.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: true })
}

/** A real session walked to the Decision by the bridge, as the sidecar's own tests do: the stand-in refuses the check twice. */
async function liveAtDecision(product: string): Promise<string> {
  const s = await ok('sessions.create', { product, requester: COMPLETE.requester, business_line: 'Finance', operator: 'O. Operator', door: 'interview', rehearsal: false })
  for (let i = 1; i <= 10; i++) await ok('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: COMPLETE.answers[`q${i}`], mode: 'guided' })
  await ok('sessions.advance', { id: s.id, to: 'brief' })
  for (let attempt = 0; attempt < 2; attempt++) {
    await ok('sufficiency.review', { id: s.id })
    await whenEnded(() => ok('sufficiency.state', { id: s.id }))
  }
  await ok('sufficiency.dismissReview', { id: s.id, reason: 'Claude Code is not set up on this computer yet.' })
  expect((await ok('sessions.advance', { id: s.id, to: 'decision' })).stop).toBe('decision')
  return s.id
}

/** The Decision's form, on the real screens, up to the preview. */
async function previewApproved(product: string) {
  await win.reload()
  await win.getByRole('button', { name: product, exact: true }).click()
  await expect(win.getByRole('heading', { name: 'Record the decision', level: 1 })).toBeVisible()
  await win.getByLabel('Name', { exact: true }).fill('Priya Nair')
  await win.getByLabel('Role', { exact: true }).fill('Business Owner, Finance')
  await win.getByLabel('On the instruction of').fill('aigb-dreed')
  await win.getByRole('radio', { name: /^Approved(?! with)/ }).check()
  await win.getByRole('button', { name: 'Preview the record' }).click()
  await expect(win.getByRole('heading', { name: 'The record the Registrar will write' })).toBeVisible()
  await expect(win.getByRole('heading', { name: 'Board approval, given outside PRD Builder' })).toBeVisible()
}

test.describe.serial('the Board approval in a real run, on the real sidecar', () => {
  test.beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), 'prd-builder-board-'))
    mkdirSync(SHOTS, { recursive: true })
    app = await electron.launch({ args: [join(APP_DIR, 'out', 'main', 'index.js')], env: appEnv(home) })
    win = await app.firstWindow()
    await win.waitForLoadState('domcontentloaded')
    await setUpFirst(win)
    await expect(win.getByRole('heading', { name: 'Start a PRD' })).toBeVisible({ timeout: 15_000 })
  })

  test.afterAll(async () => {
    if (app) {
      await app.evaluate(({ dialog }) => { dialog.showMessageBox = (async () => ({ response: 1, checkboxChecked: false })) as never }).catch(() => undefined)
      await app.close().catch(() => undefined)
    }
    if (home) rmSync(home, { recursive: true, force: true })
  })

  test('with a reference: the request is saved, the approval is confirmed, and the record keeps it', async () => {
    test.setTimeout(180_000)
    const id = await liveAtDecision('Board With Reference')
    await previewApproved('Board With Reference')
    // The real sidecar's request, saved by main where the dialog says (only the dialog is stubbed).
    const file = join(home, 'request.txt')
    await app.evaluate(({ dialog }, p) => { dialog.showSaveDialog = (async () => ({ canceled: false, filePath: p })) as never }, file)
    await win.getByRole('button', { name: 'Save the request' }).click()
    await expect(win.getByText(/^Saved as request\.txt/)).toBeVisible()
    const text = readFileSync(file, 'utf8')
    expect(text).toContain('PRD Builder: decision request')
    expect(text).toContain('Board With Reference')
    const fingerprint = /Fingerprint of the instruction above \(SHA-256\):\n([0-9a-f]{64})/.exec(text)![1]!
    await expect(win.getByLabel('Board approval not confirmed')).toBeVisible()  // until it is given
    await shot('a1-blank')
    await win.getByLabel('Where the approval is').fill(REF)
    await win.getByLabel('Date they approved').fill(localDay(new Date()))
    await expect(win.getByLabel('Board approval not confirmed')).toHaveCount(0)
    await win.getByRole('button', { name: 'Record decision' }).click()
    await expect(win.getByText('Decision recorded by the Registrar')).toBeVisible()
    await expect(win.getByLabel('Receipt').getByText(/^Board approval confirmed: Email from aigb-dreed, “approved” \(/)).toBeVisible()
    await shot('a2-receipt')
    // What the sidecar kept, as the app reads it back: the reference, the day, and the fingerprint of the saved request.
    const kept = (await ok('sessions.get', { id })).decision
    expect(kept.board).toEqual({ confirmed: true, ref: REF, date: localDay(new Date()), fingerprint })
    // The Registrar's own record carries none of it.
    expect(JSON.stringify(kept)).not.toContain('board_')
    // The Session record says it, and shows the fingerprint under Details.
    await win.getByRole('button', { name: 'Session record' }).click()
    await expect(win.getByRole('heading', { name: 'Session record', level: 1 })).toBeVisible()
    await expect(win.getByLabel('Receipt').getByText(/^Board approval confirmed/)).toBeVisible()
    await win.getByRole('switch', { name: 'Details' }).click()
    await expect(win.getByText(fingerprint, { exact: true })).toBeVisible()
  })

  test('without a reference: it still records, marked as not confirmed on the receipt and the Session record', async () => {
    test.setTimeout(180_000)
    const id = await liveAtDecision('Board Without Reference')
    await previewApproved('Board Without Reference')
    await win.getByRole('button', { name: 'Record decision' }).click()
    await expect(win.getByText('Decision recorded by the Registrar')).toBeVisible()
    await expect(win.getByLabel('Receipt').getByLabel('Board approval not confirmed')).toBeVisible()
    await shot('b1-receipt-unconfirmed')
    const kept = (await ok('sessions.get', { id })).decision
    expect(kept).toMatchObject({ status: 'WRITTEN', outcome: 'approved', board: { confirmed: false } })
    expect(kept.board.fingerprint).toMatch(/^[0-9a-f]{64}$/)
    expect(kept.board).not.toHaveProperty('ref')
    await win.getByRole('button', { name: 'Session record' }).click()
    await expect(win.getByLabel('Receipt').getByLabel('Board approval not confirmed')).toBeVisible()
  })

  // B84 (David Reed, 2026-11-22): a day typed as the hint shows it, with its full stop, was refused on the receipt.
  test('a day typed with a full stop after it is read as the day: confirmed on the receipt, and the record keeps YYYY-MM-DD', async () => {
    test.setTimeout(180_000)
    const id = await liveAtDecision('Board Day Slip')
    await previewApproved('Board Day Slip')
    await win.getByLabel('Where the approval is').fill(REF)
    await win.getByLabel('Date they approved').fill(`${localDay(new Date())}.`)
    await expect(win.getByLabel('Board approval not confirmed')).toHaveCount(0)
    await win.getByRole('button', { name: 'Record decision' }).click()
    await expect(win.getByText('Decision recorded by the Registrar')).toBeVisible()
    await expect(win.getByLabel('Receipt').getByText(/^Board approval confirmed: Email from aigb-dreed, “approved” \(\d{1,2} [A-Z][a-z]+ \d{4}\)/)).toBeVisible()
    await shot('c1-receipt-day-slip')
    const kept = (await ok('sessions.get', { id })).decision
    expect(kept.board).toMatchObject({ confirmed: true, ref: REF, date: localDay(new Date()) })  // never the typed text
    await win.getByRole('button', { name: 'Session record' }).click()
    await expect(win.getByLabel('Receipt').getByText(/^Board approval confirmed/)).toBeVisible()
  })

  test('a day written day first says what was read; the receipt says it, and the record keeps a fixed sentence, not the typed text', async () => {
    test.setTimeout(180_000)
    const id = await liveAtDecision('Board Day First')
    await previewApproved('Board Day First')
    await win.getByLabel('Where the approval is').fill(REF)
    await win.getByLabel('Date they approved').fill('22-11-2026')
    const words = `I read \u201c22-11-2026\u201d as the date. Dates are written year first: write it as YYYY-MM-DD, for example ${localDay(new Date())}, so the approval is not confirmed.`
    await expect(win.getByLabel('Board approval not confirmed')).toContainText(words)
    await win.getByRole('button', { name: 'Record decision' }).click()
    await expect(win.getByText('Decision recorded by the Registrar')).toBeVisible()
    await expect(win.getByLabel('Receipt').getByLabel('Board approval not confirmed')).toContainText(words)
    await shot('d1-receipt-day-first')
    const kept = (await ok('sessions.get', { id })).decision
    expect(kept).toMatchObject({ status: 'WRITTEN', board: { confirmed: false } })
    expect(kept.board).not.toHaveProperty('date')
    expect(kept.board.problem).not.toContain('22-11-2026')
    expect(kept.board.problem).toContain('year first')
    await win.getByRole('button', { name: 'Session record' }).click()
    await expect(win.getByLabel('Receipt').getByLabel('Board approval not confirmed')).toBeVisible()
  })

  // B84 (David Reed, 2026-11-22): a reference of 129 to 200 characters passed the form, was written to the Registrar, and then
  // the event store refused it. The limit is 128, and the sidecar refuses a longer one before anything is written.
  test('a reference of 150 characters is refused cleanly with nothing recorded; 128 records and shows on the receipt', async () => {
    test.setTimeout(180_000)
    const id = await liveAtDecision('Board Long Reference')
    const inst = await ok('decision.preview', { id, outcome: 'approved', approver: 'Priya Nair, Business Owner', instructor_id: 'aigb-dreed' })
    const refused = await invoke('decision.record', { id, instruction: inst, board: { ref: 'x'.repeat(150), date: localDay(new Date()) } })
    expect(refused.ok).toBe(false)
    if (!refused.ok) expect(refused.error).toMatchObject({ code: 'bad_value', message: 'The reference to where the approval is is too long; keep it under 128 characters.' })
    expect((await ok('sessions.get', { id })).decision_state).toBe('none')  // no record was written
    expect((await ok('sessions.get', { id })).decision).toBeFalsy()
    // On the real screens: 129 is named and cannot be recorded; 128 is recorded and shown in full.
    await previewApproved('Board Long Reference')
    await win.getByLabel('Date they approved').fill(localDay(new Date()))
    await win.getByLabel('Where the approval is').fill('r'.repeat(129))
    await expect(win.getByText('The reference to where the approval is is too long; keep it under 128 characters.')).toBeVisible()
    await expect(win.getByRole('button', { name: 'Record decision' })).toBeDisabled()
    await win.getByLabel('Where the approval is').fill('r'.repeat(128))
    await win.getByRole('button', { name: 'Record decision' }).click()
    await expect(win.getByText('Decision recorded by the Registrar')).toBeVisible()
    await expect(win.getByLabel('Receipt').getByText(/^Board approval confirmed/)).toContainText('r'.repeat(128))
    await shot('e1-receipt-reference-128')
    const kept = (await ok('sessions.get', { id })).decision
    expect(kept).toMatchObject({ status: 'WRITTEN', board: { confirmed: true } })
    expect(kept.board.ref).toBe('r'.repeat(128))
  })

  test('a practice run, on the same app, asks for nothing and keeps nothing', async () => {
    test.setTimeout(180_000)
    const s = await ok('sessions.create', { product: 'Board Practice', requester: COMPLETE.requester, business_line: 'Finance', operator: 'O. Operator', door: 'interview', rehearsal: true })
    for (let i = 1; i <= 10; i++) await ok('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: COMPLETE.answers[`q${i}`], mode: 'guided' })
    await ok('sessions.advance', { id: s.id, to: 'brief' })
    await ok('sufficiency.review', { id: s.id })
    const st = await whenEnded(() => ok('sufficiency.state', { id: s.id }))
    for (const f of st.followups as { id: string }[]) await ok('sufficiency.answerFollowup', { id: s.id, followup_id: f.id, text: null })
    await ok('sessions.advance', { id: s.id, to: 'decision' })
    await previewApproved('Board Practice')
    await expect(win.getByText('Practice run: no approval needed.')).toBeVisible()
    await expect(win.getByLabel('Where the approval is')).toHaveCount(0)
    await win.getByRole('button', { name: 'Record decision' }).click()
    await expect(win.getByText('Decision recorded by the Registrar')).toBeVisible()
    await expect(win.getByLabel('Receipt').getByLabel('Board approval not confirmed')).toHaveCount(0)
    expect((await ok('sessions.get', { id: s.id })).decision).not.toHaveProperty('board')
  })

  test('called no model but the stand-in, and only the live checks that fail before a reason is given', () => {
    const calls = denied(home) as { argv: string[] }[]
    // Five real sessions, each check refused twice. On Windows the stand-in is a .py file, which cannot be run as the claude
    // command there, so its refusals are not logged (the other specs only ever expect an empty log): 0 or 10 is right there.
    if (process.platform === 'win32') expect([0, 10]).toContain(calls.length)
    else expect(calls).toHaveLength(10)
    expect(calls.every((c) => c.argv.includes('-p'))).toBe(true)
  })
})
