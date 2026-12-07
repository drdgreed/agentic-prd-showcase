// Which PRD Builder this is (D59). The version is set once, in package.json: what the screens show is package.json's, read
// here from the file itself; its lock's own fields, the README's newest release and the install guide's row agree with
// it; and nothing that names the installers writes a version of its own. The build adds its date and commit (a fixed
// stamp in vitest.config.mts), said in Settings → About, the commit under Details.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Method, PrdBuilderBridge, Settings } from '../shared/bridge'
import { BUILD, commitLine, logLine, versionLine, versionName } from '../shared/version'
import { builtFrom } from '../electron/main/buildstamp'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import { FAST } from './checked'

afterEach(() => cleanup())

const APP = join(__dirname, '..')
const REPO = join(APP, '..', '..')
const read = (...p: string[]) => readFileSync(join(...p), 'utf8')
const pkg = JSON.parse(read(APP, 'package.json')) as { version: string }
const lock = JSON.parse(read(APP, 'package-lock.json')) as { version: string; packages: Record<string, { version?: string }> }

/** The mock, in Working density if asked, so the Details switch is there. */
function bridge(working = false): PrdBuilderBridge {
  // Replies at once, so none arrives after a test's page has closed (an unhandled rejection seen once, B12 commit notes).
  const mock = createMockBridge(FAST)
  return {
    invoke: (async (method: Method, ...params: unknown[]) => {
      const r = await (mock.invoke as (m: Method, ...p: unknown[]) => Promise<unknown>)(method, ...params)
      return (method === 'settings.get' || method === 'settings.set') && working ? { ...(r as Settings), density: 'working' } : r
    }) as PrdBuilderBridge['invoke'],
    on: mock.on.bind(mock)
  }
}

describe('the version, set once in package.json', () => {
  it('is three numbers, and the lock’s own two version fields are the same', () => {
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+(-beta\.\d+)?$/)  // a beta ends -beta.N
    expect(lock.version).toBe(pkg.version)
    expect(lock.packages['']?.version).toBe(pkg.version)
  })

  it('is the one the app says, and the README’s newest release and Read me first say it too', () => {
    expect(BUILD.version).toBe(pkg.version)
    const readme = read(APP, 'README.md')
    const releases = readme.slice(readme.indexOf('\n## Releases\n'))
    const rows = [...releases.slice(0, releases.indexOf('\n## ', 4)).matchAll(/^\| (\d+\.\d+\.\d+(?:-beta\.\d+)?) \| /gm)].map((m) => m[1])
    expect(rows[0], 'the newest release, first in the README’s Releases table').toBe(pkg.version)
    expect(rows).toContain('0.1.0')
    // Why write a PRD? moved into Help (B32); the send-out guide that remains names the version in its title and header.
    expect(read(APP, 'docs', 'read-me-first.html')).toContain(`<title>Read me first · PRD Builder ${pkg.version}</title>`)
  })

  it('is never written into an installer’s name: electron-builder, CI, the checks and the README take package.json’s', () => {
    const named = /PRD-Builder-\d+\.\d+/
    for (const f of [join(APP, 'electron-builder.yml'), join(REPO, '.github', 'workflows', 'prd-builder-package.yml'), join(APP, 'e2e', 'packaged.spec.ts'), join(APP, 'README.md')]) {
      expect(read(f), f).not.toMatch(named)
    }
    const builder = read(APP, 'electron-builder.yml')
    expect(builder).toContain('artifactName: PRD-Builder-${version}-mac-${arch}.${ext}')
    expect(builder).toContain('artifactName: PRD-Builder-${version}-win-${arch}.${ext}')
    expect(builder).not.toMatch(/^\s*(build)?[vV]ersion:/m)
  })
})

describe('what the screens say', () => {
  it('the home screen’s footer names the version, quietly; Settings → About says it with the build’s date', async () => {
    setBridgeForTests(bridge())
    render(<App />)
    const footer = await screen.findByText(`PRD Builder ${pkg.version}`)
    expect(footer.className).toContain('text-caption')
    expect(footer.className).toContain('text-ink-quiet')
    fireEvent.click(screen.getByRole('button', { name: 'Change Set up' }))
    expect(await screen.findByText(`PRD Builder ${pkg.version}, built 4 October 2026`)).toBeTruthy()
    // The commit is technical detail: under Details only (D6), which is offered on every screen (B3).
    expect(screen.queryByText(/Built from commit/)).toBeNull()
  })

  it('under Details, Settings → About names the commit it was built from', async () => {
    setBridgeForTests(bridge(true))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change Set up' }))
    await screen.findByText(`PRD Builder ${pkg.version}, built 4 October 2026`)
    expect(screen.queryByText('Built from commit abc1234.')).toBeNull()
    fireEvent.click(screen.getByRole('switch', { name: 'Details' }))
    expect(await screen.findByText('Built from commit abc1234.')).toBeTruthy()
    fireEvent.click(screen.getByRole('switch', { name: 'Details' }))
    await waitFor(() => expect(screen.queryByText('Built from commit abc1234.')).toBeNull())
  })

  it('the words: the date in this computer’s calendar; the name alone without a stamp; the commit only when read', () => {
    const b = { version: '0.2.0', date: '2026-10-04T12:00:00.000Z', commit: '5ee9d3a' }
    expect(versionName(b)).toBe('PRD Builder 0.2.0')
    expect(versionLine(b)).toBe('PRD Builder 0.2.0, built 4 October 2026')
    expect(commitLine(b)).toBe('Built from commit 5ee9d3a.')
    expect(logLine(b)).toBe('PRD Builder 0.2.0, built 2026-10-04T12:00:00.000Z from commit 5ee9d3a')
    const none = { version: '0.2.0', date: '', commit: '' }
    expect(versionLine(none)).toBe('PRD Builder 0.2.0')
    expect(versionLine({ ...none, date: 'not a date' })).toBe('PRD Builder 0.2.0')
    expect(commitLine(none)).toBe('')
    expect(logLine(none)).toBe('PRD Builder 0.2.0')
  })
})

describe('the build’s stamp (builtFrom)', () => {
  const now = new Date('2026-10-04T12:00:00.000Z')
  it('is the time of the build and git’s short commit', () => {
    const asked: string[][] = []
    expect(builtFrom(APP, now, (args) => { asked.push(args); return '5ee9d3a\n' })).toEqual({ date: '2026-10-04T12:00:00.000Z', commit: '5ee9d3a' })
    expect(asked).toEqual([['rev-parse', '--short=7', 'HEAD']])
  })

  it('names no commit when git is not there, or says something else', () => {
    expect(builtFrom(APP, now, () => { throw new Error('spawn git ENOENT') })).toEqual({ date: '2026-10-04T12:00:00.000Z', commit: '' })
    expect(builtFrom(APP, now, () => 'fatal: not a git repository\n')).toEqual({ date: '2026-10-04T12:00:00.000Z', commit: '' })
  })

  it('reads this repository’s commit', () => {
    expect(builtFrom(APP).commit).toMatch(/^[0-9a-f]{7,40}$/)
  })
})
