import { _electron as electron, expect, test, type ElectronApplication, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, join, sep } from 'node:path'
import { appEnv, denied, whenEnded } from './env'
import { setUpFirst } from './firstrun'

// Launches the BUILT desktop app (npm run build first) with a throwaway PRD_BUILDER_HOME,
// checks the window is locked down the way D10/D19 require, then drives the REAL sidecar
// through window.prdBuilder exactly as the screens do, taking a screenshot at each step.
const APP_DIR = join(__dirname, '..')
const REPO = join(APP_DIR, '..', '..')
const SHOTS = join(APP_DIR, 'test-results', 'screens', 'electron')
// The version is package.json's (D59), read here from the file itself: a copy run from the repository says it as the
// installed app does (e2e/packaged.spec.ts).
const VERSION_RX = (JSON.parse(readFileSync(join(APP_DIR, 'package.json'), 'utf8')) as { version: string }).version.replace(/\./g, '\\.')
// The Python the app's sidecar uses too (it inherits PRD_BUILDER_PYTHON); CI may have it elsewhere.
const PY = process.env['PRD_BUILDER_PYTHON'] || '/usr/bin/python3'

// The source of truth for the notice and the answers is the agents' own code and fixture, read here independently.
const ART50 = execFileSync(PY, ['-B', '-c', 'import importlib.util as u,sys;sys.dont_write_bytecode=True;s=u.spec_from_file_location("iv",sys.argv[1]);m=u.module_from_spec(s);s.loader.exec_module(m);sys.stdout.write(m.ART50)', join(REPO, 'skills/assembler/scripts/interview.py')]).toString()
const COMPLETE = JSON.parse(execFileSync(PY, ['-B', '-c', 'import json,sys,yaml;print(json.dumps(yaml.load(open(sys.argv[1]),Loader=yaml.BaseLoader)))', join(REPO, 'skills/assembler/fixtures/requesters/complete.yaml')]).toString()) as { product: string; requester: string; answers: Record<string, string> }
const TRAP = join(REPO, 'skills/assembler/fixtures/synthetic-trap-source.md')

type Reply = { ok: true; result: any } | { ok: false; error: { code: string; message: string } }

/** A saved zip's entries and one entry's text, read by Python's zipfile (no npm zip library). */
const zipNames = (file: string): string[] => JSON.parse(execFileSync(PY, ['-B', '-c', 'import json,sys,zipfile;print(json.dumps(zipfile.ZipFile(sys.argv[1]).namelist()))', file]).toString())
const zipEntry = (file: string, name: string) => execFileSync(PY, ['-B', '-c', 'import sys,zipfile;sys.stdout.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]).decode())', file, name]).toString()
const unxml = (t: string) => t.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

let app: ElectronApplication
let win: Page
let home: string
let out: string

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
  await win.screenshot({ path: join(SHOTS, `${name}.png`) })
}

/** Open the Sessions home again so it re-reads the sidecar, then open a session by its name. */
async function openSession(product: string) {
  await win.reload()
  await win.getByRole('button', { name: product, exact: true }).click()
}

test.describe.serial('the desktop app', () => {
  test.beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), 'prd-builder-e2e-'))
    out = join(home, 'saved')
    mkdirSync(out)
    mkdirSync(SHOTS, { recursive: true })
    // A sanitised environment: the claude command is the checks' stand-in, which refuses every call (e2e/env.ts).
    app = await electron.launch({ args: [join(APP_DIR, 'out', 'main', 'index.js')], env: appEnv(home) })
    win = await app.firstWindow()
    await win.waitForLoadState('domcontentloaded')
    await setUpFirst(win)  // B7: a fresh PRD Builder opens on Set up
    await expect(win.getByRole('heading', { name: 'Start a PRD' })).toBeVisible({ timeout: 15_000 })
  })

  test.afterAll(async () => {
    if (app) {
      // Never wait on a dialog: if a run were still going, "Keep it running and quit" is chosen.
      await app.evaluate(({ dialog }) => { dialog.showMessageBox = (async () => ({ response: 1, checkboxChecked: false })) as never }).catch(() => undefined)
      await app.close().catch(() => undefined)
    }
    if (home) rmSync(home, { recursive: true, force: true })
  })

  test('opens a locked-down window on app:// with the CSP header and no Node', async () => {
    const prefs = await app.evaluate(() => (globalThis as Record<string, unknown>)['prdBuilderWebPreferences'])
    expect(prefs).toMatchObject({ contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true, webviewTag: false })
    expect(win.url()).toBe('app://prd-builder/index.html')
    const [response] = await Promise.all([win.waitForResponse((r) => r.url() === 'app://prd-builder/index.html'), win.reload()])
    expect(response.headers()['content-security-policy']).toBe("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
    expect(await win.evaluate(() => typeof (globalThis as { process?: unknown }).process)).toBe('undefined')
    expect(await win.evaluate(() => typeof (window as { require?: unknown }).require)).toBe('undefined')
    expect(await win.evaluate(() => typeof (window as { prdBuilder?: unknown }).prdBuilder)).toBe('object')
    // No network, no new windows, no navigating away, no permissions.
    expect(await win.evaluate(() => fetch('https://example.com/').then(() => 'reached', () => 'blocked'))).toBe('blocked')
    expect(await win.evaluate(() => window.open('https://example.com/') === null)).toBe(true)
    expect(await win.evaluate(() => navigator.permissions.query({ name: 'geolocation' as PermissionName }).then((p) => p.state))).not.toBe('granted')
    expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1)
    await expect(win.getByRole('heading', { name: 'Start a PRD' })).toBeVisible()
    // D44: this build is newer than its source, so nothing says to rebuild it.
    expect(await invoke('app.build')).toEqual({ ok: true, result: { stale: false } })
    await expect(win.getByText(/built before the latest changes/)).toHaveCount(0)
    await shot('01-home-empty')
    await win.evaluate(() => { window.location.href = 'https://example.com/' })
    await win.waitForTimeout(500)
    expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.webContents.getURL())).toBe('app://prd-builder/index.html')
    await win.reload() // Playwright keeps waiting on the navigation main refused; a reload settles it
    await expect(win.getByRole('heading', { name: 'Start a PRD' })).toBeVisible()
  })

  test('says which version it is, as the installed app does: on the home screen, in Settings and in its log (D59)', async () => {
    await expect(win.getByText(new RegExp(`^PRD Builder ${VERSION_RX}$`))).toBeVisible()
    await win.getByRole('button', { name: 'Change Set up' }).click()
    await expect(win.getByText(new RegExp(`^PRD Builder ${VERSION_RX}, built \\d{1,2} [A-Z][a-z]+ \\d{4}$`))).toBeVisible()
    await shot('01b-settings-version')
    expect(readFileSync(join(home, 'logs', 'main.log'), 'utf8'))
      .toMatch(new RegExp(`^\\S+ PRD Builder ${VERSION_RX}, built \\d{4}-\\d\\d-\\d\\dT[^ ]+Z( from commit [0-9a-f]{7,40})?; unpackaged$`, 'm'))
    await win.getByRole('button', { name: 'Back to sessions' }).click()
    await expect(win.getByRole('heading', { name: 'Start a PRD' })).toBeVisible()
  })

  test('refuses what is not on the contract', async () => {
    for (const m of ['files.path', 'exports.bundle', 'doors.ingestPreview']) {
      const r = await invoke(m, {})
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.error.code).toBe('not_allowed')
    }
    // The Registrar store is the app's own (D23): no dialog chooses it.
    expect(await invoke('settings.pick', { field: 'registrar_store' })).toMatchObject({ ok: false, error: { code: 'bad_params' } })
    const bad = await invoke('sessions.get', { id: '../etc' })
    expect(bad).toEqual({ ok: false, error: { code: 'bad_session', message: 'That is not a PRD Builder session id.' } })
  })

  test('Settings chooses a models file and goes back to PRD Builder’s own, through the real sidecar (D44)', async () => {
    // Under the home folder, so the check can fail: the path the sidecar keeps (its real path) is shown from ~ (review L6).
    const dir = mkdtempSync(join(homedir(), '.prd-builder-e2e-models-'))
    try {
      const file = join(dir, 'models.pinned.yaml')
      writeFileSync(file, readFileSync(join(APP_DIR, 'service', 'models.live.yaml')))
      await app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [p] })) as never }, file)
      const chosen = await ok('settings.pick', { field: 'models_file' })
      const home = process.platform === 'win32' ? '%USERPROFILE%' : '~'
      expect(chosen.models_file).toBe(`${home}${sep}${basename(dir)}${sep}models.pinned.yaml`)
      expect(chosen.models_file).not.toContain(homedir())
      expect(chosen.picked).toBe(true)
      // A cancelled dialog changes nothing and says so: picked is false (review of D48).
      await app.evaluate(({ dialog }) => { dialog.showOpenDialog = (async () => ({ canceled: true, filePaths: [] })) as never })
      expect(await ok('settings.pick', { field: 'models_file' })).toMatchObject({ picked: false, models_file: chosen.models_file })
      // The renderer never sets a path itself (D48): only the dialog's choice is kept.
      expect(await invoke('settings.set', { models_file: file })).toMatchObject({ ok: false, error: { code: 'pick_only' } })
      expect((await ok('app.preflight')).live.models.default).toBe(false)
      const own = await ok('settings.set', { models_file: '' })
      expect(own.models_file).toBe('')
      expect((await ok('app.preflight')).live.models).toMatchObject({ default: true, ids: ['claude-opus-5-5'], effort: { level: 'high', from: 'models' } })
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  test('walks the interview door through the real sidecar to a recorded decision', async () => {
    test.setTimeout(120_000)
    expect(await ok('app.facts')).toEqual({ questions: 10, reader_questions: 15, gates: 9, blocking_gates: 7, w0_checks: 15, sections: 24 })
    const pre = await ok('app.preflight')
    expect(pre).toMatchObject({ ok: true, python: { ok: true }, yaml: true, extractors: { md: true } })
    // D41, B78: PRD Builder's own models file pins high, and the real sidecar says so through the adapter: no figure at high,
    // the documents run (one measured run, at medium) through adapt.ts's whitelist.
    expect(pre.live.models.effort).toMatchObject({ level: 'high', from: 'models', documents: { quote_usd: 20, level: 'medium' } })
    expect(pre.live.models.effort.expected).toBeUndefined()
    const script = await ok('interview.script')
    expect(script.notice).toBe(ART50)
    expect(script.questions).toHaveLength(10)

    const s = await ok('sessions.create', { product: COMPLETE.product, requester: COMPLETE.requester, business_line: 'Finance', operator: 'O. Operator', door: 'interview', rehearsal: true })
    expect(s).toMatchObject({ product: 'Vendor Invoice Triage', door: 'interview', stop: 'tell', rehearsal: true, answers: [], sources: [] })
    expect(s.id).toMatch(/^[0-9a-f]{32}$/)
    await win.reload()
    await expect(win.getByRole('button', { name: COMPLETE.product, exact: true })).toBeVisible()
    await shot('02-home-with-session')
    await win.getByRole('button', { name: COMPLETE.product, exact: true }).click()
    await shot('03-session-created')

    let last
    for (let i = 1; i <= 10; i++) last = await ok('sessions.saveAnswer', { id: s.id, qid: `q${i}`, text: COMPLETE.answers[`q${i}`], mode: 'guided' })
    expect(last.answers).toHaveLength(10)
    expect(last.answers.map((a: { text: string }) => a.text)).toEqual(Object.values(COMPLETE.answers))

    const pv = await ok('sessions.preview', { id: s.id })
    expect(pv.brief_md.startsWith('# What you asked for — Vendor Invoice Triage')).toBe(true)
    expect(pv.packet_sha256).toMatch(/^[0-9a-f]{64}$/)
    expect(pv.needs.map((n: { kind: string }) => n.kind)).toEqual(['conditional', 'conditional', 'conditional', 'conditional', 'always', 'always', 'always', 'always'])
    writeFileSync(join(home, 'brief.md'), pv.brief_md)
    expect((await ok('sessions.advance', { id: s.id, to: 'brief' })).stop).toBe('brief')
    await openSession(COMPLETE.product)
    await shot('04-brief')
    // The gate before a decision (change sufficiency-threshold): the check for missing information, on the replay stub.
    expect(await invoke('sessions.advance', { id: s.id, to: 'decision' })).toMatchObject({ ok: false, error: { code: 'review_needed' } })
    expect(await ok('sufficiency.review', { id: s.id })).toMatchObject({ review: { state: 'running' } })  // in the background
    const st = await whenEnded(() => ok('sufficiency.state', { id: s.id }))
    expect(st).toMatchObject({ threshold: { met: true }, review: { state: 'current', mode: 'rehearsal', cost_usd: 0 } })
    expect(st.followups.map((f: { id: string }) => f.id)).toEqual(['F1', 'F2', 'F3'])
    await ok('sufficiency.answerFollowup', { id: s.id, followup_id: 'F1', text: 'It would breach the payment controls policy.' })
    await ok('sufficiency.answerFollowup', { id: s.id, followup_id: 'F2', text: null })
    expect((await ok('sufficiency.dismissFollowup', { id: s.id, followup_id: 'F3', reason: 'No figure exists yet.' })).gate).toEqual({ ok: true })
    const checked = await ok('sessions.preview', { id: s.id })  // the intake record now lists the follow-ups
    expect(checked.packet_md).toContain('[SRC operator dismissal F3]: No figure exists yet.')
    expect((await ok('sessions.advance', { id: s.id, to: 'decision' })).stop).toBe('decision')

    const inst = await ok('decision.preview', { id: s.id, outcome: 'approved', approver: 'C. Approver', instructor_id: 'B. Board-Member' })
    expect(inst).toMatchObject({ record_type: 'GATE', instructor_role: 'AI Governance Board', payload: { gate: 'Gate 0', outcome: 'approved', packet_sha256: checked.packet_sha256 } })
    expect(checked.packet_sha256).not.toBe(pv.packet_sha256)
    const receipt = await ok('decision.record', { id: s.id, instruction: inst })
    expect(receipt).toMatchObject({ status: 'WRITTEN', outcome: 'approved', chain_ok: true })

    const after = await ok('sessions.get', { id: s.id })
    expect(after.decision).toEqual(receipt)
    const ev = await ok('sessions.events', { id: s.id })
    expect(ev.chain_ok).toBe(true)
    expect(ev.events.map((e: { kind: string }) => e.kind)).toEqual(['session_created', 'trace_bound', ...Array(10).fill('answer_recorded'), 'stop_changed', 'review_run',
      'followup_answered', 'followup_answered', 'followup_dismissed', 'stop_changed', 'decision_previewed', 'decision_recorded'])
    await openSession(COMPLETE.product)
    await shot('05-decision-recorded')
  })

  test('a document door: the dialog chooses the file, the sidecar reads it', async () => {
    test.setTimeout(120_000)
    const s = await ok('sessions.create', { product: 'Trap Source', requester: 'C. Requester', business_line: 'OCS', operator: 'O. Operator', door: 'document', rehearsal: true })
    await app.evaluate(({ dialog }, path) => { dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [path] })) as never }, TRAP)
    const withDoc = await ok('sessions.addSources', { id: s.id })
    expect(withDoc.sources).toHaveLength(1)
    expect(withDoc.sources[0]).toMatchObject({ id: 'inputs/01_synthetic-trap-source.md', name: 'synthetic-trap-source.md', role: 'input', personal: true, shareable: false })
    const pv = await ok('sessions.preview', { id: s.id })
    expect(pv.coverage).toMatchObject({ total: 24 })
    expect(pv.coverage.missing).toHaveLength(19)
    expect(pv.coverage.anomalies).toHaveLength(2)
    await app.evaluate(({ dialog }) => { dialog.showOpenDialog = (async () => ({ canceled: true, filePaths: [] })) as never })
    expect((await ok('sessions.addSources', { id: s.id })).sources).toHaveLength(1)
    const pptx = join(home, 'deck.pptx')
    writeFileSync(pptx, 'x')
    await app.evaluate(({ dialog }, path) => { dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [path] })) as never }, pptx)
    const refused = await invoke('sessions.addSources', { id: s.id })
    // The refusal names only what this Mac can read (preflight extractors).
    const reads = (await ok('app.preflight')).extractors as { docx: boolean; pdf: boolean }
    if (!reads.docx && !reads.pdf) expect(refused).toEqual({ ok: false, error: { code: 'unsupported_type', message: '“deck.pptx” is a .pptx file. On this Mac PRD Builder reads Markdown (.md) files. Save it as Markdown (.md), then add it again.' } })
    else expect(refused).toMatchObject({ ok: false, error: { code: 'unsupported_type', message: expect.stringMatching(/^“deck\.pptx” is a \.pptx file\. On this Mac PRD Builder reads /) } })
    await openSession('Trap Source')
    await shot('06-document-session')
  })

  test('the PDF and Word makers on the brief the sidecar made', async () => {
    test.setTimeout(60_000)
    const md = readFileSync(join(home, 'brief.md'), 'utf8')
    const pdf = Buffer.from(await app.evaluate(async (_e, text) => {
      const t = (globalThis as unknown as { prdBuilderTest: { pdf: (m: string, t: string, r: boolean) => Promise<Buffer> } }).prdBuilderTest
      return (await t.pdf(text, 'What you asked for — Vendor Invoice Triage', true)).toString('base64')
    }, md), 'base64')
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
    writeFileSync(join(SHOTS, '07-brief.pdf'), pdf)
    const docx = Buffer.from(await app.evaluate(async (_e, text) => {
      const t = (globalThis as unknown as { prdBuilderTest: { docx: (m: string, t: string) => Promise<Buffer> } }).prdBuilderTest
      return (await t.docx(text, 'Brief')).toString('base64')
    }, md), 'base64')
    expect(docx.subarray(0, 2).toString()).toBe('PK')
    expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1) // the print window is gone
  })

  test('runs, files and exports through the real sidecar', async () => {
    const probe = await invoke('runs.status', { id: '0'.repeat(32) })
    // Skips only on a sidecar without the runs module (feat/prd-builder-runs); it is merged on this branch.
    test.skip(!probe.ok && probe.error.code === 'unknown_method', 'runs/files/exports methods not in the sidecar on this branch yet')
    test.setTimeout(360_000)
    const s = (await ok('sessions.list')).find((x: { product: string }) => x.product === COMPLETE.product)
    expect((await ok('sessions.advance', { id: s.id, to: 'draft' })).stop).toBe('draft')
    await openSession(COMPLETE.product)
    // Listen as a screen would, on the page that stays open while the run goes.
    await win.evaluate(() => {
      const w = window as unknown as { prdBuilder: { on: (e: string, cb: (d: unknown) => void) => void }; heard: unknown[] }
      w.heard = []
      w.prdBuilder.on('run.progress', (d) => w.heard.push(['run.progress', d]))
      w.prdBuilder.on('run.ended', (d) => w.heard.push(['run.ended', d]))
    })
    const started = await ok('runs.start', { id: s.id, mode: 'rehearsal' })
    expect(started).toMatchObject({ mode: 'rehearsal', attempt: 1, status: 'RUNNING', effort: { level: 'medium', from: 'models' } })
    await shot('08-draft')
    await win.waitForFunction(() => (window as unknown as { heard: [string, unknown][] }).heard.some(([e]) => e === 'run.ended'), null, { timeout: 300_000 })
    const heard = await win.evaluate(() => (window as unknown as { heard: [string, unknown][] }).heard)
    const end = heard.find(([e]) => e === 'run.ended')![1] as { status: string; session_id?: string; note?: string; rows: { state: string }[] }
    expect(heard.filter(([e]) => e === 'run.progress').length).toBeGreaterThan(0)
    expect(end).toMatchObject({ session_id: s.id, status: 'COMPLETE', note: 'Complete — nothing submitted' })
    expect(end.rows.every((r) => r.state === 'done')).toBe(true)
    expect(readFileSync(join(home, 'logs', 'main.log'), 'utf8')).toMatch(/run active: sleep blocked[\s\S]*no run active: sleep allowed/)
    expect((await ok('sessions.advance', { id: s.id, to: 'files' })).stop).toBe('files')
    await openSession(COMPLETE.product)
    await shot('09-files')

    const files = await ok('files.list', { id: s.id })
    expect(files.summary).toMatchObject({ checks_passed: 9, checks_total: 9 })
    const brief = files.files.find((f: { name: string }) => f.name === 'Brief for the requester')
    const hub = files.files.find((f: { name: string }) => f.name.startsWith('PRD hub'))
    const folder = files.files.find((f: { name: string }) => f.name.startsWith('Machine spec folder'))
    // Save offers each file's own formats (files.list); the result says the folder, the home folder as ~.
    expect(brief.formats).toEqual(['md', 'pdf', 'docx'])
    expect(folder.formats).toEqual(['zip'])
    const where = (dir: string) => dir.split(homedir()).join('~')
    const saves: string[] = []
    const stubSave = (dest: string) => app.evaluate(({ dialog }, p) => {
      dialog.showSaveDialog = (async (...a: { defaultPath?: string }[]) => {
        (globalThis as Record<string, unknown>)['lastDefault'] = a[a.length - 1]?.defaultPath
        return { canceled: false, filePath: p }
      }) as never
    }, dest)
    const lastDefault = async () => String(await app.evaluate(() => (globalThis as Record<string, unknown>)['lastDefault'])).split(/[\\/]/).pop() ?? ''
    for (const format of ['md', 'pdf', 'docx']) {
      const dest = join(out, `brief.${format}`)
      await stubSave(dest)
      expect(await ok('exports.save', { id: s.id, file_id: brief.id, format })).toEqual({ saved: true, name: `brief.${format}`, folder: where(out) })
      saves.push(await lastDefault())
      expect(statSync(dest).size).toBeGreaterThan(0)
    }
    expect(saves).toEqual(['PRACTICE_RUN_Vendor_Invoice_Triage_brief.md', 'PRACTICE_RUN_Vendor_Invoice_Triage_brief.pdf', 'PRACTICE_RUN_Vendor_Invoice_Triage_brief.docx'])
    expect(readFileSync(join(out, 'brief.pdf')).subarray(0, 5).toString()).toBe('%PDF-')
    expect(readFileSync(join(out, 'brief.docx')).subarray(0, 2).toString()).toBe('PK')
    await stubSave(join(SHOTS, '10-hub.pdf'))
    expect(await ok('exports.save', { id: s.id, file_id: hub.id, format: 'pdf' })).toEqual({ saved: true, name: '10-hub.pdf', folder: where(SHOTS) })
    expect(await invoke('exports.save', { id: s.id, file_id: folder.id, format: 'md' })).toEqual({ ok: false, error: { code: 'format_not_offered', message: `“${folder.name}” can be saved as a zip, so it was not saved.` } })
    expect(await invoke('exports.save', { id: s.id, file_id: brief.id, format: 'zip' })).toMatchObject({ ok: false, error: { code: 'format_not_offered' } })
    await stubSave(join(out, 'm.zip'))
    expect(await ok('exports.save', { id: s.id, file_id: folder.id, format: 'zip' })).toMatchObject({ saved: true, name: 'm.zip' })
    expect(await lastDefault()).toMatch(/^PRACTICE_RUN_Vendor_Invoice_Triage_.*M\.zip$/)
    expect(zipNames(join(out, 'm.zip')).length).toBeGreaterThan(0)
    const zip = join(out, 'set.zip')
    await stubSave(zip)
    expect(await ok('exports.save', { id: s.id, bundle: 'set', format: 'zip' })).toEqual({ saved: true, name: 'set.zip', folder: where(out) })
    expect(await lastDefault()).toBe('PRACTICE_RUN_Vendor_Invoice_Triage_PRD_set.zip')
    expect(readFileSync(zip).subarray(0, 2).toString()).toBe('PK')
    // All the files: the intake record only when the operator switches it on (D22).
    for (const include_intake of [false, true]) {
      await stubSave(join(out, `all-${include_intake}.zip`))
      await ok('exports.save', { id: s.id, bundle: 'all', format: 'zip', ...(include_intake ? { include_intake } : {}) })
      expect(zipNames(join(out, `all-${include_intake}.zip`)).some((n) => n.endsWith('_W0_Packet.md')), `intake ${include_intake}`).toBe(include_intake)
    }
    await app.evaluate(({ dialog }) => { dialog.showSaveDialog = (async () => ({ canceled: true, filePath: '' })) as never })
    expect(await ok('exports.save', { id: s.id, file_id: brief.id, format: 'md' })).toEqual({ saved: false })

    // The shared folder is chosen in a dialog; a rehearsal is never copied there.
    const shared = mkdtempSync(join(tmpdir(), 'prd-builder-e2e-shared-'))
    try {
      await app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [p] })) as never }, shared)
      const settings = await ok('settings.pick', { field: 'shared_folder' })
      expect(settings.shared_folder.endsWith(basename(shared))).toBe(true)
      const share = await invoke('exports.share', { id: s.id })
      expect(share).toMatchObject({ ok: false, error: { code: 'rehearsal_not_shared' } })
    } finally {
      rmSync(shared, { recursive: true, force: true })
    }
    // The Word copy opens with the AI notice the viewer shows (files.read notice).
    const { notice } = await ok('files.read', { id: s.id, file_id: brief.id })
    expect(notice, 'files.read gives the notice (A11)').toBeTruthy()
    expect(unxml(zipEntry(join(out, 'brief.docx'), 'word/document.xml'))).toContain(notice.replace(/\s+/g, ' ').trim())

    // The logs name methods, codes and times only (governance M7): no names, answers, file names or home folder.
    const logs = ['main.log', 'sidecar.log'].map((n) => existsSync(join(home, 'logs', n)) ? readFileSync(join(home, 'logs', n), 'utf8') : '').join('\n')
    expect(logs).toMatch(/files\.list ok \d+ ms/)
    for (const t of [COMPLETE.requester, 'C. Approver', 'B. Board-Member', COMPLETE.answers['q1']!.slice(0, 40), 'brief.docx', 'deck.pptx', homedir() + sep]) expect(logs, t).not.toContain(t)
  })

  test('called no model: the claude command, the checks’ stand-in, was never asked', () => {
    expect(denied(home)).toEqual([])
  })
})

// D44: `npx electron .` runs whatever is in out/. When the source beside it is newer than that build, the screens say so.
// PRD_BUILDER_SOURCE_ROOT (unpackaged only) points the check at a copy of the source with a file changed after the build.
test.describe('a copy built before the latest changes', () => {
  test('says so on its screens, and how to rebuild', async () => {
    const stale = mkdtempSync(join(tmpdir(), 'prd-builder-stale-'))
    const source = mkdtempSync(join(tmpdir(), 'prd-builder-source-'))
    let other: ElectronApplication | undefined
    try {
      mkdirSync(join(source, 'src'), { recursive: true })
      writeFileSync(join(source, 'src', 'changed.tsx'), '// changed after the build\n')
      other = await electron.launch({ args: [join(APP_DIR, 'out', 'main', 'index.js')], env: appEnv(stale, { PRD_BUILDER_SOURCE_ROOT: source }) })
      const page = await other.firstWindow()
      await setUpFirst(page, 20_000)  // B7: a fresh PRD Builder opens on Set up
      await expect(page.getByRole('heading', { name: 'Start a PRD' })).toBeVisible({ timeout: 20_000 })
      const band = page.getByRole('alert').filter({ hasText: 'built before the latest changes' })
      await expect(band).toHaveText('This copy of PRD Builder was built before the latest changes. Quit, then in Terminal, in apps/prd-builder, run npm start.')
      await page.screenshot({ path: join(SHOTS, '00-old-build.png') })
    } finally {
      await other?.close().catch(() => undefined)
      rmSync(stale, { recursive: true, force: true })
      rmSync(source, { recursive: true, force: true })
    }
  })
})
