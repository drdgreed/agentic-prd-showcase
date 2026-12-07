// @vitest-environment node
// A copy built before the latest changes to its source says so (D44); a packaged app, or npm run dev, never does. The
// build stamps a fingerprint of the source's contents, so a touched file or an editor's backup is no change, and a
// change unpacked with an old date is one (D48).
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { buildState, sourceFiles, sourceHash } from '../electron/main/buildstamp'
import { launchEnv } from '../electron/main/locate'

const roots: string[] = []
afterEach(() => { for (const r of roots.splice(0)) rmSync(r, { recursive: true, force: true }) })

const BASE = ['src/app/App.tsx', 'electron/main/index.ts', 'shared/bridge.ts', 'service/main.py', 'package.json', 'package-lock.json', 'electron.vite.config.mts']

/** A source tree with these files, each holding its own path. */
function tree(extra: string[] = []): string {
  const root = mkdtempSync(join(tmpdir(), 'prd-builder-stamp-'))
  roots.push(root)
  for (const f of [...BASE, ...extra]) write(root, f, f)
  return root
}
function write(root: string, f: string, text: string) {
  mkdirSync(join(root, f, '..'), { recursive: true })
  writeFileSync(join(root, f), text)
}

describe('the build stamp', () => {
  it('fingerprints the files the build is made from, package.json, its lock and the build config among them', () => {
    const root = tree(['src/styles.css', 'service/models.live.yaml', 'service/schema.sql', 'service/rehearsal/authored_w0_packet.md', 'src/assets/logo.png'])
    expect(sourceFiles(root)).toEqual([...BASE, 'src/styles.css', 'service/models.live.yaml', 'service/schema.sql', 'service/rehearsal/authored_w0_packet.md', 'src/assets/logo.png'].sort())
    expect(sourceHash(root)).toMatch(/^[0-9a-f]{64}$/)
    expect(sourceHash(join(tmpdir(), 'prd-builder-no-such-folder'))).toBe('')
  })

  it('leaves out what the build is not made from: tests, caches, editor backups, READMEs, dot folders, a venv, other folders', () => {
    const root = tree()
    const before = sourceHash(root)
    for (const f of ['service/tests/test_x.py', 'service/__pycache__/x.cpython-39.pyc', 'service/rehearsal/x.pyc', 'src/.DS_Store',
      'src/app/App.tsx~', 'src/app/#App.tsx#', 'src/app/.#App.tsx', 'src/app/App.tsx.orig', 'src/app/App.tsx___jb_tmp___', 'src/app/App.tsx___jb_old___',
      'service/README.md', 'service/rehearsal/README.md', 'src/.vite/deps.json', 'service/.venv/lib/x.py', 'service/venv/lib/x.py',
      'service/myenv/pyvenv.cfg', 'service/myenv/lib/x.py', 'e2e/x.spec.ts', 'README.md', 'test-results/x.png', 'out/main/index.js', 'node_modules/x/index.js',
      'src/x.log']) write(root, f, 'changed')
    expect(sourceFiles(root)).toEqual([...BASE].sort())
    expect(sourceHash(root)).toBe(before)
  })

  it('a file touched but not changed is no change; a change with an old date is one', () => {
    const root = tree()
    const built = sourceHash(root)
    utimesSync(join(root, 'src/app/App.tsx'), 9_000_000, 9_000_000)  // touched, as a checkout of the same commit does
    expect(buildState({ packaged: false, dev: false, builtHash: built, root })).toEqual({ stale: false })
    write(root, 'shared/bridge.ts', 'changed')
    utimesSync(join(root, 'shared/bridge.ts'), 1, 1)  // unpacked from an archive with its old date
    expect(buildState({ packaged: false, dev: false, builtHash: built, root })).toEqual({ stale: true })
    write(root, 'src/screens/New.tsx', 'a new file')
    expect(sourceHash(root)).not.toBe(built)
  })

  it('never in a packaged app, nor in npm run dev, nor for a build with no stamp, nor without source to read', () => {
    const root = tree()
    const look = () => { throw new Error('a packaged app looks at no source') }
    expect(buildState({ packaged: true, dev: false, builtHash: 'x', root }, look)).toEqual({ stale: false })
    expect(buildState({ packaged: false, dev: true, builtHash: 'x', root }, look)).toEqual({ stale: false })
    expect(buildState({ packaged: false, dev: false, builtHash: '', root }, look)).toEqual({ stale: false })
    expect(buildState({ packaged: false, dev: false, builtHash: 'x', root: join(tmpdir(), 'prd-builder-no-such-folder') })).toEqual({ stale: false })
    // A packaged app drops the override of where the source is, with the other development overrides.
    expect(launchEnv({ PRD_BUILDER_SOURCE_ROOT: root, PRD_BUILDER_HOME: '/h' }, true)).toEqual({ PRD_BUILDER_HOME: '/h' })
  })

  it('is cheap: the real source is fingerprinted in well under a second', () => {
    const t0 = performance.now()
    expect(sourceHash(join(__dirname, '..'))).toMatch(/^[0-9a-f]{64}$/)
    expect(performance.now() - t0).toBeLessThan(1000)
  })
})
