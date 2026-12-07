// Stop 1: who is here, the recording notice, and the way in (design record §2, §4).
// A question-led chooser over a ruled comparison table, never three door cards.
// Creates the session as a rehearsal (D12) unless, only where a live draft can run (one density, B3)
// (preflight.live.ready), the operator chooses Live; then moves on to Tell us. The choice is the app's (startMode), so
// the route's Draft time follows it, and a line under the button says which it is and what it takes.
// B7: a bubble beside every control, and beside the line that says a session is a practice run. Each group is named
// by its question alone (aria-labelledby) and each box by its label, so a bubble's button is never part of a name. A
// bubble's panel is a block, so the questions are plain lines, not legends, and no bubble sits in a paragraph (T-04).
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { CircleHelp, ClipboardList, FileUp, MessageSquareText, Paperclip, type LucideIcon } from 'lucide-react'
import type { Door, Preflight, Session } from '../../shared/bridge'
import { useApp } from '../app/context'
import { STOPS, stopIndex } from '../app/stops'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { InfoBubble, WithBubble } from '../components/InfoBubble'
import type { BubbleId } from '../help/bubbles'
import { listed, readable } from './intake/words'
import { aboveMedium, hasDocuments, modeLine, takes } from './results/effort'
import { when } from './results/format'
import { Choice as ModeChoice, PageHead, Rows } from './results/ui'

type Who = { requester: string; business_line: string; product: string; operator: string }

const FIELDS: { key: keyof Who; label: string; hint: string; missing: string; bubble: BubbleId }[] = [
  { key: 'requester', label: 'The person with the idea', hint: 'Their name, as it should appear on the record.', missing: 'the requester’s name', bubble: 'start.requester' },
  { key: 'business_line', label: 'Their business line', hint: 'The part of the firm the idea is for.', missing: 'their business line', bubble: 'start.businessLine' },
  { key: 'product', label: 'A working name for the idea', hint: 'Short is fine, like Project Meridian.', missing: 'a working name for the idea', bubble: 'start.product' },
  { key: 'operator', label: 'Operator', hint: 'You, at the keyboard. Filled in from Set up.', missing: 'your name as operator', bubble: 'start.operator' }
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
        ...(s.decider ? [{ label: 'Who will decide', value: [s.decider, s.decider_role].filter(Boolean).join(', ') }] : []),
        { label: 'Way in', value: WAY[s.door] },
        { label: 'How the full draft runs', value: s.rehearsal ? 'Practice run: a replay on stand-in models, so nothing is charged' : 'Live: the pinned models draft it for real' }
      ]} />
      <div className="mt-10">
        <WithBubble id="start.return">
          <Button kind="primary" onClick={() => setView({ name: 'session', id: s.id })}>Return to {STOPS[stopIndex(s.stop)]!.name}</Button>
        </WithBubble>
      </div>
    </div>
  )
}

function NewSession() {
  const { bridge, settings, view, goFrom, explain, startMode: mode, setStartMode: setMode, preflight: pre, refreshPreflight } = useApp()
  const [who, setWho] = useState<Who>({ requester: '', business_line: '', product: '', operator: settings.operator_name })
  // B46: who will decide, if known now; optional, filled in at the Decision.
  const [decider, setDecider] = useState({ name: '', role: '' })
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
    { door: 'document', name: 'From a document', icon: FileUp, need: `A ${readable(pre?.extractors).list} file. Seconds to read.`, flow: 'Add the file here, then it is read and you see what it covers. Then only the missing questions are asked.' }
  ]

  /** The four boxes filled in? If not, says which are missing (and puts the cursor in the first) and returns false. */
  function whoIsHere(): boolean {
    setTried(true)
    const missing = FIELDS.filter((f) => !who[f.key].trim())
    if (!missing.length) return true
    setProblem(`Add ${listed(missing.map((f) => f.missing))} to start the session.`)
    form.current?.querySelector<HTMLInputElement>(`#start-${missing[0]!.key}`)?.focus()
    return false
  }

  // "From a document" asks the questions the document leaves open, so it is the sidecar's combined door
  // (a document plus some of the ten questions, D15); its document door takes no answers at all.
  const create = (d: Door) => bridge.invoke('sessions.create', { ...who, door: d === 'document' ? 'combined' : d, rehearsal: !(offerLive && mode === 'live'),
    ...(decider.name.trim() ? { decider: decider.name.trim() } : {}), ...(decider.role.trim() ? { decider_role: decider.role.trim() } : {}) })
  const failed = (err: unknown) => {
    setProblem((err as { message?: string }).message ?? 'The session could not be started. Try again; if it keeps failing, restart PRD Builder.')
    setBusy(false)
  }

  async function start(e: FormEvent) {
    e.preventDefault()
    if (!whoIsHere()) return
    if (!door) {
      setProblem(written === 'no' ? 'Choose one question at a time or all on one page, then start the session.' : 'Say whether anything is written down already, then start the session.')
      return
    }
    setProblem(undefined)
    setBusy(true)
    try {
      const s = await create(door)
      goFrom(view, { name: 'session', id: s.id })  // unless the user has gone back to Sessions meanwhile
    } catch (err) { failed(err) }
  }

  /** B78 (David, 2026-11-16, Start edit): "Yes, a document" adds it here. A document needs a session to be copied into, so
   *  the session is made now, at the first document, once Who's here is filled in; the same call as Start the session.
   *  The window is main's (the renderer never handles a path). Whatever it does, Tell us opens on the session: with the
   *  document added, to read it; with the window cancelled, on Tell us's own "No document added yet" and its Add a document button;
   *  with the file refused, the same, under the sidecar's reason for refusing it (the session is already made). */
  async function addDocument() {
    if (!whoIsHere()) return
    setProblem(undefined)
    setBusy(true)
    try {
      const s = await create('document')
      // A file the sidecar refuses (unreadable, a type it cannot read, too large) leaves the session made; Tell us says why.
      let why: string | undefined
      await bridge.invoke('sessions.addSources', { id: s.id }).catch((err: unknown) => { why = (err as { message?: string })?.message || 'The file could not be added.' })
      goFrom(view, { name: 'session', id: s.id, ...(why ? { notice: `Your session is started, but the document was not added. ${why}` } : {}) })
    } catch (err) { failed(err) }
  }

  // B3: one density, so Live is offered wherever a live draft can run (Set up says whether it can).
  const offerLive = !!pre?.live.ready
  // Live chosen, then no longer possible: the session, and the route, go back to Rehearsal.
  useEffect(() => { if (!offerLive && mode === 'live') setMode('rehearsal') }, [offerLive, mode, setMode])
  return (
    <form ref={form} noValidate onSubmit={start} className="max-w-[72rem]">
      <h1 className="text-display font-bold text-anchor">Start a PRD</h1>
      <p className="prose-measure mt-5">About a minute. Say who’s here, read the recording notice together, then choose how the idea comes in.</p>
      <WithBubble id="start.whatIsPrd" className="mt-3 -ml-1">
        <Button kind="tertiary" onClick={explain}><CircleHelp aria-hidden size={18} />What is a PRD?</Button>
      </WithBubble>

      <section aria-labelledby="start-who" className="mt-12">
        <h2 id="start-who" className="text-h2 font-bold text-anchor">Who’s here</h2>
        <div className="mt-6 grid max-w-[52rem] gap-x-8 gap-y-6 md:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.key} data-bubble={f.bubble}>
              <div className="flex items-center gap-1">
                <label htmlFor={`start-${f.key}`} className="block font-bold text-ink">{f.label}</label>
                <InfoBubble id={f.bubble} className="-my-2.5" />
              </div>
              <p id={`start-${f.key}-hint`} className="text-caption text-ink-quiet">{f.hint}</p>
              <input
                id={`start-${f.key}`}
                data-bubble-control={f.bubble}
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
        {/* B46 (David, 2026-10-27): who will decide, asked here so the Decision only confirms it. Optional. */}
        <div data-bubble="start.decider" className="mt-8 max-w-[52rem]">
          <div className="flex items-center gap-1">
            <h3 id="start-decider" className="font-bold text-ink">Who will decide</h3>
            <InfoBubble id="start.decider" className="-my-2.5" />
          </div>
          <p id="start-decider-hint" className="text-caption text-ink-quiet">Optional. If you know already, such as the owner of their business line. It’s filled in at the decision, where you can change it.</p>
          <div className="mt-2 grid gap-x-8 gap-y-4 md:grid-cols-2" role="group" aria-labelledby="start-decider" aria-describedby="start-decider-hint">
            {(['name', 'role'] as const).map((k) => (
              <div key={k}>
                <label htmlFor={`start-decider-${k}`} className="block text-ui text-ink">{k === 'name' ? 'Name' : 'Role'}</label>
                <input id={`start-decider-${k}`} data-bubble-control="start.decider" value={decider[k]} autoComplete="off"
                  onChange={(e) => setDecider({ ...decider, [k]: e.target.value })}
                  className="mt-1 block min-h-11 w-full rounded-control border border-rule-strong bg-white px-3 text-ui" />
              </div>
            ))}
          </div>
        </div>
        {/* B20 (David, 2026-10-26): it says that in a live session the AI models also read what is said. */}
        <Band kind="recording" className="mt-8 max-w-[52rem]">
          <p>
            This session is recorded on this computer. What {who.requester.trim() || 'the person with the idea'} says is kept word for word, and
            that transcript is their personal data. It is kept here; in a live session the AI models also read what they say, for
            the check and the draft. How long it’s kept is for the Data Protection Officer to set.
          </p>
        </Band>
      </section>

      <fieldset className="mt-16" data-bubble="start.written" aria-labelledby="start-written">
        <div className="text-question text-ink"><span id="start-written">Is anything written down already?</span><InfoBubble id="start.written" className="ml-1 -my-2 align-middle" /></div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Choice name="written" control="start.written" checked={written === 'yes'} onChange={() => { setWritten('yes'); setProblem(undefined) }}>Yes, a document</Choice>
          <Choice name="written" control="start.written" checked={written === 'no'} onChange={() => { setWritten('no'); setProblem(undefined) }}>No, nothing yet</Choice>
        </div>
      </fieldset>
      {written === 'yes' && (
        <section className="mt-10 max-w-[52rem]" aria-labelledby="start-document" data-bubble="start.addDocument">
          <h2 id="start-document" className="text-question text-ink">Add the document</h2>
          <p className="prose-measure mt-3">A window opens to choose the {readable(pre?.extractors).list} file. Add more than one if the idea is spread across them. PRD Builder then reads it, on this computer and without AI, and asks only the questions it leaves open.</p>
          <p className="prose-measure mt-2 text-caption text-ink-quiet">Adding the first document starts the session, so Who’s here has to be filled in first. If you choose no file, the session is still started, and you add one on the next page.</p>
          <div className="mt-4 flex items-center gap-1">
            <Button data-bubble-control="start.addDocument" kind="primary" disabled={busy} onClick={() => void addDocument()}><Paperclip aria-hidden size={18} />Add a document</Button>
            <InfoBubble id="start.addDocument" />
          </div>
        </section>
      )}
      {written === 'no' && (
        <fieldset className="mt-10" data-bubble="start.pace" aria-labelledby="start-pace">
          <div className="text-question text-ink"><span id="start-pace">One at a time, or all on one page?</span><InfoBubble id="start.pace" className="ml-1 -my-2 align-middle" /></div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Choice name="pace" control="start.pace" checked={pace === 'interview'} onChange={() => { setPace('interview'); setProblem(undefined) }}>One at a time</Choice>
            <Choice name="pace" control="start.pace" checked={pace === 'form'} onChange={() => { setPace('form'); setProblem(undefined) }}>All on one page</Choice>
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
          {ways.filter((w) => written === 'yes' ? w.door === 'document' : written === 'no' ? w.door !== 'document' : true).map((w) => {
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
        <fieldset className="mt-12 max-w-[52rem]" data-bubble="start.mode" aria-labelledby="start-how">
          <div className="text-h3 text-ink-quiet"><span id="start-how">How the full draft runs</span><InfoBubble id="start.mode" className="ml-1 -my-2 align-middle" /></div>
          <div className="mt-3 border-t border-rule">
            <ModeChoice name="mode" control="start.mode" value="rehearsal" current={mode} onChoose={setMode} label="Practice run" means="A replay on stand-in models: no AI model runs and nothing is charged." />
            <ModeChoice name="mode" control="start.mode" value="live" current={mode} onChoose={setMode} label="Live"
              means={`The pinned models draft it for real, once a named person approves it${liveTakes(pre, hasDocuments(door))}. You confirm the time and cost before it starts.`} />
          </div>
        </fieldset>
      ) : (
        <div className="mt-10 space-y-2" data-bubble="start.mode">
          <div className="prose-measure"><p className="inline">This is a practice run: the full draft will be a replay, so no AI model runs and nothing is charged.</p><InfoBubble id="start.mode" className="ml-1 -my-2 align-middle" /></div>
          {/* Live is offered wherever a live draft can run (B3), so here it cannot: say what it needs (review A-06). */}
          {pre && !pre.live.ready && <p className="prose-measure text-caption text-ink-quiet">A live draft can’t run on this computer yet. {pre.live.problems.join(' ')}</p>}
        </div>
      )}
      <div className="mt-6">
        {/* "Yes, a document": Add a document is the screen's only way forward (David, 2026-11-17), so Start the session is not shown. */}
        {written !== 'yes' && (
          <WithBubble id="start.start" className="w-full sm:w-auto">
            <Button kind="primary" type="submit" disabled={busy} className="w-full sm:w-auto" aria-describedby={offerLive ? 'start-mode' : undefined}>{busy ? 'Starting the session…' : 'Start the session'}</Button>
          </WithBubble>
        )}
        {offerLive && <ModeLine id="start-mode" {...modeLine(mode, pre?.live.models.effort, hasDocuments(door))} />}
        {problem && <Band kind="error" className="mt-4">{problem}</Band>}
      </div>
      <Band kind="after" className="mt-12">{STOPS[0]!.after}</Band>
    </form>
  )
}

function Choice({ name, control, checked, onChange, children }: { name: string; control: BubbleId; checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-control border border-rule-strong bg-white px-4 py-3 has-checked:border-link has-checked:bg-surface-info-strong has-checked:ring-1 has-checked:ring-link sm:min-w-[16rem]">
      <input type="radio" name={name} data-bubble-control={control} checked={checked} onChange={onChange} className="size-5 shrink-0 accent-anchor" />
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

/** The live choice's time and cost, at the effort of the models file a live draft would use (D41), for what the draft is
 *  made from (B78: documents, or answers only). */
function liveTakes(pre: Preflight | undefined, documents: boolean): string {
  const e = pre?.live.models.effort
  const t = takes(e, documents)
  if (t) return `, at ${e!.level} effort: ${t}`
  if (!e?.level) return ''
  return aboveMedium(e.level) ? `, at ${e.level} effort, not yet measured; expect more than at medium effort` : `, at ${e.level} effort, whose time and cost are not measured yet`
}
