// The app frame: header, route line, and the screen for where the session is.
// Screens live in src/screens/ and are chosen here by the session's stop. The route is on every screen, Set up first
// (B7); Help opens from the header on any screen.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, CircleAlert } from 'lucide-react'
import type { Effort, PrdBuilderBridge, Preflight, RunMode, Session, Settings, Stop } from '../../shared/bridge'
import { getBridge } from '../bridge'
import { Header } from '../components/Header'
import { RouteLine } from '../components/RouteLine'
import { Band } from '../components/Band'
import { Button } from '../components/Button'
import { AppContext, type View } from './context'
import { isSetUp, stopsWith, type Step } from './stops'
import { draftTime, holdsDocuments } from '../screens/results/effort'
import { Explainer } from '../components/Explainer'
import { HelpPanel } from '../components/HelpPanel'
import { WithBubble } from '../components/InfoBubble'
import { Home } from '../screens/Home'
import { Start } from '../screens/Start'
import { Tell } from '../screens/Tell'
import { Brief } from '../screens/Brief'
import { Decision } from '../screens/Decision'
import { Draft } from '../screens/Draft'
import { Files } from '../screens/Files'
import { Record } from '../screens/Record'
import { Settings as SettingsScreen } from '../screens/Settings'

const SCREENS: { [S in Stop]: () => React.JSX.Element } = { start: Start, tell: Tell, brief: Brief, decision: Decision, draft: Draft, files: Files }

/** Two views are the same screen: the same kind, session, stop and record. */
export const sameView = (a: View, b: View): boolean => JSON.stringify(a) === JSON.stringify(b)

export function App() {
  const [bridge, setBridge] = useState<PrdBuilderBridge>()
  const [failure, setFailure] = useState<string>()
  const [settings, setSettings] = useState<Settings>()
  const [view, setView] = useState<View>({ name: 'home' })
  const [held, setSession] = useState<Session>()
  const [details, setDetails] = useState(false)
  const [explaining, setExplaining] = useState(false)
  const [helping, setHelping] = useState(false)
  const [down, setDown] = useState(false)
  // D44: an unpackaged copy built before the latest changes to its source (main's app.build; never a packaged app).
  const [oldBuild, setOldBuild] = useState(false)
  // The one preflight the route, Start, Settings and the home screen read (review L4): whether a live draft can run here
  // and the effort it would run at (D41); failed, when the sidecar could not answer it.
  const [preflight, setPreflight] = useState<Preflight>()
  const [preflightFailed, setPreflightFailed] = useState(false)
  const asked = useRef(0)
  // The effort the session's latest draft ran at.
  const [lastRun, setLastRun] = useState<{ status: string; effort?: Effort }>()
  // How a new session's draft runs, as chosen on Start: a rehearsal unless Live is chosen there (D12). Each visit to
  // Start begins at Rehearsal.
  const [startMode, setStartMode] = useState<RunMode>('rehearsal')
  useEffect(() => { if (view.name !== 'new') setStartMode('rehearsal') }, [view.name])

  // A screen within a screen (the document viewer) has its own way back, one level up, in place of Back to sessions.
  const [nested, setNested] = useState(false)
  // A session that could not be opened says so, rather than "Opening the session…" for ever (D47).
  const [sessionError, setSessionError] = useState<string>()

  // The view now, for work that finishes after the user has moved on: its navigation is dropped (goFrom), and a
  // session read for a view left behind is not put back on screen (refresh) (review of D47).
  const viewNow = useRef(view)
  viewNow.current = view
  // Before any move, a screen may finish what it holds (Tell us saves what was typed, D47); then the move happens.
  const leaving = useRef(new Set<() => Promise<void>>())
  const onLeave = useCallback((fn: () => Promise<void>) => { leaving.current.add(fn); return () => { leaving.current.delete(fn) } }, [])
  // B7: until Set up is done, a new session waits for it; Start a session opens Set up instead.
  const settingsNow = useRef(settings)
  settingsNow.current = settings
  const go = useCallback((wanted: View) => {
    const to: View = wanted.name === 'new' && settingsNow.current && !isSetUp(settingsNow.current) ? { name: 'settings' } : wanted
    const flush = [...leaving.current]
    if (!flush.length) return setView(to)
    void Promise.allSettled(flush.map((f) => f())).then(() => setView(to))
  }, [])
  const goFrom = useCallback((from: View, to: View) => { if (sameView(viewNow.current, from)) go(to) }, [go])

  // The session on screen, or the one Set up was opened from (review F-02), whose place the route keeps.
  const sessionId = view.name === 'session' ? view.id : view.name === 'settings' ? view.from : undefined
  // The session the screens see is only ever the one the view is for: a reply for a session the user has left (a slow
  // first load of Alpha landing while Beta is open) is dropped, and nothing of Alpha shows on Beta's screen.
  const session = held && held.id === sessionId ? held : undefined
  const forView = (id: string) => { const now = viewNow.current; return (now.name === 'session' && now.id === id) || (now.name === 'settings' && now.from === id) }
  useEffect(() => {
    setSessionError(undefined)
    if (!bridge || !sessionId) return setSession(undefined)
    const id = sessionId
    bridge.invoke('sessions.get', { id }).then((s) => { if (forView(id)) setSession(s) },
      (e: { message?: string }) => { if (forView(id)) setSessionError(`This session couldn’t be opened. ${e?.message ?? 'Try again from Sessions; if it keeps failing, restart PRD Builder.'}`) })
  }, [bridge, sessionId])

  useEffect(() => {
    getBridge()
      .then(async (b) => {
        setBridge(b)
        const s = await b.invoke('settings.get')
        setSettings(s)
        setDetails(s.details)
        // B7: PRD Builder opens on Set up until it is done.
        if (!isSetUp(s)) setView({ name: 'settings' })
      })
      .catch((e: { message?: string }) => setFailure(e?.message ?? 'PRD Builder could not start its helper. Quit and open it again.'))
  }, [])

  // One density (B3): 16px text on every screen, whatever the stored setting says.
  useEffect(() => {
    document.documentElement.dataset['density'] = 'working'
  }, [])

  // Ask again when a screen needs it fresh (Start, Settings) or the models file changes; only the latest answer counts.
  // It says whether the check answered, so Set up's Check again reports a fresh answer only (review D-03).
  const refreshPreflight = useCallback((): Promise<boolean> => {
    if (!bridge) return Promise.resolve(false)
    const n = ++asked.current
    return bridge.invoke('app.preflight').then((p) => { if (n === asked.current) { setPreflight(p); setPreflightFailed(false) } return true },
      () => { if (n === asked.current) setPreflightFailed(true); return false })
  }, [bridge])
  useEffect(() => { refreshPreflight() }, [refreshPreflight, settings?.models_file])

  useEffect(() => {
    setLastRun(undefined)
    if (!bridge || !session || session.rehearsal) return
    let live = true
    bridge.invoke('runs.status', { id: session.id }).then((r) => live && setLastRun(r ? { status: r.status, effort: r.effort } : undefined), () => undefined)
    return () => { live = false }
  }, [bridge, session?.id, session?.rehearsal, session?.stop, session?.updated_at])

  useEffect(() => {
    if (!bridge) return
    bridge.invoke('app.build').then((b) => setOldBuild(b.stale), () => undefined)
  }, [bridge])

  // On every move to another screen (Back to sessions, the route, the phone's sheet, a screen within a screen), focus
  // goes to the new screen's heading, so a keyboard or screen-reader user starts there rather than at the top of the
  // page, and the window's title names it (review of D47). The screen may still be loading: its heading is waited for.
  // The screen on show, not the view's wording of it: {session} and {session, stop: <its own stop>} are one screen.
  const shown = view.name === 'session' ? `session:${view.id}:${view.record ? 'record' : view.stop ?? session?.stop ?? ''}:${nested}` : `${view.name}:${nested}`
  const first = useRef(true)
  useEffect(() => {
    if (!bridge || !settings) return
    const opening = first.current
    first.current = false
    let tries = 0
    let frame = 0
    const land = () => {
      const h = document.querySelector<HTMLElement>('main h1')
      if (!h) { if (++tries < 150) frame = requestAnimationFrame(land); return }
      named()
      if (opening) return
      h.tabIndex = -1
      h.focus()
    }
    frame = requestAnimationFrame(land)
    return () => cancelAnimationFrame(frame)
  }, [shown, !!bridge && !!settings])

  // The window's title follows the screen's heading as it changes within a screen ("Start the full draft", then
  // "Drafting the full record"); Sessions is named as such, not by its "Start a PRD" heading.
  const home = view.name === 'home'
  const named = useCallback(() => {
    const h = document.querySelector('main h1')?.textContent?.trim()
    document.title = viewNow.current.name === 'home' ? 'Sessions — PRD Builder' : h ? `${h} — PRD Builder` : 'PRD Builder'
  }, [])
  useEffect(() => {
    const main = document.querySelector('main')
    if (!main) return
    named()
    const watch = new MutationObserver(named)
    watch.observe(main, { childList: true, subtree: true, characterData: true })
    return () => watch.disconnect()
  }, [named, home, !!bridge && !!settings])

  // The helper (the Python sidecar) stopped: every screen says so until PRD Builder is opened again.
  useEffect(() => bridge?.on('sidecar.down', () => setDown(true)), [bridge])

  if (failure) return <main className="p-8"><Band kind="error">{failure}</Band></main>
  if (!bridge || !settings) return <main aria-busy className="p-8 text-ink-quiet">Opening PRD Builder…</main>

  const stop: Stop | undefined = view.name === 'new' ? 'start' : view.name === 'session' ? (view.stop ?? session?.stop) : undefined
  // Details is offered on every screen (B3).
  const showDetails = details
  // Set up is done once the operator is named (B7; the Set up screen settles the rule). Settings is Set up; Sessions is
  // where a session starts, or Set up until it is done.
  const setupDone = isSetUp(settings)
  // Where you are, and the step on screen (review F-01): inside a session, its stop; on Sessions and on Set up, Start once
  // Set up is done, else Set up. Set up opened from a session keeps that session's stop (review F-02).
  const ownSession = view.name === 'session' || (view.name === 'settings' && view.from) ? session : undefined
  const viewing: Step | undefined = view.name === 'settings' ? 'setup' : view.name === 'home' ? (setupDone ? 'start' : 'setup') : stop
  const current: Step | undefined = ownSession ? ownSession.stop
    : view.name === 'settings' || view.name === 'home' ? (setupDone ? 'start' : 'setup') : stop
  const goStep = (s: Step) => {
    if (s === 'setup') go(sessionId ? { name: 'settings', from: sessionId } : { name: 'settings' })
    else if (sessionId) go({ name: 'session', id: sessionId, stop: s })
    else if (s === 'start' && view.name === 'settings') go({ name: 'home' })
  }
  const refresh = async () => {
    const id = sessionId
    if (!id) return undefined
    const s = await bridge.invoke('sessions.get', { id })
    if (forView(id)) setSession(s)
    return s
  }
  const Screen = stop ? SCREENS[stop] : undefined
  const back = view.name !== 'home' && !nested
  // The full draft's time: this session's mode; before a session exists, the mode chosen on Start alone (Start offers Live
  // only when this preflight says a live draft can run, so the two cannot disagree). A run going or finished is timed
  // at its own effort; once one has stopped, the next attempt's: the models file in use.
  const liveEffort = preflight?.live.models.effort
  const rehearsal = session ? session.rehearsal : startMode !== 'live'
  const ownRun = lastRun && (lastRun.status === 'RUNNING' || lastRun.status === 'COMPLETE') ? lastRun.effort : undefined
  const draft = draftTime(rehearsal, ownRun ?? liveEffort, holdsDocuments(session))
  const stops = stopsWith(draft, rehearsal, !!liveEffort?.check)
  // Outside a session and Start no way of drafting is chosen yet, so the Draft time is a new session's, a practice run's
  // (D12), and says so (review F-03); Help gives the live time beside it.
  const routeStops = !session && view.name !== 'new' ? stops.map((s) => (s.key === 'draft' ? { ...s, time: `${s.time}, as a practice run` } : s)) : stops

  return (
    <AppContext.Provider value={{ bridge, settings, setSettings, view, setView: go, session, setSession, details: showDetails, explain: () => setExplaining(true), refresh, stops: routeStops, draft, liveEffort, startMode, setStartMode, preflight, preflightFailed, refreshPreflight, setNested, goFrom, onLeave }}>
      <div className="min-h-dvh bg-white">
        <Header
          product={view.name === 'session' ? session?.product : undefined}
          withWhom={view.name === 'session' ? session?.requester : undefined}
          details={details}
          onDetails={(on) => { setDetails(on); void bridge.invoke('settings.set', { details: on }).then(setSettings) }}
          onHelp={() => setHelping(true)}
        />
        {oldBuild && (
          <div role="alert" className="flex gap-3 border-y-2 border-alert bg-surface-alert px-[clamp(1rem,3vw,3rem)] py-3 text-alert">
            <CircleAlert aria-hidden size={22} className="mt-0.5 shrink-0" />
            <p className="prose-measure font-bold">This copy of PRD Builder was built before the latest changes. Quit, then in Terminal, in <span className="whitespace-nowrap">apps/prd-builder</span>, run <span className="whitespace-nowrap">npm start</span>.</p>
          </div>
        )}
        {down && (
          <div role="alert" className="flex gap-3 border-y-2 border-alert bg-surface-alert px-[clamp(1rem,3vw,3rem)] py-3 text-alert">
            <CircleAlert aria-hidden size={22} className="mt-0.5 shrink-0" />
            <p className="prose-measure font-bold">PRD Builder’s helper stopped. Quit PRD Builder and open it again; your sessions are kept.</p>
          </div>
        )}
        {viewing && current && (
          <RouteLine
            stops={routeStops}
            current={current}
            viewing={viewing}
            setupDone={setupDone}
            draw={view.name === 'new'}
            onGo={goStep}
          />
        )}
        {/* D47: every screen but Sessions has the way back to it, top left, as Settings had it. It is navigation, so it
            sits outside the screen's main content: the interview's AI notice stays the first thing in it. */}
        {back && (
          <nav aria-label="Back" className="px-[clamp(1rem,3vw,3rem)] pt-6 md:pt-8">
            <WithBubble id="back">
              <Button kind="tertiary" className="-ml-1" onClick={() => go({ name: 'home' })}><ChevronLeft aria-hidden size={18} />Back to sessions</Button>
            </WithBubble>
          </nav>
        )}
        <main id="main" className={'px-[clamp(1rem,3vw,3rem)] pb-24 ' + (back ? 'pt-4' : 'pt-8 md:pt-12')}>
          {view.name === 'home' ? <Home />
            : view.name === 'settings' ? <SettingsScreen />
            : view.name === 'session' && sessionError ? <Band kind="error">{sessionError}</Band>
            : view.name === 'session' && view.record ? <Record />
            : view.name === 'session' && !session ? <p aria-busy className="text-ink-quiet">Opening the session…</p>
            : Screen ? <Screen key={sessionId ?? 'new'} /> : null}
        </main>
        <Explainer open={explaining} onClose={() => setExplaining(false)} />
        <HelpPanel open={helping} onClose={() => setHelping(false)} />
      </div>
    </AppContext.Provider>
  )
}
