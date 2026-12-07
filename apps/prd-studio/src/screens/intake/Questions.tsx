// The scripted questions, one at a time or all on one page (design record §4, §6).
// The AI notice comes first: on its own screen before question 1, then at the top
// of every question. It is never dismissible here.
import type { ReactNode } from 'react'
import { ClipboardList, MessageSquareText } from 'lucide-react'
import type { Script, Session } from '../../../shared/bridge'
import { Band } from '../../components/Band'
import { Button } from '../../components/Button'
import { countWord } from '../../components/Explainer'
import type { AnswerView } from './flow'
import { OnePage } from './OnePage'
import { OneAtATime } from './OneAtATime'
import { useAnswers } from './useAnswers'
import { TELL_INTRO } from './words'

interface Props {
  script: Script
  session: Session
  order: string[]
  start: AnswerView
  /** The interview doors switch between the two views; the document door asks one at a time. */
  switchable?: boolean
  /** The interview door gives the notice its own screen before question 1. */
  noticeScreen?: boolean
  title?: string
  intro?: string
  /** Shown straight after the AI notice, which always comes first (e.g. a returned decision's reason). */
  banner?: ReactNode
}

/** The notice between questions: the exact words, smaller on a phone so the question stays in view. */
export function NoticeLine({ text }: { text: string }) {
  return <Band kind="notice"><p className="text-caption md:text-ui">{text}</p></Band>
}

export function Questions({ script, session, order, start, switchable = true, noticeScreen = true, title = 'Tell us about the idea', intro = TELL_INTRO, banner }: Props) {
  const a = useAnswers(session, order, start, script.refusal)
  const { flow, dispatch } = a
  const guided = flow.view === 'guided'
  const toggle = () => dispatch({ type: 'view', view: guided ? 'form' : 'guided' })

  if (guided && noticeScreen && !flow.noticeSeen) {
    const n = countWord(order.length)
    return (
      <section aria-labelledby="notice-title">
        <Band kind="notice"><p className="py-1 text-h3 md:py-3 md:text-question">{script.notice}</p></Band>
        {banner}
        <h1 id="notice-title" className="mt-10 text-h1 font-bold text-anchor">{title}</h1>
        <p className="prose-measure mt-4">{intro}</p>
        <p className="prose-measure mt-2">{n.charAt(0).toUpperCase() + n.slice(1)} questions, one at a time. “I don’t know” is a fine answer to any of them.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
          <Button kind="primary" onClick={() => dispatch({ type: 'begin' })}>Start the questions</Button>
          {switchable && <Button kind="tertiary" onClick={toggle}><ClipboardList aria-hidden size={18} />Show all on one page</Button>}
        </div>
      </section>
    )
  }

  return (
    <>
      <NoticeLine text={script.notice} />
      {banner}
      {a.kept && <Band kind="instruction" className="mt-6">{a.kept}</Band>}
      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
        <h1 className={'font-bold text-anchor ' + (guided ? 'sr-only md:not-sr-only md:text-h2' : 'text-h1')}>{title}</h1>
        {switchable && (
          <Button kind="tertiary" onClick={toggle} className="-ml-1">
            {guided ? <><ClipboardList aria-hidden size={18} />Show all on one page</> : <><MessageSquareText aria-hidden size={18} />Show one at a time</>}
          </Button>
        )}
      </div>
      <p className={'prose-measure mt-2 text-ink-quiet ' + (guided ? 'hidden md:block' : '')}>
        {guided ? intro : `The same ${countWord(order.length)} questions, all visible. Leave a blank where there’s no answer yet: it is recorded as “I don’t know”.`}
      </p>
      {guided ? <OneAtATime script={script} answers={a} /> : <OnePage script={script} answers={a} />}
    </>
  )
}
