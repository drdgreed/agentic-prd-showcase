// The Python that PRD Builder's installers carry (decision D34; EX-03 (f)): CPython 3.12 from python-build-standalone,
// its install_only build for one target, checked against the release's published SHA-256 sums and against the digest
// pinned here, unpacked into build/python-<platform>-<arch>/python/ (gitignored), then given PyYAML, python-docx
// (D36) and pypdf (D39) by its own pip, from scripts/python-requirements.txt with every wheel's hash checked. pip stays in the runtime:
// on Windows the rehearsal stand-in for claude is made with pip's own launcher (service/oscompat.py console_script).
//
// Run from apps/prd-builder:  node scripts/fetch_python.mjs [--platform darwin|win32] [--arch arm64|x64]
// (the default is this computer's). On an Apple silicon Mac the x64 runtime's pip runs under Rosetta.
// Node's standard library only, plus the system's tar (macOS /usr/bin/tar; Windows' own tar.exe, by full path).
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

const RELEASE = '20260929'
const VERSION = '3.12.14'
const BASE = `https://github.com/astral-sh/python-build-standalone/releases/download/${RELEASE}`
// The digests in the release's SHA256SUMS on 2026-10-01; a download must match both this and the published file.
const TARGETS = {
  'darwin-arm64': { triple: 'aarch64-apple-darwin', sha256: 'de6b8f94fa765639b423ea353ab340669704c7186f96ee3cab389dcfde770c3c' },
  'darwin-x64': { triple: 'x86_64-apple-darwin', sha256: 'f51ec8a7fa0ede129a5e2e942a2a453ba4830adaca2289da4449390e42443292' },
  'win32-x64': { triple: 'x86_64-pc-windows-msvc', sha256: '28728baf30b65e263f0b25c5a85be8226e7ab0d212fbadd6a8f0f796139fa804' }
}
const PINS = { yaml: '6.0.3', docx: '1.2.0', lxml: '6.1.3', pypdf: '6.19.0' }

const app = resolve(import.meta.dirname, '..')
const { values } = parseArgs({ options: { platform: { type: 'string', default: process.platform }, arch: { type: 'string', default: process.arch } } })
const key = `${values.platform}-${values.arch}`
const target = TARGETS[key]
if (!target) throw new Error(`No bundled Python for ${key}; PRD Builder is packaged for ${Object.keys(TARGETS).join(', ')}.`)

const file = `cpython-${VERSION}+${RELEASE}-${target.triple}-install_only.tar.gz`
const cache = join(app, 'build', 'cache')
const dest = join(app, 'build', `python-${key}`)
const archive = join(cache, file)

async function download(url, to) {
  const r = await fetch(url, { redirect: 'follow' })
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`)
  writeFileSync(to, Buffer.from(await r.arrayBuffer()))
}

const sha256 = (path) => new Promise((ok, fail) => {
  const h = createHash('sha256')
  createReadStream(path).on('data', (d) => h.update(d)).on('error', fail).on('end', () => ok(h.digest('hex')))
})

mkdirSync(cache, { recursive: true })
const sums = await (await fetch(`${BASE}/SHA256SUMS`, { redirect: 'follow' })).text()
const published = sums.split('\n').map((l) => l.trim().split(/\s+/)).find(([, name]) => name === file)?.[0]
if (published !== target.sha256) throw new Error(`SHA256SUMS of ${RELEASE} gives ${published ?? 'nothing'} for ${file}; pinned is ${target.sha256}.`)
if (!existsSync(archive) || (await sha256(archive)) !== target.sha256) {
  console.log(`downloading ${file}`)
  await download(`${BASE}/${encodeURIComponent(file)}`, archive)
}
const got = await sha256(archive)
if (got !== target.sha256) {
  rmSync(archive, { force: true })
  throw new Error(`${file} has SHA-256 ${got}; the release publishes ${target.sha256}. Nothing was unpacked.`)
}
console.log(`${file}: SHA-256 ${got} matches the release's SHA256SUMS`)

rmSync(dest, { recursive: true, force: true })
mkdirSync(dest, { recursive: true })
const tar = process.platform === 'win32' ? join(process.env['SystemRoot'] ?? 'C:\\Windows', 'System32', 'tar.exe') : '/usr/bin/tar'
execFileSync(tar, ['-xzf', archive, '-C', dest], { stdio: 'inherit' })

const python = values.platform === 'win32' ? join(dest, 'python', 'python.exe') : join(dest, 'python', 'bin', 'python3')
// Only the runtime's own site-packages: no user site, no pip configuration of this computer's.
const env = { ...process.env, PYTHONNOUSERSITE: '1', PIP_CONFIG_FILE: process.platform === 'win32' ? 'NUL' : '/dev/null' }
for (const k of ['PYTHONHOME', 'PYTHONPATH', 'PIP_INDEX_URL', 'PIP_EXTRA_INDEX_URL', 'PIP_REQUIRE_VIRTUALENV']) delete env[k]
execFileSync(python, ['-m', 'pip', 'install', '--no-cache-dir', '--require-hashes', '--only-binary=:all:', '--disable-pip-version-check',
  '--no-warn-script-location', '-r', join(app, 'scripts', 'python-requirements.txt')], { stdio: 'inherit', env })

const report = JSON.parse(execFileSync(python, ['-c', [
  'import json, os, sys, yaml, docx, lxml, pip, pypdf',
  'from importlib.metadata import version',
  "t64 = os.path.join(os.path.dirname(pip.__file__), '_vendor', 'distlib', 't64.exe')",
  "print(json.dumps({'python': '%d.%d.%d' % sys.version_info[:3], 'yaml': yaml.__version__, 'docx': version('python-docx'), 'lxml': lxml.__version__, 'pypdf': pypdf.__version__, 'pip': pip.__version__, 't64': os.path.isfile(t64)}))"
].join('\n')], { env, encoding: 'utf8' }))
if (report.python !== VERSION || report.yaml !== PINS.yaml || report.docx !== PINS.docx || report.lxml !== PINS.lxml || report.pypdf !== PINS.pypdf) {
  throw new Error(`The runtime is not what is pinned: ${JSON.stringify(report)}`)
}
if (values.platform === 'win32' && !report.t64) throw new Error('pip in the runtime has no t64.exe launcher, which the Windows rehearsal needs.')
writeFileSync(join(dest, 'python', 'prd-builder-runtime.json'), JSON.stringify({ release: RELEASE, file, sha256: got, ...report }, null, 2) + '\n')
console.log(`build/python-${key}/python: ${JSON.stringify(report)}`)
