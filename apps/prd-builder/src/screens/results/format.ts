// Words for time and money, written once so every results screen says them the
// same way. Time and cost are always shown with tabular numerals (the `numerals`
// utility); cost is always "at list price" because it is an estimate (§7).

/** 754 → "12:34"; 3725 → "1:02:05". */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

export const usd = (n: number): string => `$${n.toFixed(2)}`

/** A run's cost in dollars, or "cost unavailable" when a step has no list price (C-0088). */
export const runCost = (r: { cost_usd: number; cost_known?: boolean }): string => (r.cost_known === false ? 'cost unavailable' : usd(r.cost_usd))

export const plural = (n: number, one: string, many = one + 's'): string => `${n} ${n === 1 ? one : many}`

/** "30 September 2026 at 14:02" in the machine's own time zone. */
export function when(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return `${date} at ${timeOfDay(iso)}`
}

/** "14:02". */
export function timeOfDay(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

/** "1, 2 and 3". */
export function listed(items: readonly string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}
