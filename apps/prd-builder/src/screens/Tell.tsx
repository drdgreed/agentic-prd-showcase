// Stop 2, Tell us: one question at a time, all on one page, or from a document with
// only the missing questions (design record §4). The four doors share one answer
// flow (screens/intake/); this file picks the door and loads the script. A session
// back here from a returned decision shows the approver's reason right after the AI
// notice, which always comes first; one looked at while its full draft runs says that a change here doesn't reach that
// draft (review of D60).
import { useEffect, useState } from 'react'
import type { Receipt, Script } from '../../shared/bridge'
import { useApp } from '../app/context'
import { STOPS, stopIndex } from '../app/stops'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { WithBubble } from '../components/InfoBubble'
import { FromDocument } from './intake/FromDocument'
import { Questions } from './intake/Questions'

export function Tell() {
  const { bridge, session, setView } = useApp()
  const [script, setScript] = useState<Script>()
  const [problem, setProblem] = useState<string>()
  // The way in is fixed while this screen is open: "Add the document" at question 10 makes the session combined (the
  // sidecar reads the document with the answers), and the questions carry on where they are.
  const [door] = useState(session?.door)
  // A full draft running for this session: it was started on the answers as they were then.
  const [drafting, setDrafting] = useState(false)
  useEffect(() => {
    if (!session || session.stop !== 'draft') return setDrafting(false)
    let live = true
    const id = session.id
    bridge.invoke('runs.status', { id }).then((r) => live && setDrafting(r?.status === 'RUNNING'), () => undefined)
    const off = bridge.on('run.ended', (r) => { if (!r.session_id || r.session_id === id) setDrafting(false) })
    return () => { live = false; off() }
  }, [bridge, session?.id, session?.stop])

  useEffect(() => {
    bridge.invoke('interview.script').then(setScript, (e: { message?: string }) =>
      setProblem(e?.message ?? 'The questions couldn’t be loaded. Restart PRD Builder; your session is kept.'))
  }, [bridge])

  if (problem) return <Band kind="error">{problem}</Band>
  if (!session || !script) return <p aria-busy className="text-ink-quiet">Opening the questions…</p>
  const way = door ?? session.door
  const fromDocument = way === 'document' || way === 'combined'
  const returned = session.stop === 'tell' && session.decision?.outcome === 'returned' ? session.decision : undefined
  const running = drafting
    ? <p role="status" className="prose-measure mt-6 border-l-4 border-anchor pl-4 text-ui text-ink">A full draft is running on the answers as they were when it started. A change made here doesn’t reach it: the answer is saved, and the next draft needs a new decision on it.</p>
    : undefined
  const banner = returned || running ? <>{returned && <Returned receipt={returned} />}{running}</> : undefined
  return (
    <div className="max-w-[72rem]">
      {fromDocument
        ? <FromDocument script={script} session={session} banner={banner} />
        : <Questions script={script} session={session} order={script.questions.map((q) => q.id)} start={way === 'form' ? 'form' : 'guided'} banner={banner} />}
      {/* Looked at again from a later stop, it returns there, as Start, the Brief and the Decision do (D60). Secondary:
          the screen's one primary stays Make the brief, which an answer changed here needs. */}
      {stopIndex(session.stop) > stopIndex('tell') && (
        <div className="mt-12">
          <WithBubble id="tell.return">
            <Button kind="secondary" onClick={() => setView({ name: 'session', id: session.id })}>Return to {STOPS[stopIndex(session.stop)]!.name}</Button>
          </WithBubble>
        </div>
      )}
      <Band kind="after" className="mt-16">{STOPS[1]!.after}</Band>
    </div>
  )
}

function Returned({ receipt }: { receipt: Receipt }) {
  const day = new Date(receipt.written_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <section aria-labelledby="returned-title" className="mt-8 border-l-4 border-anchor pl-4 sm:pl-6">
      {/* Not a heading: the page's h1 follows it. */}
      <p id="returned-title" className="text-h2 font-bold text-anchor">Returned to revise</p>
      <p className="prose-measure mt-2">The approver returned this on {day}{receipt.reason ? ', with this reason:' : '.'}</p>
      {receipt.reason && <blockquote className="prose-measure mt-2 text-ui font-bold text-ink">“{receipt.reason}”</blockquote>}
      <p className="prose-measure mt-3 text-ink-quiet">Revise the answers with the requester, make the brief again, then ask for a new decision.</p>
    </section>
  )
}
