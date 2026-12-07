// Stop 1: who is here, the recording notice, and the way in (design record §2, §4).
// A question-led chooser over a ruled comparison table, never three door cards.
// Creates the session as a rehearsal (D12) unless, in Working density and only where a live draft can run
// (preflight.live.ready), the operator chooses Live; then moves on to Tell us. The choice is the app's (startMode), so
// the route's Draft time follows it, and a line under the button says which it is and what it takes.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { CircleHelp, ClipboardList, FileUp, MessageSquareText, type LucideIcon } from 'lucide-react'
import type { Door, Preflight, Session } from '../../shared/bridge'
import { useApp } from '../app/context'
import { STOPS, stopIndex } from '../app/stops'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { listed, readable } from './intake/words'
import { modeLine, takes } from './results/effort'
import { when } from './results/format'
import { Choice as ModeChoice, PageHead, Rows } from './results/ui'

type Who = { requester: string; business_line: string; product: string; operator: string }

const FIELDS: { key: keyof Who; label: string; hint: string; missing: string }[] = [
  { key: 'requester', label: 'The person with the idea', hint: 'Their name, as it should appear on the record.', missing: 'the requester’s name' },
  { key: 'business_line', label: 'Their business line', hint: 'The part of the firm the idea is for.', missing: 'their business line' },
  { key: 'product', label: 'A working name for the idea', hint: 'Short is fine, like Project Meridian.', missing: 'a working name for the idea' },
  { key: 'operator', label: 'Operator', hint: 'You, at the keyboard. Filled in from Settings.', missing: 'your name as operator' }
]

export function Start() {
  const { view, session } = useApp()
  // From the route, inside a session: what was recorded at the start, and the way back to where the session is (D47).
  // Otherwise a new session's form, which would start another session.
  if (view.name === 'session') return session ? <StartedWith session={session} /> : <p aria-busy className="text-ink-quiet">Opening the session…</p>
  return <NewSession />
}

const WAY: Record<Door, string> = { interview: 'One question at a time', form: 'All on one page', document: 'From a document',
  combined: 'From a document, with the questions it leaves open' }

function StartedWith({ session: s }: { session: Session }) {
  const { setView } = useApp()
  return (
    <div className="max-w-[72rem]">
      <PageHead title="Start a PRD">
        <p className="prose-measure mt-4">Who was here when this session started, <span className="numerals">{when(s.created_at)}</span>, and how the idea came in. It is recorded, so it isn’t changed here.</p>
      </PageHead>
      <Rows className="mt-8 max-w-[56rem]" rows={[
        { label: 'The person with the idea', value: s.requester },
        { label: 'Their business line', value: s.business_line },
        { label: 'A working name for the idea', value: s.product },
        { label: 'Operator', value: s.operator },
        { label: 'Way in', value: WAY[s.door] },
        { label: 'How the full draft runs', value: s.rehearsal ? 'Rehearsal: a replay on stand-in models, so nothing is charged' : 'Live: the pinned models draft it for real' }
      ]} />
      <div className="mt-10"><Button kind="primary" onClick={() => setView({ name: 'session', id: s.id })}>Return to {STOPS[stopIndex(s.stop)]!.name}</Button></div>
    </div>
  )
}

function NewSession() {
  const { bridge, settings, view, goFrom, explain, startMode: mode, setStartMode: setMode, preflight: pre, refreshPreflight } = useApp()
  const [who, setWho] = useState<Who>({ requester: '', business_line: '', product: '', operator: settings.operator_name })
  const [written, setWritten] = useState<'yes' | 'no'>()
  const [pace, setPace] = useState<'interview' | 'form'>()
  const [problem, setProblem] = useState<string>()
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const door: Door | undefined = written === 'yes' ? 'document' : written === 'no' ? pace : undefined

  // The app's own preflight, asked again here so Live is offered as things are now (Claude Code signed in since launch).
  useEffect(() => { refreshPreflight() }, [refreshPreflight])

  const ways: { door: Door; name: string; icon: LucideIcon; need: string; flow: string }[] = [
    { door: 'interview', name: 'One question at a time', icon: MessageSquareText, need: 'The person with the idea beside you. About 5 minutes. Nothing written.', flow: 'The AI notice on its own screen, then questions 1 to 10, then the brief.' },
    { door: 'form', name: 'All on one page', icon: ClipboardList, need: 'The same ten questions, all visible. Good when the answers are already known, or for typing up an earlier conversation.', flow: 'The notice at the top. Blanks are recorded as “I don’t know”. Then the brief.' },
    { door: 'document', name: 'From a document', icon: FileUp, need: `A ${readable(pre?.extractors).list} file. Seconds to read.`, flow: 'Add the file and read it, see what it covers, then answer only the missing questions.' }
  ]

  async function start(e: FormEvent) {
    e.preventDefault()
    setTried(true)
    const missing = FIELDS.filter((f) => !who[f.key].trim())
    if (missing.length) {
      setProblem(`Add ${listed(missing.map((f) => f.missing))} to start the session.`)
      form.current?.querySelector<HTMLInputElement>(`#start-${missing[0]!.key}`)?.focus()
      return
    }
    if (!door) {
      setProblem(written === 'no' ? 'Choose one question at a time or all on one page, then start the session.' : 'Say whether anything is written down already, then start the session.')
      return
    }
    setProblem(undefined)
    setBusy(true)
    try {
      // "From a document" asks the questions the document leaves open, so it is the sidecar's combined door
      // (a document plus some of the ten questions, D15); its document door takes no answers at all.
      const s = await bridge.invoke('sessions.create', { ...who, door: door === 'document' ? 'combined' : door, rehearsal: !(offerLive && mode === 'live') })
      goFrom(view, { name: 'session', id: s.id })  // unless the user has gone back to Sessions meanwhile
    } catch (err) {
      setProblem((err as { message?: string }).message ?? 'The session could not be started. Try again; if it keeps failing, restart PRD Studio.')
      setBusy(false)
    }
  }

  const working = settings.density === 'working'
  const offerLive = working && !!pre?.live.ready
  // Live chosen, then no longer possible: the session, and the route, go back to Rehearsal.
  useEffect(() => { if (!offerLive && mode === 'live') setMode('rehearsal') }, [offerLive, mode, setMode])
  return (
    <form ref={form} noValidate onSubmit={start} className="max-w-[72rem]">
      <h1 className="text-display font-bold text-anchor">Start a PRD</h1>
      <p className="prose-measure mt-5">About a minute. Say who’s here, read the recording notice together, then choose how the idea comes in.</p>
      <Button kind="tertiary" className="mt-3 -ml-1" onClick={explain}><CircleHelp aria-hidden size={18} />What is a PRD?</Button>

      <section aria-labelledby="start-who" className="mt-12">
        <h2 id="start-who" className="text-h2 font-bold text-anchor">Who’s here</h2>
        <div className="mt-6 grid max-w-[52rem] gap-x-8 gap-y-6 md:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <label htmlFor={`start-${f.key}`} className="block font-bold text-ink">{f.label}</label>
              <p id={`start-${f.key}-hint`} className="text-caption text-ink-quiet">{f.hint}</p>
              <input
                id={`start-${f.key}`}
                value={who[f.key]}
                onChange={(e) => { setWho({ ...who, [f.key]: e.target.value }); setProblem(undefined) }}
                aria-describedby={`start-${f.key}-hint`}
                aria-invalid={tried && !who[f.key].trim() ? true : undefined}
                autoComplete="off"
                className="mt-2 block min-h-11 w-full rounded-control border border-rule-strong bg-white px-3 text-ui aria-invalid:border-alert aria-invalid:ring-1 aria-invalid:ring-alert"
              />
            </div>
          ))}
        </div>
        <Band kind="recording" className="mt-8 max-w-[52rem]">
          <p>
            This session is recorded on this computer. What {who.requester.trim() || 'the person with the idea'} says is kept word for word, and
            that transcript is their personal data. It stays here; how long it’s kept is for the Data Protection Officer to set.
          </p>
        </Band>
      </section>

      <fieldset className="mt-16">
        <legend className="text-question text-ink">Is anything written down already?</legend>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Choice name="written" checked={written === 'yes'} onChange={() => { setWritten('yes'); setProblem(undefined) }}>Yes, a document</Choice>
          <Choice name="written" checked={written === 'no'} onChange={() => { setWritten('no'); setProblem(undefined) }}>No, nothing yet</Choice>
        </div>
      </fieldset>
      {written === 'no' && (
        <fieldset className="mt-10">
          <legend className="text-question text-ink">One at a time, or all on one page?</legend>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Choice name="pace" checked={pace === 'interview'} onChange={() => { setPace('interview'); setProblem(undefined) }}>One at a time</Choice>
            <Choice name="pace" checked={pace === 'form'} onChange={() => { setPace('form'); setProblem(undefined) }}>All on one page</Choice>
          </div>
        </fieldset>
      )}

      <table className="mt-12 w-full border-t-4 border-anchor text-left">
        <caption className="pb-3 text-left text-h3 text-ink-quiet">The ways in</caption>
        <thead className="hidden md:table-header-group">
          <tr className="border-b border-rule-strong text-caption text-ink-quiet">
            <th scope="col" className="py-2 pr-6 pl-4 font-normal">Way in</th>
            <th scope="col" className="py-2 pr-6 pl-3 font-normal">What you’ll need</th>
            <th scope="col" className="py-2 pl-3 font-normal">How it goes</th>
          </tr>
        </thead>
        <tbody>
          {ways.map((w) => {
            const chosen = door === w.door || (written === 'no' && !pace && w.door !== 'document')
            return (
              <tr key={w.door} className={'block border-b border-l-4 border-b-rule py-4 md:table-row md:py-0 ' + (chosen ? 'border-l-link bg-surface-info-strong' : 'border-l-transparent')}>
                <th scope="row" className="block px-3 align-top font-bold text-anchor md:table-cell md:w-[19rem] md:py-4 md:pr-6">
                  <span className="flex items-center gap-2"><w.icon aria-hidden size={20} className="shrink-0" />{w.name}{chosen && <span className="sr-only"> (your choice)</span>}</span>
                </th>
                <Cell label="What you’ll need">{w.need}</Cell>
                <Cell label="How it goes">{w.flow}</Cell>
              </tr>
            )
          })}
        </tbody>
      </table>

      {offerLive ? (
        <fieldset className="mt-12 max-w-[52rem]">
          <legend className="text-h3 text-ink-quiet">How the full draft runs</legend>
          <div className="mt-3 border-t border-rule">
            <ModeChoice name="mode" value="rehearsal" current={mode} onChoose={setMode} label="Rehearsal" means="A replay on stand-in models: no AI model runs and nothing is charged." />
            <ModeChoice name="mode" value="live" current={mode} onChoose={setMode} label="Live"
              means={`The pinned models draft it for real, once a named person approves it${liveTakes(pre)}. You confirm the time and cost before it starts.`} />
          </div>
        </fieldset>
      ) : (
        <div className="mt-10 space-y-2">
          <p className="prose-measure">This is a rehearsal session: the full draft will be a replay, so no AI model runs and nothing is charged.</p>
          {pre && (pre.live.ready
            ? <p className="prose-measure text-caption text-ink-quiet">A live draft can run on this computer. It is chosen here in Working density, set in Settings under Screen.</p>
            : <p className="prose-measure text-caption text-ink-quiet">A live draft can’t run on this computer yet. {pre.live.problems.join(' ')}</p>)}
        </div>
      )}
      <div className="mt-6">
        <Button kind="primary" type="submit" disabled={busy} className="w-full sm:w-auto" aria-describedby={offerLive ? 'start-mode' : undefined}>{busy ? 'Starting the session…' : 'Start the session'}</Button>
        {offerLive && <ModeLine id="start-mode" {...modeLine(mode, pre?.live.models.effort)} />}
        {problem && <Band kind="error" className="mt-4">{problem}</Band>}
      </div>
      <Band kind="after" className="mt-12">{STOPS[0]!.after}</Band>
    </form>
  )
}

function Choice({ name, checked, onChange, children }: { name: string; checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-control border border-rule-strong bg-white px-4 py-3 has-checked:border-link has-checked:bg-surface-info-strong has-checked:ring-1 has-checked:ring-link sm:min-w-[16rem]">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="size-5 shrink-0 accent-anchor" />
      <span className="font-bold text-anchor">{children}</span>
    </label>
  )
}

/** The mode the session will be, under its Start button: "Rehearsal: …" or "Live: …", all of it bold, one statement of
 *  what the full draft takes and costs (D57: only "Live:" was bold, so the time and cost read as small print). */
function ModeLine({ id, mode, rest }: { id: string; mode: string; rest: string }) {
  return <p id={id} data-mode-line className="prose-measure mt-3 text-ui font-bold text-anchor">{mode}: {rest}</p>
}

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <td className="block px-3 pt-2 align-top md:table-cell md:py-4 md:pr-6">
      <span className="block text-caption text-ink-quiet md:hidden">{label}</span>
      <span className="block prose-measure">{children}</span>
    </td>
  )
}

/** The live choice's time and cost, at the effort of the models file a live draft would use (D41). */
function liveTakes(pre?: Preflight): string {
  const e = pre?.live.models.effort
  const t = takes(e)
  return t ? `, at ${e!.level} effort: ${t}` : e?.level ? `, at ${e.level} effort, whose time and cost are not measured yet` : ''
}
