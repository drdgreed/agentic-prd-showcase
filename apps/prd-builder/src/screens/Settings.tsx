// Set up (B7; PRD Studio's Settings, design record §3): the first of PRD Builder's seven steps. The app opens here until
// it is done, which is when the operator is named; Start a session comes back here until then. The operator, the
// Registrar store (the app's own only, D23), the shared folder and models file (picked by a dialog, saved at once),
// whether a live draft can run here, the cost ceiling, and about: which PRD Builder this is (D59). Every choice has its
// information bubble (src/help/bubbles.ts). One density (B3), so there is no Screen row and the ceiling always shows.
import { useEffect, useState, type ReactNode } from 'react'
import type { Facts, OwnerStatus, Preflight, Settings as SettingsData } from '../../shared/bridge'
import { commitLine, versionLine } from '../../shared/version'
import { useApp } from '../app/context'
import { isSetUp } from '../app/stops'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { InfoBubble, WithBubble } from '../components/InfoBubble'
import type { BubbleId } from '../help/bubbles'
import { ApproversList } from './results/ApproversList'
import { checkSentence, documentsSentence, effortSentence, expectedSentence } from './results/effort'
import { Field, FieldError, InlineStatus, Rows } from './results/ui'

type Pickable = 'shared_folder' | 'models_file'

// B71: the most a spending cap may be, in US dollars. The sidecar holds the same number (MAX_CAP_USD in service/runsettings.py);
// tests/bubble-facts.test.ts fails if the two differ.
export const MAX_CAP_USD = 25

export function Settings() {
  const { bridge, settings, setSettings, setView, details, preflight: pre, preflightFailed, refreshPreflight } = useApp()
  const [form, setForm] = useState({ operator_name: settings.operator_name, operator_role: settings.operator_role, board_member: settings.board_member ?? '', cap: String(settings.cost_cap_usd) })
  // The first time (no operator named yet), saving goes on to Sessions; afterwards it stays here and says it saved.
  const [firstRun] = useState(() => !isSetUp(settings))
  const [nameError, setNameError] = useState<string>()
  const [ceilingError, setCeilingError] = useState<string>()
  const [saved, setSaved] = useState(false)
  // Check again: checking, then checked only on a fresh answer, or failed (review D-03).
  const [check, setCheck] = useState<'checking' | 'checked' | 'failed'>()
  const [picked, setPicked] = useState<Partial<Record<Pickable, string>>>({})
  const [error, setError] = useState<string>()
  const [facts, setFacts] = useState<Facts | null>()
  const set = (patch: Partial<typeof form>) => { setForm((f) => ({ ...f, ...patch })); setSaved(false) }

  // The app's one preflight (review L4), asked again on opening so Set up says how things are now.
  useEffect(() => {
    refreshPreflight()
    bridge.invoke('app.facts').then(setFacts, () => setFacts(null))  // null: could not be read, so "Not known yet."
  }, [bridge, refreshPreflight])

  const live = pre?.live
  const pick = async (field: Pickable, done: string) => {
    setError(undefined)
    try {
      const { picked: chosen, ...now } = await bridge.invoke('settings.pick', { field })
      setSettings(now)
      // Cancelled: nothing changed, so nothing is said to have been chosen (review of D48).
      if (!chosen) return setPicked((p) => ({ ...p, [field]: undefined }))
      // A new models file can make a live draft possible, or not: ask again.
      if (field === 'models_file') refreshPreflight()
      setPicked((p) => ({ ...p, [field]: done }))
    } catch (e) { setError((e as { message?: string }).message ?? 'Nothing was chosen. Try again.') }
  }
  // Back to PRD Builder's own models file (D37): the setting is emptied, which the sidecar reads as its own file. The
  // status uses the button's verb (design record §10): "Use PRD Builder’s own" → "Using PRD Builder’s own models file."
  const useOwn = async () => {
    setError(undefined)
    try {
      setSettings(await bridge.invoke('settings.set', { models_file: '' }))
      refreshPreflight()
      setPicked((p) => ({ ...p, models_file: 'Using PRD Builder’s own models file.' }))
    } catch (e) { setError((e as { message?: string }).message ?? 'The models file was not changed. Try again.') }
  }
  const save = async () => {
    const cap = Number(form.cap.replace(/[$,\s]/g, ''))
    const name = form.operator_name.trim()
    // B7: Set up is done once the operator is named, so a name is needed to save.
    setNameError(name ? undefined : 'Type your name. Each session records who typed it in.')
    setCeilingError(cap > 0 && cap <= MAX_CAP_USD ? undefined : `Type an amount in dollars, more than 0 and up to ${MAX_CAP_USD}, for example 10.`)
    if (!name) return document.getElementById('setup-name')?.focus()
    if (!(cap > 0 && cap <= MAX_CAP_USD)) return document.getElementById('settings-ceiling')?.focus()
    setError(undefined)
    try {
      const patch: Partial<SettingsData> = { operator_name: name, operator_role: form.operator_role.trim(), board_member: form.board_member.trim(), cost_cap_usd: cap }
      setSettings(await bridge.invoke('settings.set', patch))
      if (firstRun) return setView({ name: 'home' })
      setSaved(true)
    } catch (e) { setError((e as { message?: string }).message ?? 'Settings were not saved. Try again.') }
  }

  // Until the preflight answers, "…"; if it cannot, "Not known yet." rather than "…" for ever (review L9).
  const waiting = preflightFailed && !pre ? 'Not known yet.' : '…'
  const reads = pre ? ['Markdown (.md)', ...(pre.extractors.docx ? ['Word (.docx)'] : []), ...(pre.extractors.pdf ? ['PDF (.pdf) with text, not scans'] : [])].join(', ') : waiting
  return (
    <div className="max-w-[76rem]">
      {/* Back to sessions is the app's own, above every screen but Sessions (D47). */}
      <h1 className="text-h1 font-bold text-anchor">Set up</h1>
      <p className="prose-measure mt-3">These apply to every session on this computer.</p>
      {firstRun && (
        <Band kind="after" className="mt-6 prose-measure">
          Welcome to PRD Builder. Before your first session, type your name below and save. The rest can wait: the
          information button beside each choice says what it does.
        </Band>
      )}

      <form className="mt-10 border-t-4 border-anchor" noValidate onSubmit={(e) => { e.preventDefault(); void save() }}>
        <Row title="You, the operator" bubble="setup.operator" note="Each session records who typed. Who decides is named for each session, at its start or at its decision.">
          {/* B78: items-end, so where the hint has to wrap under "Role" (a narrow row) the boxes still start on one line. */}
          <div className="grid gap-6 sm:grid-cols-2 sm:items-end">
            <Field inputId="setup-name" control="setup.operator" label="Name" autoComplete="name" value={form.operator_name} onChange={(v) => set({ operator_name: v })} error={nameError} />
            <Field control="setup.operator" label="Role" hint="Optional, such as AI Product Owner." hintBeside value={form.operator_role} onChange={(v) => set({ operator_role: v })} />
          </div>
        </Row>
        {/* B46 (David, 2026-10-27): the Board member who usually authorizes this operator's decisions, filled in at each
            decision, where it can be changed. Personal data: the sidecar keeps it with the operator's own name. */}
        <Row title="AI Governance Board member" bubble="setup.boardMember" note="The Board member who usually authorizes your decisions. It’s filled in at each decision, where you can change it.">
          <Field inputId="setup-board" control="setup.boardMember" label="Identifier" hint="Optional. As the Board uses it, such as aigb-dreed." value={form.board_member} onChange={(v) => set({ board_member: v })} className="max-w-md" />
        </Row>
        <Row title="Registrar store" note="Where the Registrar seals each gate decision.">
          <p className="text-ui">The app’s own store, on this computer.</p>
          <p className="prose-measure mt-1 text-caption text-ink-quiet">It is the only store, and it can’t be changed here.{details && ' The repository’s registry is not used while EX-02 stands.'}</p>
          {details && <p className="mt-1 text-caption break-all text-ink-quiet">{settings.registrar_store}</p>}
        </Row>
        <Row title="Shared folder" bubble="setup.sharedFolder" note="Only finished files are copied there, and only when you ask.">
          <Picked bubble="setup.sharedFolder" value={settings.shared_folder || 'Not set yet.'} button="Choose a folder" onPick={() => void pick('shared_folder', 'Shared folder chosen and saved.')} status={picked.shared_folder} />
        </Row>
        <Row title="Models file" bubble="setup.modelsFile" note="The pinned models a live draft uses. PRD Builder has its own; a file you choose replaces it. A practice run uses stand-in models.">
          <Picked bubble="setup.modelsFile" value={settings.models_file || ownModels(live?.models, waiting)} button="Choose a file" onPick={() => void pick('models_file', 'Models file chosen and saved.')} status={picked.models_file}
            reset={settings.models_file ? { label: 'Use PRD Builder’s own', onReset: () => void useOwn() } : undefined} />
          {live && <p className="prose-measure mt-3 text-ui">{effortSentence(live.models.effort)} {expectedSentence(live.models.effort)} {documentsSentence(live.models.effort)} {checkSentence(live.models.effort)}</p>}
        </Row>
        <Row title="Live drafts" bubble="setup.live" note="Whether a live draft can run on this computer.">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <p className="prose-measure min-w-0 text-ui">
              {live ? (live.ready ? 'A live draft can run on this computer. Choose Live on the Start screen.' : `A live draft can’t run on this computer yet. ${live.problems.join(' ')}`) : waiting}
            </p>
            <Button data-bubble-control="setup.live" disabled={check === 'checking'} onClick={() => { setCheck('checking'); void refreshPreflight().then((ok) => setCheck(ok ? 'checked' : 'failed')) }}>Check again</Button>
          </div>
          {check === 'checking' && <p role="status" className="mt-3 text-ui text-ink-quiet">Checking…</p>}
          {check === 'checked' && <InlineStatus className="mt-3">Checked again.</InlineStatus>}
          {check === 'failed' && <FieldError>The check didn’t answer, so what you see is from before. Try again in a moment; if it keeps failing, quit PRD Builder and open it again.</FieldError>}
        </Row>
        <Row title="Spending cap" bubble="setup.ceiling" note="A live draft stops by itself once its cost, at list price, reaches this amount.">
          <Field inputId="settings-ceiling" control="setup.ceiling" label="US dollars" hint={`More than 0, up to ${MAX_CAP_USD}. The cap starts at 10.`} value={form.cap} onChange={(v) => set({ cap: v })} error={ceilingError} className="max-w-xs" />
        </Row>
        <div className="border-b border-rule py-6 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-x-8">
          <div className="md:col-start-2">
            {error && <Band kind="error" className="mb-4">{error}</Band>}
            <WithBubble id="setup.save">
              <Button kind="primary" type="submit">{firstRun ? 'Save and continue' : 'Save settings'}</Button>
            </WithBubble>
            {saved && <InlineStatus className="mt-3">Settings saved.</InlineStatus>}
          </div>
        </div>
      </form>

      {/* B81 (David Reed, 2026-11-17): the authorised approvers. Apart from the form above: each change saves at once. */}
      <Row title="Approvers" bubble="setup.approvers" note="The people authorised to decide, which the Decision checks who decided against.">
        <ApproversList />
      </Row>

      <OwnerRow />

      <section aria-labelledby="about" className="mt-16">
        <h2 id="about" className="text-h2 font-bold text-anchor">About</h2>
        {/* Which copy this is, so two builds can be told apart (D59): package.json's version and the build's date; the
            commit it was built from under Details. */}
        <p className="mt-4 text-ui">{versionLine()}</p>
        {details && commitLine() && <p className="mt-1 text-caption text-ink-quiet">{commitLine()}</p>}
        <Rows className="mt-4 max-w-[56rem]" rows={[
          { label: 'Python helper', value: pre ? `Python ${pre.python.version}${pre.yaml ? ', with PyYAML' : ', without PyYAML'}` : waiting },
          { label: 'Claude command line', value: pre ? (pre.claude.ok ? `Found${pre.claude.version ? `, version ${pre.claude.version}` : ''}` : 'Not found. Practice runs still work; a live draft needs it.') : waiting },
          { label: 'Reads', value: pre && !pre.extractors.pdf ? `${reads}. Reading .pdf needs pypdf, which isn’t installed for this Python.` : reads },
          { label: 'Counts, read from the code', value: facts ? `${facts.questions} questions, ${facts.gates} quality checks (${facts.blocking_gates} must pass), ${facts.reader_questions} reader questions, ${facts.w0_checks} intake checks, ${facts.sections} sections` : facts === null ? 'Not known yet.' : '…' }
        ]} />
      </section>
    </div>
  )
}

/** The models file shown when none is chosen: PRD Builder's own (D37), with the model it pins. */
function ownModels(models: Preflight['live']['models'] | undefined, waiting: string): string {
  if (!models) return waiting
  if (!models.default) return 'Not set yet.'
  return models.ids.length ? `PRD Builder’s own: every stage pinned to ${models.ids.join(', ')}${models.review ? `; the check for missing information to ${models.review}` : ''}.` : 'PRD Builder’s own file is missing.'
}

/** A row of Set up: its title and note on the left, beside the title its bubble (one for the row's whole choice). */
function Row({ title, note, bubble, children }: { title: string; note?: string; bubble?: BubbleId; children: ReactNode }) {
  return (
    <section data-bubble={bubble} className="grid gap-x-8 gap-y-3 border-b border-rule py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div>
        <div className="flex items-start gap-1">
          <h2 className="text-ui font-bold text-anchor">{title}</h2>
          {bubble && <InfoBubble id={bubble} className="-mt-2.5" />}
        </div>
        {note && <p className="prose-measure mt-1 text-caption text-ink-quiet">{note}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

/** A path chosen by a dialog, as the screens say it (the home folder as ~), the button that chooses it, and, where there
 *  is a default to go back to, a tertiary action that does. */
function Picked({ bubble, value, button, onPick, status, reset }: { bubble: BubbleId; value: string; button: string; onPick: () => void; status?: string; reset?: { label: string; onReset: () => void } }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="min-w-0 text-ui break-all">{value}</p>
        <span className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button data-bubble-control={bubble} onClick={onPick}>{button}</Button>
          {reset && <Button data-bubble-control={bubble} kind="tertiary" onClick={reset.onReset}>{reset.label}</Button>}
        </span>
      </div>
      {status && <InlineStatus className="mt-3">{status}</InlineStatus>}
    </>
  )
}

/** B70: the owner passphrase, which lets only the owner delete sessions. Apart from the form above, so its fields and
 *  buttons act on their own and Enter in a passphrase box never saves the other settings. The passphrase goes to the
 *  sidecar and is not kept here; it is cleared from the boxes once used. */
function OwnerRow() {
  const { bridge } = useApp()
  const [owner, setOwner] = useState<OwnerStatus>()
  const [current, setCurrent] = useState('')
  const [fresh, setFresh] = useState('')
  const [error, setError] = useState<string>()
  const [done, setDone] = useState<string>()
  useEffect(() => { void bridge.invoke('owner.status').then(setOwner, () => setOwner(undefined)) }, [bridge])
  const run = async (call: () => Promise<OwnerStatus>, said: string) => {
    setError(undefined)
    setDone(undefined)
    try {
      setOwner(await call())
      setCurrent('')
      setFresh('')
      setDone(said)
    } catch (e) {
      setCurrent('')
      setFresh('')
      setError((e as { message?: string }).message ?? 'The owner passphrase was not changed. Try again.')
      void bridge.invoke('owner.status').then(setOwner, () => undefined)
    }
  }
  const has = owner?.has_passphrase === true
  return (
    <Row title="Owner" bubble="setup.owner" note="Only the owner can delete sessions. The passphrase protects that.">
      <form noValidate onSubmit={(e) => { e.preventDefault(); void run(() => bridge.invoke('owner.setPassphrase', has ? { passphrase: fresh, current } : { passphrase: fresh }), has ? 'Passphrase changed.' : 'Passphrase set. Deleting is unlocked until you lock it or close PRD Builder.') }}>
        <p className="prose-measure text-ui">
          {owner ? (has ? 'An owner passphrase is set.' : 'No owner passphrase is set yet, so nobody can delete a session.') : '…'}
          {owner?.unlocked ? ' Deleting is unlocked.' : ''}
        </p>
        <p className="prose-measure mt-2 text-caption text-ink-quiet">
          PRD Builder keeps only a scrambled form of the passphrase, on this computer. It can’t be recovered if you forget it: only someone
          with access to this computer’s PRD Builder data folder can reset it. The first passphrase needs no check, because this app is
          for one person on one computer; to change or remove it later, you type the current one. This guards against accidental or casual
          deletion. It does not protect against someone who can open the files on this computer.
        </p>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          {has && <Field control="setup.owner" label="Current passphrase" secret autoComplete="current-password" value={current} onChange={setCurrent} />}
          <Field control="setup.owner" label={has ? 'New passphrase' : 'Passphrase'} hint="8 to 200 characters." secret autoComplete="new-password" value={fresh} onChange={setFresh} />
        </div>
        {owner?.damaged && <Band kind="error" className="mt-4">The owner passphrase record is damaged and can’t be checked, so nobody can delete a session. To start again, close PRD Builder, then remove the owner_passphrase row from the settings table of prd-builder.db in PRD Builder’s data folder (a database tool is needed).</Band>}
        {error && <Band kind="error" className="mt-4">{error}</Band>}
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button data-bubble-control="setup.owner" type="submit" disabled={!owner || !fresh || (has && !current)}>{has ? 'Change passphrase' : 'Set passphrase'}</Button>
          {has && <Button data-bubble-control="setup.owner" kind="tertiary" disabled={!current} onClick={() => void run(() => bridge.invoke('owner.removePassphrase', { current }), 'Passphrase removed. Nobody can delete a session until you set another.')}>Remove passphrase</Button>}
          {owner?.unlocked && <Button data-bubble-control="setup.owner" kind="tertiary" onClick={() => void run(() => bridge.invoke('owner.lock'), 'Locked.')}>Lock</Button>}
        </div>
        {done && <InlineStatus className="mt-3">{done}</InlineStatus>}
      </form>
    </Row>
  )
}
