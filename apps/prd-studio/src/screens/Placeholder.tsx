import type { Stop } from '../../shared/bridge'
import { STOPS } from '../app/stops'
import { Band } from '../components/Band'

// Stands in for a stop's screen until it is built.
export function Placeholder({ stop }: { stop: Stop }) {
  const info = STOPS.find((s) => s.key === stop)!
  return (
    <section className="prose-measure">
      <h1 className="text-h1 font-bold text-anchor">{info.name}</h1>
      <p className="mt-4 text-ink-quiet">This screen is being built.</p>
      <Band kind="after" className="mt-8">{info.after}</Band>
    </section>
  )
}
