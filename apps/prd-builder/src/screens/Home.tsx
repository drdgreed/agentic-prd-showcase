// Sessions — the home screen. A ruled table of sessions, each with a small route
// showing where it stands and what comes next. Empty, it invites the first session.
// "A session takes" reads the full draft's time from the effort of the models file in use (D41, service/effort.py).
// Every control has its information bubble (B7): Set up, Start a session, What is a PRD?, and the list. A session's
// small route has the route's seven steps, Set up first (review F-06).
// Set up comes first on the page as on the route (B40): until it is done, Start a session is held, still focusable
// (aria-disabled) as the Brief holds Record the decision (D57), and a press goes to Open Set up, which holds it.
import { useEffect, useState } from 'react'
import { CircleHelp, Settings as SettingsIcon } from 'lucide-react'
import type { SessionSummary } from '../../shared/bridge'
import { versionName } from '../../shared/version'
import { useApp } from '../app/context'
import { SETUP, STOPS, isSetUp, stopIndex } from '../app/stops'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { InfoBubble, WithBubble } from '../components/InfoBubble'
import { homeDraft } from './results/effort'

export function Home() {
  const { bridge, settings, setView, explain, liveEffort, preflightFailed } = useApp()
  const setUp = isSetUp(settings)
  const who = [settings.operator_name.trim(), settings.operator_role.trim()].filter(Boolean).join(', ')
  const draft = homeDraft(liveEffort, preflightFailed)
  const [sessions, setSessions] = useState<SessionSummary[]>()
  const [problem, setProblem] = useState<string>()

  // A list that cannot be read says so, rather than "Loading sessions…" for ever (D47).
  useEffect(() => {
    bridge.invoke('sessions.list').then(setSessions, (e: { message?: string }) =>
      setProblem(e?.message ?? 'The sessions couldn’t be read. Quit PRD Builder and open it again; your sessions are kept.'))
  }, [bridge])

  return (
    <div className="max-w-[72rem]">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
        <section>
          <h1 className="text-display font-bold text-anchor">Start a PRD</h1>
          {/* B50 (David, 2026-10-27): what a PRD is worth, read first: the set includes the machine spec (M, read by
              agents and CI), and once the PRD is approved an AI coding agent drafts the first version from it. */}
          <p className="prose-measure mt-4 text-h3 font-bold text-anchor">From an idea to a spec an AI coding agent can build.</p>
          <p className="prose-measure mt-4">
            A PRD is the one written record that answers four questions about an AI tool before anyone builds it:
            who owns it, what it must never do, how we will know it’s right, and who said yes.
            The person with the idea answers ten plain questions; the Assembler drafts the rest, including a
            machine-readable spec. Once the PRD is approved, an AI coding agent drafts the first version of the
            application from it.
          </p>
          <div className="mt-8 border-t-4 border-anchor pt-4">
            {setUp ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <p className="text-ui"><span className="font-bold text-anchor">Set up is done.</span> {who}</p>
                <WithBubble id="home.setup" className="-ml-1">
                  <Button kind="tertiary" onClick={() => setView({ name: 'settings' })}><SettingsIcon aria-hidden size={18} />Change Set up</Button>
                </WithBubble>
              </div>
            ) : (
              <>
                <h2 className="text-h3 font-bold text-anchor">Step 1: Set up</h2>
                <p className="prose-measure mt-2">
                  Before the first session, give your name and check this computer: the shared folder, the models file and
                  whether a live draft can run here.
                </p>
                <WithBubble id="home.setup" className="mt-4">
                  <Button id="home-open-setup" kind="secondary" onClick={() => setView({ name: 'settings' })}><SettingsIcon aria-hidden size={18} />Open Set up</Button>
                </WithBubble>
              </>
            )}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <WithBubble id="home.start">
              <Button kind="primary" aria-disabled={!setUp || undefined} aria-describedby={setUp ? undefined : 'home-start-held'}
                onClick={() => (setUp ? setView({ name: 'new' }) : document.getElementById('home-open-setup')?.focus())}>
                Start a session
              </Button>
            </WithBubble>
            <WithBubble id="home.whatIsPrd">
              <Button kind="tertiary" onClick={explain}><CircleHelp aria-hidden size={18} />What is a PRD?</Button>
            </WithBubble>
          </div>
          {!setUp && <p id="home-start-held" className="prose-measure mt-3 text-ink-quiet">Start a session lights up once Set up is saved.</p>}
        </section>
        <aside className="border-t-4 border-anchor pt-4 lg:mt-3">
          <h2 className="text-h3 text-ink-quiet">A session takes</h2>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-ui">
            <dt className="numerals font-bold text-anchor">5 min</dt><dd>for the ten questions, with the requester</dd>
            <dt className="numerals font-bold text-anchor">Seconds</dt><dd>for the brief</dd>
            <dt className="numerals font-bold text-anchor">{draft.time}</dt><dd>{draft.means}</dd>
          </dl>
        </aside>
      </div>

      <section aria-labelledby="sessions-heading" className="mt-16" data-bubble="home.sessions">
        <div className="flex items-start gap-1">
          <h2 id="sessions-heading" className="text-h2 font-bold text-anchor">Sessions</h2>
          <InfoBubble id="home.sessions" className="-mt-1.5" />
        </div>
        {problem ? (
          <Band kind="error" className="mt-4">{problem}</Band>
        ) : sessions === undefined ? (
          <p className="mt-4 text-ink-quiet" aria-busy>Loading sessions…</p>
        ) : sessions.length === 0 ? (
          <p className="prose-measure mt-4 border-t border-rule pt-4">
            No sessions yet. Start one with the person who has the idea; the brief takes about 5 minutes.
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
                      <button type="button" data-bubble-control="home.sessions" className="text-left font-bold text-anchor underline decoration-link decoration-2 underline-offset-4" onClick={() => setView({ name: 'session', id: s.id })}>
                        {s.product}
                      </button>
                      {s.rehearsal && <span className="ml-2 text-caption text-ink-quiet">Practice run</span>}
                    </td>
                    <td className="py-3 pr-4">
                      <MiniRoute here={i} />
                      <span className="sr-only">Step {i + 2} of {STOPS.length + 1}, {STOPS[i]?.name}</span>
                    </td>
                    <td className="py-3 text-ui">{STOPS[i]?.name}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      {/* The footer: quietly which PRD Builder this is (D59); Set up → About says when it was built. Set up itself is at
          the top, before Start a session (B40). */}
      <div className="mt-16 flex flex-wrap items-center justify-end gap-x-6 gap-y-2 border-t border-rule pt-4">
        <p className="text-caption text-ink-quiet">{versionName()}</p>
      </div>
    </div>
  )
}

/** The route's seven steps in small: Set up, done (a session exists only once it is), then the session's own six. */
function MiniRoute({ here }: { here: number }) {
  const steps = [SETUP, ...STOPS]
  const at = here + 1
  return (
    <span aria-hidden className="relative inline-flex w-28 items-center justify-between align-middle">
      <span className="absolute inset-x-0 top-1/2 h-px bg-rule-strong" />
      <span className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 bg-anchor" style={{ width: `${(at / (steps.length - 1)) * 100}%` }} />
      {steps.map((s, i) => (
        <span key={s.key} className={'relative size-2 rounded-full ' + (i < at ? 'bg-anchor' : i === at ? 'bg-action' : 'border border-rule-strong bg-white')} />
      ))}
    </span>
  )
}
