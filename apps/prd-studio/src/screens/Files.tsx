// Stop 6: your files (design record §6). One summary sentence, the conditions the
// draft ran under, an Indigo rule, then a directory board grouped by who reads each
// file (Save offers only each file's formats); the quality checks; the decisions
// still owed, each with an owner; and the shared-folder row. A rehearsal is never shared.
import { useEffect, useState } from 'react'
import { FilePlus2, FolderInput, IdCard } from 'lucide-react'
import type { FileEntry, Params, RunFiles } from '../../shared/bridge'
import { useApp } from '../app/context'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { Checks } from './results/Checks'
import { draftLabel, exampleNote, formatsOf, groupByReader, isFolder, isIntake, summarySentence } from './results/files'
import { listed, plural } from './results/format'
import { SaveMenu, type SaveFormat } from './results/SaveMenu'
import { IntakeToggle, ShareDialog } from './results/ShareDialog'
import { FieldError, InlineStatus, PageHead, Watermark } from './results/ui'
import { Viewer } from './results/Viewer'

type Said = { ok: boolean; text: string }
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

  useEffect(() => {
    bridge.invoke('files.list', { id: s.id }).then(setData, (e: { message?: string }) => setFailure(e.message ?? 'The files could not be listed. Open this stop again.'))
  }, [bridge, s.id])
  // The watermark follows how the draft was made (files.list mode), not the session's flag.
  const rehearsal = data ? data.mode === 'rehearsal' : s.rehearsal
  const conditions = data?.decision?.conditions

  const save = async (key: string, params: Params<'exports.save'>): Promise<Said> => {
    let result: Said
    try {
      const r = await bridge.invoke('exports.save', params)
      result = r.saved ? { ok: true, text: `Saved to ${r.folder ?? 'the folder you chose'} as ${r.name}.` } : { ok: false, text: 'Not saved: the save was cancelled. Choose Save again when you’re ready.' }
    } catch (e) {
      result = { ok: false, text: (e as { message?: string }).message ?? 'Not saved. Try again.' }
    }
    setSaid((m) => ({ ...m, [key]: result }))
    return result
  }
  const saveFile = (f: FileEntry, format: SaveFormat) => save(f.id, { id: s.id, file_id: f.id, format })

  const pickFolder = async () => { const { picked: _, ...now } = await bridge.invoke('settings.pick', { field: 'shared_folder' }); setSettings(now) }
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
  if (viewing)
    return <Viewer file={viewing} rehearsal={rehearsal} formats={formatsOf(viewing)} reader={groups.find((g) => g.files.includes(viewing))?.label ?? ''} onBack={() => setViewing(undefined)} onSave={(f) => saveFile(viewing, f)} />

  return (
    <div className="max-w-[76rem]">
      {rehearsal && <Watermark />}
      <PageHead title="Your files" actions={<SaveMenu formats={['zip']} kind="primary" label="Save all files" onSave={() => void save('all', { id: s.id, bundle: 'all', format: 'zip', include_intake: zipIntake })} />} />
      {said['all'] && <Said said={said['all']} className="mt-3" />}
      {failure && <Band kind="error" className="mt-8">{failure}</Band>}
      {!data && !failure && <p aria-busy className="mt-6 text-ink-quiet">Listing your files…</p>}
      {data && (
        <>
          <p className="prose-measure mt-4">{summarySentence(data.summary, rehearsal)}</p>
          {rehearsal && <p className="prose-measure mt-3"><b className="text-anchor">These are example files.</b> {exampleNote(s.product, s.door)}</p>}
          {conditions && (
            <div className="mt-6 max-w-[48rem] border-l-4 border-anchor pl-4">
              <p className="text-ui font-bold text-anchor">Conditions from the decision</p>
              <p className="prose-measure mt-1 text-ui">“{conditions}”</p>
            </div>
          )}
          <div className="mt-6 max-w-[48rem] border-l-4 border-rule-strong pl-4">
            <p className="text-caption text-ink-quiet">{zipIntake ? 'Save all files makes one .zip of every file, the intake record included.' : 'Save all files makes one .zip of every file except the intake record.'}</p>
            <IntakeToggle className="mt-2" checked={zipIntake} onChange={setZipIntake} />
          </div>

          <div className="mt-8 border-t-4 border-anchor">
            {groups.map((g) => (
              <section key={g.role} aria-label={g.label} className="grid gap-x-8 border-b border-rule py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                <h2 className="text-ui font-bold text-anchor md:py-2.5">{g.label}</h2>
                <ul>
                  {g.files.map((f) => (
                    <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-rule not-first:border-t md:not-first:border-t-0">
                      <span className="min-w-0 py-2.5">
                        <span className="text-ui text-ink">{f.name}</span>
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
                        <Button kind="tertiary" aria-label={`Open ${f.name}`} onClick={() => setViewing(f)}>Open</Button>
                        {formatsOf(f).length > 0 && <SaveMenu formats={formatsOf(f)} what={f.name} onSave={(fmt) => void saveFile(f, fmt)} />}
                      </span>
                      {said[f.id] && <Said said={said[f.id]!} className="col-span-2 pb-2" />}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <Checks checks={data.checks} details={details} />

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

          <section aria-labelledby="share-heading" className="mt-16 grid gap-x-8 gap-y-3 border-t-4 border-anchor pt-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <h2 id="share-heading" className="flex items-center gap-2 text-ui font-bold text-anchor md:py-2.5"><FolderInput aria-hidden size={20} />Shared folder</h2>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <p className="min-w-0 py-2.5 text-ui break-all">{settings.shared_folder || 'Not set yet.'}</p>
                {rehearsal ? null : settings.shared_folder
                  ? <Button onClick={() => { setShareError(undefined); setSharing(true) }}>Copy to shared folder</Button>
                  : <Button onClick={() => void pickFolder()}>Choose a shared folder</Button>}
              </div>
              <p className="prose-measure text-caption text-ink-quiet">
                {rehearsal
                  ? 'A rehearsal is never copied to the shared folder: its content is canned. Make a live draft to share it.'
                  : 'The copy leaves out the transcript, your documents and, unless you include it, the intake record. You’ll see the list before anything is copied.'}
              </p>
              {shared && <InlineStatus className="mt-3">{shared}</InlineStatus>}
            </div>
          </section>

          {/* The route ends here: the next idea starts at Start, in a new session; this one stays under Sessions. */}
          <section aria-labelledby="next-heading" className="mt-16 border-t-4 border-anchor pt-6">
            <h2 id="next-heading" className="text-h2 font-bold text-anchor">Another PRD</h2>
            <p className="prose-measure mt-2">This session is kept with its files under Sessions. The next idea starts a new session, with its own questions, decision and draft.</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button onClick={() => setView({ name: 'new' })}><FilePlus2 aria-hidden size={18} />Start another PRD</Button>
              <Button kind="tertiary" onClick={() => setView({ name: 'home' })}>Back to sessions</Button>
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
  return said.ok ? <InlineStatus className={className}>{said.text}</InlineStatus> : <div className={className}><FieldError>{said.text}</FieldError></div>
}
