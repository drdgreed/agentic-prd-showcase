// The quality checks as a ruled table (design record §7): plain name, "Must pass"
// or "Advisory", the result as icon plus word in the D18 colours, and findings.
// Green pass sits on the pass band with the word in ink; fail is Dark Red;
// advisory is a Yellow fill with Charcoal; not run is Grey.
import { useState } from 'react'
import { ChevronDown, CircleAlert, CircleCheck, CircleDashed, CircleX } from 'lucide-react'
import { Button } from '../../components/Button'
import { WithBubble } from '../../components/InfoBubble'
import type { CheckRow } from '../../../shared/bridge'
import { CHECK_WORD, checkState, type CheckState } from './files'

const CELL: Record<CheckState, { box: string; icon: typeof CircleCheck; iconClass: string; word: string }> = {
  pass: { box: 'bg-surface-success', icon: CircleCheck, iconClass: 'text-success', word: 'text-ink' },
  fail: { box: '', icon: CircleX, iconClass: 'text-alert', word: 'font-bold text-alert' },
  advisory: { box: 'bg-attention', icon: CircleAlert, iconClass: 'text-ink', word: 'text-ink' },
  not_run: { box: '', icon: CircleDashed, iconClass: 'text-ink-quiet', word: 'text-ink-quiet' }
}

// Failed first, then not run, then to review, then passed; the report's own order within each (B74).
const ORDER: Record<CheckState, number> = { fail: 0, not_run: 1, advisory: 2, pass: 3 }
const checksWord = (n: number) => (n === 1 ? 'check' : 'checks')

export function Checks({ checks: given, details, onOpenReport }: { checks: CheckRow[]; details: boolean; onOpenReport?: () => void }) {
  const checks = given.map((c, i) => ({ c, i })).sort((a, b) => ORDER[checkState(a.c)] - ORDER[checkState(b.c)] || a.i - b.i).map((x) => x.c)
  const must = checks.filter((c) => c.blocking).length
  // B49 (David, 2026-10-27): the table folds behind a link; it opens by itself when a check failed or did not run.
  const failed = checks.filter((c) => checkState(c) === 'fail').length
  const unrun = checks.filter((c) => checkState(c) === 'not_run').length
  const review = checks.filter((c) => checkState(c) === 'advisory').length
  // The result first, with what needs a look; then, quieter, what must pass and what never blocks (B74).
  const status = failed ? `${failed} must-pass ${checksWord(failed)} failed.` : unrun ? `${unrun} ${checksWord(unrun)} did not run.` : `All ${must} must-pass ${checksWord(must)} passed.`
  const advisory = review ? ` ${review} advisory ${checksWord(review)} ${review === 1 ? 'has' : 'have'} findings to review.` : ''
  const advisoryTotal = checks.length - must
  const [asked, setAsked] = useState<boolean>()
  const open = asked ?? (failed > 0 || unrun > 0)
  if (checks.length === 0)
    return (
      <section aria-labelledby="checks-heading" className="mt-16">
        <h2 id="checks-heading" className="text-h2 font-bold text-anchor">Quality checks</h2>
        <p className="prose-measure mt-2">No quality checks were recorded for this draft.</p>
      </section>
    )
  return (
    <section aria-labelledby="checks-heading" className="mt-16">
      <h2 id="checks-heading" className="text-h2 font-bold text-anchor">Quality checks</h2>
      <p className="prose-measure mt-2">{status}{advisory}</p>
      <p className="prose-measure mt-1 text-ui text-ink-quiet">
        {must} of the {checks.length} must pass before the set is finished{advisoryTotal > 0 ? `; the other ${advisoryTotal} are advisory and never block it` : ''}.
      </p>
      <div className="mt-3 -ml-1 flex flex-wrap items-center gap-x-6">
      <WithBubble id="checks.view">
        <Button kind="tertiary" aria-expanded={open} aria-controls="checks-table" onClick={() => setAsked(!open)}>
          {open ? 'Hide the quality checks' : 'View the quality checks'}
          <ChevronDown aria-hidden size={18} className={'shrink-0 transition-transform' + (open ? ' rotate-180' : '')} />
        </Button>
      </WithBubble>
      {onOpenReport && (failed > 0 || unrun > 0 || review > 0) && <WithBubble id="files.checkResults"><Button kind="tertiary" onClick={onOpenReport}>Open the check results</Button></WithBubble>}
      </div>
      {open && <div id="checks-table" className="mt-5 max-w-full overflow-x-auto">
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
      </div>}
    </section>
  )
}
