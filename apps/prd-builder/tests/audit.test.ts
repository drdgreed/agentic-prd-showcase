// CI's advisory check (scripts/audit.mjs): one named advisory may be excepted until its record lapses; nothing else.
import { describe, expect, it } from 'vitest'
import { EXCEPTED, judge } from '../scripts/audit.mjs'

const advisory = (pkg: string, id: string, severity = 'high') => ({ severity, via: [{ source: 1, url: `https://github.com/advisories/${id}`, severity, title: 't' }] })
const report = (vulns: Record<string, unknown>) => ({ auditReportVersion: 2, vulnerabilities: vulns, metadata: {} })
const ex = EXCEPTED[0]!

describe('the advisory check (EX-03 (f), 2026-10-03)', () => {
  it('lets the excepted advisory through before it lapses, and ignores packages only vulnerable through it', () => {
    const r = judge(report({ 'http-cache-semantics': advisory('http-cache-semantics', ex.id), got: { severity: 'high', via: ['cacheable-request'] } }), '2026-10-03')
    expect(r.failing).toEqual([])
    expect(r.lapsed).toEqual([])
    expect(r.allowed.map((a) => a.id)).toEqual([ex.id])
  })

  it('fails on the same advisory once its exception has lapsed', () => {
    const r = judge(report({ 'http-cache-semantics': advisory('http-cache-semantics', ex.id) }), '2027-01-02')
    expect(r.lapsed.map((a) => a.id)).toEqual([ex.id])
  })

  it('fails on any other high or critical advisory, and passes moderate ones', () => {
    const r = judge(report({ a: advisory('a', 'GHSA-aaaa-bbbb-cccc'), b: advisory('b', 'GHSA-dddd-eeee-ffff', 'critical'), c: advisory('c', 'GHSA-gggg-hhhh-iiii', 'moderate') }), '2026-10-03')
    expect(r.failing.map((a) => a.id).sort()).toEqual(['GHSA-aaaa-bbbb-cccc', 'GHSA-dddd-eeee-ffff'])
  })

  it('fails when npm could not make the report', () => {
    expect(judge({ error: { code: 'ENOTFOUND' } }).failing).toHaveLength(1)
    expect(judge(null).failing).toHaveLength(1)
  })

  it('an exception lapses within 90 days of its record', () => {
    const days = (Date.parse(ex.expires) - Date.parse('2026-10-03')) / 86_400_000
    expect(days).toBeLessThanOrEqual(90)
  })
})

describe('the picomatch exception (EX-03 (f), 2026-11-17)', () => {
  const pm = EXCEPTED.find((e) => e.id === 'GHSA-fc5q-39xc-vjpf')
  it('is the second and last exception, named and recorded', () => {
    expect(EXCEPTED).toHaveLength(2)
    expect(pm?.record).toBe('EX-03 (f), 2026-11-17')
  })
  it('lets picomatch through before it lapses, and fails on it afterwards', () => {
    const rep = report({ picomatch: advisory('picomatch', 'GHSA-fc5q-39xc-vjpf'), vite: { severity: 'high', via: ['picomatch'] } })
    expect(judge(rep, '2026-11-17').failing).toEqual([])
    expect(judge(rep, '2026-11-17').allowed.map((a) => a.id)).toEqual(['GHSA-fc5q-39xc-vjpf'])
    expect(judge(rep, '2027-02-16').lapsed.map((a) => a.id)).toEqual(['GHSA-fc5q-39xc-vjpf'])
  })
  it('lapses within 90 days of its record', () => {
    expect((Date.parse(pm!.expires) - Date.parse('2026-11-17')) / 86_400_000).toBeLessThanOrEqual(90)
  })
})

