// Help (B7): the panel the Help button opens, from any screen. What a PRD is (the "What is a PRD?" panel's own words),
// the seven steps with their times (the route's), what each button does (every information bubble's words, from
// src/help/bubbles.ts, so the two never disagree), and the guides, which open here (B32): a guide replaces the contents
// until Back to Help. Read me first and How to install PRD Builder stay separate documents, being rewritten (TODO.md).
import { useEffect, useRef, useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import type { Facts } from '../../shared/bridge'
import { useApp } from '../app/context'
import { SETUP } from '../app/stops'
import { BUBBLES, type Bubble } from '../help/bubbles'
import { GUIDES, SEPARATE, type Guide } from '../help/guides'
import { aboveMedium, draftTime, holdsDocuments } from '../screens/results/effort'
import { Button } from './Button'
import { JumpToSummary } from './JumpToSummary'
import { PrdExplained } from './Explainer'
import { InfoBubble, PARTS, partLabel, WithBubble } from './InfoBubble'
import { Markdown } from './Markdown'
import { SidePanel } from './SidePanel'

/** Every bubble, grouped by where its control is, in the order bubbles.ts lists them. */
export function bubblesByPlace(): [string, Bubble[]][] {
  const places = new Map<string, Bubble[]>()
  for (const b of Object.values(BUBBLES) as Bubble[]) places.set(b.where, [...(places.get(b.where) ?? []), b])
  return [...places]
}

export function HelpPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { bridge, stops, liveEffort, session } = useApp()
  const [facts, setFacts] = useState<Facts | null>()
  const [reading, setReading] = useState<Guide>()
  // Where focus goes when a guide opens (its heading) and when it closes (the guide's name in the list).
  const back = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (open && facts === undefined) bridge.invoke('app.facts').then(setFacts, () => setFacts(null))
  }, [open, facts, bridge])
  useEffect(() => { if (!open) setReading(undefined) }, [open])  // Help opens on its contents each time
  useEffect(() => {
    if (reading) document.getElementById('help-guide')?.focus()
    else if (back.current) document.querySelector<HTMLElement>(`[data-guide="${back.current}"]`)?.focus()
  }, [reading])
  const steps = [SETUP, ...stops]
  // The Draft step's two times, a practice run's and a live draft's at the models file's effort (D41, review F-03).
  const live = !liveEffort ? '' : holdsDocuments(session) && liveEffort.documents
    ? `, and a live draft from the documents this session holds can take about twice as long`
    : liveEffort.expected
    ? `, and ${draftTime(false, liveEffort).phrase} as a live draft at ${liveEffort.level} effort`
    : aboveMedium(liveEffort.level) ? `; a live draft’s time is not yet measured at ${liveEffort.level} effort, so expect more than at medium effort`
      : `; a live draft’s time is not measured yet at ${liveEffort.level ? `${liveEffort.level} effort` : 'Claude Code’s own effort'}`

  return (
    <SidePanel open={open} onClose={onClose} title="Help">
      {(titleId) => reading ? (
        <article aria-labelledby="help-guide">
          <WithBubble id="help.back" className="-ml-1">
            <Button kind="tertiary" onClick={() => setReading(undefined)}><ChevronLeft aria-hidden size={18} />Back to Help</Button>
          </WithBubble>
          <h3 id="help-guide" tabIndex={-1} className="mt-4 text-h2 font-bold text-anchor">{reading.title}</h3>
          <Markdown text={reading.text} panel />
          <JumpToSummary id="help-guide-end" />
        </article>
      ) : (
        <>
          <section aria-labelledby={`${titleId}-prd`}>
            <h3 id={`${titleId}-prd`} className="text-h3 text-ink-quiet">What is a PRD?</h3>
            <div className="mt-3"><PrdExplained facts={facts} idBase={`${titleId}-prd`} level={4} /></div>
          </section>

          <section aria-labelledby={`${titleId}-steps`} className="mt-12">
            <h3 id={`${titleId}-steps`} className="text-h3 text-ink-quiet">The seven steps</h3>
            <ol className="mt-3 border-t-4 border-anchor">
              {steps.map((s, i) => (
                <li key={s.key} className="border-b border-rule py-3">
                  <p className="text-ui"><span className="font-bold text-anchor">{i + 1}. {s.name}</span><span className="text-ink-quiet"> — {s.time}</span></p>
                  <p className="text-caption text-ink">{s.after}</p>
                </li>
              ))}
            </ol>
            <p className="prose-measure mt-3 text-caption text-ink">
              The full draft takes {draftTime(true).short.toLowerCase()} as a practice run{live}.
            </p>
          </section>

          <section aria-labelledby={`${titleId}-buttons`} className="mt-12">
            <h3 id={`${titleId}-buttons`} className="text-h3 text-ink-quiet">What each button does</h3>
            <p className="prose-measure mt-2 text-caption text-ink-quiet">The same words as the information button beside each control.</p>
            {bubblesByPlace().map(([where, list]) => (
              <div key={where} className="mt-6">
                <h4 className="text-ui font-bold text-ink">{where}</h4>
                {list.map((b) => (
                  <div key={b.title} className="mt-3 border-t-2 border-anchor pt-2">
                    <p className="text-ui font-bold text-anchor">{b.title}</p>
                    <dl>
                      {PARTS.map((p) => (
                        <div key={p.key} className="mt-1">
                          <dt className="text-caption font-bold text-ink-quiet">{partLabel(b, p.key)}</dt>
                          <dd className="text-caption text-ink">{b[p.key]}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            ))}
          </section>

          <section aria-labelledby={`${titleId}-guides`} className="mt-12" data-bubble="help.guides">
            <div className="flex items-start gap-1">
              <h3 id={`${titleId}-guides`} className="text-h3 text-ink-quiet">Guides</h3>
              <InfoBubble id="help.guides" className="-mt-2" />
            </div>
            <ul className="mt-3 border-t border-rule">
              {GUIDES.map((g) => (
                <li key={g.id} className="border-b border-rule py-3">
                  <button type="button" data-guide={g.id} data-bubble-control="help.guides" onClick={() => { back.current = g.id; setReading(g) }}
                    className="text-left text-ui font-bold text-anchor underline decoration-link decoration-2 underline-offset-4">{g.title}</button>
                  <span className="block text-caption text-ink">{g.about}</span>
                </li>
              ))}
            </ul>
            <p className="prose-measure mt-3 text-caption text-ink-quiet">
              {SEPARATE.join(' and ')} come before you open PRD Builder, so they are separate documents. They are being rewritten for PRD Builder, in plain words.
            </p>
          </section>
        </>
      )}
    </SidePanel>
  )
}
