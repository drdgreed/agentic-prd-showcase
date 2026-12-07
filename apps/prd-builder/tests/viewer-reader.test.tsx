// The reader test's results as a person reads them (Viewer UX pass): what the reader did not answer comes first, with
// its question, section and the reader's own words; the answered ones follow, folded; a file that is not the
// Assembler's shape is not turned into anything (the Viewer shows it as written).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { isReaderTest, parseReader, ReaderReport, sectionsOf } from '../src/screens/results/ReaderReport'
import { readerReport } from '../src/bridge/mockFiles'

afterEach(cleanup)

describe('parseReader', () => {
  it('reads the Assembler’s shape', () => {
    const d = parseReader(readerReport())!
    expect(d.questions).toHaveLength(15)
    expect(d.questions.filter((q) => q.verdict !== 'answered').map((q) => q.id)).toEqual([4, 5, 6])
  })
  it('refuses anything else, so the Viewer shows it as written', () => {
    expect(parseReader('not json')).toBeUndefined()
    expect(parseReader('{"questions": 15, "answered": 10}')).toBeUndefined()
    expect(parseReader('{"questions": []}')).toBeUndefined()
    expect(parseReader('{"questions": [{"id": 1}]}')).toBeUndefined()
  })
})

describe('isReaderTest', () => {
  it('finds the file by its name, as the real sidecar lists it with a hash for an id', () => {
    expect(isReaderTest({ name: 'Reader test results' })).toBe(true)  // id 7e9144a072593d29 in a real run, never 'reader'
    expect(isReaderTest({ name: 'Gate report (every check in full)' })).toBe(false)
    expect(isReaderTest({ name: 'Reader’s answers' })).toBe(false)
  })
})

describe('sectionsOf', () => {
  it('says the sections in words', () => {
    expect(sectionsOf('H3/H9')).toBe('H3 and H9')
    expect(sectionsOf('§8.3/S6.2/S6.3')).toBe('§8.3, S6.2 and S6.3')
    expect(sectionsOf('S4.2')).toBe('S4.2')
    expect(sectionsOf('')).toBe('')
  })
})

describe('ReaderReport', () => {
  it('lists the missing question first, then the unsure ones, each with its words and section', () => {
    render(<ReaderReport data={parseReader(readerReport())!} details={false} />)
    expect(screen.getByRole('heading', { name: '12 of 15 questions answered' })).toBeTruthy()
    const found = screen.getByRole('region', { name: /What needs a person: 3 questions/ })
    const items = within(found).getAllByRole('listitem')
    expect(items.map((i) => i.textContent?.match(/Question (\d+)/)?.[1])).toEqual(['6', '4', '5'])
    expect(items[0]!.textContent).toContain('Not answered')
    expect(items[0]!.textContent).toContain('It draws on S4.2.')
    expect(items[1]!.textContent).toContain('Unsure, owed')
    expect(items[1]!.textContent).toContain('It draws on S5.5 and S2.6.')
    expect(items[0]!.textContent).toContain('No geography is given anywhere')
    expect(screen.getByText('A question the documents do not answer stops the draft.')).toBeTruthy()
  })
  it('shows a verdict the Assembler does not know as one that stops the draft, not as unsure', () => {
    const d = parseReader(readerReport())!
    d.questions.forEach((q) => { q.verdict = 'answered' })
    d.questions[2]!.verdict = 'perhaps'
    render(<ReaderReport data={d} details={false} />)
    const item = within(screen.getByRole('region', { name: /What needs a person: 1 question/ })).getByRole('listitem')
    expect(item.textContent).toContain('Answer could not be read')
    expect(item.textContent).not.toContain('Unsure, owed')
    expect(screen.getByText(/or an answer that could not be read, stops the draft\./)).toBeTruthy()
  })
  it('says there is no recorded answer for a missing question, as the Assembler records none, and names a person-run test', () => {
    const d = parseReader(readerReport())!
    d.questions.forEach((q) => { q.verdict = 'answered' })
    d.questions[1]!.verdict = 'missing'; d.questions[1]!.answer = ''
    d.mode = 'manual'
    render(<ReaderReport data={d} details={false} />)
    const item = within(screen.getByRole('region', { name: /What needs a person: 1 question/ })).getByRole('listitem')
    expect(item.textContent).toContain('The reader found no answer to this in the set, so none is recorded.')
    expect(item.textContent).not.toContain('What the reader said')
    expect(screen.getByText(/^A person, working from the finished set alone, answered 15 fixed questions from it\./)).toBeTruthy()
  })
  it('says so when every question was answered, and has no needs-a-person section', () => {
    const d = parseReader(readerReport())!
    d.questions.forEach((q) => { q.verdict = 'answered' })
    render(<ReaderReport data={d} details={false} />)
    expect(screen.getByText(/It answered every one\./)).toBeTruthy()
    expect(screen.queryByText(/What needs a person/)).toBeNull()
  })
  it('shows the model and cost only with Details on', () => {
    const d = parseReader(readerReport())!
    const { rerender } = render(<ReaderReport data={d} details={false} />)
    expect(screen.queryByText(/Read by claude-opus-5-5/)).toBeNull()
    rerender(<ReaderReport data={d} details />)
    expect(screen.getByText('Read by claude-opus-5-5, at a cost of $0.68.')).toBeTruthy()
  })
})
