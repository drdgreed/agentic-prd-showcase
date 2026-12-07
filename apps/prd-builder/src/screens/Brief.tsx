// Stop 3, Brief (design record §2): the one-page brief for the interview doors, what
// the document covers for the document door, both for combined entry; then "What the
// full draft will need" — facts first, then conditionals, then the names still
// needed, shown [open]. The app never classifies (D21): it shows what the sidecar says.
// Then, before the decision (change sufficiency-threshold, D50): the information threshold, by the Assembler's rules, and
// the check for missing information with its follow-ups. "Record the decision" opens once the sidecar's gate passes.
// B7: a bubble beside every control, and beside the threshold, the check and the intake record's fold.
// B44 (David, 2026-10-27): for business users, in this order — the brief, then straight after it whether the answers are
// enough (compact: only what is short), the intake record folded behind a link (it opens in full in the Decision's
// record preview), what the full draft will need, and last the check for missing information. The page is "Your brief": the
// brief is one page, the screen is not.
import { useEffect, useMemo, useState } from 'react'
import { CircleDashed, Columns2, Globe, IdCard, Layers, Scale, Target, UserPlus, type LucideIcon } from 'lucide-react'
import type { Preview, Sufficiency } from '../../shared/bridge'
import { useApp } from '../app/context'
import { STOPS, stopIndex } from '../app/stops'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { WithBubble } from '../components/InfoBubble'
import { Markdown } from '../components/Markdown'
import { Flagged } from './intake/CoverageMap'
import { DecidedOn } from './results/DecidedOn'
import { forgetBrief, peekBrief } from './intake/handoff'
import { alwaysNames, iconFor, sortNeeds, type IconKey, type Need } from './intake/needs'
import { blockerOf, pointTo, sameBlocker, type Nudge } from './intake/pointTo'
import { CheckForMissing } from './intake/Review'
import { JumpToSummary } from '../components/JumpToSummary'
import { ThresholdPanel } from './intake/Threshold'
import { curly, MODEL_LINE } from './intake/words'

const ICON: Record<IconKey, LucideIcon> = { legal: Scale, personal: IdCard, where: Globe, sources: Columns2, reliability: Target, names: UserPlus, form: Layers, open: CircleDashed }

/** The agent's own "# Title" line becomes a heading under the page's h1, so the page keeps one h1. */
function split(md: string): { title?: string; body: string } {
  const m = /^#\s+(.+)\n/.exec(md.trimStart())
  return m ? { title: m[1]!.trim(), body: md.trimStart().slice(m[0].length) } : { body: md }
}

const seconds = (ms: number) => { const n = Math.max(1, Math.round(ms / 1000)); return `${n} second${n === 1 ? '' : 's'}` }

export function Brief() {
  const { bridge, session, refresh, view, goFrom, setView } = useApp()
  const id = session?.id ?? ''
  const made = useMemo(() => peekBrief(id), [id])
  const [preview, setPreview] = useState<Preview | undefined>(made?.preview)
  const [suf, setSuf] = useState<Sufficiency>()
  const [model, setModel] = useState<string>()
  const [problem, setProblem] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [nudge, setNudge] = useState<Nudge>()

  useEffect(() => { forgetBrief(id) }, [id])
  useEffect(() => {
    if (!id || preview) return
    bridge.invoke('sessions.preview', { id }).then(setPreview, (e: { message?: string }) =>
      setProblem(e?.message ?? 'The brief couldn’t be made. Go back to Tell us and make it again.'))
  }, [bridge, id, preview])
  useEffect(() => {
    if (!id) return
    bridge.invoke('sufficiency.state', { id }).then(setSuf, (e: { message?: string }) =>
      setProblem(e?.message ?? 'The information threshold couldn’t be read. Open the Brief again.'))
  }, [bridge, id])
  // A live check names the model it calls (the models file's review line).
  useEffect(() => {
    if (session && !session.rehearsal) bridge.invoke('app.preflight').then((p) => setModel(p.live.models.review), () => undefined)
  }, [bridge, session?.rehearsal])

  if (!session) return <p aria-busy className="text-ink-quiet">Opening the session…</p>
  if (!preview) return problem ? <Band kind="error">{problem}</Band> : <p aria-busy className="text-ink-quiet">Making the brief…</p>

  const brief = preview.brief_md ? split(preview.brief_md) : undefined
  const cov = preview.coverage
  const needs = sortNeeds(preview.needs)
  const past = stopIndex(session.stop) > stopIndex('decision')
  const editable = stopIndex(session.stop) <= stopIndex('decision')
  // One primary action: the check while it is still to run, else the decision (held until the gate passes).
  const checkFirst = !past && !!suf && editable && suf.threshold.met && ['none', 'stale', 'failed'].includes(suf.review.state)
  const held = !past && (!suf || !suf.gate.ok)
  /** "Record the decision" pressed while the gate is closed: go to what holds it and say there what to do (D57). */
  function pointToBlocker() {
    const to = blockerOf(suf)
    if (to.kind === 'held') pointTo(document.getElementById('brief-held'))
    else setNudge((n) => ({ to, at: (n?.at ?? 0) + 1 }))
  }
  /** A follow-up settled, the check run again or ended: the intake record lists them, so it is read again too. What the
   *  last press of the held button pointed at may have gone with it, so its line goes (review of D57). */
  const changed = (s: Sufficiency) => {
    setSuf(s)
    setNudge(undefined)
    bridge.invoke('sessions.preview', { id }).then(setPreview, () => undefined)
  }
  // Shown only while it still names what holds the decision.
  const shown = nudge && sameBlocker(blockerOf(suf), nudge.to) ? nudge : undefined
  // B44: whether the answers are enough, straight after the brief (or, with no brief, after what the document covers).
  const status = suf && (
    <ThresholdPanel suf={suf} compact bubble="brief.threshold" className="mt-8" onAnswer={editable ? () => setView({ name: 'session', id, stop: 'tell' }) : undefined}
      nudge={shown?.to.kind === 'threshold' ? { at: shown.at, line: shown.to.line } : undefined} />
  )

  async function decide() {
    setBusy(true)
    setProblem(undefined)
    try {
      // Brief → Decision is the sidecar's move; from a later stop this only goes back to it.
      if (session!.stop === 'brief') await bridge.invoke('sessions.advance', { id, to: 'decision' })
      await refresh()
      goFrom(view, { name: 'session', id })
    } catch (e) {
      setProblem((e as { message?: string })?.message ?? 'The session didn’t move on. Try again; your brief is kept.')
      setBusy(false)
    }
  }

  // Whichever title comes first is the page's h1.
  const title = (text: string, first: boolean) =>
    first ? <h1 className="text-h1 font-bold text-anchor">{text}</h1> : <h2 className="text-h1 font-bold text-anchor">{text}</h2>

  return (
    <div className="max-w-[72rem]">
      {brief && (
        <section aria-label="Your brief">
          {title('Your brief', true)}
          <p className="prose-measure mt-3 text-ink-quiet">
            {made && <span role="status" className="font-bold text-anchor">Brief made in {seconds(made.ms)}. </span>}
            Made by fixed rules from the answers to questions 1, 2 and 4, and it decides nothing. {MODEL_LINE}
          </p>
          <article aria-label="The brief" className="mt-8 border-l-4 border-anchor pl-5 sm:pl-8">
            {brief.title && <h2 className="text-h2 font-bold text-anchor">{brief.title}</h2>}
            <Markdown text={brief.body} />
          </article>
          {status}
          {preview.packet_md && <DecidedOn session={session} preview={preview} bubble="brief.intake" folded className="mt-8" />}
        </section>
      )}

      {/* B51 (David, 2026-10-28): Tell us has shown the coverage section by section, so the Brief keeps one line and the
          lines worded like an instruction; "What the go-ahead is on" is gone. */}
      {cov && (
        <section aria-label="What your document covers" className={brief ? 'mt-16' : ''}>
          {title('What your document covers', !brief)}
          <p className="prose-measure mt-3">
            {session.sources.length > 0 && <>From {session.sources.map((f) => f.name).join(', ')}. </>}
            It covers {cov.covered.length} of the {cov.total} sections a PRD needs; the draft marks the rest open unless an answer fills them.
          </p>
          <Flagged anomalies={cov.anomalies} />
          {!brief && status}
        </section>
      )}

      {/* With neither a brief nor what a document covers (its document taken out at the Brief, U-05), the status stands
          alone, so the held decision still has somewhere to point (review of B44). */}
      {!brief && !cov && status}

      <section aria-labelledby="needs-title" className="mt-16">
        <h2 id="needs-title" className="text-h2 font-bold text-anchor">What the full draft will need</h2>
        <p className="prose-measure mt-3">What follows from what was said, then what depends on the reviewers. Nothing here is a decision.</p>
        {needs.facts.length > 0 && <NeedList title="Because of what was said" items={needs.facts} />}
        {needs.conditionals.length > 0 && <NeedList title="Depending on what the reviewers find" items={needs.conditionals} />}
        {needs.always.length > 0 && <Names needs={needs.always} />}
      </section>

      {suf && <div className="mt-16"><CheckForMissing session={session} suf={suf} onChange={changed} primary={checkFirst} editable={editable} model={model} nudge={shown} /></div>}

      <div className="mt-12">
        {!checkFirst && (
          // Held until the gate passes: still focusable (aria-disabled), and a press goes to what holds it (D57).
          <WithBubble id={past ? 'brief.return' : 'brief.decide'} className="w-full sm:w-auto">
            <Button kind="primary" onClick={() => (held ? pointToBlocker() : void decide())} disabled={busy}
              aria-disabled={held || undefined} aria-describedby={held && suf ? 'brief-held' : undefined} className="w-full sm:w-auto">
              {past ? `Return to ${STOPS[stopIndex(session.stop)]!.name}` : 'Record the decision'}
            </Button>
          </WithBubble>
        )}
        {held && suf && !suf.gate.ok && <p id="brief-held" className="prose-measure mt-3 text-ink-quiet">
          {checkFirst ? 'Then the decision, once the check has run and each of its follow-up questions is settled.' : `The decision opens once this is done. ${curly(suf.gate.message)}`}
        </p>}
        {problem && <Band kind="error" className="mt-4">{problem}</Band>}
      </div>
      <Band kind="after" className="mt-12">{STOPS[2]!.after}</Band>
      <JumpToSummary id="brief-end" />
    </div>
  )
}

function NeedList({ title, items }: { title: string; items: Need[] }) {
  return (
    <section className="mt-8">
      <h3 className="text-h3 text-ink-quiet">{title}</h3>
      <ul className="mt-3 border-t border-rule">
        {items.map((n, i) => {
          const Icon = ICON[iconFor(n)]
          return (
            <li key={i} className="flex gap-4 border-b border-rule py-4">
              <Icon aria-hidden size={22} className="mt-0.5 shrink-0 text-anchor" />
              <p className="prose-measure">
                {n.because && <span className="block font-bold text-anchor">{n.because}</span>}
                <span className="block">{n.text}</span>
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** The names the draft always needs, one list, each [open]: the app never fills them in. */
function Names({ needs }: { needs: Need[] }) {
  const parsed = alwaysNames(needs)
  return (
    <>
    {parsed.other.length > 0 && <NeedList title="Always" items={parsed.other} />}
    {parsed.names.length > 0 && <section className="mt-8">
      <h3 className="text-h3 text-ink-quiet">Names still needed</h3>
      <ul className="mt-3 max-w-[40rem] border-t border-rule">
        {parsed.names.map((name) => (
          <li key={name} className="flex items-center gap-4 border-b border-rule py-3">
            <UserPlus aria-hidden size={22} className="shrink-0 text-anchor" />
            <span className="font-bold text-anchor">{name}</span>
            <span className="ml-auto text-ink-quiet">[open]</span>
          </li>
        ))}
      </ul>
      {parsed.rest && <p className="prose-measure mt-3 text-caption text-ink-quiet">{parsed.rest}</p>}
    </section>}
    </>
  )
}
