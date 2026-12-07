// The bridge side of the answer flow: every answer goes through `interview.check`
// and `sessions.saveAnswer`; "Make the brief" previews, then moves the session to Brief (sessions.advance). First it
// reads the information threshold (sufficiency.state, change sufficiency-threshold): below it the brief is not made, and
// the screen shows which questions block, why, and "Answer question N"; answering it makes the brief again from there.
// Leaving Tell us saves what was typed, with the same length limit; words that cannot be saved are kept for the session while
// PRD Builder is open (app/kept.ts) and come back, with why, when Tell us is opened again (D47).
import { useEffect, useReducer, useRef, useState } from 'react'
import type { AnswerMode, FileEntry, Session, Sufficiency } from '../../../shared/bridge'
import { useApp } from '../../app/context'
import { stopIndex } from '../../app/stops'
import { forgetAnswer, keepAnswer, keptAnswers } from '../../app/kept'
import { flowReducer, initFlow, isDontKnow, moveAfter, needsSave, NO_FLAGS, onward, recorded, toSave, tooLong, withKept, type AnswerView, type Move } from './flow'
import { rememberBrief } from './handoff'
import { addedLine, listed, removedLine } from './words'

const plain = (e: unknown, fallback: string) => (e as { message?: string })?.message ?? fallback

export function useAnswers(session: Session, order: string[], view: AnswerView, refusal?: string) {
  const { bridge, refresh, view: screen, goFrom, onLeave, session: current } = useApp()
  const [flow, dispatch] = useReducer(flowReducer, undefined, () => withKept(initFlow(order, view, session.answers, refusal), keptAnswers(session.id)))
  // Said once, on opening Tell us again: the answers kept when it was left, because the checks refused them.
  const [kept] = useState(() => keptNote(order.filter((q) => keptAnswers(session.id).get(q)?.message)))
  const latest = useRef(flow)
  latest.current = flow
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string>()
  const [hold, setHold] = useState<string>()
  const [sources, setSources] = useState<FileEntry[]>(session.sources)
  const [added, setAdded] = useState<string>()
  // How the session starts now: adding a document on the interview doors makes it combined (D15, D57).
  const [door, setDoor] = useState(session.door)
  // Below the information threshold: what the sidecar said, shown at the end of Tell us; and whether the question on
  // screen was opened from it, so answering it makes the brief again rather than going on question by question.
  const [threshold, setThreshold] = useState<Sufficiency>()
  const [fixing, setFixing] = useState(false)
  const id = session.id
  // What the session holds for each question, as soon as a save lands, and the saves still going, so the same words are
  // never saved twice (a blur and a move, or two quick moves): a second answer_recorded would be one too many.
  const lastSaved = useRef<Record<string, string>>({ ...flow.saved })
  const going = useRef(new Map<string, Promise<void>>())
  // A decision recorded (or a rehearsal's skip): an answer or a document changed now makes it stale. The session is read
  // again after each such change, so the route and the Draft stop say so at once, not only when the session is opened
  // again (D60; the acceptance test's E5).
  const decided = useRef(false)
  decided.current = (current ?? session).decision_state !== 'none'
  const reread = async () => { if (decided.current) await refresh().catch(() => undefined) }
  function persist(qid: string, draft: string, mode: AnswerMode): Promise<void> {
    const text = recorded(draft)
    if (lastSaved.current[qid] === text) return Promise.resolve()
    const key = `${qid}\u0000${text}`
    const already = going.current.get(key)
    if (already) return already
    const p = bridge.invoke('sessions.saveAnswer', { id, qid, text: toSave(draft), mode })
      .then(async () => { lastSaved.current[qid] = text; forgetAnswer(id, qid); await reread() })
      .finally(() => { going.current.delete(key) })
    going.current.set(key, p)
    return p
  }

  /** Check and save one answer, unless the session already has these words. Words the sidecar would refuse stay on
   *  screen, unsaved, with its reason (too long). Symbols such as "#" and "|" are kept as typed (B78). */
  async function record(qid: string, draft: string, mode: AnswerMode): Promise<Move> {
    const text = recorded(draft)
    if (flow.saved[qid] === text) return onward(flow, qid)
    const long = tooLong(text)
    if (long) { dispatch({ type: 'blocked', qid, text, message: long }); return 'unsaved' }
    const result = isDontKnow(text) ? NO_FLAGS : await bridge.invoke('interview.check', { qid, text })
    await persist(qid, draft, mode)
    dispatch({ type: 'checked', qid, text, result })
    return moveAfter(flow, qid, text, result)
  }

  /** Leaving: check and save one answer as Next question would, without showing anything; words the checks refuse are
   *  kept for the session, with why. True if it was saved. */
  async function saveOnLeave(qid: string, draft: string, mode: AnswerMode): Promise<boolean> {
    const text = recorded(draft)
    if (lastSaved.current[qid] === text) return false  // saved already
    const already = going.current.get(`${qid}\u0000${text}`)
    if (already) { await already.catch(() => undefined); return false }  // being saved: wait for it, never twice
    keepAnswer(id, qid, { text: draft })
    try {
      const long = tooLong(text)
      if (long) { keepAnswer(id, qid, { text: draft, message: long }); return false }
      await persist(qid, draft, mode)
      return true
    } catch (e) {
      keepAnswer(id, qid, { text: draft, message: plain(e, 'The answer wasn’t saved when you left, so it is kept here. Go on to save it.') })
      return false
    }
  }

  // Before any move away from Tell us (the route, Back to sessions, a screen's own button): save what was typed and
  // not yet saved. A blank box keeps the answer already recorded. The session is read again, so the app holds it.
  useEffect(() => onLeave(async () => {
    const f = latest.current
    let saved = false
    for (const qid of f.order) {
      const draft = f.drafts[qid]
      // A box left blank keeps the answer already recorded, and drops words kept earlier that were then cleared.
      if (draft === undefined || !draft.trim() || !needsSave(f, qid)) { forgetAnswer(id, qid); continue }
      saved = (await saveOnLeave(qid, draft, f.view === 'form' ? 'form' : 'guided')) || saved
    }
    if (saved) await refresh().catch(() => undefined)
  }), [onLeave])

  async function makeBrief(started: number) {
    // "Block until met": the threshold first, at Tell us (from a later stop the brief is only looked at again).
    if ((current ?? session).stop === 'tell') {
      const suf = await bridge.invoke('sufficiency.state', { id })
      if (!suf.threshold.met) { setThreshold(suf); setFixing(false); return }
    }
    setThreshold(undefined)
    setFixing(false)
    const preview = await bridge.invoke('sessions.preview', { id })
    rememberBrief(id, preview, performance.now() - started)
    // Tell us → Brief is the sidecar's move; from a later stop the brief is only looked at again.
    if ((current ?? session).stop === 'tell') await bridge.invoke('sessions.advance', { id, to: 'brief' })
    const s = await refresh()
    goFrom(screen, s?.stop === 'brief' ? { name: 'session', id } : { name: 'session', id, stop: 'brief' })
  }

  async function guard(work: () => Promise<void>, fallback: string) {
    setBusy(true)
    setProblem(undefined)
    setHold(undefined)
    try { await work() } catch (e) { setProblem(plain(e, fallback)) } finally { setBusy(false) }
  }

  const saveFailed = 'The answer wasn’t saved. Try again; if it keeps failing, restart PRD Builder. Your words are still on screen.'

  /** One at a time: "Next question", or "Make the brief" on the last (and on a question opened from the threshold). */
  /** B20 (review U-02): before the brief, one at a time, the answers changed on other questions are saved first, through
   *  the same checks, as on leaving Tell us; one they refuse, or one with a new note to read, is shown and the brief
   *  waits. A box left blank keeps the answer recorded, as on leaving. */
  async function saveTheRest(except: string): Promise<boolean> {
    for (const q of flow.order) {
      const d = flow.drafts[q]
      if (q === except || d === undefined || !d.trim() || !needsSave(flow, q)) continue
      const m = await record(q, d, 'guided')
      if (m === 'unsaved' || m === 'stay') { dispatch({ type: 'go', at: flow.order.indexOf(q) }); return false }
    }
    return true
  }

  const next = (dontKnow = false) => guard(async () => {
    const started = performance.now()
    const qid = flow.order[flow.at]!
    const draft = dontKnow ? '' : flow.drafts[qid] ?? ''
    // B20 (review U-03): I don't know where "I don't know" is recorded already: the box says so, as after any other I
    // don't know, so words typed there are not saved later, on leaving Tell us.
    if (dontKnow && flow.saved[qid] === recorded(draft)) dispatch({ type: 'type', qid, text: recorded(draft) })
    const move = await record(qid, draft, 'guided')
    const ends = (move === 'next' && fixing) || move === 'done'
    // B43 (David, 2026-10-27): making the brief is the operator's own step, Make the brief, never a side effect. On the
    // last screen, I don't know records the answer and stays, its words in the box, so leaving saves nothing over it.
    if (ends && dontKnow) dispatch({ type: 'type', qid, text: recorded(draft) })
    else if (ends) { if (await saveTheRest(qid)) await makeBrief(started) }
    else if (move === 'next') dispatch({ type: 'go', at: flow.at + 1 })
  }, saveFailed)

  /** "Answer question N" from the threshold: that question on screen (one at a time), or its box (all on one page). */
  const answerFirst = (qid: string) => {
    const at = flow.order.indexOf(qid)
    if (at === -1) return
    setThreshold(undefined)
    if (flow.view === 'guided') { setFixing(true); dispatch({ type: 'go', at }) }
    else document.getElementById(`form-${qid}`)?.focus()
  }

  /** All on one page: save what changed, stop once if any new note needs reading, then make the brief. */
  const finish = () => guard(async () => {
    const started = performance.now()
    const moves: Move[] = []
    for (const qid of flow.order) moves.push(await record(qid, flow.drafts[qid] ?? '', 'form'))
    const stay = flow.order.filter((_, i) => moves[i] === 'stay')
    const unsaved = flow.order.filter((_, i) => moves[i] === 'unsaved')
    const qs = (xs: string[]) => `question${xs.length > 1 ? 's' : ''} ${listed(xs.map((q) => q.slice(1)))}`
    if (unsaved.length) setHold(`The answer${unsaved.length > 1 ? 's' : ''} to ${qs(unsaved)} ${unsaved.length > 1 ? 'aren’t' : 'isn’t'} saved yet. Reword ${unsaved.length > 1 ? 'them' : 'it'} as the note says, then make the brief.`)
    else if (stay.length) setHold(`Read the notes under ${qs(stay)}, then make the brief.`)
    else await makeBrief(started)
  }, saveFailed)

  /** All on one page: an answer is checked and saved as you leave it. */
  // Not `guard`: disabling the buttons on blur would swallow the click that caused it.
  const leave = (qid: string) => {
    if (needsSave(flow, qid) && (flow.drafts[qid] ?? '').trim()) record(qid, flow.drafts[qid] ?? '', 'form').catch((e) => setProblem(plain(e, saveFailed)))
  }

  /** Question 10 said yes: "Add the document". Main opens the file dialog; the renderer never sees a path. The session
   *  then reads the document with the answers (the sidecar makes it the combined door), so the brief shows what it
   *  covers; the screen said so before the button was pressed, and says what happened after (D57). */
  const addDocument = () => guard(async () => {
    const s = await bridge.invoke('sessions.addSources', { id })
    if (s.sources.length > sources.length) setAdded(addedLine(s.sources.slice(sources.length).map((f) => f.name), door !== 'combined' && s.door === 'combined'))
    setSources(s.sources)
    setDoor(s.door)
    await reread()
  }, 'The document wasn’t added. Try again; if no window opened to choose it, restart PRD Builder.')

  /** Take a document out again, before the draft is made from it. Its last document gone, a session the button made
   *  combined starts from the answers alone again (the sidecar's door_changed back). */
  const removeDocument = (source: FileEntry) => guard(async () => {
    const s = await bridge.invoke('sessions.removeSource', { id, source_id: source.id })
    setSources(s.sources)
    setAdded(removedLine(source.name, door === 'combined' && s.door !== 'combined'))
    setDoor(s.door)
    await reread()
  }, 'The document wasn’t removed. Try again.')

  // The sidecar lets a document go only before a draft is made from it.
  const canRemove = stopIndex((current ?? session).stop) < stopIndex('draft')
  // Adding the first document changes how the session starts only on the interview doors.
  const changesDoor = sources.length === 0 && (door === 'interview' || door === 'form')
  return { flow, dispatch, busy, problem, hold, kept, sources, added, changesDoor, next, finish, leave, addDocument, removeDocument: canRemove ? removeDocument : undefined,
    threshold, fixing, answerFirst }
}

/** On opening Tell us again: which answers were kept, not saved, when it was left, and what to do. */
function keptNote(qids: string[]): string | undefined {
  if (!qids.length) return undefined
  const many = qids.length > 1
  return `When you left, ${many ? 'the answers to questions' : 'the answer to question'} ${listed(qids.map((q) => q.slice(1)))} ${many ? 'were' : 'was'} kept here but not saved: the checks refused ${many ? 'them' : 'it'}. Each says why at its question; reword ${many ? 'them' : 'it'}, then go on.`
}
