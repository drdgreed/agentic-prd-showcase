// B82 (David Reed, 2026-11-18): on the Decision's preview, above Record decision. The Board member's approval is given
// outside PRD Builder: the operator saves or copies the request (the exact instruction, with its fingerprint), sends it,
// and then says where their approval is and the day they gave it. PRD Builder cannot check who approves, and says so.
// Left blank, the decision still records, marked as not confirmed. A practice run has no real Board.
import { useEffect, useState } from 'react'
import { CircleCheck } from 'lucide-react'
import { BOARD_REF_MAX, boardCheck, boardRefRefusal, localDay } from '../../../shared/board'
import type { BoardRequest, BridgeError, GateInstruction, Session } from '../../../shared/bridge'
import { useApp } from '../../app/context'
import { Band } from '../../components/Band'
import { Button } from '../../components/Button'
import { WithBubble } from '../../components/InfoBubble'
import { onDay } from './ApproverMark'
import { NOT_CONFIRMED, PRACTICE_NO_APPROVAL } from './BoardMark'
import { Field, InlineStatus, Rows } from './ui'

export const BOARD_HEADING = 'Board approval, given outside PRD Builder'
export const COPY_FAILED = 'PRD Builder could not copy to the clipboard. Use Save the request instead.'
const today = () => localDay(new Date())

/** What stops the decision being recorded here: a reference the sidecar would refuse (too long). The rest is recorded, marked. */
export const boardBlocked = (s: Session, ref: string): string | undefined => (s.rehearsal ? undefined : boardRefusal(ref))
const boardRefusal = (ref: string) => boardRefRefusal(ref)

interface Props {
  s: Session
  instruction: GateInstruction
  value: { ref: string; date: string }
  onChange: (v: { ref: string; date: string }) => void
}

export function BoardApprovalSection({ s, instruction, value, onChange }: Props) {
  const { bridge, details } = useApp()
  const [request, setRequest] = useState<BoardRequest>()
  const [said, setSaid] = useState<{ ok: boolean; text: string }>()
  useEffect(() => {
    let live = true
    setRequest(undefined)
    bridge.invoke('decision.request', { id: s.id, instruction }).then((r) => { if (live) setRequest(r) }, () => undefined)
    return () => { live = false }
  }, [bridge, s.id, instruction.instruction_id])

  const head = <h2 id="board-approval" className="text-h2 font-bold text-anchor">{BOARD_HEADING}</h2>
  if (s.rehearsal)
    return (
      <section aria-labelledby="board-approval" className="mt-8 max-w-[56rem]">
        {head}
        <p className="prose-measure mt-3 text-ui">{PRACTICE_NO_APPROVAL}</p>
      </section>
    )

  const save = async () => {
    setSaid(undefined)
    try {
      const r = await bridge.invoke('decision.saveRequest', { id: s.id, instruction })
      setSaid(r.saved ? { ok: true, text: `Saved as ${r.name ?? 'the request'}${r.folder ? ` in ${r.folder}` : ''}.` } : { ok: false, text: 'Not saved: the window was closed without saving.' })
    } catch (err) {
      setSaid({ ok: false, text: (err as BridgeError).message ?? 'The request could not be saved. Try again.' })
    }
  }
  const copy = async () => {
    setSaid(undefined)
    try {
      const text = (request ?? await bridge.invoke('decision.request', { id: s.id, instruction })).text ?? ''
      if (!navigator.clipboard) throw new Error('no clipboard')
      await navigator.clipboard.writeText(text)
      setSaid({ ok: true, text: 'Copied. Paste it into an email or a Teams message to the Board member.' })
    } catch {
      setSaid({ ok: false, text: COPY_FAILED })
    }
  }

  const check = boardCheck(value.ref, value.date, localDay(s.created_at), today())
  const refused = boardRefusal(value.ref)
  const problem = refused ? undefined : check.problem
  return (
    <section aria-labelledby="board-approval" className="mt-8 max-w-[56rem]">
      {head}
      <p className="prose-measure mt-3 text-ui">
        PRD Builder cannot check who approves. Send the request below to the Board member. When they reply, say where their approval is and the day they gave it.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <WithBubble id="decision.board"><Button onClick={() => void save()}>Save the request</Button></WithBubble>
        <Button onClick={() => void copy()}>Copy the request</Button>
      </div>
      {said && (said.ok
        ? <InlineStatus className="mt-3">{said.text}</InlineStatus>
        : <p role="status" className="prose-measure mt-3 text-ui text-alert">{said.text}</p>)}
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <Field inputId="board-ref" control="decision.board" label="Where the approval is" hint={`An email, a message or a ticket: one line, up to ${BOARD_REF_MAX} characters.`}
          value={value.ref} onChange={(ref) => onChange({ ...value, ref })} error={refused} />
        <Field inputId="board-date" control="decision.board" label="Date they approved" hint={`Write it as YYYY-MM-DD, for example ${today()} (year first).`}
          value={value.date} onChange={(date) => onChange({ ...value, date })} />
      </div>
      {check.confirmed ? (
        <p className="prose-measure mt-4 flex gap-2 text-ui text-ink">
          <CircleCheck aria-hidden size={18} className="mt-[3px] shrink-0 text-success" />
          <span className="min-w-0 wrap-anywhere">Board approval will be recorded as confirmed: {value.ref.trim()} ({onDay(check.day!)}).</span>
        </p>
      ) : !refused && (
        <Band kind="unchecked" label={NOT_CONFIRMED} className="mt-4">
          <p><b>{NOT_CONFIRMED}.</b> The decision will record with this mark. You can still record it.</p>
          {problem && <p className="mt-2">{problem}</p>}
        </Band>
      )}
      {details && request && !request.practice && request.fingerprint && (
        <Rows rows={[{ label: 'Request fingerprint', value: <span className="break-all font-mono">{request.fingerprint}</span> }]} className="mt-6" />
      )}
    </section>
  )
}
