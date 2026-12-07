// Sessions — the home screen. A ruled table of sessions, each with a small route
// showing where it stands and what comes next. Empty, it invites the first session.
// "A session takes" reads the full draft's time from the effort of the models file in use (D41, service/effort.py).
import { useEffect, useState } from 'react'
import { CircleHelp, Settings as SettingsIcon } from 'lucide-react'
import type { SessionSummary } from '../../shared/bridge'
import { versionName } from '../../shared/version'
import { useApp } from '../app/context'
import { STOPS, stopIndex } from '../app/stops'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { homeDraft } from './results/effort'

export function Home() {
  const { bridge, setView, explain, liveEffort, preflightFailed } = useApp()
  const draft = homeDraft(liveEffort, preflightFailed)
  const [sessions, setSessions] = useState<SessionSummary[]>()
  const [problem, setProblem] = useState<string>()

  // A list that cannot be read says so, rather than "Loading sessions…" for ever (D47).
  useEffect(() => {
    bridge.invoke('sessions.list').then(setSessions, (e: { message?: string }) =>
      setProblem(e?.message ?? 'The sessions couldn’t be read. Quit PRD Studio and open it again; your sessions are kept.'))
  }, [bridge])

  return (
    <div className="max-w-[72rem]">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
        <section>
          <h1 className="text-display font-bold text-anchor">Start a PRD</h1>
          <p className="prose-measure mt-5">
            A PRD is the one written record that answers four questions about an AI tool before anyone builds it:
            who owns it, what it must never do, how we will know it’s right, and who said yes.
            The person with the idea answers ten plain questions; the Assembler drafts the rest.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button kind="primary" onClick={() => setView({ name: 'new' })}>Start a session</Button>
            <Button kind="tertiary" onClick={explain}><CircleHelp aria-hidden size={18} />What is a PRD?</Button>
          </div>
        </section>
        <aside className="border-t-4 border-anchor pt-4 lg:mt-3">
          <h2 className="text-h3 text-ink-quiet">A session takes</h2>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-ui">
            <dt className="numerals font-bold text-anchor">5 min</dt><dd>for the ten questions, with the requester</dd>
            <dt className="numerals font-bold text-anchor">Seconds</dt><dd>for the one-page brief</dd>
            <dt className="numerals font-bold text-anchor">{draft.time}</dt><dd>{draft.means}</dd>
          </dl>
        </aside>
      </div>

      <section aria-labelledby="sessions-heading" className="mt-16">
        <h2 id="sessions-heading" className="text-h2 font-bold text-anchor">Sessions</h2>
        {problem ? (
          <Band kind="error" className="mt-4">{problem}</Band>
        ) : sessions === undefined ? (
          <p className="mt-4 text-ink-quiet" aria-busy>Loading sessions…</p>
        ) : sessions.length === 0 ? (
          <p className="prose-measure mt-4 border-t border-rule pt-4">
            No sessions yet. Start one with the person who has the idea; a one-page brief takes about 5 minutes.
          </p>
        ) : (
          <table className="mt-4 w-full border-t-4 border-anchor text-left">
            <thead className="sr-only md:not-sr-only">
              <tr className="border-b border-rule text-caption text-ink-quiet">
                <th className="py-2 pr-4 font-normal">Idea</th>
                <th className="py-2 pr-4 font-normal">Where it stands</th>
                <th className="py-2 font-normal">Next</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => {
                const i = stopIndex(s.stop)
                return (
                  <tr key={s.id} className="border-b border-rule align-top">
                    <td className="py-3 pr-4">
                      <button type="button" className="text-left font-bold text-anchor underline decoration-link decoration-2 underline-offset-4" onClick={() => setView({ name: 'session', id: s.id })}>
                        {s.product}
                      </button>
                      {s.rehearsal && <span className="ml-2 text-caption text-ink-quiet">Rehearsal</span>}
                    </td>
                    <td className="py-3 pr-4">
                      <MiniRoute here={i} />
                      <span className="sr-only">Stop {i + 1} of 6, {STOPS[i]?.name}</span>
                    </td>
                    <td className="py-3 text-ui">{STOPS[i]?.name}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      {/* The footer: Settings, and quietly which PRD Studio this is (D59); Settings → About says when it was built. */}
      <div className="mt-16 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-rule pt-4">
        <Button kind="tertiary" className="-ml-1" onClick={() => setView({ name: 'settings' })}><SettingsIcon aria-hidden size={18} />Settings</Button>
        <p className="text-caption text-ink-quiet">{versionName()}</p>
      </div>
    </div>
  )
}

function MiniRoute({ here }: { here: number }) {
  return (
    <span aria-hidden className="relative inline-flex w-28 items-center justify-between align-middle">
      <span className="absolute inset-x-0 top-1/2 h-px bg-rule-strong" />
      <span className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 bg-anchor" style={{ width: `${(here / 5) * 100}%` }} />
      {STOPS.map((s, i) => (
        <span key={s.key} className={'relative size-2 rounded-full ' + (i < here ? 'bg-anchor' : i === here ? 'bg-action' : 'border border-rule-strong bg-white')} />
      ))}
    </span>
  )
}
