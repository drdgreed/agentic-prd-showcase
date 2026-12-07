// Which PRD Studio this is (D59). The version is set once, in package.json: what the screens show is package.json's, read
// here from the file itself; its lock's own fields, the README's newest release and the install guide's row agree with
// it; and nothing that names the installers writes a version of its own. The build adds its date and commit (a fixed
// stamp in vitest.config.mts), said in Settings → About, the commit under Details.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Method, PrdStudioBridge, Settings } from '../shared/bridge'
import { BUILD, commitLine, logLine, versionLine, versionName } from '../shared/version'
import { builtFrom } from '../electron/main/buildstamp'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'

afterEach(() => cleanup())

const APP = join(__dirname, '..')
const REPO = join(APP, '..', '..')
const read = (...p: string[]) => readFileSync(join(...p), 'utf8')
const pkg = JSON.parse(read(APP, 'package.json')) as { version: string }
const lock = JSON.parse(read(APP, 'package-lock.json')) as { version: string; packages: Record<string, { version?: string }> }

/** The mock, in Working density if asked, so the Details switch is there. */
function bridge(working = false): PrdStudioBridge {
  const mock = createMockBridge()
  return {
    invoke: (async (method: Method, ...params: unknown[]) => {
      const r = await (mock.invoke as (m: Method, ...p: unknown[]) => Promise<unknown>)(method, ...params)
      return (method === 'settings.get' || method === 'settings.set') && working ? { ...(r as Settings), density: 'working' } : r
    }) as PrdStudioBridge['invoke'],
    on: mock.on.bind(mock)
  }
}

describe('the version, set once in package.json', () => {
  it('is three numbers, and the lock’s own two version fields are the same', () => {
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/)
    expect(lock.version).toBe(pkg.version)
    expect(lock.packages['']?.version).toBe(pkg.version)
  })

  it('is the one the app says, and the README’s newest release and the install guide’s row say it too', () => {
    expect(BUILD.version).toBe(pkg.version)
    const readme = read(APP, 'README.md')
    const releases = readme.slice(readme.indexOf('\n## Releases\n'))
    const rows = [...releases.slice(0, releases.indexOf('\n## ', 4)).matchAll(/^\| (\d+\.\d+\.\d+) \| /gm)].map((m) => m[1])
    expect(rows[0], 'the newest release, first in the README’s Releases table').toBe(pkg.version)
    expect(rows).toContain('0.1.0')
    expect(read(APP, 'docs', 'why-write-a-prd.html')).toContain(`<tr><td>How to install PRD Studio</td><td>${pkg.version}</td>`)
  })

  it('is never written into an installer’s name: electron-builder, CI, the checks and the README take package.json’s', () => {
    const named = /PRD-Studio-(Setup-)?\d+\.\d+/
    for (const f of [join(APP, 'electron-builder.yml'), join(REPO, '.github', 'workflows', 'prd-studio-package.yml'), join(APP, 'e2e', 'packaged.spec.ts'), join(APP, 'README.md')]) {
      expect(read(f), f).not.toMatch(named)
    }
    const builder = read(APP, 'electron-builder.yml')
    expect(builder).toContain('artifactName: PRD-Studio-${version}-${arch}.${ext}')
    expect(builder).toContain('artifactName: PRD-Studio-Setup-${version}-${arch}.${ext}')
    expect(builder).not.toMatch(/^\s*(build)?[vV]ersion:/m)
  })
})

describe('what the screens say', () => {
  it('the home screen’s footer names the version, quietly; Settings → About says it with the build’s date', async () => {
    setBridgeForTests(bridge())
    render(<App />)
    const footer = await screen.findByText(`PRD Studio ${pkg.version}`)
    expect(footer.className).toContain('text-caption')
    expect(footer.className).toContain('text-ink-quiet')
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    expect(await screen.findByText(`PRD Studio ${pkg.version}, built 4 October 2026`)).toBeTruthy()
    // The commit is technical detail: under Details only (D6, D18), and Details is Working density's.
    expect(screen.queryByText(/Built from commit/)).toBeNull()
  })

  it('under Details, Settings → About names the commit it was built from', async () => {
    setBridgeForTests(bridge(true))
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Settings' }))
    await screen.findByText(`PRD Studio ${pkg.version}, built 4 October 2026`)
    expect(screen.queryByText('Built from commit abc1234.')).toBeNull()
    fireEvent.click(screen.getByRole('switch', { name: 'Details' }))
    expect(await screen.findByText('Built from commit abc1234.')).toBeTruthy()
    fireEvent.click(screen.getByRole('switch', { name: 'Details' }))
    await waitFor(() => expect(screen.queryByText('Built from commit abc1234.')).toBeNull())
  })

  it('the words: the date in this computer’s calendar; the name alone without a stamp; the commit only when read', () => {
    const b = { version: '0.2.0', date: '2026-10-04T12:00:00.000Z', commit: '5ee9d3a' }
    expect(versionName(b)).toBe('PRD Studio 0.2.0')
    expect(versionLine(b)).toBe('PRD Studio 0.2.0, built 4 October 2026')
    expect(commitLine(b)).toBe('Built from commit 5ee9d3a.')
    expect(logLine(b)).toBe('PRD Studio 0.2.0, built 2026-10-04T12:00:00.000Z from commit 5ee9d3a')
    const none = { version: '0.2.0', date: '', commit: '' }
    expect(versionLine(none)).toBe('PRD Studio 0.2.0')
    expect(versionLine({ ...none, date: 'not a date' })).toBe('PRD Studio 0.2.0')
    expect(commitLine(none)).toBe('')
    expect(logLine(none)).toBe('PRD Studio 0.2.0')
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
