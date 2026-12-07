// What passes from Tell us to Brief. The move itself is the sidecar's (sessions.advance).
import type { Preview } from '../../../shared/bridge'

// "Make the brief" already has the preview in hand; the Brief stop shows it
// rather than asking again, and says how long making it took.
const made = new Map<string, { preview: Preview; ms: number }>()

export const rememberBrief = (id: string, preview: Preview, ms: number): void => { made.set(id, { preview, ms }) }

/** Read without removing, so a double render can't lose it; `forgetBrief` once shown. */
export const peekBrief = (id: string): { preview: Preview; ms: number } | undefined => made.get(id)
export const forgetBrief = (id: string): void => { made.delete(id) }
