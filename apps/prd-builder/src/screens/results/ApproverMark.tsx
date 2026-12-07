// B81 (David Reed, 2026-11-17): what the Decision, its preview, the receipt and the Session record say about whether who
// decided is on the approver list in Set up. Not on the list is loud, as the names-not-checked warning is, and does not
// block the decision. On the list is said calmly, and never as proof: the list is local and anyone with the app can
// change it, so the names are still recorded as typed. No list set up is one calm line.
import type { OnList } from '../../../shared/bridge'
import { Band } from '../../components/Band'
import { Button } from '../../components/Button'
import { WithBubble } from '../../components/InfoBubble'

export const NOT_ON_LIST = 'Not on the approved list'
export const LIST_NOT_PROOF = 'The list is kept on this computer and anyone with PRD Builder can change it, so this does not prove who decided.'

/** "2026-11-17" as "17 November 2026"; anything else as it was given. */
export function onDay(day: string | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day ?? '')
  if (!m) return day ?? ''
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

interface Props {
  on: OnList | undefined
  /** When listed: the day that entry was set up. */
  since?: string
  /** On the form, where the decision is still to be recorded; on the receipt, where it was. */
  at: 'form' | 'receipt'
  /** On the form with no list: the way to Set up. */
  onSetup?: () => void
  className?: string
}

export function ApproverMark({ on, since, at, onSetup, className = '' }: Props) {
  if (on === 'unlisted')
    return (
      <Band kind="unchecked" label={NOT_ON_LIST} className={className}>
        <p>
          <b>{NOT_ON_LIST}.</b>{' '}
          {at === 'form'
            ? 'This name, role and identifier don’t match anyone listed in Set up. You can still record the decision. The receipt and the Session record will say it was not on the approved list.'
            : 'The person named as deciding did not match anyone on the approved list in Set up when this was recorded. The Registrar kept the record as it was typed.'}
        </p>
      </Band>
    )
  if (on === 'listed')
    return (
      <p className={`prose-measure text-ui ${className}`}>
        <b className="text-anchor">{at === 'form' ? `On the approved list, set up on ${onDay(since)}.` : `On the approved list as set up on ${onDay(since)}.`}</b>{' '}
        {LIST_NOT_PROOF}
      </p>
    )
  if (on === 'no_list')
    return (
      <div className={className}>
        <p className="prose-measure text-ui text-ink-quiet">
          {at === 'form'
            ? 'No approvers are listed in Set up yet. Add them there and each decision can be checked against the list.'
            : 'No approvers were listed in Set up when this was recorded.'}
        </p>
        {at === 'form' && onSetup && <WithBubble id="decision.approvers" className="mt-1 -ml-1"><Button kind="tertiary" onClick={onSetup}>Go to Set up</Button></WithBubble>}
      </div>
    )
  return null
}
