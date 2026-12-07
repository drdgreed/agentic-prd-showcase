// The gate report (gate_report.json) as a person reads it: the result in a sentence, then each check by the plain name the
// Checks section uses, with what it looked at and every finding with its file and line. Must-pass checks come first,
// failed before passed; advisory checks after. The machine path of the run's folder and the file's own keys are not
// shown; the file's JSON is what Save writes, and Details shows it as written (B78, David, 2026-11-16).
import { CircleAlert, CircleCheck, CircleX } from 'lucide-react'
import { CHECK_WORD, checkState } from './files'

export interface GateFinding { artifact: string; line?: number; text: string }
export interface GateCheck { name: string; blocking: boolean; pass: boolean; checked: number; findings: GateFinding[] }
export interface GateReportData { gates: GateCheck[] }

/** The file's shape (gates.py: {set, result, blocking_failures, gates: [{name, blocking, pass, checked, findings}]}), or
 *  undefined when it is not that (or not whole), so the Viewer shows the file as written. */
export function parseGate(text: string): GateReportData | undefined {
  try {
    const d = JSON.parse(text) as { gates?: unknown }
    if (!Array.isArray(d.gates) || d.gates.length === 0) return undefined
    const gates: GateCheck[] = []
    for (const g of d.gates as Record<string, unknown>[]) {
      if (!g || typeof g !== 'object' || typeof g['name'] !== 'string' || typeof g['blocking'] !== 'boolean' || typeof g['pass'] !== 'boolean') return undefined
      const raw = g['findings']
      if (raw !== undefined && !Array.isArray(raw)) return undefined
      const findings: GateFinding[] = ((raw ?? []) as unknown[]).map((f) => {
        const o = (f && typeof f === 'object' ? f : {}) as Record<string, unknown>
        // The Assembler writes `finding` (and `artifact`, sometimes `line`); `text` is accepted as well.
        const words = typeof o['finding'] === 'string' ? o['finding'] : typeof o['text'] === 'string' ? o['text'] : ''
        return { artifact: typeof o['artifact'] === 'string' ? o['artifact'] : '', ...(typeof o['line'] === 'number' ? { line: o['line'] } : {}), text: words }
      })
      gates.push({ name: g['name'], blocking: g['blocking'], pass: g['pass'], checked: typeof g['checked'] === 'number' ? g['checked'] : 0, findings })
    }
    return { gates }
  } catch { return undefined }
}

/** The file the Viewer reads as checks. Found by its name: the sidecar's file ids are hashes (service/files.py), so only
 *  the mock has a fixed id. */
export const isGateReport = (f: { name: string }): boolean => f.name === 'Gate report (every check in full)'

const SHOWN = 25
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`
const checksWord = (n: number) => (n === 1 ? 'check' : 'checks')
const ORDER = { fail: 0, not_run: 1, advisory: 2, pass: 3 } as const
/** A check this app has no plain name for: its id as words. */
const asWords = (name: string) => { const w = name.replace(/_/g, ' '); return w.charAt(0).toUpperCase() + w.slice(1) }

export function GateReport({ data, plain, details }: { data: GateReportData; plain: (name: string) => string | undefined; details: boolean }) {
  const rows = data.gates.map((g, i) => ({ g, i, state: checkState({ name: g.name, plain: '', blocking: g.blocking, pass: g.pass, checked: g.checked, findings: g.findings.length }) }))
  // Must pass first, then advisory; within each, failed first, then the report's own order.
  rows.sort((a, b) => Number(b.g.blocking) - Number(a.g.blocking) || ORDER[a.state] - ORDER[b.state] || a.i - b.i)
  const must = rows.filter((r) => r.g.blocking).length
  const failed = rows.filter((r) => r.state === 'fail').length
  const unrun = rows.filter((r) => r.state === 'not_run').length
  const review = rows.filter((r) => r.state === 'advisory').length
  const status = failed ? `${failed} must-pass ${checksWord(failed)} failed.` : unrun ? `${unrun} ${checksWord(unrun)} did not run.` : `All ${must} must-pass ${checksWord(must)} passed.`
  const advisory = review ? ` ${review} advisory ${checksWord(review)} ${review === 1 ? 'has' : 'have'} findings to review.` : ''
  return (
    <div className="max-w-[56rem]">
      <section aria-labelledby="gate-summary">
        <h2 id="gate-summary" className="text-h2 font-bold text-anchor">{status}</h2>
        {advisory && <p className="prose-measure mt-2">{advisory.trim()}</p>}
        <p className="prose-measure mt-1 text-ui text-ink-quiet">{must} of the {rows.length} checks must pass before the set is finished; the others are advisory and never block it.</p>
      </section>
      <ul className="mt-6 border-t-2 border-anchor">
        {rows.map(({ g, state }) => {
          const Icon = state === 'pass' ? CircleCheck : state === 'fail' ? CircleX : CircleAlert
          const iconClass = state === 'pass' ? 'text-success' : state === 'fail' ? 'text-alert' : 'text-ink'
          return (
            <li key={g.name} data-check={g.name} className="border-b border-rule py-4">
              <p className="flex gap-3 font-bold text-ink">
                <Icon aria-hidden size={22} className={`mt-0.5 shrink-0 ${iconClass}`} />
                <span className="min-w-0 break-words">{plain(g.name) ?? asWords(g.name)}</span>
              </p>
              <p className="pl-[34px] text-ui text-ink-quiet">
                {g.blocking ? 'Must pass' : 'Advisory'}. <span className={state === 'fail' ? 'font-bold text-alert' : ''}>{CHECK_WORD[state]}.</span> {g.checked === 0 && !g.pass ? 'It did not run.' : `${plural(g.checked, 'thing')} looked at.`}
              </p>
              {details && <p className="pl-[34px] text-caption text-ink-quiet">{g.name}</p>}
              {g.findings.length > 0 && (
                <div className="mt-2 pl-[34px]">
                  <p className="text-ui font-bold text-ink">{plural(g.findings.length, 'finding')}</p>
                  <ul className="mt-1 space-y-2 border-l-4 border-rule-strong bg-surface-quiet px-4 py-3 text-ui">
                    {g.findings.slice(0, SHOWN).map((f, i) => (
                      <li key={i} className="break-words">
                        {(f.artifact || f.line !== undefined) && <span className="block text-caption font-bold text-ink-quiet">{[f.artifact, f.line !== undefined ? `line ${f.line}` : ''].filter(Boolean).join(', ')}</span>}
                        {f.text}
                      </li>
                    ))}
                  </ul>
                  {g.findings.length > SHOWN && <p className="mt-2 text-caption text-ink-quiet">{g.findings.length - SHOWN} more are in the file. Save it to read them all.</p>}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
