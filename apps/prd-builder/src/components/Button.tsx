// Three kinds of button (design record §7). Primary: Red, one per screen.
// Secondary: an Indigo outline. Tertiary: underlined text. No arrows on any.
import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Kind = 'primary' | 'secondary' | 'tertiary'

const LOOK: Record<Kind, string> = {
  primary: 'bg-action text-white font-bold px-6 hover:bg-action-strong disabled:bg-rule-strong aria-disabled:bg-rule-strong aria-disabled:cursor-not-allowed',
  secondary: 'bg-white text-anchor border border-anchor px-5 hover:bg-surface-info disabled:text-ink-quiet disabled:border-rule-strong',
  tertiary: 'text-anchor underline decoration-link decoration-2 underline-offset-4 px-1 hover:decoration-anchor disabled:text-ink-quiet'
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  kind?: Kind
  children: ReactNode
}

export function Button({ kind = 'secondary', className = '', type = 'button', children, ...rest }: Props) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-control text-ui disabled:cursor-not-allowed ${LOOK[kind]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
