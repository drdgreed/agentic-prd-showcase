// The quality checks as a ruled table (design record §7): plain name, "Must pass"
// or "Advisory", the result as icon plus word in the D18 colours, and findings.
// Green pass sits on the pass band with the word in ink; fail is Dark Red;
// advisory is a Yellow fill with Charcoal; not run is Grey.
import { CircleAlert, CircleCheck, CircleDashed, CircleX } from 'lucide-react'
import type { CheckRow } from '../../../shared/bridge'
import { CHECK_WORD, checkState, type CheckState } from './files'

const CELL: Record<CheckState, { box: string; icon: typeof CircleCheck; iconClass: string; word: string }> = {
  pass: { box: 'bg-surface-success', icon: CircleCheck, iconClass: 'text-success', word: 'text-ink' },
  fail: { box: '', icon: CircleX, iconClass: 'text-alert', word: 'font-bold text-alert' },
  advisory: { box: 'bg-attention', icon: CircleAlert, iconClass: 'text-ink', word: 'text-ink' },
  not_run: { box: '', icon: CircleDashed, iconClass: 'text-ink-quiet', word: 'text-ink-quiet' }
}

export function Checks({ checks, details }: { checks: CheckRow[]; details: boolean }) {
  const must = checks.filter((c) => c.blocking).length
  return (
    <section aria-labelledby="checks-heading" className="mt-16">
      <h2 id="checks-heading" className="text-h2 font-bold text-anchor">Quality checks</h2>
      <p className="prose-measure mt-2">
        {must} of the {checks.length} must pass before the set is finished; the others are advisory and never block it.
      </p>
      <div className="mt-5 max-w-full overflow-x-auto">
        <table className="w-full border-t-2 border-anchor text-left text-ui">
          <thead>
            <tr className="border-b border-rule-strong text-ink-quiet">
              <th scope="col" className="py-2 pr-4 font-normal">Check</th>
              <th scope="col" className="hidden py-2 pr-4 font-normal sm:table-cell">Kind</th>
              <th scope="col" className="py-2 pr-4 font-normal">Result</th>
              <th scope="col" className="py-2 text-right font-normal">Findings</th>
            </tr>
          </thead>
          <tbody>
            {checks.map((c) => {
              const state = checkState(c)
              const look = CELL[state]
              const Icon = look.icon
              return (
                <tr key={c.name} className="border-b border-rule align-top">
                  <th scope="row" className="py-3 pr-4 font-normal text-ink">
                    {c.plain}
                    <span className="block text-caption text-ink-quiet sm:hidden">{c.blocking ? 'Must pass' : 'Advisory'}</span>
                    {details && <span className="block text-caption text-ink-quiet">{c.name}, {c.checked} checked</span>}
                  </th>
                  <td className="hidden py-3 pr-4 sm:table-cell">{c.blocking ? 'Must pass' : 'Advisory'}</td>
                  <td className={`py-3 pr-4 pl-2 ${look.box}`}>
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      <Icon aria-hidden size={20} className={`shrink-0 ${look.iconClass}`} />
                      <span className={look.word}>{CHECK_WORD[state]}</span>
                    </span>
                  </td>
                  <td className="py-3 text-right numerals">{c.findings}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
