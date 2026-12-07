// Stop 6: your files (design record §6). One summary sentence, the conditions the
// draft ran under, an Indigo rule, then a directory board grouped by who reads each
// file (Save offers only each file's formats); the quality checks; the decisions
// still owed, each with an owner; and the shared-folder row. A rehearsal is never shared.
// B2: a rehearsal is called a practice run on this screen.
import { useEffect, useState } from 'react'
import { ChevronDown, FilePlus2, FolderInput, IdCard } from 'lucide-react'
import type { FileEntry, Params, RunFiles } from '../../shared/bridge'
import { useApp } from '../app/context'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { InfoBubble, WithBubble } from '../components/InfoBubble'
import type { BubbleId } from '../help/bubbles'
import { Checks } from './results/Checks'
import { draftLabel, exampleNote, formatsOf, groupByReader, isFolder, isIntake, summarySentence } from './results/files'
import { listed, plural } from './results/format'
import { SaveMenu, type SaveFormat } from './results/SaveMenu'
import { IntakeToggle, ShareDialog } from './results/ShareDialog'
import { FieldError, InlineStatus, PageHead, Watermark } from './results/ui'
import { Viewer } from './results/Viewer'

type Said = { ok: boolean; text: string; busy?: boolean }

// B49 (David, 2026-10-27): every file has a bubble saying exactly what it is, by the sidecar's own names (files.py).
const FILE_BUBBLE: Record<string, BubbleId> = {
  'Brief for the requester': 'file.brief', 'Decision memo': 'file.memo', 'Gates view': 'file.gatesView',
  'Gate report (every check in full)': 'file.gateReport', 'Catalog page': 'file.catalog', 'Index of the set': 'file.index',
  'PRD hub (H0–H14)': 'file.hub', 'Design record (S1)': 'file.s1', 'Evaluation specification (S2)': 'file.s2',
  'Identity, access and security (S3)': 'file.s3', 'Risk, jurisdiction and compliance (S4)': 'file.s4', 'Operations (S5)': 'file.s5',
  'Iteration and change record (S6)': 'file.s6', 'Machine spec folder (M)': 'file.m', 'Harness binding': 'file.harness',
  'Reader test results': 'file.readerResults', 'Reader’s answers': 'file.readerAnswers', "Reader's answers": 'file.readerAnswers',
  'Run summary': 'file.runSummary', 'Intake record (W0 packet)': 'file.intake'
}
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

export function Files() {
  const { bridge, session, settings, setSettings, details, setView } = useApp()
  const s = session!
  const [data, setData] = useState<RunFiles>()
  const [failure, setFailure] = useState<string>()
  const [viewing, setViewing] = useState<FileEntry>()
  const [zipIntake, setZipIntake] = useState(false)
  const [said, setSaid] = useState<Record<string, Said>>({})
  const [sharing, setSharing] = useState(false)
  const [includeIntake, setIncludeIntake] = useState(false)
  const [busy, setBusy] = useState(false)
  const [shareError, setShareError] = useState<string>()
  const [shared, setShared] = useState<string>()
  const [folderError, setFolderError] = useState<string>()

  useEffect(() => {
    bridge.invoke('files.list', { id: s.id }).then(setData, (e: { message?: string }) => setFailure(e.message ?? 'The files could not be listed. Open this stop again.'))
  }, [bridge, s.id])
  // The watermark follows how the draft was made (files.list mode), not the session's flag.
  const rehearsal = data ? data.mode === 'rehearsal' : s.rehearsal
  const conditions = data?.decision?.conditions

  const save = async (key: string, params: Params<'exports.save'>): Promise<Said> => {
    let result: Said
    // C-0096: a set is packaged into one .zip, so say what is happening while it is, and what happened when it is done.
    const zip = params.bundle && params.format === 'zip'
    if (params.bundle) setSaid((m) => ({ ...m, [key]: { ok: true, busy: true, text: zip ? 'Packaging your files into one .zip file…' : `Putting the PRD set into one ${params.format === 'pdf' ? 'PDF' : 'Word'} document…` } }))
    try {
      const r = await bridge.invoke('exports.save', params)
      result = r.saved ? { ok: true, text: params.bundle && zip ? `Done. Your files are packaged in ${r.name}, saved to ${r.folder ?? 'the folder you chose'}.` : `Saved to ${r.folder ?? 'the folder you chose'} as ${r.name}.${r.left_out?.length ? ` Left out because ${r.left_out.length === 1 ? 'it' : 'they'} could not be read or converted: ${r.left_out.join('; ')}.` : ''}` } : { ok: false, text: 'Not saved: the save was cancelled. Choose Save again when you’re ready.' }
    } catch (e) {
      result = { ok: false, text: (e as { message?: string }).message ?? 'Not saved. Try again.' }
    }
    setSaid((m) => ({ ...m, [key]: result }))
    return result
  }
  const saveFile = (f: FileEntry, format: SaveFormat) => save(f.id, { id: s.id, file_id: f.id, format })

  // B31 (David, 2026-10-26): a folder the sidecar refuses is said here, as on Set up; PRD Studio says nothing.
  const pickFolder = async () => {
    setFolderError(undefined)
    try {
      const { picked: _, ...now } = await bridge.invoke('settings.pick', { field: 'shared_folder' })
      setSettings(now)
    } catch (e) { setFolderError((e as { message?: string }).message ?? 'Nothing was chosen. Try again.') }
  }
  const copy = async () => {
    setBusy(true)
    setShareError(undefined)
    try {
      const r = await bridge.invoke('exports.share', { id: s.id, include_intake: includeIntake })
      setSharing(false)
      setShared(`Copied to shared folder: ${plural(r.count, 'file')} to ${r.dest}. Left out: ${listed(r.excluded.map(lower))}.`)
    } catch (e) {
      setShareError((e as { message?: string }).message ?? 'Nothing was copied. Try again.')
    } finally { setBusy(false) }
  }

  const groups = data ? groupByReader(data.files) : []
  const brief = data?.files.find((f) => f.name === 'Brief for the requester')
  // B49: which readers' files are shown; a group with a save's result to show is open too.
  const [shown, setShown] = useState<Set<string>>(new Set())
  const toggle = (role: string) => setShown((was) => { const now = new Set(was); if (now.has(role)) now.delete(role); else now.add(role); return now })
  if (viewing)
    return <Viewer file={viewing} rehearsal={rehearsal} checks={data?.checks} formats={formatsOf(viewing)} reader={groups.find((g) => g.files.includes(viewing))?.label ?? ''} onBack={() => setViewing(undefined)} onSave={(f) => saveFile(viewing, f)} />

  return (
    // The list's bubble is after the heading, and each file's Open and Save name it (B7); every other control has its own.
    <div className="max-w-[76rem]" data-bubble="files.list">
      {rehearsal && <Watermark />}
      <PageHead title="Your files" bubble="files.list" actions={<SaveMenu formats={['zip']} kind="primary" label="Save all files" bubble="files.saveAll" onSave={() => void save('all', { id: s.id, bundle: 'all', format: 'zip', include_intake: zipIntake })} />} />
      {said['all'] && <Said said={said['all']} className="mt-3" />}
      {failure && <Band kind="error" className="mt-8">{failure}</Band>}
      {!data && !failure && <p aria-busy className="mt-6 text-ink-quiet">Listing your files…</p>}
      {data && (
        <>
          <p className="prose-measure mt-4">{summarySentence(data.summary, rehearsal)}</p>
          {/* B49: the brief first, for business stakeholders. B53 (David, 2026-10-28): its link ends the sentence, in blue,
              bold and underlined. A div, not a p, since a bubble may not sit inside a p (B7). */}
          <div className="prose-measure mt-3">
            Start with the <b className="text-anchor">Brief for the requester</b>: it sets out the business side of the idea in plain words, what it would
            be, what it must never do and who decides next. It matters most to business stakeholders.
            {brief && <>{' '}<WithBubble id="files.openBrief" className="-my-2.5 align-baseline">
              <button type="button" onClick={() => setViewing(brief)}
                className="rounded-control font-bold text-link underline decoration-2 underline-offset-4 hover:decoration-anchor">Open the brief</button>
            </WithBubble></>}
          </div>
          {rehearsal && <p className="prose-measure mt-3"><b className="text-anchor">These are example files.</b> {exampleNote(s.product, s.door)}</p>}
          {conditions && (
            <div className="mt-6 max-w-[48rem] border-l-4 border-anchor pl-4">
              <p className="text-ui font-bold text-anchor">Conditions from the decision</p>
              <p className="prose-measure mt-1 text-ui">“{conditions}”</p>
            </div>
          )}
          <div className="mt-6 max-w-[48rem] border-l-4 border-rule-strong pl-4">
            <p className="text-caption text-ink-quiet">{zipIntake ? 'Save all files makes one .zip of every file, the intake record included.' : 'Save all files makes one .zip of every file except the intake record.'}</p>
            <IntakeToggle className="mt-2" bubble="files.withIntake" checked={zipIntake} onChange={setZipIntake} />
            {/* B67: the PRD set (index, hub, spokes, harness binding) as one Word or PDF document, in the set's order. */}
            <div className="mt-4 border-t border-rule pt-3">
            <div className="-ml-1 flex flex-wrap items-center gap-x-4 gap-y-1">
              <SaveMenu formats={['docx', 'pdf']} label="Save the PRD set as one document" bubble="files.saveSet" className="justify-start py-1 text-left"
                onSave={(fmt) => void save('set', { id: s.id, bundle: 'set', format: fmt })} />
            </div>
            <p className="text-caption text-ink-quiet">One Word document or one PDF of the PRD set, in the set’s order: a contents list first, then each file from a new page under its title. The intake record and the machine spec folder are left out.</p>
            {said['set'] && <Said said={said['set']} className="mt-2" />}
            </div>
            <p className="mt-4 border-t border-rule pt-3 text-caption text-ink-quiet">To read a file in Word or as a PDF, use Save beside it below: Word comes first in its list.</p>
          </div>

          {/* B49: each reader's files fold behind one link, so the page stays short; a save's result opens its group. */}
          <div className="mt-8 border-t-4 border-anchor">
            {groups.map((g) => {
              const open = shown.has(g.role) || g.files.some((f) => said[f.id])
              return (
              <section key={g.role} aria-label={g.label} className="grid gap-x-8 border-b border-rule py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                <h2 className="text-ui font-bold text-anchor md:py-2.5">{g.label}</h2>
                <div>
                <WithBubble id="files.group" className="-ml-1">
                  <Button kind="tertiary" aria-expanded={open} aria-controls={`files-${g.role}`} onClick={() => toggle(g.role)}>
                    {open ? (g.files.length === 1 ? 'Hide the file' : 'Hide the files') : g.files.length === 1 ? 'View the file' : `View the ${g.files.length} files`}
                    <ChevronDown aria-hidden size={18} className={'shrink-0 transition-transform' + (open ? ' rotate-180' : '')} />
                  </Button>
                </WithBubble>
                {open && <ul id={`files-${g.role}`}>
                  {g.files.map((f) => (
                    <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-rule not-first:border-t md:not-first:border-t-0">
                      <span className="min-w-0 py-2.5">
                        {FILE_BUBBLE[f.name]
                          ? <span data-bubble={FILE_BUBBLE[f.name]} className="inline-flex items-center gap-1"><span className="text-ui text-ink">{f.name}</span><InfoBubble id={FILE_BUBBLE[f.name]!} className="-my-2.5" /></span>
                          : <span className="text-ui text-ink">{f.name}</span>}
                        {f.personal && (
                          <span className="flex gap-1.5 text-caption text-ink-quiet">
                            <IdCard aria-hidden size={16} className="mt-0.5 shrink-0" />
                            {isIntake(f) ? 'Personal data: it names the requester and quotes their answers. Left out of the shared copy unless you include it.' : 'Personal data. Stays on this computer.'}
                          </span>
                        )}
                        {isFolder(f) && <span className="block text-caption text-ink-quiet">A folder of files: it saves as one .zip file.</span>}
                        {f.partial && <span className="block text-caption font-bold text-ink">{draftLabel(f) ? `${draftLabel(f)}: from a draft that stopped before it finished.` : 'From a draft that stopped before it finished.'}</span>}
                      </span>
                      <span className="-mr-1 flex items-center gap-4">
                        <Button data-bubble-control="files.list" kind="tertiary" aria-label={`Open ${f.name}`} onClick={() => setViewing(f)}>Open</Button>
                        {formatsOf(f).length > 0 && <SaveMenu formats={formatsOf(f)} what={f.name} region="files.list" onSave={(fmt) => void saveFile(f, fmt)} />}
                      </span>
                      {said[f.id] && <Said said={said[f.id]!} className="col-span-2 pb-2" />}
                    </li>
                  ))}
                </ul>}
                </div>
              </section>
              )
            })}
          </div>

          <Checks checks={data.checks} details={details}
            onOpenReport={(() => { const r = data.files.find((f) => f.kind === 'json' && /gate report/i.test(f.name)); return r ? () => setViewing(r) : undefined })()} />

          <section aria-labelledby="owed-heading" className="mt-16">
            <h2 id="owed-heading" className="text-h2 font-bold text-anchor">Decisions still owed ({data.owed.length})</h2>
            {data.owed.length === 0 ? (
              <p className="prose-measure mt-3">None. Every question the draft raised has an answer.</p>
            ) : (
              <ol className="mt-4 border-t border-rule">
                {data.owed.map((o, i) => (
                  <li key={o.question} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-b border-rule py-3 md:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)] md:gap-x-8">
                    <span className="numerals text-ink-quiet">{i + 1}</span>
                    <span className="text-ui font-bold text-anchor">{o.question}</span>
                    <span className="col-start-2 text-ui md:col-start-auto">Closed by: {o.owner}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* B49 (David, 2026-10-27): what happens next, from the workflow (README, W1 to W7): the set goes to the AI
              Product Owner for review; it is ready for development once the reviews are signed. PRD Builder records only
              the first decision, so it never says the reviews are done. B50: a practice run lists the same steps, as what
              a live run would go on to; the alpha is drafted from the machine spec (M is read by agents and CI). */}
          <section aria-labelledby="after-heading" className="mt-16 border-t-4 border-anchor pt-6">
            <h2 id="after-heading" className="text-h2 font-bold text-anchor">What happens next</h2>
            {rehearsal ? (
              <>
                <p className="prose-measure mt-3"><b className="text-anchor">A practice run goes no further.</b> Its files are an example. Start a live session to make a PRD set that goes to the AI Product Owner for review.</p>
                <p className="prose-measure mt-4">If this were a live run, these steps would follow:</p>
              </>
            ) : (
              <p className="prose-measure mt-3 text-h3 font-bold text-anchor">Your PRD set is complete and goes to the AI Product Owner for review.</p>
            )}
            <ol className={`${rehearsal ? 'mt-3' : 'mt-5'} max-w-[56rem] list-decimal space-y-3 pl-6 text-ui`}>
              {data.owed.length > 0 && <li>The {data.owed.length === 1 ? 'decision still owed is closed by the person' : `${data.owed.length} decisions still owed are closed by the people`} named above.</li>}
              <li>The AI Product Owner, the Eval Owner and the AI Risk Officer review the PRD hub. The AI Governance Board approves the design (Gate 1), the Eval Owner accepts the evaluation specification, and the AI Security Reviewer approves the harness binding (Gate 2).</li>
              <li><b className="text-anchor">Then it is ready for development:</b> an AI coding agent drafts the alpha from the machine spec, under the harness, and engineering checks the evidence.</li>
              <li>The alpha is evaluated and red-teamed before it is deployed (Gates 3 and 4), and your business line’s owner accepts the outcome.</li>
            </ol>
            {!rehearsal && <p className="prose-measure mt-4 text-ui">What you can expect: the AI Product Owner tells you the date of each review. Nothing is built until those reviews are signed.</p>}
          </section>

          <section aria-labelledby="share-heading" className="mt-16 grid gap-x-8 gap-y-3 border-t-4 border-anchor pt-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <h2 id="share-heading" className="flex items-center gap-2 text-ui font-bold text-anchor md:py-2.5"><FolderInput aria-hidden size={20} />Shared folder</h2>
            <div>
              {/* The decision's conditions are said again where the set could leave the team, so Copy is not pressed without them in view. */}
              {conditions && !rehearsal && <p className="prose-measure mb-3 border-l-4 border-anchor pl-3 text-ui"><b className="text-anchor">Check first:</b> the decision’s conditions. “{conditions}”</p>}
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <p className="min-w-0 py-2.5 text-ui wrap-anywhere">{settings.shared_folder || 'Not set yet.'}</p>
                {rehearsal ? null : settings.shared_folder
                  ? <WithBubble id="files.copy"><Button onClick={() => { setShareError(undefined); setSharing(true) }}>Copy to shared folder</Button></WithBubble>
                  : <WithBubble id="files.choose"><Button onClick={() => void pickFolder()}>Choose a shared folder</Button></WithBubble>}
              </div>
              <p className="prose-measure text-caption text-ink-quiet">
                {rehearsal
                  ? 'A practice run is never copied to the shared folder: its content is canned. Make a live draft to share it.'
                  : 'The copy leaves out the transcript, your documents and, unless you include it, the intake record. You’ll see the list before anything is copied.'}
              </p>
              {folderError && <Band kind="error" className="mt-3">{folderError}</Band>}
              {shared && <InlineStatus className="mt-3">{shared}</InlineStatus>}
            </div>
          </section>

          {/* The route ends here: the next idea starts at Start, in a new session; this one stays under Sessions. */}
          <section aria-labelledby="next-heading" className="mt-16 border-t-4 border-anchor pt-6">
            <h2 id="next-heading" className="text-h2 font-bold text-anchor">Another PRD</h2>
            <p className="prose-measure mt-2">This session is kept with its files under Sessions. The next idea starts a new session, with its own questions, decision and draft.</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
              <WithBubble id="files.another"><Button onClick={() => setView({ name: 'new' })}><FilePlus2 aria-hidden size={18} />Start another PRD</Button></WithBubble>
              <WithBubble id="files.sessions"><Button kind="tertiary" onClick={() => setView({ name: 'home' })}>Back to sessions</Button></WithBubble>
            </div>
          </section>

          <ShareDialog
            open={sharing} folder={settings.shared_folder} includeIntake={includeIntake} setIncludeIntake={setIncludeIntake}
            busy={busy} error={shareError} onCopy={() => void copy()} onClose={() => setSharing(false)}
          />
        </>
      )}
    </div>
  )
}

function Said({ said, className = '' }: { said: Said; className?: string }) {
  if (said.busy) return <div className={className}><InlineStatus>{said.text}</InlineStatus><progress aria-label="Packaging your files" className="mt-2 block h-2 w-64 max-w-full accent-anchor" /></div>
  return said.ok ? <InlineStatus className={className}>{said.text}</InlineStatus> : <div className={className}><FieldError>{said.text}</FieldError></div>
}
