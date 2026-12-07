import { createContext, useContext } from 'react'
import type { Effort, PrdBuilderBridge, Preflight, RunMode, Session, Settings, Stop } from '../../shared/bridge'
import type { DraftTime, StopInfo } from './stops'

// `stop` on a session view revisits a stop already passed; without it the session's own stop shows. `from` on Set up is
// the session it was opened from, by the route: the route keeps that session's place, one click away (D47, review F-02).
export type View = { name: 'home' } | { name: 'new' } | { name: 'session'; id: string; stop?: Stop; record?: boolean; notice?: string } | { name: 'settings'; from?: string }

export interface AppState {
  bridge: PrdBuilderBridge
  settings: Settings
  setSettings: (s: Settings) => void
  view: View
  setView: (v: View) => void
  session?: Session
  setSession: (s: Session | undefined) => void
  /** Technical detail is shown with Details on (D6), on every screen: one density (B3). */
  details: boolean
  /** Open the "What is a PRD?" panel. */
  explain: () => void
  /** Re-read the current session from the bridge after a change. */
  refresh: () => Promise<Session | undefined>
  /** The route's stops, with the full draft's time as this session would take it (D41), and that time. */
  stops: readonly StopInfo[]
  draft: DraftTime
  /** The effort a live draft would run at: the models file in use (preflight live.models.effort, D41). */
  liveEffort?: Effort
  /** How a new session's draft runs, as chosen on Start (D12: Rehearsal unless Live is chosen); the route follows it. */
  startMode: RunMode
  setStartMode: (m: RunMode) => void
  /** The app's one preflight (app.preflight), shared so the route, Start, Settings and the home screen agree (review L4);
   *  failed when the sidecar could not answer it; refreshPreflight asks again, and says whether it was answered
   *  (Set up's Check again, review D-03). */
  preflight?: Preflight
  preflightFailed: boolean
  refreshPreflight: () => Promise<boolean>
  /** A screen within a screen (the document viewer) is open: it shows its own way back in place of Back to sessions. */
  setNested: (on: boolean) => void
  /** Go to `to` only if the view is still `from`: work that ends after the user has moved on does not pull them back. */
  goFrom: (from: View, to: View) => void
  /** Run `fn` before the app moves to another screen, and wait for it (Tell us saves what was typed, D47); returns
   *  the way to stop. */
  onLeave: (fn: () => Promise<void>) => () => void
}

export const AppContext = createContext<AppState | null>(null)

export function useApp(): AppState {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp outside AppContext')
  return ctx
}
