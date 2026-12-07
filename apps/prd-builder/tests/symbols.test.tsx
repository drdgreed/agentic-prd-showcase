// B78 (David, 2026-11-16): on Tell us an answer may hold "#", "|" and line breaks. Nothing refuses or warns about them;
// the Assembler writes them escaped into the intake record and the brief, which read back, as the app shows them, exactly
// as typed and without a heading, a table row or a cell the answer did not mean.
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { App } from '../src/app/App'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { Markdown } from '../src/components/Markdown'
import { answerFor, FAST } from './checked'

afterEach(() => { cleanup(); forgetAll() })

const TYPED = '#1 priority is faster abstracts.\n# of tenants matters | a lot.\n| a | b |\n- not a list'

async function atQuestion2() {
  const b = createMockBridge(FAST)
  const s = await b.invoke('sessions.create', { product: 'Meridian', requester: 'R', business_line: 'B', operator: 'O', door: 'interview' })
  await b.invoke('sessions.saveAnswer', { id: s.id, qid: 'q1', text: answerFor(1), mode: 'guided' })
  setBridgeForTests(b)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Meridian' }))
  return { b, id: s.id, box: await screen.findByRole('textbox') }
}

describe('Tell us takes symbols', () => {
  it('saves "#", "|" and line breaks as typed, with no warning, and goes on to the next question', async () => {
    const { b, id, box } = await atQuestion2()
    fireEvent.change(box, { target: { value: TYPED } })
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
    await waitFor(async () => expect((await b.invoke('sessions.get', { id })).answers.map((a) => a.text)).toEqual([answerFor(1), TYPED]), { timeout: 3000 })
    expect(await screen.findByText('Question 3 of 10')).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText(/isn’t saved yet/)).toBeNull()
    expect(screen.queryByText(/intake record would read|one line with no/)).toBeNull()
  })

  it('still says “isn’t saved yet” for an answer that is too long', async () => {
    const { box } = await atQuestion2()
    fireEvent.change(box, { target: { value: '# ' + 'x'.repeat(20_100) } })
    fireEvent.click(screen.getByRole('button', { name: 'Next question' }))
    expect(await screen.findByText(/This answer isn’t saved yet\. This answer is 20,102 characters/)).toBeTruthy()
  })
})

// The record and the brief as the sidecar's own Assembler writes them (skills/assembler/scripts/interview.py), shown
// by the app's Markdown component, the one the Brief and the Viewer use.
const SERVICE = path.resolve(__dirname, '..', 'service')
function written(answers: Record<string, string>): { packet: string; brief: string } {
  const code = 'import json,sys,agents; iv=agents.interview(); a=json.load(sys.stdin); r={"product":"Meridian","requester":"R"}; ' +
    'print(json.dumps({"packet":iv.packet(r,a),"brief":iv.brief_from(r,a,[])}))'
  return JSON.parse(execFileSync('python3', ['-c', code], { cwd: SERVICE, input: JSON.stringify(answers), encoding: 'utf8' }))
}

describe('the record and the brief read symbols back as typed', () => {
  const answers = { q1: TYPED, q2: 'Analysts | the vendor.\n# second line', q3: 'Reads A | writes B.\n# heading?\n|---|---|', q4: 'Never send #1 | alone.\n# no',
                    q5: 'Occupier clients, and brokers.', q6: 'No.', q7: 'UK | US.\n# EU', q8: 'Reads | writes\n# x' }
  const plainAnswers = Object.fromEntries(Object.keys(answers).map((q, i) => [q, answerFor(i + 1)]))
  const shape = (md: string) => {
    const { container, unmount } = render(<Markdown text={md} />)
    const r = {
      headings: [...container.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => h.textContent),
      rows: container.querySelectorAll('tr').length,
      cells: [...container.querySelectorAll('tr')].map((tr) => tr.querySelectorAll('th,td').length),
      lists: container.querySelectorAll('li').length, quotes: container.querySelectorAll('blockquote').length,
      text: container.textContent ?? ''
    }
    unmount()
    return r
  }
  it('adds no heading, table row, cell, list item or quote, and shows every symbol', () => {
    const hostile = written(answers), plain = written(plainAnswers)
    for (const k of ['packet', 'brief'] as const) {
      const a = shape(hostile[k]), b = shape(plain[k])
      expect(a.headings).toEqual(b.headings)
      expect([a.rows, a.cells, a.quotes]).toEqual([b.rows, b.cells, b.quotes])
      expect(a.lists).toBe(b.lists)
    }
    const p = shape(hostile.packet).text, br = shape(hostile.brief).text
    for (const s of ['#1 priority is faster abstracts.', '# of tenants matters | a lot.', '| a | b |', '- not a list', 'Analysts | the vendor.', '# second line',
                     'Reads A | writes B.', '# heading?', '|---|---|', 'UK | US.', '# EU', 'Reads | writes', '# x']) {
      expect(p, s).toContain(s)
    }
    for (const s of ['#1 priority is faster abstracts.', '# of tenants matters | a lot.', '| a | b |', '- not a list', 'Analysts | the vendor.', 'Never send #1 | alone.', '# no']) expect(br, s).toContain(s)
  })
})
