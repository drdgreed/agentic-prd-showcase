#!/usr/bin/env node
// CI's advisory check: `npm audit --json` read from a file, failing on any high or critical advisory except one
// excepted below. An exception names one advisory, the record that approves it, and the day it lapses; after that
// day it fails again, so it can't be forgotten. A report npm could not make (no network, a broken lockfile) fails too.
//   npm audit --json > audit.json || true; node scripts/audit.mjs audit.json
import { readFileSync } from 'node:fs'

export const EXCEPTED = [
  {
    id: 'GHSA-ch52-4w7c-c8xp', // http-cache-semantics <= 4.2.0, no patched version yet
    record: 'EX-03 (f), 2026-10-03',
    expires: '2027-01-01',
    why: 'build tooling only (electron-builder → @electron/get → got), used to download Electron in CI; not in the app',
  },
  {
    id: 'GHSA-fc5q-39xc-vjpf', // picomatch <= 4.0.7 (ReDoS through single-branch repeated extglobs), no patched version yet
    record: 'EX-03 (f), 2026-11-17',
    expires: '2027-02-15',
    why: 'development and test tooling only (vite, vitest, tinyglobby, fdir match our own file names); not in the packaged app',
  },
]

const BLOCKING = new Set(['high', 'critical'])

/** The advisories in an `npm audit --json` report that fail the check, and the exceptions that have lapsed. */
export function judge(report, today = new Date().toISOString().slice(0, 10), excepted = EXCEPTED) {
  if (!report || typeof report !== 'object' || report.error || !report.vulnerabilities) {
    return { failing: [{ id: 'audit', why: 'npm could not make the report: ' + JSON.stringify(report?.error ?? report).slice(0, 300) }], lapsed: [], allowed: [] }
  }
  const advisories = new Map()
  for (const [pkg, v] of Object.entries(report.vulnerabilities)) {
    for (const via of v.via ?? []) {
      if (typeof via !== 'object' || !via.url) continue // a package that is only vulnerable through another one
      const id = via.url.split('/').pop()
      if (BLOCKING.has(via.severity)) advisories.set(id, { id, pkg, severity: via.severity, title: via.title ?? '' })
    }
  }
  const failing = [], allowed = [], lapsed = []
  for (const a of advisories.values()) {
    const ex = excepted.find((e) => e.id === a.id)
    if (!ex) failing.push(a)
    else if (today > ex.expires) lapsed.push({ ...a, ...ex })
    else allowed.push({ ...a, ...ex })
  }
  return { failing, lapsed, allowed }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { failing, lapsed, allowed } = judge(JSON.parse(readFileSync(process.argv[2] ?? 0, 'utf8')))
  for (const a of allowed) console.log(`Excepted until ${a.expires} (${a.record}): ${a.id} in ${a.pkg} — ${a.why}`)
  for (const a of lapsed) console.log(`Exception lapsed on ${a.expires}: ${a.id} in ${a.pkg}. Remove the dependency or renew the exception (${a.record}).`)
  for (const a of failing) console.log(`${a.severity ?? 'error'}: ${a.id}${a.pkg ? ' in ' + a.pkg : ''} ${a.title ?? a.why ?? ''}`)
  if (failing.length || lapsed.length) process.exit(1)
  console.log('No high or critical advisories, apart from those excepted above.')
}
