// What a document covers, under the four leader questions (design record §4). A
// solid mark for a covered section; a hollow one, with the question that fills it,
// for a missing one. The words say it too, so the marks are never the only signal.
import type { Coverage } from '../../../shared/bridge'
import { Band } from '../../components/Band'
import { groupCoverage } from './coverage'
import { INSTRUCTION, listed, qnum, shortName } from './words'

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

function fills(qs: string[], answered: string[]): string {
  if (qs.length === 0) return 'No question fills this; the draft marks it open.'
  if (qs.every((q) => answered.includes(q)))
    return qs.length === 1 ? `Your answer to question ${qnum(qs[0]!)} fills this.` : `Your answers to questions ${listed(qs.map((q) => String(qnum(q))))} fill this.`
  if (qs.length === 1) return `Question ${qnum(qs[0]!)} fills this (${lower(shortName(qs[0]!))}).`
  return `Questions ${listed(qs.map((q) => String(qnum(q))))} fill this.`
}

function Mark({ covered, className = 'mt-2' }: { covered: boolean; className?: string }) {
  return <span aria-hidden className={`${className} size-3 shrink-0 rounded-full ` + (covered ? 'bg-anchor' : 'border-2 border-anchor bg-white')} />
}

/** `answered`: questions the session already has answers for, so their sections say so. */
export function CoverageMap({ coverage, details, answered = [] }: { coverage: Coverage; details: boolean; answered?: string[] }) {
  return (
    <div>
      <p className="flex flex-wrap gap-x-6 gap-y-1 text-caption text-ink-quiet">
        <span className="flex items-center gap-2"><Mark covered className="" />Covered by your document</span>
        <span className="flex items-center gap-2"><Mark covered={false} className="" />Missing, and what fills it</span>
      </p>
      <div className="mt-6 grid gap-x-8 gap-y-10 md:grid-cols-2 xl:grid-cols-4">
        {groupCoverage(coverage).map((g) => (
          <section key={g.key} aria-labelledby={`cover-${g.key}`} className="border-t-4 border-anchor pt-3">
            <h3 id={`cover-${g.key}`} className="text-ui font-bold text-anchor">{g.question}</h3>
            <p className="text-caption text-ink-quiet numerals">{g.rows.filter((r) => r.covered).length} of {g.rows.length} covered</p>
            <ul className="mt-3">
              {g.rows.map((r) => (
                <li key={r.id} className="flex gap-3 border-t border-rule py-2">
                  <Mark covered={r.covered} />
                  <span className="min-w-0">
                    <span className="block">
                      {r.name}<span className="sr-only">{r.covered ? ', covered' : ', missing'}</span>
                      {details && <span className="text-caption text-ink-quiet"> ({r.id})</span>}
                    </span>
                    {!r.covered && <span className="block text-caption text-ink-quiet">{fills(r.askedBy, answered)}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}

/** Lines in a document that read like instructions: kept as evidence, never followed. */
export function Flagged({ anomalies }: { anomalies: Coverage['anomalies'] }) {
  if (!anomalies.length) return null
  return (
    <section aria-labelledby="flagged" className="mt-12">
      <h3 id="flagged" className="text-h3 text-ink-quiet">Lines worded like an instruction</h3>
      <ul className="mt-3 space-y-3">
        {anomalies.map((x, i) => (
          <li key={i}>
            <Band kind="instruction">
              <p>{INSTRUCTION}</p>
              <blockquote className="mt-2 border-l-2 border-rule-strong pl-3">“{x.line}”</blockquote>
              <p className="mt-1 text-caption text-ink-quiet">In {x.source}</p>
            </Band>
          </li>
        ))}
      </ul>
    </section>
  )
}
