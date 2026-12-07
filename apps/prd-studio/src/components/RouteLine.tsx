// The route line — the one bold element (design record §6–7). A numbered list with
// the current stop marked. Done stops are filled Indigo with a check; the current
// stop carries the Red "You are here" dot; upcoming stops are Grey rings. The line
// is heavy up to where you are and light after it, like a transit map.
//
// Wide screens (md and up) show the whole line with timetable times. Phones get a
// strip map and a Route button that opens the full route as a vertical sheet —
// never a horizontal scroll. Done stops are links back to them, on the line and in the
// sheet; looking back at one, the stop where you are is a link too, so there is always
// a way back to it (D47).
import { useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import type { Stop } from '../../shared/bridge'
import { STOPS, stopIndex, type StopInfo } from '../app/stops'

interface Props {
  /** The stops with the full draft's time filled in (stopsWith, D41); the plain list without it. */
  stops?: readonly StopInfo[]
  /** Where the session is. */
  current: Stop
  /** The stop on screen, if the operator went back to one already passed. */
  viewing?: Stop
  /** Draw the line once, left to right, as the session opens (the one orchestrated motion). */
  draw?: boolean
  /** Done stops become links back to them, and, while another is on screen, the stop where you are. */
  onGo?: (stop: Stop) => void
}

export function RouteLine({ stops = STOPS, current, viewing, draw = false, onGo }: Props) {
  const here = stopIndex(current)
  const seen = viewing ? stopIndex(viewing) : here
  return (
    <nav aria-label="Route" className="border-b border-rule">
      <WideRoute stops={stops} here={here} seen={seen} draw={draw} onGo={onGo} />
      <PhoneRoute stops={stops} here={here} seen={seen} onGo={onGo} />
    </nav>
  )
}

function WideRoute({ stops, here, seen, draw, onGo }: { stops: readonly StopInfo[]; here: number; seen: number; draw: boolean; onGo?: (stop: Stop) => void }) {
  // Six equal columns; the line runs between the first and last dot centres.
  const progress = here / (STOPS.length - 1)
  return (
    <div className="hidden md:block px-[clamp(1rem,3vw,3rem)] pt-6 pb-5">
      <div className="relative">
        <div aria-hidden className="absolute left-[calc(100%/12)] right-[calc(100%/12)] top-[11px] h-[2px] bg-rule-strong" />
        <div
          aria-hidden
          className={'absolute left-[calc(100%/12)] top-[9px] h-[6px] bg-anchor origin-left transition-[width] duration-200' + (draw ? ' motion-safe:animate-[route-draw_900ms_var(--ease-route)_both]' : '')}
          style={{ width: `calc((100% - 100%/6) * ${progress})` }}
          data-progress={progress}
        />
        <ol className="relative grid grid-cols-6">
          {stops.map((stop, i) => {
            const state = i < here ? 'done' : i === here ? 'here' : 'next'
            const link = onGo && (state === 'done' || (state === 'here' && seen !== here))
            return (
              <li
                key={stop.key}
                aria-current={state === 'here' ? 'step' : undefined}
                className={'flex flex-col items-center text-center' + (draw ? ' motion-safe:animate-[route-stop_300ms_ease-out_both]' : '')}
                style={draw ? { animationDelay: `${120 + i * 140}ms` } : undefined}
              >
                <Dot state={state} n={i + 1} />
                {link ? (
                  <button
                    type="button"
                    onClick={() => onGo(stop.key)}
                    aria-current={i === seen ? 'page' : undefined}
                    className={'mt-3 min-h-11 px-1 text-ui font-bold text-anchor underline decoration-2 underline-offset-4 ' + (i === seen ? 'decoration-anchor' : 'decoration-link')}
                  >
                    {stop.name}
                  </button>
                ) : (
                  <span className={'mt-3 text-ui font-bold ' + (state === 'next' ? 'text-ink-quiet' : 'text-anchor')}>{stop.name}</span>
                )}
                <span className="text-caption text-ink-quiet numerals">{state === 'done' ? 'Done' : stop.time}</span>
                {state === 'here' && <span className="text-caption font-bold text-ink">You are here</span>}
                <span className="sr-only">{state === 'done' ? ', done' : state === 'here' ? ', current stop' : ', still to come'}</span>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}

function Dot({ state, n }: { state: 'done' | 'here' | 'next'; n: number }) {
  if (state === 'done')
    return (
      <span aria-hidden className="grid size-6 place-items-center rounded-full bg-anchor text-white">
        <Check size={14} strokeWidth={3} />
      </span>
    )
  if (state === 'here')
    return (
      <span aria-hidden className="grid size-6 place-items-center rounded-full bg-white ring-[3px] ring-anchor">
        <span className="size-3 rounded-full bg-action" />
      </span>
    )
  return (
    <span aria-hidden className="grid size-6 place-items-center rounded-full border-2 border-rule-strong bg-white text-caption text-ink-quiet numerals">
      {n}
    </span>
  )
}

function PhoneRoute({ stops, here, seen, onGo }: { stops: readonly StopInfo[]; here: number; seen: number; onGo?: (stop: Stop) => void }) {
  const [open, setOpen] = useState(false)
  const sheetId = useId()
  const stop = stops[here]!
  const toggle = useRef<HTMLButtonElement>(null)
  // The sheet closes on a choice; focus goes back to the Route button, not to the page, until the new screen's heading
  // takes it (App, review of D47).
  const go = (s: Stop) => { setOpen(false); toggle.current?.focus(); onGo?.(s) }
  return (
    <div className="md:hidden px-4 pt-3 pb-3">
      <div className="flex items-center gap-3">
        <div aria-hidden className="relative flex flex-1 items-center justify-between">
          <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-rule-strong" />
          <span className="absolute left-0 top-1/2 h-1 -translate-y-1/2 bg-anchor" style={{ width: `${(here / (STOPS.length - 1)) * 100}%` }} />
          {STOPS.map((s, i) => (
            <span
              key={s.key}
              className={'relative size-3 rounded-full ' + (i < here ? 'bg-anchor' : i === here ? 'bg-action ring-2 ring-anchor ring-offset-1' : 'border border-rule-strong bg-white')}
            />
          ))}
        </div>
        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.preventDefault(); setOpen(false) } }}
          aria-controls={sheetId}
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-11 items-center gap-1 rounded-control px-2 text-ui text-anchor underline decoration-link decoration-2 underline-offset-4"
        >
          Route <ChevronDown aria-hidden size={18} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
        </button>
      </div>
      <p className="mt-2 text-caption text-ink">
        Stop {here + 1} of {STOPS.length}: <span className="font-bold">{stop.name}</span>. {stop.time}.
        {seen !== here && stops[seen] && <> Looking back at {stops[seen]!.name}.</>}
      </p>
      {/* Escape closes the sheet and gives focus back to the Route button. */}
      <ol id={sheetId} hidden={!open} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); setOpen(false); toggle.current?.focus() } }}
        className="mt-3 rounded-t-menu border border-rule-strong">
        {stops.map((s, i) => (
          <li key={s.key} aria-current={i === here ? 'step' : undefined} className="flex gap-3 border-b border-rule px-4 py-3 last:border-b-0">
            <span aria-hidden className={'mt-1.5 size-3 shrink-0 rounded-full ' + (i < here ? 'bg-anchor' : i === here ? 'bg-action' : 'border border-rule-strong')} />
            <span>
              <span className="block font-bold text-anchor">
                {onGo && (i < here || (i === here && seen !== here))
                  ? <button type="button" onClick={() => go(s.key)} aria-current={i === seen ? 'page' : undefined}
                    className={'min-h-11 text-left underline decoration-2 underline-offset-4 ' + (i === seen ? 'decoration-anchor' : 'decoration-link')}>{s.name}</button>
                  : s.name}
                <span className="font-normal text-ink-quiet"> — {i < here ? 'done' : s.time}</span>
              </span>
              <span className="block text-caption text-ink">{s.after}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
