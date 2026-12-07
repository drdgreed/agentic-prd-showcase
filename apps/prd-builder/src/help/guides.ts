// The guides inside Help (B32): plain words for PRD Builder's signed-off screens, opened in the Help panel. Read me first
// and How to install PRD Builder come before anyone opens the app, so they stay separate documents (docs/), rewritten at
// the installer checkpoint (TODO.md). Each file starts with its title, which the panel shows as the guide's heading.
import whyWriteAPrd from './guides/why-write-a-prd.md?raw'
import yourFirstPrd from './guides/your-first-prd.md?raw'
import decisionConditions from './guides/decision-conditions.md?raw'

export interface Guide { id: string; title: string; about: string; text: string }

/** A guide's text without its title line, which the panel shows as the guide's heading. */
const body = (md: string) => md.replace(/^# .*\n+/, '')
const title = (md: string) => /^# (.*)$/m.exec(md)?.[1] ?? ''

export const GUIDES: readonly Guide[] = [
  { id: 'why', title: title(whyWriteAPrd), about: 'What a PRD is, what each reader gets, and how PRD Builder gets you there.', text: body(whyWriteAPrd) },
  { id: 'first', title: title(yourFirstPrd), about: 'A first practice run, step by step, and what changes when you go live.', text: body(yourFirstPrd) },
  { id: 'conditions', title: title(decisionConditions), about: 'What a decision condition is, who sets it, and a made-up example.', text: body(decisionConditions) }
]

/** The two guides that come before PRD Builder is opened, named in Help. */
export const SEPARATE = ['Read me first', 'How to install PRD Builder'] as const
