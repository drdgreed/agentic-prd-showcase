// Small pieces the results screens share. Every one is a ruled or plain element:
// no cards, no shadows, square bands, 2px controls (design record §5, §7).
import { useId, type ReactNode } from 'react'
import { CircleAlert, CircleCheck, History } from 'lucide-react'
import { useApp } from '../../app/context'
import { Button } from '../../components/Button'
import { InfoBubble, WithBubble } from '../../components/InfoBubble'
import type { BubbleId } from '../../help/bubbles'

/** The page's heading, with the session record one click away (History icon), and the page's own actions. A bubble
 *  after the heading, where given, explains what the page lists (B7). */
export function PageHead({ title, children, actions, bubble }: { title: string; children?: ReactNode; actions?: ReactNode; bubble?: BubbleId }) {
  const { view, setView } = useApp()
  const heading = <h1 className="min-w-0 text-h1 font-bold text-anchor">{title}</h1>
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        {bubble ? <div className="flex min-w-0 items-center gap-1">{heading}<InfoBubble id={bubble} /></div> : heading}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {view.name === 'session' && (
            <WithBubble id="session.record" className="-ml-1">
              <Button kind="tertiary" onClick={() => setView({ name: 'session', id: view.id, record: true })}>
                <History aria-hidden size={18} />Session record
              </Button>
            </WithBubble>
          )}
          {actions}
        </div>
      </div>
      {children}
    </div>
  )
}

interface FieldProps {
  label: string
  hint?: string
  error?: string
  value: string
  onChange: (v: string) => void
  multiline?: boolean
  /** B70: a passphrase: the box shows dots, and the browser is not asked to remember it. */
  secret?: boolean
  autoComplete?: string
  className?: string
  inputId?: string
  /** The information bubble for the region this field is in (B7, review G-02). */
  control?: string
  /** The field's own information bubble, beside its label, outside it so the box keeps the label as its name (B7). */
  bubble?: BubbleId
  /** B78: the hint on the label's line, after it, so two fields side by side keep their boxes on one line whichever has a hint. */
  hintBeside?: boolean
}

export function Field({ label, hint, error, value, onChange, multiline, secret, autoComplete = 'off', className = '', inputId, control, bubble, hintBeside }: FieldProps) {
  const auto = useId()
  const id = inputId ?? auto
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  const box = `mt-2 block w-full rounded-control border bg-white px-3 py-2 text-ui text-ink ${error ? 'border-2 border-alert' : 'border-rule-strong'}`
  const hintLine = hint && <p id={`${id}-hint`} className={hintBeside ? 'text-caption text-ink-quiet' : 'prose-measure text-caption whitespace-pre-wrap text-ink-quiet'}>{hint}</p>
  return (
    <div className={className} data-bubble={bubble}>
      {bubble
        ? <div className="flex items-center gap-1"><label htmlFor={id} className="block text-ui font-bold text-ink">{label}</label><InfoBubble id={bubble} className="-my-2.5" /></div>
        : hintBeside && hintLine
          ? <div data-field-head className="flex flex-wrap items-baseline gap-x-2"><label htmlFor={id} className="block text-ui font-bold text-ink">{label}</label>{hintLine}</div>
          : <label htmlFor={id} className="block text-ui font-bold text-ink">{label}</label>}
      {!(hintBeside && !bubble) && hintLine}
      {multiline ? (
        <textarea id={id} data-bubble-control={control ?? bubble} rows={4} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={describedBy} className={`${box} prose-measure min-h-28`} />
      ) : (
        <input id={id} data-bubble-control={control ?? bubble} type={secret ? 'password' : 'text'} value={value} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={describedBy} className={`${box} min-h-11`} />
      )}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  )
}

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-2 flex gap-2 text-ui text-alert">
      <CircleAlert aria-hidden size={18} className="mt-[3px] shrink-0" />
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </p>
  )
}

/** A result, said under the button that caused it and announced to screen readers. Never a toast. */
export function InlineStatus({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p role="status" className={`flex gap-2 text-ui text-ink ${className}`}>
      <CircleCheck aria-hidden size={18} className="mt-[3px] shrink-0 text-success" />
      {/* A folder path has no spaces to break at, so it may break anywhere rather than push the page sideways. */}
      <span className="prose-measure min-w-0 wrap-anywhere">{children}</span>
    </p>
  )
}

/**
 * Rehearsal runs are watermarked (D12, D16). The word sits behind the page in
 * Grey 25% and multiplies into it, so text over it keeps its contrast; the
 * screen also says it is a rehearsal in words.
 */
export function Watermark() {
  return (
    <div aria-hidden data-watermark="rehearsal" className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none mix-blend-multiply">
      <span className="absolute right-[0.1em] bottom-[-0.1em] text-[clamp(4rem,13vw,11rem)] leading-none font-bold text-surface-quiet">Practice run</span>
    </div>
  )
}

/** A ruled definition list: label and value side by side when its own column has room, stacked when not. */
export function Rows({ rows, className = '' }: { rows: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={`@container border-t border-rule ${className}`}>
      {rows.map((r) => (
        <div key={r.label} className="grid gap-x-6 border-b border-rule py-3 @md:grid-cols-[11rem_minmax(0,1fr)] @xl:grid-cols-[13rem_minmax(0,1fr)]">
          <dt className="text-ui text-ink-quiet">{r.label}</dt>
          <dd className="min-w-0 text-ui break-words text-ink">{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}

interface ChoiceProps<T extends string> {
  name: string
  value: T
  current?: T
  onChoose: (v: T) => void
  label: string
  means: string
  disabled?: boolean
  /** The bubble of the group the option is in (B7): tests/bubbles.test.tsx checks it names the group's own. */
  control?: string
}

/** One option of a radio group, as a ruled row. Every option looks the same until chosen; none is chosen for you. */
export function Choice<T extends string>({ name, value, current, onChoose, label, means, disabled = false, control }: ChoiceProps<T>) {
  const on = current === value
  return (
    <label className={'flex gap-4 border-b border-rule px-2 py-4 sm:px-3 ' + (disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-surface-info') + (on ? ' bg-surface-info' : '')}>
      <input type="radio" name={name} value={value} data-bubble-control={control} checked={on} disabled={disabled} onChange={() => onChoose(value)} className="mt-1 size-5 shrink-0 accent-anchor" />
      <span>
        <span className={'block text-ui font-bold ' + (disabled ? 'text-ink-quiet' : 'text-anchor')}>{label}</span>
        <span className="prose-measure block text-ui text-ink">{means}</span>
      </span>
    </label>
  )
}
