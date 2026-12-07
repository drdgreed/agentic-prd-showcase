// B7: every clickable control on a finished part of PRD Builder has its information bubble, saying what the control
// does, the options, and what happens when you choose it; the bubble works by mouse and by keyboard; Help, from the
// header, holds what a PRD is, the seven steps and every bubble's words; the route has seven steps, Set up first.
// The finished parts so far are the shell's (the header, the route and Back to sessions), and the Set up, Sessions,
// Start, Tell us, Brief, Decision, Draft, Files and Session record screens, whose main content is checked whole. Each screen joins as it is signed off (design/PRD_Builder/PRD_Builder_Design_Record_v0.1.md §4).
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { PrdBuilderBridge } from '../shared/bridge'
import { App } from '../src/app/App'
import { AppContext, type AppState } from '../src/app/context'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { BUBBLES, type BubbleId } from '../src/help/bubbles'
import { GUIDES } from '../src/help/guides'
import { Locked } from '../src/screens/results/DraftParts'
import { answerFor, FAST } from './checked'

const PASS = 'correct horse battery'

afterEach(() => { cleanup(); window.history.replaceState(null, '', '/'); vi.unstubAllEnvs() })

/** The mock, seeded as the browser build is with `/?seed=…`, answering at once. */
function seeded(search = ''): PrdBuilderBridge {
  window.history.replaceState(null, '', '/' + search)
  vi.stubEnv('MODE', 'web')
  return createMockBridge(FAST)
}

/** The finished parts of the screens: each of their controls must have a bubble. */
const FINISHED = ['header', 'nav[aria-label="Route"]', 'nav[aria-label="Back"]']
const CONTROLS = 'button, a[href], input, select, textarea, summary, [role="button"], [role="switch"], [role="link"]'
const STEPS = ['Set up', 'Start', 'Tell us', 'Brief', 'Decision', 'Draft', 'Files']

/** Controls in the finished parts that no bubble explains (review G-02). A control is explained when it is the one
 *  control of a WithBubble pair (data-bubble-wrap), or when, in a region with a bubble, it names that region's bubble
 *  (data-bubble-control): a control added to a region later is not covered by its neighbours. A bubble's own buttons
 *  are exempt, and so is a panel's Close (data-bubble-exempt). */
function withoutBubble(parts: readonly string[]): string[] {
  const out: string[] = []
  for (const part of parts)
    for (const root of document.querySelectorAll(part))
      for (const el of root.querySelectorAll<HTMLElement>(CONTROLS)) {
        if (el.hasAttribute('data-bubble-exempt') || el.closest('[data-info-bubble]') || el.closest('[data-bubble-wrap]')) continue
        const region = el.closest<HTMLElement>('[data-bubble]')
        if (region && el.getAttribute('data-bubble-control') === region.dataset['bubble']) continue
        out.push(`${part}: ${el.tagName.toLowerCase()} “${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim()}”`)
      }
  return out
}

/** React's reports of elements nested where HTML does not allow them (review T-04). */
const nested = (spy: { mock: { calls: unknown[][] } }) =>
  spy.mock.calls.map((c) => c.map(String).join(' ')).filter((m) => /cannot (be a descendant|be a child|contain a nested)/.test(m))

/** WithBubble pairs that hold anything but one control beside their bubble (review G-02). */
function crowded(): string[] {
  return [...document.querySelectorAll<HTMLElement>('[data-bubble-wrap]')]
    .filter((w) => [...w.querySelectorAll(CONTROLS)].filter((c) => !c.closest('[data-info-bubble]')).length !== 1)
    .map((w) => w.dataset['bubble'] ?? '?')
}

/** Groups that do not carry the bubble they name (so a group cannot be marked without its bubble). A group inside
 *  another (a follow-up question inside the check on the Brief) carries its own, and its bubble is not the outer's. */
function mismatched(): string[] {
  return [...document.querySelectorAll<HTMLElement>('[data-bubble]')].filter((g) => {
    const own = [...g.querySelectorAll<HTMLElement>('[data-info-bubble]')].filter((b) => b.closest('[data-bubble]') === g)
      .map((b) => b.getAttribute('data-info-bubble'))
    return !own.length || own.some((id) => id !== g.dataset['bubble'])
  }).map((g) => g.dataset['bubble'] ?? '?')
}

/** Bubbles inside an element that holds phrasing only, or inside a name (review T-04), or inside a live region (review
 *  Y-07): the panel is a block, a bubble's button inside a label, heading, button or link would join that element's
 *  name, and one inside a live region would be read out with it. */
function misplaced(): string[] {
  return [...document.querySelectorAll<HTMLElement>('[data-info-bubble]')]
    .filter((b) => b.parentElement?.closest('p, legend, label, h1, h2, h3, h4, h5, h6, button, a, summary, [role="status"], [role="alert"], [aria-live]'))
    .map((b) => b.dataset['infoBubble'] ?? '?')
}

function covered(where: string, parts: readonly string[] = FINISHED) {
  expect(withoutBubble(parts), where).toEqual([])
  expect(mismatched(), where).toEqual([])
  expect(crowded(), where).toEqual([])
  expect(misplaced(), where).toEqual([])
}

const route = () => screen.getByRole('navigation', { name: 'Route' })
/** The wide route's step names: each step's second child, after its dot. */
const stepNames = () => [...route().querySelectorAll('ol')[0]!.children].map((li) => li.children[1]?.textContent)

describe('every control in the finished parts has its bubble (B7)', () => {
  it('on Sessions, Settings, Start, and every stop of a finished session', async () => {
    setBridgeForTests(seeded('?seed=files'))
    render(<App />)
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    await screen.findByRole('button', { name: 'Project Meridian' })  // the list has loaded, so its controls are checked too
    covered('Sessions', [...FINISHED, 'main'])
    // Review F-06: a session's row says its step as the route does, out of seven, Set up first.
    expect(screen.getByText('Step 7 of 7, Files').closest('td')?.textContent).toBe('Step 7 of 7, Files')
    fireEvent.click(screen.getByRole('button', { name: 'Change Set up' }))
    await screen.findByRole('heading', { name: 'Set up', level: 1 })
    covered('Set up', [...FINISHED, 'main'])
    fireEvent.click(screen.getByRole('button', { name: 'Back to sessions' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    await screen.findByRole('button', { name: 'Start the session' })
    covered('Start', [...FINISHED, 'main'])
    fireEvent.click(screen.getByRole('button', { name: 'Back to sessions' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Your files', level: 1 })
    await screen.findByRole('button', { name: 'Start another PRD' })  // the files have loaded, so their controls are checked too
    covered('Files', [...FINISHED, 'main'])
    for (const name of ['Start', 'Tell us', 'Brief', 'Decision', 'Draft']) {
      fireEvent.click(within(route()).getAllByRole('button', { name })[0]!)
      await waitFor(() => expect(within(route()).getAllByRole('button', { name: 'Files' }).length).toBeGreaterThan(0))
      // Start, looked back at from a session: what was recorded, and Return, whose bubble is beside it.
      const whole = ['Start', 'Tell us', 'Brief', 'Decision', 'Draft'].includes(name)
      if (whole) await screen.findByRole('button', { name: name === 'Draft' ? 'Open your files' : 'Return to Files' })
      covered(name, whole ? [...FINISHED, 'main'] : FINISHED)
    }
  })
})

describe('Start: a bubble beside every control (B7)', () => {
  /** Sessions, then Start a session: the new session's form. */
  async function openStart(search = '') {
    setBridgeForTests(seeded(search))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
    await screen.findByRole('button', { name: 'Start the session' })
  }

  it('with Live offered: the four names, both questions about the way in, and how the full draft runs', async () => {
    const errors = vi.spyOn(console, 'error')
    await openStart('?liveready')
    await screen.findByRole('group', { name: 'How the full draft runs' })  // a live draft can run here, so Live is offered
    fireEvent.click(screen.getByLabelText('No, nothing yet'))
    // Each group is named by its question alone: the bubble after the question is not part of the name.
    await screen.findByRole('group', { name: 'One at a time, or all on one page?' })
    expect(screen.getByRole('group', { name: 'Is anything written down already?' })).toBeTruthy()
    covered('Start, Live offered', [...FINISHED, 'main'])
    // B20: the recording notice says where what is said goes in a live session, in these words and no others.
    expect(screen.getByLabelText('Recording notice').textContent).toBe('This session is recorded on this computer. What the person ' +
      'with the idea says is kept word for word, and that transcript is their personal data. It is kept here; in a live session ' +
      'the AI models also read what they say, for the check and the draft. How long it’s kept is for the Data Protection ' +
      'Officer to set.')
    // Each box is named by its label alone, and its bubble is beside the label.
    const boxes = { 'The person with the idea': 'start.requester', 'Their business line': 'start.businessLine',
      'A working name for the idea': 'start.product', 'Operator': 'start.operator' } as const
    for (const [label, id] of Object.entries(boxes)) {
      expect(screen.getByLabelText(label).getAttribute('data-bubble-control'), label).toBe(id)
      expect(screen.getByRole('button', { name: 'More information', description: `About ${BUBBLES[id].title}` })).toBeTruthy()
    }
    for (const id of ['start.whatIsPrd', 'start.written', 'start.pace', 'start.mode', 'start.start'] as const)
      expect(screen.getByRole('button', { name: 'More information', description: `About ${BUBBLES[id].title}` }), id).toBeTruthy()
    expect(nested(errors)).toEqual([])
  })

  it('with Live not offered: the line that says it is a practice run has the same bubble as the choice', async () => {
    const errors = vi.spyOn(console, 'error')
    await openStart()
    const line = (await screen.findByText(/^This is a practice run:/)).closest('[data-bubble]')!
    expect(line.getAttribute('data-bubble')).toBe('start.mode')
    expect(screen.queryByRole('group', { name: 'How the full draft runs' })).toBeNull()
    covered('Start, practice run only', [...FINISHED, 'main'])
    // Review T-04: a bubble's panel is a block, so it never sits inside a paragraph, where React reports bad nesting.
    expect(nested(errors)).toEqual([])
  })
})

describe('Tell us: a bubble beside every other control (B7)', () => {
  /** A new session on the given door, opened at Tell us. */
  async function openAt(door: 'interview' | 'form' | 'document', search = '') {
    const b = seeded(search)
    await b.invoke('sessions.create', { product: 'Controls', requester: 'R', business_line: 'B', operator: 'O', door })
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Controls' }))
  }
  const main = [...FINISHED, 'main']
  const about = (id: keyof typeof BUBBLES) => screen.getAllByRole('button', { name: 'More information', description: `About ${BUBBLES[id].title}` })
  /** The bubble a button sits beside: its WithBubble pair's (review U-11). */
  const pairOf = (name: string) => screen.getByRole('button', { name }).closest('[data-bubble-wrap]')?.getAttribute('data-bubble')

  it('one at a time: the notice, a question with Back and Answers so far, then all on one page', async () => {
    await openAt('interview')
    await screen.findByRole('button', { name: 'Start the questions' })
    covered('Tell us, the notice', main)
    for (const id of ['tell.begin', 'tell.view'] as const) expect(about(id), id).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Start the questions' }))
    await waitFor(() => expect(document.getElementById('answer')).toBeTruthy())
    fireEvent.change(document.getElementById('answer')!, { target: { value: answerFor(1) } })
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
    await screen.findByRole('button', { name: 'Back' })
    // Question 2: Back, Next question, I don't know, and question 1 in Answers so far, wide and folded.
    expect(screen.getAllByRole('button', { name: /Go back to this question/ }).length).toBeGreaterThan(0)
    covered('Tell us, question 2', main)
    for (const id of ['tell.back', 'tell.next', 'tell.dontKnow', 'tell.view'] as const) expect(about(id), id).toHaveLength(1)
    expect(about('tell.soFar')).toHaveLength(2)  // beside the side column's heading, and beside the fold
    expect([pairOf('Back'), pairOf('Next question'), pairOf('I don’t know'), pairOf('Show all on one page')])
      .toEqual(['tell.back', 'tell.next', 'tell.dontKnow', 'tell.view'])
    fireEvent.click(screen.getByRole('button', { name: 'Show all on one page' }))
    await screen.findByRole('button', { name: 'Make the brief' })
    covered('Tell us, all on one page', main)
    expect(pairOf('Make the brief')).toBe('tell.makeBrief')
    expect(pairOf('Show one at a time')).toBe('tell.view')
  })

  it('all on one page, below the threshold: the panel’s bubble, which Answer question N names (review U-11)', async () => {
    await openAt('form')
    fireEvent.click(await screen.findByRole('button', { name: 'Make the brief' }))  // every box blank: "I don't know"
    const heading = await screen.findByRole('heading', { name: 'The information threshold is not met yet' })
    expect(heading.closest('[data-bubble]')?.getAttribute('data-bubble')).toBe('tell.threshold')
    expect(screen.getByRole('button', { name: /^Answer question \d+$/ }).getAttribute('data-bubble-control')).toBe('tell.threshold')
    covered('Tell us, all on one page below the threshold', main)
  })

  it('question 10 answered yes: Add the document and Remove name their own bubble, inside the question’s (review U-04)', async () => {
    setBridgeForTests(seeded('?seed=tell'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByText('Question 10 of 10')
    fireEvent.change(document.getElementById('answer')!, { target: { value: 'Yes, the coding guide on the Finance SharePoint.' } })
    const add = await screen.findByRole('button', { name: 'Add the document' })
    expect(add.getAttribute('data-bubble-control')).toBe('tell.addAtQ10')
    expect(add.closest('[data-bubble]')?.getAttribute('data-bubble')).toBe('tell.addAtQ10')
    covered('Tell us, question 10 answered yes', main)
    fireEvent.click(add)
    const remove = await screen.findByRole('button', { name: /^Remove / })
    expect(remove.getAttribute('data-bubble-control')).toBe('tell.addAtQ10')
    covered('Tell us, a document added at question 10', main)
  })

  it('below the information threshold: the panel and Answer question N name its bubble', async () => {
    setBridgeForTests(seeded('?seed=tell&below'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Make the brief' }))
    const heading = await screen.findByRole('heading', { name: 'The information threshold is not met yet' })
    expect(heading.closest('[data-bubble]')?.getAttribute('data-bubble')).toBe('tell.threshold')
    expect(screen.getByRole('button', { name: /^Answer question \d+$/ }).getAttribute('data-bubble-control')).toBe('tell.threshold')
    covered('Tell us, below the threshold', main)
    expect(pairOf('Make the brief')).toBe('tell.makeBrief')  // the last question's, one at a time
  })

  it('from a document: the list, Add, Read, what it covers, then the missing questions', async () => {
    await openAt('document')
    await screen.findByRole('button', { name: 'Add a document' })
    covered('Tell us, no document yet', main)
    fireEvent.click(screen.getByRole('button', { name: 'Add a document' }))
    await screen.findByRole('button', { name: 'Read document' })
    covered('Tell us, a document added', main)
    for (const id of ['tell.document', 'tell.add', 'tell.read'] as const) expect(about(id), id).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Read document' }))
    await screen.findByRole('button', { name: 'Answer the missing questions' })
    covered('Tell us, what the document covers', main)
    for (const id of ['tell.threshold', 'tell.missing'] as const) expect(about(id), id).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Answer the missing questions' }))
    await waitFor(() => expect(document.getElementById('answer')).toBeTruthy())
    covered('Tell us, the missing questions', main)
    // Answered, the brief made, and Tell us looked back at from the Brief: the document way in again, with Return
    // (review U-11).
    const open: [string, string][] = [['q4', 'Never approve a lease or change the tracker without a person.'], ['q6', 'No.'],
      ['q8', 'In the background.'], ['q9', 'Abstracts done in a day instead of a week.']]
    for (const [qid, text] of open) {
      await waitFor(() => expect(document.getElementById('answer')?.getAttribute('data-bubble-control')).toBe(`tell.${qid}`))
      fireEvent.change(document.getElementById('answer')!, { target: { value: text } })
      fireEvent.click(screen.getByRole('button', { name: qid === 'q9' ? 'Make the brief' : 'Next question' }))
    }
    await screen.findByRole('heading', { name: /^(Your brief|What your document covers)$/, level: 1 })
    await screen.findByRole('heading', { name: /^Check for missing information/ })
    covered('the Brief, a document way in', main)
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Tell us' })[0]!)
    await screen.findByRole('button', { name: 'Return to Brief' })
    covered('Tell us, the document way in looked back at', main)
    expect(pairOf('Return to Brief')).toBe('tell.return')
  })
})

describe('the Brief: a bubble beside every control (B7)', () => {
  const main = [...FINISHED, 'main']
  const about = (id: keyof typeof BUBBLES) => screen.getAllByRole('button', { name: 'More information', description: `About ${BUBBLES[id].title}` })
  /** A seeded session, opened at the Brief. */
  async function openBrief(search: string) {
    setBridgeForTests(seeded(search))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Your brief', level: 1 })
  }

  it('before the check: the intake record, the threshold, and the check to run', async () => {
    await openBrief('?seed=brief')
    await screen.findByRole('button', { name: 'Check for missing information' })
    covered('the Brief, before the check', main)
    for (const id of ['brief.intake', 'brief.threshold', 'brief.check'] as const) expect(about(id), id).toHaveLength(1)
  })

  it('with follow-up questions: each to answer or dismiss, one settled, and the decision held', async () => {
    await openBrief('?seed=brief&reviewed')
    const boxes = await screen.findAllByLabelText('The requester’s answer')
    covered('the Brief, follow-ups open', main)
    expect(about('brief.followup')).toHaveLength(boxes.length)
    expect(about('brief.decide')).toHaveLength(1)
    fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss it instead' })[0]!)
    await screen.findByLabelText('Why you are dismissing it')
    covered('the Brief, a follow-up to dismiss', main)
    fireEvent.click(screen.getByRole('button', { name: 'Answer it instead' }))
    fireEvent.change(screen.getAllByLabelText('The requester’s answer')[0]!, { target: { value: 'The lease team, for every portfolio manager.' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Save the answer' })[0]!)
    await screen.findByRole('button', { name: 'Change this' })
    covered('the Brief, a follow-up settled', main)
  })

  it('after the check failed twice: going on without it', async () => {
    await openBrief('?seed=brief&reviewfail')
    await screen.findByRole('button', { name: 'Go on without the check' })
    covered('the Brief, the check failed twice', main)
    expect(about('brief.goOn')).toHaveLength(1)
  })

  it('an answer changed after the check: its follow-ups fold away as an earlier check’s', async () => {
    await openBrief('?seed=brief&reviewed')
    fireEvent.change((await screen.findAllByLabelText('The requester’s answer'))[0]!, { target: { value: 'The lease team.' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Save the answer' })[0]!)
    await screen.findByRole('button', { name: 'Change this' })
    // Back to Tell us from the route, where question 10 is on screen, change it, and make the brief again: the check is
    // out of date, so its follow-ups are an earlier check's.
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Tell us' })[0]!)
    await screen.findByText('Question 10 of 10')
    const box = document.getElementById('answer') as HTMLTextAreaElement
    fireEvent.change(box, { target: { value: 'No, nothing is written down yet.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Make the brief' }))
    await screen.findByRole('heading', { name: 'Your brief', level: 1 })
    await screen.findByText(/^The earlier check’s follow-up questions/)
    covered('the Brief, an earlier check’s follow-ups', main)
    expect(about('brief.earlier').length).toBeGreaterThan(0)
  })
})

describe('the Brief: the states the review found unchecked (review V-07)', () => {
  const main = [...FINISHED, 'main']
  const pairOf = (name: string) => screen.getByRole('button', { name }).closest('[data-bubble-wrap]')?.getAttribute('data-bubble')
  async function open(search: string, heading: string) {
    setBridgeForTests(seeded(search))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: heading, level: 1 })
  }

  it('below the threshold: an answer changed on Tell us after the brief, and Answer question N names its bubble', async () => {
    await open('?seed=brief', 'Your brief')
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Tell us' })[0]!)
    await screen.findByText('Question 10 of 10')
    fireEvent.click(screen.getAllByRole('button', { name: /^1(?!\d).*Go back to this question/ })[0]!)
    await screen.findByText('Question 1 of 10')
    fireEvent.change(document.getElementById('answer')!, { target: { value: 'I don’t know' } })
    fireEvent.click(screen.getAllByRole('button', { name: /^10(?!\d).*Go back to this question/ })[0]!)
    await screen.findByText('Question 10 of 10')
    fireEvent.click(screen.getByRole('button', { name: 'Make the brief' }))
    await screen.findByRole('heading', { name: 'One answer is still needed' })  // B44: the Brief's compact status
    expect(screen.getByRole('button', { name: /^Answer question \d+$/ }).getAttribute('data-bubble-control')).toBe('brief.threshold')
    covered('the Brief, below the threshold', main)
  })

  it('gone on without the check: Try the check again names the check’s bubble', async () => {
    await open('?seed=brief&reviewfail', 'Your brief')
    fireEvent.change(await screen.findByLabelText('Why you are going on without it'), { target: { value: 'The model is unreachable from this office today.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Go on without the check' }))
    const again = await screen.findByRole('button', { name: 'Try the check again' })
    expect(again.getAttribute('data-bubble-control')).toBe('brief.check')
    covered('the Brief, gone on without the check', main)
  })

  it('looked back at from Decision and from Files: each way back beside its own bubble', async () => {
    await open('?seed=decision', 'Record the decision')
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Brief' })[0]!)
    await screen.findByRole('heading', { name: 'Your brief', level: 1 })
    await screen.findByRole('button', { name: 'Record the decision' })
    covered('the Brief, from Decision', main)
    expect(pairOf('Record the decision')).toBe('brief.decide')
    cleanup()
    await open('?seed=files', 'Your files')
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Brief' })[0]!)
    await screen.findByRole('button', { name: 'Return to Files' })
    expect(pairOf('Return to Files')).toBe('brief.return')
  })
})

describe('B20: two Tell us fixes, in PRD Builder only (David, 2026-10-26)', () => {
  /** The session's saved answer to a question. */
  const saved = async (b: PrdBuilderBridge, qid: string) =>
    (await b.invoke('sessions.list').then((l) => b.invoke('sessions.get', { id: l[0]!.id }))).answers.find((a) => a.qid === qid)?.text

  it('one at a time, Make the brief saves an answer changed on another question before it reads the threshold (U-02)', async () => {
    const b = seeded('?seed=tell')
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByText('Question 10 of 10')
    fireEvent.click(screen.getAllByRole('button', { name: /^1(?!\d).*Go back to this question/ })[0]!)
    await screen.findByText('Question 1 of 10')
    fireEvent.change(document.getElementById('answer')!, { target: { value: 'I don’t know' } })
    fireEvent.click(screen.getAllByRole('button', { name: /^10(?!\d).*Go back to this question/ })[0]!)
    await screen.findByText('Question 10 of 10')
    fireEvent.click(screen.getByRole('button', { name: 'Make the brief' }))
    // Question 1, a core question, is now "I don't know": the threshold holds the brief, here at Tell us.
    await screen.findByRole('heading', { name: 'The information threshold is not met yet' })
    expect(await saved(b, 'q1')).toBe("I don't know")
    expect(screen.queryByRole('heading', { name: 'Your brief', level: 1 })).toBeNull()
  })

  it('I don’t know where “I don’t know” is recorded: the box says so, and the typed words are not saved (U-03)', async () => {
    const b = seeded('?seed=tell&below')
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByText('Question 10 of 10')
    fireEvent.click(screen.getAllByRole('button', { name: /^4(?!\d).*Go back to this question/ })[0]!)
    await screen.findByText('Question 4 of 10')
    fireEvent.change(document.getElementById('answer')!, { target: { value: 'Words typed, then I don’t know pressed.' } })
    fireEvent.click(screen.getByRole('button', { name: 'I don’t know' }))
    await screen.findByText('Question 5 of 10')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    await screen.findByText('Question 4 of 10')
    expect((document.getElementById('answer') as HTMLTextAreaElement).value).toBe("I don't know")
    fireEvent.click(screen.getByRole('button', { name: 'Back to sessions' }))  // leaving Tell us saves what changed
    await screen.findByRole('button', { name: 'Project Meridian' })
    expect(await saved(b, 'q4')).toBe("I don't know")
  })
})

describe('Decision: a bubble beside every control (B7)', () => {
  const main = [...FINISHED, 'main']
  const pairOf = (name: string) => screen.getByRole('button', { name }).closest('[data-bubble-wrap]')?.getAttribute('data-bubble')
  /** A seeded session, opened at Decision. */
  async function openDecision(search: string) {
    setBridgeForTests(seeded(search))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
    // B46: the seeded session names who will decide and Set up its Board member, so they show as one line; the form's
    // own fields, which these tests check, open with Change who decided (tests/decision-names.test.tsx holds the line).
    const change = screen.queryByRole('button', { name: 'Change who decided' })
    if (change) {
      covered('Decision, the names as one line', [...FINISHED, 'main'])  // the one line's controls beside their bubbles too
      fireEvent.click(change)
    }
  }
  /** The approver, the Board member, and an outcome; the conditions or reason where it needs one. */
  function fill(outcome: 'Approved' | 'Approved with conditions' | 'Returned', note = '', instructor = 'aigb-chair') {
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Jordan Ellis' } })
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'Business Owner' } })
    fireEvent.change(screen.getByLabelText('On the instruction of'), { target: { value: instructor } })
    // jsdom runs an option's label and meaning together ("ApprovedThe full draft…"), so each is matched by its start.
    const rx = { 'Approved': /^Approved(?! with)/, 'Approved with conditions': /^Approved with conditions/, 'Returned': /^Returned/ }[outcome]
    fireEvent.click(screen.getByRole('radio', { name: rx }))
    if (note) fireEvent.change(screen.getByLabelText(outcome === 'Returned' ? 'Reason' : 'Conditions'), { target: { value: note } })
  }

  it('the form in a practice run: each group named by its words, every control beside its bubble, the skip too', async () => {
    await openDecision('?seed=decision')
    await screen.findByRole('button', { name: 'Preview the record' })
    expect(screen.getByRole('group', { name: 'Decided by' })).toBeTruthy()
    expect(screen.getByRole('group', { name: 'The decision' })).toBeTruthy()
    covered('Decision, the form', main)
    expect([pairOf('Preview the record'), pairOf('Skip in a practice run')]).toEqual(['decision.preview', 'decision.skip'])
    expect(screen.getByLabelText('On the instruction of').getAttribute('data-bubble-control')).toBe('decision.instructor')
    fill('Approved with conditions', 'Review the pack with Legal before the first send.')
    expect(screen.getByLabelText('Conditions').getAttribute('data-bubble-control')).toBe('decision.note')
    covered('Decision, the form with conditions', main)
  })

  it('the preview, the record, and the receipt that opens the full draft', async () => {
    await openDecision('?seed=decision')
    fill('Approved')
    fireEvent.click(await screen.findByRole('button', { name: 'Preview the record' }))
    await screen.findByRole('button', { name: 'Record decision' })
    covered('Decision, the preview', main)
    expect([pairOf('Record decision'), pairOf('Change the decision')]).toEqual(['decision.record', 'decision.change'])
    fireEvent.click(screen.getByRole('button', { name: 'Record decision' }))
    await screen.findByRole('button', { name: 'Go to the full draft' })
    covered('Decision, the receipt', main)
    expect(pairOf('Go to the full draft')).toBe('decision.toDraft')
  })

  it('returned: the receipt sends the session back to Tell us to revise', async () => {
    await openDecision('?seed=decision')
    fill('Returned', 'Say which leases the pack covers.')
    fireEvent.click(await screen.findByRole('button', { name: 'Preview the record' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Record decision' }))
    await screen.findByRole('button', { name: 'Revise the answers' })
    covered('Decision, returned', main)
    expect(pairOf('Revise the answers')).toBe('decision.revise')
  })

  it('live: no skip; and before the check, the way to what holds the decision', async () => {
    await openDecision('?seed=decision&live')
    await screen.findByRole('button', { name: 'Preview the record' })
    expect(screen.queryByRole('button', { name: 'Skip in a practice run' })).toBeNull()
    covered('Decision, live', main)
    cleanup()
    await openDecision('?seed=decision&unchecked')
    await screen.findByRole('button', { name: 'Go to the Brief' })
    covered('Decision, before the check', main)
    expect(pairOf('Go to the Brief')).toBe('decision.fix')
  })

  it('a conflict: another Board member records a different outcome, and the settled decision is recorded next', async () => {
    // A long chain through four screens: each step may wait longer than the default second (review W-10), and on a busy
    // machine longer than five (checkpoint Q-09): it waits for each screen to show, up to fifteen seconds.
    const slow = { timeout: 15_000 }
    await openDecision('?seed=decision')
    fill('Returned', 'Say which leases the pack covers.')
    fireEvent.click(await screen.findByRole('button', { name: 'Preview the record' }, slow))
    fireEvent.click(await screen.findByRole('button', { name: 'Record decision' }, slow))
    fireEvent.click(await screen.findByRole('button', { name: 'Revise the answers' }, slow))
    // Back at Tell us, on question 10: make the brief again, then on to the decision.
    fireEvent.click(await screen.findByRole('button', { name: 'Make the brief' }, slow))
    await screen.findByRole('heading', { name: 'Your brief', level: 1 }, slow)
    // The brief shows at once from what Make the brief kept, but Record the decision stays held until the threshold's
    // state is read; pressed before then, it points to what holds it and stays on the Brief (D57). So wait for it to
    // open (CI on Windows, PR 45: one run in twelve locally).
    await waitFor(() => expect(screen.getByRole('button', { name: 'Record the decision' }).getAttribute('aria-disabled')).toBeNull(), slow)
    fireEvent.click(screen.getByRole('button', { name: 'Record the decision' }))
    await screen.findByRole('button', { name: 'Preview the record' }, slow)
    fireEvent.click(screen.getByRole('button', { name: 'Change who decided' }))  // B46: a second Board member this time
    fill('Approved', '', 'aigb-member-2')
    fireEvent.click(screen.getByRole('button', { name: 'Preview the record' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Record decision' }, slow))
    await screen.findByRole('button', { name: 'Record the settled decision' }, slow)
    covered('Decision, a conflict', main)
    expect(pairOf('Record the settled decision')).toBe('decision.again')
    // The settled decision's form, saying who should be told (review W-11).
    fireEvent.click(screen.getByRole('button', { name: 'Record the settled decision' }))
    await screen.findByRole('button', { name: 'Preview the record' }, slow)
    covered('Decision, the settled form', main)
  }, 120_000)  // its steps wait up to fifteen seconds each on a busy machine; vitest's own limit is five in all

  it('the Registrar refuses a decision already recorded: Open the session record sits after the alert (W-09, W-11)', async () => {
    const mock = seeded('?seed=decision')
    let previewed: unknown
    const b: PrdBuilderBridge = {
      invoke: (async (method: string, ...params: unknown[]) => {
        const out = await (mock.invoke as (m: string, ...p: unknown[]) => Promise<unknown>)(method, ...params)
        if (method === 'decision.preview') previewed = out
        return out
      }) as PrdBuilderBridge['invoke'],
      on: mock.on.bind(mock)
    }
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
    fill('Approved')
    const slow = { timeout: 5000 }  // a busy machine renders the form after the default second
    fireEvent.click(await screen.findByRole('button', { name: 'Preview the record' }, slow))
    await screen.findByRole('button', { name: 'Record decision' }, slow)
    // The same instruction recorded elsewhere first, as from a second window: the Registrar refuses it here.
    const sid = (await b.invoke('sessions.list'))[0]!.id
    await b.invoke('decision.record', { id: sid, instruction: previewed as never })
    fireEvent.click(screen.getByRole('button', { name: 'Record decision' }))
    const open = await screen.findByRole('button', { name: 'Open the session record' }, slow)
    expect(open.closest('[role="alert"]')).toBeNull()
    expect(pairOf('Open the session record')).toBe('session.record')
    covered('Decision, a replay refused', main)
  }, 30_000)

  it('held by an answer that falls short of the threshold: Go to Tell us (W-11)', async () => {
    await openDecision('?seed=decision')
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Tell us' })[0]!)
    await screen.findByText('Question 10 of 10')
    fireEvent.click(screen.getAllByRole('button', { name: /^1(?!\d).*Go back to this question/ })[0]!)
    await screen.findByText('Question 1 of 10')
    fireEvent.change(document.getElementById('answer')!, { target: { value: 'I don’t know' } })
    fireEvent.click(screen.getAllByRole('button', { name: /^10(?!\d).*Go back to this question/ })[0]!)
    await screen.findByText('Question 10 of 10')
    fireEvent.click(screen.getByRole('button', { name: 'Make the brief' }))
    await screen.findByRole('heading', { name: 'Your brief', level: 1 })
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Decision' })[0]!)
    await screen.findByRole('button', { name: 'Go to Tell us' })
    covered('Decision, held at the threshold', main)
    expect(pairOf('Go to Tell us')).toBe('decision.fix')
  })

  it('a decision gone stale at Draft, the check still current: Decision decides again (W-11)', async () => {
    // The intake record reworded by the Assembler, no answer changed: the decision is stale, the check still holds.
    setBridgeForTests(seeded('?seed=draft&intake_wording'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Record the decision' }))
    expect(await screen.findByText('Decide again.')).toBeTruthy()  // in bold, before why
    await screen.findByRole('button', { name: 'Preview the record' })
    covered('Decision, deciding again at Draft', main)
  })

  it('skipped in a practice run, then looked at again: the way on to the full draft', async () => {
    await openDecision('?seed=decision')
    fireEvent.click(await screen.findByRole('button', { name: 'Skip in a practice run' }))
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Record the decision', level: 1 })).toBeNull())
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Decision' })[0]!)
    await screen.findByText(/^This practice run skipped the decision/)
    covered('Decision, skipped', main)
    expect(pairOf('Go to the full draft')).toBe('decision.toDraft')
  })
})

describe('Draft: a bubble beside every control (B7)', () => {
  const main = [...FINISHED, 'main']
  const pairOf = (name: string) => screen.getByRole('button', { name }).closest('[data-bubble-wrap]')?.getAttribute('data-bubble')
  /** A seeded session, opened at Draft. */
  async function openDraft(search: string) {
    setBridgeForTests(seeded(search))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
  }

  it('a practice run: to start, running, the question before stopping, then stopped', async () => {
    await openDraft('?seed=draft')
    await screen.findByRole('button', { name: 'Start the full draft' })
    // B2: How it runs says practice run (its first words are in bold, so the paragraph is read whole).
    expect(screen.getByRole('heading', { name: 'How it runs' }).nextElementSibling?.textContent).toMatch(/^A practice run\. It replays a recorded run/)
    // B2: so does the watermark on a practice run's screens (review X-09).
    expect(document.querySelector('[data-watermark="rehearsal"]')?.textContent).toBe('Practice run')
    covered('Draft, to start', main)
    expect(pairOf('Start the full draft')).toBe('draft.start')
    fireEvent.click(screen.getByRole('button', { name: 'Start the full draft' }))
    await screen.findByRole('button', { name: 'Stop the draft' })
    covered('Draft, running', main)
    expect([pairOf('Stop the draft'), pairOf('Open your files')]).toEqual(['draft.stop', 'draft.files'])
    fireEvent.click(screen.getByRole('button', { name: 'Stop the draft' }))
    await screen.findByRole('button', { name: 'Stop the draft now' })
    covered('Draft, the question before stopping', main)
    expect([pairOf('Stop the draft now'), pairOf('Keep drafting')]).toEqual(['draft.stopNow', 'draft.keep'])
    fireEvent.click(screen.getByRole('button', { name: 'Stop the draft now' }))
    await screen.findByRole('button', { name: 'Start the full draft again' })
    covered('Draft, stopped', main)
    expect(pairOf('Start the full draft again')).toBe('draft.again')
  })

  it('stopped by the checks: what they found, their results, and the files the draft left', async () => {
    await openDraft('?seed=draft&fail&stopped')
    await screen.findByRole('button', { name: 'Open the check results' })
    const summary = (await screen.findByText(/^What the stopped draft left:/)).closest('summary')!
    expect(summary.getAttribute('data-bubble-control')).toBe('draft.left')
    // The fold's bubble is before its summary, so Tab reaches it first (review X-09).
    const foldBubble = document.querySelector('[data-info-bubble="draft.left"] > button')!
    expect(summary.compareDocumentPosition(foldBubble) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy()
    covered('Draft, stopped by the checks', main)
    expect(pairOf('Open the check results')).toBe('draft.report')
    // A file it left, opened: Back to the draft and Save have the Draft's bubbles, not Files'.
    fireEvent.click(screen.getByRole('button', { name: 'Open the check results' }))
    await screen.findByRole('button', { name: 'Back to the draft' })
    covered('Draft, a file open', main)
    expect(pairOf('Back to the draft')).toBe('draft.viewBack')
    const save = screen.getByRole('button', { name: /^Save / })
    expect([save.getAttribute('data-bubble-control'), save.closest('[data-bubble]')?.getAttribute('data-bubble')]).toEqual(['draft.viewSave', 'draft.viewSave'])
  })

  it('live: the question before a live draft, with Go back', async () => {
    await openDraft('?seed=draft&live&liveready')
    fireEvent.click(await screen.findByRole('button', { name: 'Start the full draft' }))
    await screen.findByRole('button', { name: 'Start the live draft' })
    // C-0088: the spending cap is in dollars, and the line says the working stage is charged.
    expect(screen.getByText(/^Start a live draft\?/).parentElement?.textContent)
      .toMatch(/ It stops by itself once its cost reaches the spending cap, \$10\.00, set in Set up. The stage that is working when it is stopped is charged\.$/)
    covered('Draft, the question before a live draft', main)
    expect([pairOf('Start the live draft'), pairOf('Go back')]).toEqual(['draft.startLive', 'draft.goBack'])
  })

  it('closed, as the decision no longer covers the answers: the way to the Decision step', async () => {
    await openDraft('?seed=draft&stale')
    await screen.findByRole('button', { name: 'Record the decision' })
    covered('Draft, closed', main)
    expect(pairOf('Record the decision')).toBe('draft.record')
  })

  it('closed, in each state: the way to the decision beside a bubble titled as its button (review X-07)', () => {
    const app = { view: { name: 'home' }, setView: () => undefined } as unknown as AppState
    const go = () => undefined
    const cases: [Parameters<typeof Locked>[0], string, BubbleId][] = [
      [{ state: 'none', onDecision: go }, 'Record the decision', 'draft.record'],
      [{ state: 'conflict', onDecision: go }, 'Record the decision', 'draft.record'],
      [{ state: 'stale', cause: 'check_added', onDecision: go }, 'Record the decision', 'draft.record'],
      [{ state: 'returned', onDecision: go }, 'See the decision', 'draft.see'],
      [{ state: 'none', text: 'The skip no longer covers it.', label: 'Go to the Decision stop', bubble: 'draft.toDecision', onDecision: go }, 'Go to the Decision stop', 'draft.toDecision']
    ]
    for (const [props, name, id] of cases) {
      render(<AppContext.Provider value={app}><main><Locked {...props} /></main></AppContext.Provider>)
      covered(`Draft, closed (${props.state})`, ['main'])
      expect([pairOf(name), BUBBLES[id].title]).toEqual([id, name])
      cleanup()
    }
  })

  it('skipped in a practice run, then an answer changed: Go to the Decision stop (review X-07)', async () => {
    const b = seeded('?seed=decision')
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Skip in a practice run' }))
    await screen.findByRole('button', { name: 'Start the full draft' })
    const id = (await b.invoke('sessions.list'))[0]!.id
    await b.invoke('sessions.saveAnswer', { id, qid: 'q7', text: 'The UK first; Ireland and the EU later.', mode: 'guided' })
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Decision' })[0]!)
    await screen.findByText(/^This practice run skipped the decision/)
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Draft' })[0]!)
    await screen.findByRole('button', { name: 'Go to the Decision stop' })
    covered('Draft, the skip no longer covers it', main)
    expect(pairOf('Go to the Decision stop')).toBe('draft.toDecision')
  })

  it('live: running, and a live session that can’t run yet (review X-09)', async () => {
    await openDraft('?seed=draft&live&liveready')
    fireEvent.click(await screen.findByRole('button', { name: 'Start the full draft' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Start the live draft' }))
    await screen.findByRole('button', { name: 'Stop the draft' })
    covered('Draft, live, running', main)
    cleanup()
    await openDraft('?seed=draft&live')
    await screen.findByText(/^A live draft can’t run on this computer yet\./)
    covered('Draft, live, can’t run yet', main)
    expect(screen.getByRole('button', { name: 'Start the full draft' })).toHaveProperty('disabled', true)
    expect(pairOf('Start the full draft')).toBe('draft.start')
  })
})

describe('Files: a bubble beside every control (B7)', () => {
  const main = [...FINISHED, 'main']
  const pairOf = (el: Element) => el.closest('[data-bubble-wrap]')?.getAttribute('data-bubble')
  /** The bubble a control names, and the region it is in: the same for a control explained by a region's bubble. */
  const named = (el: Element) => [el.getAttribute('data-bubble-control'), el.closest('[data-bubble]')?.getAttribute('data-bubble')]
  /** A seeded session, opened at Files once its files are listed. */
  async function openFiles(search: string) {
    setBridgeForTests(seeded(search))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Your files', level: 1 })
    await screen.findByRole('button', { name: 'Start another PRD' })
    // B49: the readers' files and the checks start folded, each fold's button beside its bubble; then all are opened.
    covered('Files, folded', [...FINISHED, 'main'])
    for (const b of screen.getAllByRole('button', { name: /^View the (\d+ files|file)$/ })) {
      expect(pairOf(b)).toBe('files.group')
      fireEvent.click(b)
    }
    fireEvent.click(screen.getByRole('button', { name: 'View the quality checks' }))
  }

  it('a practice run: the list’s bubble after the heading, named by every Open and Save; its own words say practice run', async () => {
    await openFiles('?seed=files')
    covered('Files, a practice run', main)
    expect(screen.getByRole('heading', { name: 'Your files', level: 1 }).nextElementSibling?.getAttribute('data-info-bubble')).toBe('files.list')
    const fileButtons = screen.getAllByRole('button', { name: /^(Open|Save) (?!all files$|the brief$|the PRD set as one document$)/ })
    expect(pairOf(screen.getByRole('button', { name: 'Open the brief' }))).toBe('files.openBrief')  // B49
    expect(fileButtons.length).toBeGreaterThan(10)
    for (const b of fileButtons) expect(named(b), b.getAttribute('aria-label') ?? '').toEqual(['files.list', 'files.list'])
    // The list's region is the whole page, so only a listed file's Open and Save, and Save's choices, may name it (review Y-07).
    for (const el of document.querySelectorAll('[data-bubble-control="files.list"]'))
      expect(el.closest('section[aria-label] li'), el.textContent ?? '').toBeTruthy()
    expect(named(screen.getByRole('button', { name: 'Save all files' }))).toEqual(['files.saveAll', 'files.saveAll'])
    expect(named(screen.getByRole('button', { name: 'Save the PRD set as one document' }))).toEqual(['files.saveSet', 'files.saveSet'])  // B67
    expect(named(screen.getByRole('switch', { name: /^Include the intake record/ }))).toEqual(['files.withIntake', 'files.withIntake'])
    expect(pairOf(screen.getByRole('button', { name: 'Start another PRD' }))).toBe('files.another')
    // Back to sessions twice: the shell's, top left, and this one at the foot, each beside its own bubble.
    expect(screen.getAllByRole('button', { name: 'Back to sessions' }).map(pairOf)).toEqual(['back', 'files.sessions'])
    // A practice run is never copied, so no shared-folder button; B2: the screen's own words say practice run.
    expect(screen.queryByRole('button', { name: /shared folder/ })).toBeNull()
    expect(screen.getByText(/ as a practice run, so no model ran and nothing was charged\./)).toBeTruthy()
    expect(screen.getByText('These are example files.').parentElement?.textContent).toMatch(/^These are example files\. A practice run replays /)
    expect(screen.getByText(/^A practice run is never copied to the shared folder: /)).toBeTruthy()
  })

  it('a file open: Back to your files and Save, each with its own bubble; the line under its name says practice run', async () => {
    await openFiles('?seed=files')
    fireEvent.click(screen.getByRole('button', { name: 'Open Brief for the requester' }))
    // The legend of underlines comes only with a document that has tags; the mock's brief has none, so wait for the text.
    await screen.findByRole('heading', { name: 'Brief for the requester', level: 1 })
    await waitFor(() => expect(document.querySelector('[aria-busy]')).toBeNull())
    expect(screen.queryByRole('alert')).toBeNull()  // loaded, not an error band standing where the document should be
    covered('Files, a file open', main)
    expect(pairOf(screen.getByRole('button', { name: 'Back to your files' }))).toBe('files.viewBack')
    expect(named(screen.getByRole('button', { name: 'Save Brief for the requester' }))).toEqual(['files.viewSave', 'files.viewSave'])
    expect(screen.getByRole('heading', { name: 'Brief for the requester', level: 1 }).nextElementSibling?.textContent)
      .toBe('For the requester. An example file from a practice run: it describes another agent, the Registrar, not Project Meridian.')
    fireEvent.click(screen.getByRole('button', { name: 'Back to your files' }))
    await screen.findByRole('heading', { name: 'Your files', level: 1 })
  })

  it('a .json file and a folder, opened: Save offers one format each, beside the viewer’s bubble (review Y-07)', async () => {
    await openFiles('?seed=files')
    for (const [name, save] of [['Gate report (every check in full)', 'json'], ['Machine spec folder (M)', 'zip']] as const) {
      fireEvent.click(screen.getByRole('button', { name: `Open ${name}` }))
      await screen.findByRole('heading', { name, level: 1 })
      await waitFor(() => expect(document.querySelector('[aria-busy]')).toBeNull())
      covered(`Files, ${name} open`, main)
      expect(named(screen.getByRole('button', { name: `Save ${name} as a .${save}` }))).toEqual(['files.viewSave', 'files.viewSave'])
      fireEvent.click(screen.getByRole('button', { name: 'Back to your files' }))
      await screen.findByRole('heading', { name: 'Your files', level: 1 })
    }
  })

  it('a folder the picker refuses: its words show under Shared folder, and nothing changes (B31)', async () => {
    const b = seeded('?seed=files&live')
    const invoke = b.invoke.bind(b)
    const refused = 'The shared folder cannot be inside the repository or inside PRD Builder’s own folder.'
    b.invoke = ((m: string, p: unknown) => (m === 'settings.pick' ? Promise.reject({ code: 'bad_setting', message: refused })
      : (invoke as (m: string, p: unknown) => Promise<unknown>)(m, p))) as typeof b.invoke
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Choose a shared folder' }))
    expect((await screen.findByRole('alert')).textContent).toBe(refused)
    expect(screen.getByRole('button', { name: 'Choose a shared folder' })).toBeTruthy()
    covered('Files, a folder refused', main)
  })

  it('live, copied once: a second copy to the same folder is refused, and the list says so (review Y-01)', async () => {
    await openFiles('?seed=files&live&folder')
    for (const time of [1, 2]) {
      fireEvent.click(screen.getByRole('button', { name: 'Copy to shared folder' }))
      const dialog = await screen.findByRole('dialog', { name: 'Copy to the shared folder' })
      await within(dialog).findByRole('heading', { name: 'Included' })
      fireEvent.click(within(dialog).getByRole('button', { name: 'Copy to shared folder' }))
      if (time === 1) await screen.findByText(/^Copied to shared folder: /)
      else expect((await within(dialog).findByRole('alert')).textContent).toMatch(/already in the shared folder/)
    }
    covered('Files, a second copy refused', main)
  })

  it('live: Choose a shared folder, then Copy to shared folder and the list it opens, with its switch, Copy and Cancel', async () => {
    await openFiles('?seed=files&live')
    covered('Files, live, no shared folder', main)
    expect(pairOf(screen.getByRole('button', { name: 'Choose a shared folder' }))).toBe('files.choose')
    fireEvent.click(screen.getByRole('button', { name: 'Choose a shared folder' }))
    const copy = await screen.findByRole('button', { name: 'Copy to shared folder' })
    covered('Files, live', main)
    expect(pairOf(copy)).toBe('files.copy')
    fireEvent.click(copy)
    const dialog = await screen.findByRole('dialog', { name: 'Copy to the shared folder' })
    await within(dialog).findByRole('heading', { name: 'Included' })
    covered('Files, the copy’s list', main)
    expect(named(within(dialog).getByRole('switch', { name: /^Include the intake record/ }))).toEqual(['files.shareIntake', 'files.shareIntake'])
    expect(pairOf(within(dialog).getByRole('button', { name: 'Copy to shared folder' }))).toBe('files.copyNow')
    expect(pairOf(within(dialog).getByRole('button', { name: 'Cancel' }))).toBe('files.cancel')
  })
})

describe('the session record: a bubble beside every control (B7)', () => {
  const main = [...FINISHED, 'main']
  const pairOf = (el: Element) => el.closest('[data-bubble-wrap]')?.getAttribute('data-bubble')
  /** A seeded session's record, opened from its step's Session record, once its events are read. */
  async function openRecord(search: string) {
    const b = seeded(search)
    await b.invoke('owner.setPassphrase', { passphrase: PASS })  // as after Set up, then locked as a new run of the app is (B70)
    await b.invoke('owner.lock')
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Session record' }))
    await screen.findByRole('heading', { name: 'Session record', level: 1 })
    await screen.findByText(/^Tamper check: every event intact/)  // the record's own; the receipt has its own
  }

  it('Continue and Delete; then the question, with the name to type, Delete and Keep; its words say practice run', async () => {
    await openRecord('?seed=files')
    covered('Session record', main)
    expect(pairOf(screen.getByRole('button', { name: 'Continue the session' }))).toBe('record.continue')
    // B70: locked, the record offers an unlock prompt and no Delete button; unlocked, the Delete button and Lock.
    expect(screen.queryByRole('button', { name: 'Delete this session' })).toBeNull()
    expect(screen.getByText('Owner only')).toBeTruthy()
    const phrase = screen.getByLabelText('Owner passphrase') as HTMLInputElement
    expect([phrase.type, phrase.autocomplete, phrase.getAttribute('data-bubble-control')]).toEqual(['password', 'current-password', 'record.ownerPassphrase'])
    expect(pairOf(screen.getByRole('button', { name: 'Unlock' }))).toBe('record.unlock')
    expect((screen.getByRole('button', { name: 'Unlock' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(phrase, { target: { value: 'not the passphrase' } })
    fireEvent.click(screen.getByRole('button', { name: 'Unlock' }))
    expect((await screen.findByText('That passphrase is not right.')).textContent).toBeTruthy()
    expect(phrase.value).toBe('')  // cleared on failure as on success; the message stays
    expect(screen.queryByRole('button', { name: 'Delete this session' })).toBeNull()
    fireEvent.change(phrase, { target: { value: PASS } })
    fireEvent.click(screen.getByRole('button', { name: 'Unlock' }))
    await screen.findByRole('button', { name: 'Delete this session' })
    covered('Session record, unlocked', main)
    expect(pairOf(screen.getByRole('button', { name: 'Lock' }))).toBe('record.lock')
    expect(pairOf(screen.getByRole('button', { name: 'Delete this session' }))).toBe('record.delete')
    // B2: the timeline says practice run. B20, applied here too: the answers' note says the AI models read them, live.
    expect(screen.getByText('Full draft started as a practice run')).toBeTruthy()
    expect(screen.getByText(/^These are the requester’s own words/).textContent).toBe('These are the requester’s own words, and their ' +
      'personal data. They are kept on this computer; in a live session the AI models also read them, for the check and the draft. ' +
      'How long they are kept is for the Data Protection Officer to set. Only finished files go to the shared folder, and the intake ' +
      'record, which quotes these answers, only if you include it.')
    // The app puts focus on a new screen's heading on the next frame (App.tsx); a person clicks after that.
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Session record', level: 1 })))
    fireEvent.click(screen.getByRole('button', { name: 'Delete this session' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete this session?' })
    covered('Session record, deleting it', main)
    const name = within(dialog).getByRole('textbox', { name: 'Type the idea’s working name to confirm' })
    // It opens on the name, not on the bubble before it (review Z-01); capitals count, spaces at the ends don't.
    expect(document.activeElement).toBe(name)
    const deleteNow = within(dialog).getByRole('button', { name: 'Delete this session' }) as HTMLButtonElement
    for (const [typed, off] of [['project pulse', true], ['  Project Meridian ', false], ['', true]] as const) {
      fireEvent.change(name, { target: { value: typed } })
      expect(deleteNow.disabled, `“${typed}”`).toBe(off)
    }
    expect([name.getAttribute('data-bubble-control'), name.closest('[data-bubble]')?.getAttribute('data-bubble')]).toEqual(['record.confirmName', 'record.confirmName'])
    expect(pairOf(within(dialog).getByRole('button', { name: 'Delete this session' }))).toBe('record.deleteNow')
    expect(pairOf(within(dialog).getByRole('button', { name: 'Keep the session' }))).toBe('record.keep')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Keep the session' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue the session' }))
    await screen.findByRole('heading', { name: 'Your files', level: 1 })
  })
})

describe('the session record in each state (review Z-08)', () => {
  const main = [...FINISHED, 'main']
  const pairOf = (el: Element) => el.closest('[data-bubble-wrap]')?.getAttribute('data-bubble')
  const record = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Session record' }))
    await screen.findByRole('heading', { name: 'Session record', level: 1 })
    await screen.findByText(/^Tamper check: every event intact/)
  }

  it('opened from Decision, before any decision, then from Draft: the same controls, and Continue goes back', async () => {
    setBridgeForTests(seeded('?seed=decision'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
    await record()
    expect(screen.getByText('No decision recorded yet. It is recorded at the Decision stop.')).toBeTruthy()
    covered('Session record, from Decision', main)
    expect(pairOf(screen.getByRole('button', { name: 'Continue the session' }))).toBe('record.continue')
    fireEvent.click(screen.getByRole('button', { name: 'Continue the session' }))
    await screen.findByRole('heading', { name: 'Record the decision', level: 1 })
  })

  it('a practice run that skipped its decision says so, beside the timeline’s words (B31)', async () => {
    setBridgeForTests(seeded('?seed=decision'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Skip in a practice run' }))
    await screen.findByRole('button', { name: 'Start the full draft' })
    await record()
    expect(screen.getByText('No decision recorded: this practice run skipped it.')).toBeTruthy()
    expect(screen.getByText('Decision skipped, as a practice run may')).toBeTruthy()
    covered('Session record, the decision skipped', main)
  })

  it('the browser build refuses a delete while a draft runs, as the sidecar does; once it stops, the session goes (review Z-04)', async () => {
    const b = seeded('?seed=draft')
    const id = (await b.invoke('sessions.list'))[0]!.id
    await b.invoke('runs.start', { id, mode: 'rehearsal' })
    await b.invoke('owner.setPassphrase', { passphrase: PASS })  // sets it and unlocks (B70)
    await expect(b.invoke('sessions.delete', { id, confirm_product: 'Project Meridian' })).rejects.toMatchObject({ code: 'run_active' })
    await b.invoke('runs.stop', { id })
    await b.invoke('sessions.delete', { id, confirm_product: 'Project Meridian' })
    expect((await b.invoke('sessions.list')).map((x) => x.id)).not.toContain(id)
  })
})

describe('the coverage check itself (review G-02)', () => {
  it('a control added to a region, or beside a control in a pair, is caught', async () => {
    setBridgeForTests(seeded())
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change Set up' }))
    await screen.findByRole('heading', { name: 'Set up', level: 1 })
    expect(withoutBubble([...FINISHED, 'main'])).toEqual([])
    const sneak = document.createElement('button')
    sneak.textContent = 'Delete all sessions'
    document.querySelector('[data-bubble="setup.live"]')!.appendChild(sneak)
    expect(withoutBubble([...FINISHED, 'main'])).toEqual(['main: button “Delete all sessions”'])
    sneak.remove()
    const twin = document.createElement('button')
    document.querySelector('[data-bubble="header.help"]')!.appendChild(twin)
    expect(crowded()).toEqual(['header.help'])
  })
})

describe('the bubble (B7)', () => {
  it('closes when focus moves on, and when a side panel opens; one Escape then closes the panel (review F-04)', async () => {
    setBridgeForTests(seeded())
    render(<App />)
    const about = await screen.findByRole('button', { name: 'More information', description: 'About Help' })
    fireEvent.click(about)
    expect(about.getAttribute('aria-expanded')).toBe('true')
    const help = screen.getByRole('button', { name: 'Help' })
    fireEvent.blur(about, { relatedTarget: help })
    expect(about.getAttribute('aria-expanded')).toBe('false')
    // Open again, then open Help without moving focus (a click in jsdom): the panel closes the bubble.
    fireEvent.click(about)
    expect(about.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(help)
    const panel = await screen.findByRole('dialog', { name: 'Help' })
    expect(about.getAttribute('aria-expanded')).toBe('false')
    fireEvent.keyDown(panel, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Help' })).toBeNull())
  })

  it('opens with its three parts, and closes with Escape, a click outside, or Close; focus goes back to it', async () => {
    setBridgeForTests(seeded())
    render(<App />)
    // Named "More information", described by the control it explains, so the control's own name finds it alone.
    const about = await screen.findByRole('button', { name: 'More information', description: 'About Help' })
    expect(screen.getAllByRole('button', { name: /Help/ })).toHaveLength(1)
    expect(about.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(about)
    expect(about.getAttribute('aria-expanded')).toBe('true')
    const panel = document.getElementById(about.getAttribute('aria-controls')!)!
    expect(panel.getAttribute('role')).toBe('status')
    for (const part of ['What it does', 'Your options', 'What happens when you choose it']) expect(panel.textContent).toContain(part)
    expect(panel.textContent).toContain(BUBBLES['header.help'].does)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(about.getAttribute('aria-expanded')).toBe('false')
    expect(panel.textContent).toBe('')
    expect(document.activeElement).toBe(about)
    fireEvent.click(about)
    fireEvent.pointerDown(document.body)
    expect(about.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(about)
    fireEvent.click(within(panel).getByRole('button', { name: 'Close' }))
    expect(about.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(about)
  })
})

describe('Help (B7)', () => {
  it('opens from the header: what a PRD is, the seven steps in order, and every bubble’s words; Close goes back', async () => {
    setBridgeForTests(seeded())
    render(<App />)
    const help = await screen.findByRole('button', { name: 'Help' })
    help.focus()  // a click focuses the button in a browser; jsdom does not
    fireEvent.click(help)
    const panel = await screen.findByRole('dialog', { name: 'Help' })
    expect(within(panel).getByRole('heading', { name: 'What is a PRD?' })).toBeTruthy()
    const steps = within(panel).getByRole('heading', { name: 'The seven steps' }).closest('section')!
    expect([...steps.querySelectorAll('li')].map((li) => li.querySelector('span')?.textContent)).toEqual(STEPS.map((s, i) => `${i + 1}. ${s}`))
    for (const b of Object.values(BUBBLES)) {
      expect(panel.textContent).toContain(b.title)
      expect(panel.textContent).toContain(b.then)
    }
    fireEvent.click(within(panel).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(document.activeElement).toBe(help))
  })

  it('the guides open inside Help: each from its name, which names the list’s bubble, then Back to Help (B32)', async () => {
    setBridgeForTests(seeded())
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Help' }))
    const panel = await screen.findByRole('dialog', { name: 'Help' })
    covered('Help', ['dialog[open]'])
    const names = GUIDES.map((g) => within(panel).getByRole('button', { name: g.title }))
    expect(names.map((b) => [b.getAttribute('data-bubble-control'), b.closest('[data-bubble]')?.getAttribute('data-bubble')]))
      .toEqual(GUIDES.map(() => ['help.guides', 'help.guides']))
    expect(GUIDES.map((g) => g.title)).toEqual(['Why write a PRD?', 'Your first PRD', 'What are decision conditions?'])
    fireEvent.click(names[1]!)
    const title = await within(panel).findByRole('heading', { name: 'Your first PRD', level: 3 })
    expect(document.activeElement).toBe(title)
    // The guide's sections sit under its heading (Markdown panel): ## is an h4.
    expect(within(panel).getByRole('heading', { name: '1. Set up', level: 4 })).toBeTruthy()
    covered('Help, a guide open', ['dialog[open]'])
    expect(within(panel).getByRole('button', { name: 'Back to Help' }).closest('[data-bubble-wrap]')?.getAttribute('data-bubble')).toBe('help.back')
    fireEvent.click(within(panel).getByRole('button', { name: 'Back to Help' }))
    await waitFor(() => expect(document.activeElement).toBe(within(panel).getByRole('button', { name: 'Your first PRD' })))
  })
})

describe('the guides say what the screens say (B32)', () => {
  // Every control the first-PRD guide tells you to press or fill is named in the app's own code, as the screen says it.
  const SAID = ['Save and continue', 'Start a session', 'Is anything written down already?', 'How the full draft runs', 'Practice run',
    'Start the session', 'Start the questions', 'Next question', 'I don’t know', 'Make the brief', 'Check for missing information',
    'Record the decision', 'Decided by', 'On the instruction of', 'Approved', 'Approved with conditions', 'Returned',
    'Preview the record', 'Record decision', 'Skip in a practice run', 'Start the full draft', 'Open your files', 'Save all files',
    'Copy to shared folder', 'Session record']
  it('each control the guide names, in bold, is on its screen with those words', () => {
    const guide = GUIDES.find((g) => g.id === 'first')!.text
    const bold = [...guide.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]!)
    for (const name of SAID) expect(bold, name).toContain(name)
    const code = ['src/screens', 'src/components', 'src/screens/results', 'src/screens/intake']
      .flatMap((d) => readdirSync(join(__dirname, '..', d)).filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(join(__dirname, '..', d, f), 'utf8')))
      .join('\n') + readFileSync(join(__dirname, '..', 'src', 'screens', 'results', 'decision.ts'), 'utf8')
    for (const name of SAID) expect(code.includes(name), name).toBe(true)
  })
})

describe('the route: seven steps, Set up first (B7)', () => {
  it('Set up is done once the operator is named; looked at again, it is done and on screen, and Start goes back to Sessions', async () => {
    setBridgeForTests(seeded())
    render(<App />)
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    expect(stepNames()).toEqual(STEPS)
    expect(route().querySelector('li[aria-current="step"]')?.textContent).toContain('Start')
    expect(route().textContent).toContain('Step 2 of 7: Start')
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Set up' })[0]!)
    await screen.findByRole('heading', { name: 'Set up', level: 1 })
    // Review F-01: Set up is done by its rule, so here it is done and the step on screen; you are still at Start.
    const wide = route().querySelectorAll('ol')[0]!.children
    expect(wide[0]!.textContent).toContain('Done')
    expect(within(wide[0] as HTMLElement).getByRole('button', { name: 'Set up' }).getAttribute('aria-current')).toBe('page')
    expect(route().querySelector('li[aria-current="step"]')?.textContent).toContain('Start')
    fireEvent.click(within(wide[1] as HTMLElement).getByRole('button', { name: 'Start' }))
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
  })

  it('Set up shows done on Start and inside a session; opened from a session, the route goes back to it (review F-01, F-02)', async () => {
    setBridgeForTests(seeded('?seed=files'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start a session' }))
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    expect(route().querySelectorAll('ol')[0]!.children[0]!.textContent).toContain('Done')
    fireEvent.click(screen.getByRole('button', { name: 'Back to sessions' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    await screen.findByRole('heading', { name: 'Your files', level: 1 })
    expect(route().querySelectorAll('ol')[0]!.children[0]!.textContent).toContain('Done')
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Set up' })[0]!)
    await screen.findByRole('heading', { name: 'Set up', level: 1 })
    // The session's place is kept: Files is where it is, and one click goes back to it.
    expect(route().querySelector('li[aria-current="step"]')?.textContent).toContain('Files')
    fireEvent.click(within(route()).getAllByRole('button', { name: 'Files' })[0]!)
    await screen.findByRole('heading', { name: 'Your files', level: 1 })
  })

  it('outside a session the Draft time is a practice run’s, and says so; Help gives the live time too (review F-03)', async () => {
    setBridgeForTests(seeded())
    render(<App />)
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    expect(route().querySelectorAll('ol')[0]!.children[5]!.textContent).toContain('Under a minute, as a practice run')
    const help = screen.getByRole('button', { name: 'Help' })
    help.focus()
    fireEvent.click(help)
    const panel = await screen.findByRole('dialog', { name: 'Help' })
    await waitFor(() => expect(panel.textContent).toContain('The full draft takes under a minute as a practice run; a live draft’s time is not yet measured at high effort, so expect more than at medium effort.'))
  })

  it('with no operator named, PRD Builder opens on Set up, Start a session waits for it, and a name is needed to go on', async () => {
    const b = seeded()
    await b.invoke('settings.set', { operator_name: '' })
    setBridgeForTests(b)
    render(<App />)
    await screen.findByRole('heading', { name: 'Set up', level: 1 })
    expect(route().querySelector('li[aria-current="step"]')?.textContent).toContain('Set up')
    expect(route().textContent).toContain('Step 1 of 7: Set up')
    expect(screen.getByText(/^Welcome to PRD Builder\./)).toBeTruthy()
    covered('Set up, the first time', [...FINISHED, 'main'])
    // No session starts before Set up is done (B40): on Sessions, Set up comes first, and Start a session is held, still
    // focusable, saying why; a press takes you to Open Set up, as the Brief's held button does (D57).
    fireEvent.click(screen.getByRole('button', { name: 'Back to sessions' }))
    // Review S-01: on Sessions, Set up is still the step you are at, so the route has no button for it yet, as the
    // Set up bubble says; Open Set up opens it.
    const start = await screen.findByRole('button', { name: 'Start a session' })
    expect(within(route()).queryAllByRole('button', { name: 'Set up' })).toHaveLength(0)
    expect(BUBBLES['home.setup'].options).toContain('Once Set up is done, the Set up step on the route')
    expect(screen.getByRole('heading', { name: 'Step 1: Set up', level: 2 })).toBeTruthy()
    expect(start.getAttribute('aria-disabled')).toBe('true')
    expect(document.getElementById(start.getAttribute('aria-describedby')!)?.textContent).toBe('Start a session lights up once Set up is saved.')
    expect(screen.queryByRole('button', { name: 'Change Set up' })).toBeNull()
    const open = screen.getByRole('button', { name: 'Open Set up' })
    fireEvent.click(start)
    expect(screen.getByRole('heading', { name: 'Start a PRD', level: 1 })).toBeTruthy()
    expect(document.activeElement).toBe(open)
    fireEvent.click(open)
    const heading = await screen.findByRole('heading', { name: 'Set up', level: 1 })
    await waitFor(() => expect(document.activeElement).toBe(heading))  // the new screen's heading takes focus first (D47)
    // Saving with no name says why, on the field, puts the cursor there, and saves nothing.
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }))
    expect(await screen.findByText('Type your name. Each session records who typed it in.')).toBeTruthy()
    const name = screen.getByLabelText('Name')
    expect(document.activeElement).toBe(name)
    expect((await b.invoke('settings.get')).operator_name).toBe('')
    // Named and saved: on to Sessions, where Set up is done and Start is the step you are on.
    fireEvent.change(name, { target: { value: 'Dana Whitfield' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }))
    await screen.findByRole('heading', { name: 'Start a PRD', level: 1 })
    expect((await b.invoke('settings.get')).operator_name).toBe('Dana Whitfield')
    expect(route().querySelector('li[aria-current="step"]')?.textContent).toContain('Start')
    // Set up done: one line says so, Change Set up reopens it, and Start a session lights up.
    expect(screen.getByText('Set up is done.').parentElement?.textContent).toBe('Set up is done. Dana Whitfield, AI Product Owner')
    expect(screen.getByRole('button', { name: 'Change Set up' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Open Set up' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Start a session' }).getAttribute('aria-disabled')).toBeNull()
    expect(screen.queryByText('Start a session lights up once Set up is saved.')).toBeNull()
  })
})

describe('Set up (B7)', () => {
  it('says whether a live draft can run here, and checks again when asked; saving afterwards stays on Set up', async () => {
    setBridgeForTests(seeded())
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change Set up' }))
    await screen.findByRole('heading', { name: 'Set up', level: 1 })
    expect(await screen.findByText(/^A live draft can’t run on this computer yet\./)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }))
    expect(await screen.findByText('Checked again.')).toBeTruthy()
    // Not the first time: the button says Save settings, and saving stays here and says so.
    expect(screen.queryByRole('button', { name: 'Save and continue' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }))
    expect(await screen.findByText('Settings saved.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Set up', level: 1 })).toBeTruthy()
  })
})

describe('Set up’s Check again reports a fresh answer only (review D-03)', () => {
  it('a check that does not answer says so, and never says Checked again', async () => {
    const mock = seeded()
    let fail = false
    const b: PrdBuilderBridge = {
      invoke: (async (method: string, ...params: unknown[]) => {
        if (method === 'app.preflight' && fail) throw { code: 'helper_down', message: 'no answer' }
        return (mock.invoke as (m: string, ...p: unknown[]) => Promise<unknown>)(method, ...params)
      }) as PrdBuilderBridge['invoke'],
      on: mock.on.bind(mock)
    }
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change Set up' }))
    await screen.findByRole('heading', { name: 'Set up', level: 1 })
    fail = true
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }))
    expect(await screen.findByText(/^The check didn’t answer, so what you see is from before\./)).toBeTruthy()
    expect(screen.queryByText('Checked again.')).toBeNull()
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }))
    expect(await screen.findByText('Checked again.')).toBeTruthy()
    expect(screen.queryByText(/^The check didn’t answer/)).toBeNull()
  })
})

describe('Tell us: a bubble after each question (B7; David, 2026-10-25)', () => {
  /** A new session on the given door, opened at Tell us, past the notice. */
  async function openTell(door: 'interview' | 'form' | 'document') {
    const b = seeded()
    await b.invoke('sessions.create', { product: 'Bubbles', requester: 'R', business_line: 'B', operator: 'O', door })
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Bubbles' }))
    const start = await screen.findByRole('button', { name: 'Start the questions' }).catch(() => undefined)
    if (start) fireEvent.click(start)
  }
  /** Open a question's bubble and give its panel's words. */
  function bubbleWords(group: Element): string {
    const about = within(group as HTMLElement).getByRole('button', { name: 'More information' })
    fireEvent.click(about)
    const words = document.getElementById(about.getAttribute('aria-controls')!)!.textContent ?? ''
    fireEvent.keyDown(document, { key: 'Escape' })
    return words
  }

  it('all on one page: each of the ten has its bubble, its answer box inside; 4 asks for must, 6 for Yes or No first', async () => {
    await openTell('form')
    await waitFor(() => expect(document.getElementById('form-q10')).toBeTruthy())
    for (let i = 1; i <= 10; i++) {
      const group = document.getElementById(`form-q${i}`)!.closest('[data-bubble]')!
      expect(group.getAttribute('data-bubble'), `question ${i}`).toBe(`tell.q${i}`)
      expect(group.querySelector(`[data-info-bubble="tell.q${i}"]`), `question ${i}`).toBeTruthy()
    }
    const q4 = bubbleWords(document.getElementById('form-q4')!.closest('[data-bubble]')!)
    for (const part of ['What it asks', 'How to answer', 'What your answer does']) expect(q4).toContain(part)
    expect(q4).toContain('Say it as a rule, using the word must')
    const q6 = bubbleWords(document.getElementById('form-q6')!.closest('[data-bubble]')!)
    expect(q6).toContain('Start with a plain Yes or No, then say what kind of decision it is and who it is about')
    expect(q6).toContain('It is always asked, even when you bring a document')
  })

  /** The question on screen, one at a time: its group names its bubble, and so does its answer box. */
  async function onScreen(qid: string) {
    await waitFor(() => expect(document.getElementById('answer')?.closest('[data-bubble]')?.getAttribute('data-bubble')).toBe(`tell.${qid}`))
    expect(document.getElementById('answer')!.getAttribute('data-bubble-control')).toBe(`tell.${qid}`)
  }

  it('one at a time: each of the ten in turn has its bubble after it (review G-10)', async () => {
    await openTell('interview')
    for (let i = 1; i <= 10; i++) {
      await onScreen(`q${i}`)
      fireEvent.change(document.getElementById('answer')!, { target: { value: answerFor(i) } })
      fireEvent.click(screen.getByRole('button', { name: i === 10 ? 'Make the brief' : 'Next question' }))
    }
  })

  it('the questions a document leaves open, one at a time, each with its bubble (review G-10)', async () => {
    await openTell('document')
    fireEvent.click(await screen.findByRole('button', { name: 'Add a document' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Read document' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Answer the missing questions' }))
    const start = await screen.findByRole('button', { name: 'Start the questions' }).catch(() => undefined)
    if (start) fireEvent.click(start)
    const open: [string, string][] = [['q4', 'Never approve a lease or change the tracker without a person.'], ['q6', 'No.'],
      ['q8', 'In the background.'], ['q9', 'Abstracts done in a day instead of a week.']]
    for (const [qid, text] of open) {
      await onScreen(qid)
      fireEvent.change(document.getElementById('answer')!, { target: { value: text } })
      fireEvent.click(screen.getByRole('button', { name: qid === 'q9' ? 'Make the brief' : 'Next question' }))
    }
  })

  it('one at a time: the question on screen has its bubble after it', async () => {
    await openTell('interview')
    const box = await waitFor(() => document.getElementById('answer')!)
    const group = box.closest('[data-bubble]')!
    expect(group.getAttribute('data-bubble')).toBe('tell.q1')
    expect(screen.getByRole('button', { name: 'More information', description: 'About Question 1: the task' })).toBeTruthy()
    expect(bubbleWords(group)).toContain('the people who decide need to know what the agent would do')
  })
})

describe('B70: only the owner can delete a session', () => {
  const pairOf = (el: Element) => el.closest('[data-bubble-wrap]')?.getAttribute('data-bubble')
  const ID = async (b: PrdBuilderBridge) => (await b.invoke('sessions.list'))[0]!.id

  it('the browser build refuses a delete with no passphrase set, while locked and after Lock, and allows it once unlocked', async () => {
    const b = seeded('?seed=files')
    const id = await ID(b)
    const del = () => b.invoke('sessions.delete', { id, confirm_product: 'Project Meridian' })
    await expect(del()).rejects.toMatchObject({ code: 'owner_only', message: expect.stringContaining('Set one in Set up') })
    expect(await b.invoke('owner.status')).toEqual({ has_passphrase: false, unlocked: false, retry_after: 0 })
    await b.invoke('owner.setPassphrase', { passphrase: PASS })
    await b.invoke('owner.lock')
    await expect(del()).rejects.toMatchObject({ code: 'owner_only' })
    await expect(b.invoke('owner.unlock', { passphrase: 'wrong wrong wrong' })).rejects.toMatchObject({ code: 'wrong_passphrase' })
    await b.invoke('owner.unlock', { passphrase: PASS })
    await b.invoke('owner.lock')
    await expect(del()).rejects.toMatchObject({ code: 'owner_only' })
    await b.invoke('owner.unlock', { passphrase: PASS })
    await del()
    expect((await b.invoke('sessions.list')).map((x) => x.id)).not.toContain(id)
  })

  it('the passphrase has limits, a change needs the current one, and five wrong tries in a row make the next ones wait', async () => {
    const b = seeded()
    await expect(b.invoke('owner.setPassphrase', { passphrase: 'short' })).rejects.toMatchObject({ code: 'bad_passphrase' })
    await expect(b.invoke('owner.setPassphrase', { passphrase: 'x'.repeat(201) })).rejects.toMatchObject({ code: 'bad_passphrase' })
    await expect(b.invoke('owner.setPassphrase', { passphrase: 'passphrase\0' })).rejects.toMatchObject({ code: 'bad_passphrase' })
    await b.invoke('owner.setPassphrase', { passphrase: PASS })
    await expect(b.invoke('owner.setPassphrase', { passphrase: 'another passphrase' })).rejects.toMatchObject({ code: 'wrong_passphrase' })
    await expect(b.invoke('owner.removePassphrase', { current: 'not the one' })).rejects.toMatchObject({ code: 'wrong_passphrase' })
    await b.invoke('owner.lock')
    for (let i = 0; i < 2; i++) await expect(b.invoke('owner.unlock', { passphrase: 'wrong wrong wrong' })).rejects.toMatchObject({ code: 'wrong_passphrase' })
    await expect(b.invoke('owner.unlock', { passphrase: 'wrong wrong wrong' })).rejects.toMatchObject({ code: 'owner_wait' })  // the 5th try
    await expect(b.invoke('owner.unlock', { passphrase: PASS })).rejects.toMatchObject({ code: 'owner_wait' })
    expect((await b.invoke('owner.status')).retry_after).toBeGreaterThan(0)
  })

  it('Set up: sets a passphrase, then changes and removes it only with the current one; every control has its bubble', async () => {
    setBridgeForTests(seeded('?seed=files'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change Set up' }))
    await screen.findByRole('heading', { name: 'Set up', level: 1 })
    await screen.findByText(/^No owner passphrase is set yet/)
    covered('Set up, no passphrase', [...FINISHED, 'main'])
    const first = screen.getByLabelText('Passphrase') as HTMLInputElement
    expect([first.type, first.autocomplete, first.getAttribute('data-bubble-control')]).toEqual(['password', 'new-password', 'setup.owner'])
    fireEvent.change(first, { target: { value: 'short' } })
    fireEvent.click(screen.getByRole('button', { name: 'Set passphrase' }))
    await screen.findByText('The passphrase must be at least 8 characters.')
    expect(first.value).toBe('')  // cleared on failure; the message stays
    fireEvent.change(first, { target: { value: PASS } })
    fireEvent.click(screen.getByRole('button', { name: 'Set passphrase' }))
    await screen.findByText(/^Passphrase set\./)
    await screen.findByText(/^An owner passphrase is set\./)
    covered('Set up, with a passphrase', [...FINISHED, 'main'])
    expect((screen.getByRole('button', { name: 'Remove passphrase' }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByLabelText('Current passphrase') as HTMLInputElement).autocomplete).toBe('current-password')
    fireEvent.change(screen.getByLabelText('Current passphrase'), { target: { value: 'not the one' } })
    fireEvent.click(screen.getByRole('button', { name: 'Remove passphrase' }))
    await screen.findByText('That passphrase is not right.')
    expect((screen.getByLabelText('Current passphrase') as HTMLInputElement).value).toBe('')
    fireEvent.change(screen.getByLabelText('Current passphrase'), { target: { value: PASS } })
    fireEvent.click(screen.getByRole('button', { name: 'Remove passphrase' }))
    await screen.findByText(/^Passphrase removed\./)
    await screen.findByText(/^No owner passphrase is set yet/)
    expect(BUBBLES['setup.owner'].then).toContain('can’t be recovered')
  })

  it('the session record with no passphrase set points to Set up instead of a dead end', async () => {
    setBridgeForTests(seeded('?seed=files'))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Session record' }))
    await screen.findByRole('heading', { name: 'Session record', level: 1 })
    await screen.findByText(/^Tamper check: every event intact/)
    expect(screen.queryByRole('button', { name: 'Delete this session' })).toBeNull()
    await screen.findByText(/no owner passphrase is set yet/)
    covered('Session record, no passphrase', [...FINISHED, 'main'])
    expect(pairOf(screen.getByRole('button', { name: 'Go to Set up' }))).toBe('record.ownerSetUp')
    fireEvent.click(screen.getByRole('button', { name: 'Go to Set up' }))
    await screen.findByRole('heading', { name: 'Set up', level: 1 })
  })

  it('Lock on the record takes the Delete button away again', async () => {
    const b = seeded('?seed=files')
    await b.invoke('owner.setPassphrase', { passphrase: PASS })
    setBridgeForTests(b)
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Session record' }))
    await screen.findByRole('button', { name: 'Delete this session' })
    fireEvent.click(screen.getByRole('button', { name: 'Lock' }))
    await screen.findByLabelText('Owner passphrase')
    expect(screen.queryByRole('button', { name: 'Delete this session' })).toBeNull()
    expect((await b.invoke('owner.status')).unlocked).toBe(false)
  })
})
