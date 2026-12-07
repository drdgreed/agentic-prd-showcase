// Settings (design record §3): the operator, the Registrar store (the app's own
// only, D23), the shared folder and models file (picked by a dialog, saved at
// once), the Sharing / Working switch, the cost ceiling (Working only), and about: which PRD Studio this is (D59).
import { useEffect, useState, type ReactNode } from 'react'
import type { Facts, Preflight, Settings as SettingsData } from '../../shared/bridge'
import { commitLine, versionLine } from '../../shared/version'
import { useApp } from '../app/context'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { checkSentence, effortSentence, expectedSentence } from './results/effort'
import { Choice, Field, InlineStatus, Rows } from './results/ui'

type Pickable = 'shared_folder' | 'models_file'

export function Settings() {
  const { bridge, settings, setSettings, details, preflight: pre, preflightFailed, refreshPreflight } = useApp()
  const [form, setForm] = useState({ operator_name: settings.operator_name, operator_role: settings.operator_role, ceiling: String(settings.cost_ceiling_tokens), density: settings.density })
  const [ceilingError, setCeilingError] = useState<string>()
  const [saved, setSaved] = useState(false)
  const [picked, setPicked] = useState<Partial<Record<Pickable, string>>>({})
  const [error, setError] = useState<string>()
  const [facts, setFacts] = useState<Facts | null>()
  const set = (patch: Partial<typeof form>) => { setForm((f) => ({ ...f, ...patch })); setSaved(false) }

  // The app's one preflight (review L4), asked again on opening so Settings says how things are now.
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
  // Back to PRD Studio's own models file (D37): the setting is emptied, which the sidecar reads as its own file. The
  // status uses the button's verb (design record §10): "Use PRD Studio’s own" → "Using PRD Studio’s own models file."
  const useOwn = async () => {
    setError(undefined)
    try {
      setSettings(await bridge.invoke('settings.set', { models_file: '' }))
      refreshPreflight()
      setPicked((p) => ({ ...p, models_file: 'Using PRD Studio’s own models file.' }))
    } catch (e) { setError((e as { message?: string }).message ?? 'The models file was not changed. Try again.') }
  }
  const save = async () => {
    const ceiling = Number(form.ceiling.replace(/[,\s]/g, ''))
    if (form.density === 'working' && (!Number.isInteger(ceiling) || ceiling <= 0)) {
      setCeilingError('Type a whole number of tokens, for example 1500000.')
      return document.getElementById('settings-ceiling')?.focus()
    }
    setCeilingError(undefined)
    setError(undefined)
    try {
      const patch: Partial<SettingsData> = { operator_name: form.operator_name.trim(), operator_role: form.operator_role.trim(), density: form.density }
      if (form.density === 'working') patch.cost_ceiling_tokens = ceiling
      setSettings(await bridge.invoke('settings.set', patch))
      setSaved(true)
    } catch (e) { setError((e as { message?: string }).message ?? 'Settings were not saved. Try again.') }
  }

  // Until the preflight answers, "…"; if it cannot, "Not known yet." rather than "…" for ever (review L9).
  const waiting = preflightFailed && !pre ? 'Not known yet.' : '…'
  const reads = pre ? ['Markdown (.md)', ...(pre.extractors.docx ? ['Word (.docx)'] : []), ...(pre.extractors.pdf ? ['PDF (.pdf) with text, not scans'] : [])].join(', ') : waiting
  return (
    <div className="max-w-[76rem]">
      {/* Back to sessions is the app's own, above every screen but Sessions (D47). */}
      <h1 className="text-h1 font-bold text-anchor">Settings</h1>
      <p className="prose-measure mt-3">These apply to every session on this computer.</p>

      <form className="mt-10 border-t-4 border-anchor" noValidate onSubmit={(e) => { e.preventDefault(); void save() }}>
        <Row title="You, the operator" note="Each session records who typed. The approver is named separately at each decision.">
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Name" autoComplete="name" value={form.operator_name} onChange={(v) => set({ operator_name: v })} />
            <Field label="Role" value={form.operator_role} onChange={(v) => set({ operator_role: v })} />
          </div>
        </Row>
        <Row title="Registrar store" note="Where the Registrar seals each gate decision.">
          <p className="text-ui">The app’s own store, on this computer.</p>
          <p className="prose-measure mt-1 text-caption text-ink-quiet">It is the only store, and it can’t be changed here: the repository’s registry is not used while EX-02 stands.</p>
          {details && <p className="mt-1 text-caption break-all text-ink-quiet">{settings.registrar_store}</p>}
        </Row>
        <Row title="Shared folder" note="Only finished files are copied there, and only when you ask.">
          <Picked value={settings.shared_folder || 'Not set yet.'} button="Choose a folder" onPick={() => void pick('shared_folder', 'Shared folder chosen and saved.')} status={picked.shared_folder} />
        </Row>
        <Row title="Models file" note="The pinned models a live draft uses. PRD Studio has its own; a file you choose replaces it. A rehearsal uses stand-in models.">
          <Picked value={settings.models_file || ownModels(live?.models, waiting)} button="Choose a file" onPick={() => void pick('models_file', 'Models file chosen and saved.')} status={picked.models_file}
            reset={settings.models_file ? { label: 'Use PRD Studio’s own', onReset: () => void useOwn() } : undefined} />
          {live && <p className="prose-measure mt-3 text-ui">{effortSentence(live.models.effort)} {expectedSentence(live.models.effort)} {checkSentence(live.models.effort)}</p>}
          {live && (
            <p className="prose-measure mt-3 text-caption text-ink-quiet">
              {live.ready ? 'A live draft can run on this computer. Choose Live on the Start screen, in Working density.' : `A live draft can’t run on this computer yet. ${live.problems.join(' ')}`}
            </p>
          )}
        </Row>
        <Row title="Screen">
          <fieldset>
            <legend className="sr-only">Sharing or Working</legend>
            <div className="border-t border-rule">
              <Choice name="density" value="sharing" current={form.density} onChoose={(v) => set({ density: v })} label="Sharing" means="Larger 18px text, technical detail hidden. For a screen the requester reads with you." />
              <Choice name="density" value="working" current={form.density} onChoose={(v) => set({ density: v })} label="Working" means="16px text. The Details switch shows technical detail, and the cost ceiling can be changed." />
            </div>
          </fieldset>
        </Row>
        {form.density === 'working' && (
          <Row title="Cost ceiling" note="A live run stops by itself when it has used this many tokens.">
            <Field inputId="settings-ceiling" label="Tokens" value={form.ceiling} onChange={(v) => set({ ceiling: v })} error={ceilingError} className="max-w-xs" />
          </Row>
        )}
        <div className="border-b border-rule py-6 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-x-8">
          <div className="md:col-start-2">
            {error && <Band kind="error" className="mb-4">{error}</Band>}
            <Button kind="primary" type="submit">Save settings</Button>
            {saved && <InlineStatus className="mt-3">Settings saved.</InlineStatus>}
          </div>
        </div>
      </form>

      <section aria-labelledby="about" className="mt-16">
        <h2 id="about" className="text-h2 font-bold text-anchor">About</h2>
        {/* Which copy this is, so two builds can be told apart (D59): package.json's version and the build's date; the
            commit it was built from under Details. */}
        <p className="mt-4 text-ui">{versionLine()}</p>
        {details && commitLine() && <p className="mt-1 text-caption text-ink-quiet">{commitLine()}</p>}
        <Rows className="mt-4 max-w-[56rem]" rows={[
          { label: 'Python helper', value: pre ? `Python ${pre.python.version}${pre.yaml ? ', with PyYAML' : ', without PyYAML'}` : waiting },
          { label: 'Claude command line', value: pre ? (pre.claude.ok ? `Found${pre.claude.version ? `, version ${pre.claude.version}` : ''}` : 'Not found. Rehearsals still work; a live run needs it.') : waiting },
          { label: 'Reads', value: pre && !pre.extractors.pdf ? `${reads}. Reading .pdf needs pypdf, which isn’t installed for this Python.` : reads },
          { label: 'Counts, read from the code', value: facts ? `${facts.questions} questions, ${facts.gates} quality checks (${facts.blocking_gates} must pass), ${facts.reader_questions} reader questions, ${facts.w0_checks} intake checks, ${facts.sections} sections` : facts === null ? 'Not known yet.' : '…' }
        ]} />
      </section>
    </div>
  )
}

/** The models file shown when none is chosen: PRD Studio's own (D37), with the model it pins. */
function ownModels(models: Preflight['live']['models'] | undefined, waiting: string): string {
  if (!models) return waiting
  if (!models.default) return 'Not set yet.'
  return models.ids.length ? `PRD Studio’s own: every stage pinned to ${models.ids.join(', ')}${models.review ? `; the check for missing information to ${models.review}` : ''}.` : 'PRD Studio’s own file is missing.'
}

function Row({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-8 gap-y-3 border-b border-rule py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div>
        <h2 className="text-ui font-bold text-anchor">{title}</h2>
        {note && <p className="prose-measure mt-1 text-caption text-ink-quiet">{note}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

/** A path chosen by a dialog, as the screens say it (the home folder as ~), the button that chooses it, and, where there
 *  is a default to go back to, a tertiary action that does. */
function Picked({ value, button, onPick, status, reset }: { value: string; button: string; onPick: () => void; status?: string; reset?: { label: string; onReset: () => void } }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="min-w-0 text-ui break-all">{value}</p>
        <span className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button onClick={onPick}>{button}</Button>
          {reset && <Button kind="tertiary" onClick={reset.onReset}>{reset.label}</Button>}
        </span>
      </div>
      {status && <InlineStatus className="mt-3">{status}</InlineStatus>}
    </>
  )
}
