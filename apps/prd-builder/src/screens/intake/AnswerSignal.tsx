// The signal under an answer box (a beta tester's feedback, B65): a moment after the person stops typing, the sidecar's own
// rule for the information threshold (adapter.check, `answer`) says whether this answer will do. Green: it counts.
// Red: a question the brief needs answered is open or too thin, and why, so nobody finds out after "Make the brief"
// at the far end of the page. Never colour alone: an icon and words say it too. A question that may stay open says so.
import { useEffect, useState } from 'react'
import { CircleAlert, CircleCheck } from 'lucide-react'
import type { AnswerStatus } from '../../../shared/bridge'
import { useApp } from '../../app/context'

const WAIT_MS = 600

export function useAnswerSignal(qid: string, text: string): AnswerStatus | undefined {
  const { bridge } = useApp()
  const [seen, setSeen] = useState<{ qid: string; text: string; answer?: AnswerStatus }>()
  useEffect(() => {
    let live = true
    const t = setTimeout(() => {
      bridge.invoke('interview.check', { qid, text }).then((r) => { if (live) setSeen({ qid, text, answer: r.answer }) }, () => undefined)
    }, WAIT_MS)
    return () => { live = false; clearTimeout(t) }
  }, [bridge, qid, text])
  // Only what was said about these very words: a change shows nothing until the check on it comes back.
  return seen && seen.qid === qid && seen.text === text ? seen.answer : undefined
}

export function words(a: AnswerStatus): { good: boolean; line: string; more?: string } {
  if (a.status === 'answered') return { good: true, line: a.core ? 'Good. This answer counts toward the brief.' : 'Good. This is recorded.' }
  if (!a.core) return { good: true, line: 'Fine to leave open. The draft marks it open.' }
  const what = a.status === 'thin' ? 'This answer is too short.' : a.status === 'missing' ? 'Not answered yet.' : 'This reads as “I don’t know”.'
  return { good: false, line: `${what} The brief can’t be made until this question has a real answer.`, more: a.status === 'thin' ? a.why : undefined }
}

export function AnswerSignal({ qid, text, id }: { qid: string; text: string; id?: string }) {
  const answer = useAnswerSignal(qid, text)
  // A blank box has nothing to say yet: the line under it already says whether this question needs a real answer.
  const w = answer && text.trim() ? words(answer) : undefined
  const Icon = w?.good ? CircleCheck : CircleAlert
  return (
    <div id={id} role="status" aria-live="polite" className="mt-2 min-h-6 max-w-[66ch]">
      {w && (
        <p className={'flex items-start gap-2 text-ui font-bold ' + (w.good ? 'text-success' : 'text-alert')}>
          <Icon aria-hidden size={18} className="mt-0.5 shrink-0" />
          <span>{w.line}{w.more ? <span className="font-normal text-ink"> {w.more}</span> : null}</span>
        </p>
      )}
    </div>
  )
}
