// Full-width bands that carry the app's voices (design record §7). Square corners,
// a 4px rail, a tint behind, and an icon — never a card, never a shadow.
import type { ReactNode } from 'react'
import { Bot, CircleAlert, Hand, OctagonAlert, Scale, Stamp, TriangleAlert, type LucideIcon } from 'lucide-react'

type Kind = 'after' | 'notice' | 'refusal' | 'legal' | 'instruction' | 'recording' | 'warning' | 'unchecked' | 'error'

const LOOK: Record<Kind, { box: string; icon?: LucideIcon; iconClass: string; label: string }> = {
  after: { box: 'bg-surface-info border-l-4 border-anchor', iconClass: '', label: 'What happens next' },
  notice: { box: 'bg-surface-info border-l-4 border-anchor', icon: Bot, iconClass: 'text-anchor', label: 'AI notice' },
  refusal: { box: 'bg-white border-l-4 border-anchor', icon: Hand, iconClass: 'text-anchor', label: 'The Assembler' },
  legal: { box: 'bg-surface-attention border-l-4 border-attention', icon: Scale, iconClass: 'text-ink', label: 'Legal and privacy review' },
  instruction: { box: 'bg-surface-quiet border-l-4 border-rule-strong', icon: TriangleAlert, iconClass: 'text-ink', label: 'Kept as written' },
  // B78 (David, 2026-11-16, Brief edit): a line in a document that tries to give the AI an instruction (a prompt-injection
  // attempt). Not the quiet grey band: Dark Red 12% surface, a 4px Dark Red outline all round and the stop-sign alert icon.
  // Dark Red on that surface is the error band's own pair. Never role alert (it would read as a failure of the app);
  // InstructionWarning passes `live`, so it is role status and announced where no live region holds it.
  warning: { box: 'bg-surface-alert border-4 border-alert', icon: OctagonAlert, iconClass: 'text-alert', label: 'Kept as written' },
  // Meant to be read before anything is said (D57): Grey 25%, not Grey 12%, which is 1.19:1 against white and was not
  // seen; the 4px Grey 75% rail (3.87:1) marks its edge. Charcoal on it is 9.56:1, the Indigo icon 11.44:1.
  recording: { box: 'bg-surface-quiet-strong border-l-4 border-rule-strong', icon: Stamp, iconClass: 'text-anchor', label: 'Recording notice' },
  // B78: a fact the person must not miss and can't fix here (the names are not checked). Yellow 25% with a Yellow rail,
  // as the legal band; Charcoal text keeps the contrast, and the triangle says "careful" without colour.
  unchecked: { box: 'bg-surface-attention border-l-4 border-attention', icon: TriangleAlert, iconClass: 'text-ink', label: 'Names not checked' },
  error: { box: 'bg-surface-alert border-l-4 border-alert', icon: CircleAlert, iconClass: 'text-alert', label: 'Something needs fixing' }
}

interface Props {
  kind: Kind
  children: ReactNode
  /** Errors and live notices are announced to screen readers. */
  live?: boolean
  className?: string
  /** Overrides the band's name for screen readers. */
  label?: string
}

export function Band({ kind, children, live, className = '', label }: Props) {
  const look = LOOK[kind]
  const Icon = look.icon
  return (
    <div
      role={kind === 'error' ? 'alert' : live ? 'status' : undefined}
      aria-label={label ?? look.label}
      className={`${look.box} flex gap-3 px-4 py-3 sm:px-5 ${kind === 'error' ? 'text-alert' : 'text-ink'} ${className}`}
    >
      {Icon && <Icon aria-hidden size={22} className={`mt-0.5 shrink-0 ${look.iconClass}`} />}
      <div className="prose-measure min-w-0">{children}</div>
    </div>
  )
}
