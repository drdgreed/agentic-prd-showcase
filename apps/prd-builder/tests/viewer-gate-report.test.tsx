// The gate report (gate_report.json) as a person reads it (B78, David, 2026-11-16: "Why do we have a JSON file displayed
// here. This is completely unhelpful for a non-technical product user."). Its shape is the Assembler's, as gates.py
// writes it: {set, result, blocking_failures, gates: [{name, blocking, pass, checked, findings: [{artifact, line?, finding}]}]}.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { CHECKS } from '../src/bridge/mockFiles'
import { isGateReport, parseGate, GateReport } from '../src/screens/results/GateReport'
import { FAST } from './checked'

afterEach(() => { cleanup(); window.history.replaceState(null, '', '/'); vi.unstubAllEnvs() })

// A real-shaped file: the path with the session's 32-character ID, the Assembler's finding keys, line only on some.
const REAL = JSON.stringify({
  set: '/Users/someone/Library/Application Support/PRD Builder/sessions/4f0c9a1e2b3d4c5e6f708192a3b4c5d6/runs/attempt-1/set',
  result: 'FAIL', blocking_failures: ['provenance', 'boundary_audit'],
  gates: [
    { name: 'provenance', blocking: true, pass: false, checked: 390, findings: [{ artifact: 'Project_Meridian_S1.md', line: 10, finding: 'untagged: The agent reads each lease.' }, { artifact: 'Project_Meridian_H_Hub.md', line: 44, finding: 'untagged: Owners are named.' }] },
    { name: 'id_audit', blocking: true, pass: true, checked: 52, findings: [] },
    { name: 'number_audit', blocking: false, pass: false, checked: 14, findings: [{ artifact: 'Project_Meridian_S2.md', line: 7, finding: 'number(s) [\'12\'] in an untagged block' }] },
    { name: 'boundary_audit', blocking: true, pass: false, checked: 6, findings: [{ artifact: 'M/specs', finding: 'H9 "No" without a negative scenario: payments' }] },
    { name: 'restatement', blocking: false, pass: true, checked: 134, findings: [] }
  ]
})
const plain = (n: string) => CHECKS.find((c) => c.name === n)?.plain

describe('isGateReport', () => {
  it('finds the file by its name, as the real sidecar lists it with a hash for an id', () => {
    expect(isGateReport({ name: 'Gate report (every check in full)' })).toBe(true)  // id like 3b1f09c2d47a8e65 in a real run, never 'gate_report'
    expect(isGateReport({ name: 'Gates view' })).toBe(false)
    expect(isGateReport({ name: 'Reader test results' })).toBe(false)
  })
})

describe('parseGate', () => {
  it('reads the Assembler’s shape', () => {
    expect(parseGate(REAL)!.gates.map((g) => g.name)).toEqual(['provenance', 'id_audit', 'number_audit', 'boundary_audit', 'restatement'])
  })
  it('refuses anything else, so the Viewer shows the file as written', () => {
    expect(parseGate('not json')).toBeUndefined()
    expect(parseGate('{"gates": 4}')).toBeUndefined()
    expect(parseGate('{"gates": []}')).toBeUndefined()
    expect(parseGate('{"gates": [{"name": "x"}]}')).toBeUndefined()
    expect(parseGate('{"questions": [{"id": 1}]}')).toBeUndefined()
  })
})

describe('GateReport', () => {
  const show = (details = false) => render(<GateReport data={parseGate(REAL)!} plain={plain} details={details} />)
  it('says the result in a plain headline, as the Checks section does', () => {
    show()
    expect(screen.getByRole('heading', { name: '2 must-pass checks failed.' })).toBeTruthy()
    expect(screen.getByText(/1 advisory check has findings to review\./)).toBeTruthy()
  })
  it('lists must-pass checks first, failed before passed, then advisory, each by its plain name', () => {
    show()
    const names = screen.getAllByRole('listitem').filter((li) => li.getAttribute('data-check')).map((li) => li.getAttribute('data-check'))
    expect(names).toEqual(['provenance', 'boundary_audit', 'id_audit', 'number_audit', 'restatement'])
    const first = screen.getAllByRole('listitem').find((li) => li.getAttribute('data-check') === 'provenance')!
    expect(within(first).getByText('Every line says where it came from')).toBeTruthy()
    expect(first.textContent).toContain('Must pass')
    expect(first.textContent).toContain('Failed')
    expect(first.textContent).toContain('390 things looked at')
    expect(first.textContent).toContain('Project_Meridian_S1.md, line 10')
    expect(first.textContent).toContain('untagged: The agent reads each lease.')
    const advisory = screen.getAllByRole('listitem').find((li) => li.getAttribute('data-check') === 'number_audit')!
    expect(advisory.textContent).toContain('Advisory')
    expect(advisory.textContent).toContain('To review')
  })
  it('names a finding with no line by its file alone', () => {
    show()
    const li = screen.getAllByRole('listitem').find((x) => x.getAttribute('data-check') === 'boundary_audit')!
    expect(li.textContent).toContain('M/specs')
    expect(li.textContent).not.toMatch(/M\/specs, line/)
  })
  it('shows no machine path and none of the file’s keys', () => {
    const { container } = show()
    const t = container.textContent ?? ''
    expect(t).not.toContain('/Users/')
    expect(t).not.toContain('4f0c9a1e2b3d')
    for (const k of ['"blocking"', 'blocking:', '"pass"', 'blocking_failures', '"set"', 'id_audit', 'boundary_audit']) expect(t).not.toContain(k)
  })
  it('says so when every check passed', () => {
    const d = parseGate(REAL)!
    d.gates.forEach((g) => { g.pass = true; g.findings = [] })
    render(<GateReport data={d} plain={plain} details={false} />)
    expect(screen.getByRole('heading', { name: 'All 3 must-pass checks passed.' })).toBeTruthy()
  })
})

describe('the Viewer', () => {
  async function open() {
    window.history.replaceState(null, '', '/?seed=files')
    vi.stubEnv('MODE', 'web')
    setBridgeForTests(createMockBridge(FAST))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
    for (const b of await screen.findAllByRole('button', { name: /^View the (\d+ files|file)$/ })) fireEvent.click(b)
    fireEvent.click(await screen.findByRole('button', { name: 'Open Gate report (every check in full)' }))
  }
  it('opens the gate report as checks, with no path or raw key; the raw file is under Details', async () => {
    await open()
    expect(await screen.findByRole('heading', { name: /^All \d+ must-pass checks passed\./ })).toBeTruthy()
    expect(document.querySelector('article pre')).toBeNull()
    expect(document.body.textContent).not.toContain('/sessions/4f0c9a1e2b3d4c5e6f708192a3b4c5d6')
    expect(screen.getByText('Every line says where it came from')).toBeTruthy()
    fireEvent.click(screen.getByRole('switch', { name: 'Details' }))
    const pre = await screen.findByText((_, el) => el?.tagName === 'PRE' && /"set":/.test(el.textContent ?? ''))
    expect(pre.textContent).toContain('/sessions/4f0c9a1e2b3d4c5e6f708192a3b4c5d6/runs/')
  })
})
