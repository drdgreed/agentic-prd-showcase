// @vitest-environment node
import { spawn, type ChildProcess } from 'node:child_process'
import { EventEmitter } from 'node:events'
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterAll, describe, expect, it } from 'vitest'
import { LineDecoder, leadingId, MAX_LINE } from '../electron/main/framing'
import { bundledPython, dataRoot, DEFAULT_PYTHON, debugSwitches, envGet, findService, findWindowsPython, launchEnv, NETWORK_ENV, searchPath, serviceCandidates, sidecarCommand, WINDOWS_ENV } from '../electron/main/locate'
import { fileLog, homeAliases, shownPath, shownText, tildify } from '../electron/main/log'
import { MESSAGES, Sidecar, SidecarError } from '../electron/main/sidecar'

function decoder() {
  const lines: string[] = []
  const big: { head: string; bytes: number }[] = []
  const d = new LineDecoder((l) => lines.push(l), (head, bytes) => big.push({ head, bytes }), 64)
  return { d, lines, big }
}

describe('NDJSON framing', () => {
  it('joins a line split across chunks, even inside a character', () => {
    const { d, lines } = decoder()
    const bytes = Buffer.from('{"id":1,"result":"café"}\n')
    const cut = bytes.indexOf(0xc3) + 1 // between the two bytes of é
    d.push(bytes.subarray(0, 5))
    d.push(bytes.subarray(5, cut))
    expect(lines).toEqual([])
    d.push(bytes.subarray(cut))
    expect(lines).toEqual(['{"id":1,"result":"café"}'])
  })

  it('splits several lines in one chunk and skips blank ones and CR', () => {
    const { d, lines } = decoder()
    d.push(Buffer.from('{"a":1}\n\n{"b":2}\r\n{"c":'))
    d.push(Buffer.from('3}\n'))
    expect(lines).toEqual(['{"a":1}', '{"b":2}', '{"c":3}'])
  })

  it('drops an oversized line, reports its start, and carries on with the next', () => {
    const { d, lines, big } = decoder()
    d.push(Buffer.from('{"id":7,"result":"' + 'x'.repeat(40)))
    d.push(Buffer.from('y'.repeat(40)))
    d.push(Buffer.from('z'.repeat(40) + '"}\n{"id":8,"result":1}\n'))
    expect(big).toHaveLength(1)
    expect(big[0]!.head.startsWith('{"id":7,')).toBe(true)
    expect(lines).toEqual(['{"id":8,"result":1}'])
    expect(leadingId(big[0]!.head)).toBe(7)
    expect(leadingId('{"id":"a\\"b","x"')).toBe('a"b')
    expect(leadingId('{"event":"x"}')).toBeUndefined()
    expect(MAX_LINE).toBe(1024 * 1024)
  })
})

class FakeChild extends EventEmitter {
  stdin = new PassThrough()
  stdout = new PassThrough()
  stderr = new PassThrough()
  written: { id: number; method: string; params: unknown }[] = []
  killed = false
  constructor() {
    super()
    let buf = ''
    this.stdin.on('data', (c: Buffer) => {
      buf += c.toString()
      for (let i = buf.indexOf('\n'); i >= 0; i = buf.indexOf('\n')) {
        this.written.push(JSON.parse(buf.slice(0, i)))
        buf = buf.slice(i + 1)
      }
    })
    this.stdin.on('finish', () => this.exit(0))
  }
  send(obj: unknown) { this.stdout.write(JSON.stringify(obj) + '\n') }
  exit(code: number | null) { setImmediate(() => this.emit('exit', code, null)) }
  kill() { this.killed = true; this.exit(null); return true }
}

function harness(opts: { timeout?: number; restarts?: number } = {}) {
  const children: FakeChild[] = []
  const events: [string, unknown][] = []
  const downs: string[] = []
  const log: string[] = []
  const sc = new Sidecar({
    spawn: () => { const c = new FakeChild(); children.push(c); return c as unknown as ChildProcess },
    onEvent: (n, d) => events.push([n, d]),
    onDown: (m) => downs.push(m),
    log: (l) => log.push(l),
    timeoutFor: () => opts.timeout ?? 1000,
    restarts: opts.restarts
  })
  sc.start()
  return { sc, children, events, downs, log }
}

const tick = () => new Promise((r) => setTimeout(r, 5))

describe('sidecar client', () => {
  it('matches replies to calls by id, passes errors on, and forwards events', async () => {
    const { sc, children, events } = harness()
    const c = children[0]!
    const a = sc.call('app.facts')
    const b = sc.call('sessions.get', { session_id: 'x' })
    await tick()
    expect(c.written.map((w) => w.method)).toEqual(['app.facts', 'sessions.get'])
    c.send({ event: 'sidecar.ready', data: { protocol: 1 } })
    c.send({ id: c.written[1]!.id, error: { code: 'bad_session', message: 'That is not a PRD Builder session id.' } })
    c.send({ event: 'run.progress', data: { run_id: 'r1' } })
    c.send({ id: c.written[0]!.id, result: { questions: 10 } })
    await expect(a).resolves.toEqual({ questions: 10 })
    await expect(b).rejects.toMatchObject({ code: 'bad_session', message: 'That is not a PRD Builder session id.' })
    expect(events).toEqual([['run.progress', { run_id: 'r1' }]])
    expect(sc.ready).toBe(true)
  })

  it('logs each call’s method, code and time taken — never what the reply or the error said', async () => {
    const { sc, children, log } = harness()
    const c = children[0]!
    const a = sc.call('sessions.get', { session_id: 'x' })
    const b = sc.call('sessions.saveAnswer', { text: 'Jane Doe’s pay review' })
    await tick()
    c.send({ id: c.written[0]!.id, result: { people: { requester: 'Jane Doe' } } })
    c.send({ id: c.written[1]!.id, error: { code: 'answer_breaks_record', message: 'Jane Doe…', detail: { answer: 'Jane Doe’s pay review' } } })
    c.stdout.write('not json about Jane Doe\n')
    c.send({ id: 999, result: 'Jane Doe' })
    await a
    await b.catch(() => undefined)
    await tick()
    expect(log.join('\n')).not.toMatch(/Jane/)
    expect(log.slice(0, 2).map((l) => l.replace(/\d+ ms$/, 'N ms'))).toEqual(['sessions.get ok N ms', 'sessions.saveAnswer answer_breaks_record N ms'])
  })

  it('gives up on a call that takes too long, in plain words', async () => {
    const { sc } = harness({ timeout: 20 })
    const err = await sc.call('doors.ingestPreview').catch((e: SidecarError) => e)
    expect(err).toBeInstanceOf(SidecarError)
    expect((err as SidecarError).code).toBe('timeout')
    expect((err as SidecarError).message).toMatch(/did not answer within 0 seconds/)
  })

  it('fails an oversized reply’s own call instead of waiting for it', async () => {
    const { sc, children } = harness()
    const p = sc.call('files.read')
    await tick()
    children[0]!.stdout.write(`{"id":${children[0]!.written[0]!.id},"result":"${'x'.repeat(MAX_LINE)}"}\n`)
    await expect(p).rejects.toMatchObject({ code: 'too_large', message: MESSAGES.tooLarge })
  })

  it('on a crash fails waiting calls, says so, restarts once, then gives up', async () => {
    const { sc, children, downs } = harness()
    const p = sc.call('sessions.list')
    await tick()
    children[0]!.exit(1)
    await expect(p).rejects.toMatchObject({ code: 'sidecar_down', message: MESSAGES.crashed })
    expect(children).toHaveLength(2)
    expect(downs).toEqual([MESSAGES.crashed])
    const q = sc.call('sessions.list')
    await tick()
    children[1]!.send({ event: 'sidecar.failed', data: { message: 'PRD Builder’s service could not start (ImportError).' } })
    children[1]!.exit(1)
    await expect(q).rejects.toMatchObject({ code: 'sidecar_down', message: MESSAGES.gone })
    expect(downs[1]).toBe(`PRD Builder’s service could not start (ImportError). ${MESSAGES.gone}`)
    await expect(sc.call('sessions.list')).rejects.toMatchObject({ message: MESSAGES.gone })
    expect(children).toHaveLength(2)
  })

  it('stops by closing stdin, without a restart', async () => {
    const { sc, children, downs } = harness()
    await sc.stop(500)
    expect(children).toHaveLength(1)
    expect(downs).toEqual([])
    await expect(sc.call('app.facts')).rejects.toMatchObject({ message: MESSAGES.stopped })
  })
})

describe('the log files', () => {
  it('write the home folder as ~', () => {
    const dir = mkdtempSync(join(tmpdir(), 'prd-builder-log-'))
    try {
      const l = fileLog(dir, 'main.log', '/Users/jane')
      l.line('no sidecar found; looked in /Users/jane/app/service/main.py')
      l.raw(Buffer.from('Traceback: File "/Users/jane/x.py"\n'))
      const text = readFileSync(join(dir, 'main.log'), 'utf8')
      expect(text).toMatch(/looked in ~\/app\/service\/main\.py\n/)
      expect(text).toContain('File "~/x.py"')
      expect(text).not.toMatch(/jane/)
      expect(tildify('/', '/')).toBe('/')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('paths as the screens say them (D44)', () => {
  it('the home folder at the start is ~ on a Mac', () => {
    expect(shownPath('/Users/jane/PRD Builder/models.pinned.yaml', '/Users/jane', 'darwin')).toBe('~/PRD Builder/models.pinned.yaml')
    expect(shownPath('/Users/jane', '/Users/jane', 'darwin')).toBe('~')
    expect(shownPath('/Users/jane/x', '/Users/jane/', 'darwin')).toBe('~/x')
    // Only a whole folder at the start: another user's folder, or one that only begins with the same letters, is as it is.
    expect(shownPath('/Users/janet/x.yaml', '/Users/jane', 'darwin')).toBe('/Users/janet/x.yaml')
    expect(shownPath('/Volumes/Shared/Users/jane/x.yaml', '/Users/jane', 'darwin')).toBe('/Volumes/Shared/Users/jane/x.yaml')
    expect(shownPath('', '/Users/jane', 'darwin')).toBe('')
    expect(shownPath('/x', '/', 'darwin')).toBe('/x')
  })

  it('is %USERPROFILE% on Windows, whatever the case or the slashes', () => {
    expect(shownPath('C:\\Users\\Jane\\models.yaml', 'C:\\Users\\Jane', 'win32')).toBe('%USERPROFILE%\\models.yaml')
    expect(shownPath('c:\\users\\jane\\OneDrive\\PRD', 'C:\\Users\\Jane', 'win32')).toBe('%USERPROFILE%\\OneDrive\\PRD')
    expect(shownPath('C:/Users/Jane/models.yaml', 'C:\\Users\\Jane', 'win32')).toBe('%USERPROFILE%\\models.yaml')
    expect(shownPath('C:\\Users\\Jane', 'C:\\Users\\Jane\\', 'win32')).toBe('%USERPROFILE%')
    expect(shownPath('D:\\Models\\models.yaml', 'C:\\Users\\Jane', 'win32')).toBe('D:\\Models\\models.yaml')
    expect(shownPath('C:\\Users\\Janet\\m.yaml', 'C:\\Users\\Jane', 'win32')).toBe('C:\\Users\\Janet\\m.yaml')
  })

  it('names the home folder by its real path too, and on Windows a network home and the home drive’s folder (D48)', () => {
    // The sidecar stores real paths; a home reached through a link (/home/jane → /data/users/jane) has two names.
    const real = (p: string) => (p === '/home/jane' ? '/data/users/jane' : p)
    expect(shownPath('/data/users/jane/models.yaml', '/home/jane', 'linux', {}, real)).toBe('~/models.yaml')
    expect(shownPath('/home/jane/models.yaml', '/home/jane', 'linux', {}, real)).toBe('~/models.yaml')
    expect(shownPath('/data/users/janet/m.yaml', '/home/jane', 'linux', {}, real)).toBe('/data/users/janet/m.yaml')
    const env = { HOMESHARE: '\\\\files01\\home$\\jane', HOMEDRIVE: 'H:', HOMEPATH: '\\jane' }
    const same = (p: string) => p
    expect(shownPath('\\\\files01\\home$\\jane\\PRD\\models.yaml', 'C:\\Users\\Jane', 'win32', env, same)).toBe('%HOMESHARE%\\PRD\\models.yaml')
    expect(shownPath('h:\\jane\\models.yaml', 'C:\\Users\\Jane', 'win32', env, same)).toBe('%HOMEDRIVE%%HOMEPATH%\\models.yaml')
    expect(shownPath('C:\\Users\\Jane\\m.yaml', 'C:\\Users\\Jane', 'win32', env, same)).toBe('%USERPROFILE%\\m.yaml')
    // A drive alone (HOMEPATH "\\") names no one, so a path on it is shown as it is.
    expect(shownPath('H:\\Models\\m.yaml', 'C:\\Users\\Jane', 'win32', { HOMEDRIVE: 'H:', HOMEPATH: '\\' }, same)).toBe('H:\\Models\\m.yaml')
    // A Mac reads no Windows variables.
    expect(shownPath('/Volumes/home/jane/m.yaml', '/Users/jane', 'darwin', { HOMESHARE: '/Volumes/home/jane' }, same)).toBe('/Volumes/home/jane/m.yaml')
    // This computer's own home, as the system and as its real path, is ~ (on Windows %USERPROFILE%).
    const own = process.platform === 'win32' ? '%USERPROFILE%' : '~'
    expect(shownPath(join(realpathSync.native(homedir()), 'x.yaml'))).toBe(own + (process.platform === 'win32' ? '\\' : '/') + 'x.yaml')
    expect(homeAliases(homedir(), process.platform, {}).every((a) => a.as === own)).toBe(true)
  })

  it('writes the home folder the same way inside text that holds paths, such as a stop reason (D48)', () => {
    const same = (p: string) => p
    expect(shownText("did not produce ['/Users/jane/x/P_S1.md', '/Users/jane/y'] (TERM-01)", '/Users/jane', 'darwin', {}, same))
      .toBe("did not produce ['~/x/P_S1.md', '~/y'] (TERM-01)")
    expect(shownText('/Users/janet/x and /Users/jane', '/Users/jane', 'darwin', {}, same)).toBe('/Users/janet/x and ~')
    // Python's repr doubles a Windows path's backslashes; Windows ignores case.
    expect(shownText("['C:\\\\Users\\\\Jane\\\\set\\\\P.md']", 'C:\\Users\\Jane', 'win32', {}, same)).toBe("['%USERPROFILE%\\\\set\\\\P.md']")
    expect(shownText('in c:\\users\\jane\\x', 'C:\\Users\\Jane', 'win32', {}, same)).toBe('in %USERPROFILE%\\x')
    expect(shownText('', '/Users/jane', 'darwin', {}, same)).toBe('')
  })
})

describe('where the sidecar comes from, packaged and not', () => {
  const dev = { ELECTRON_RENDERER_URL: 'http://localhost:5173', PRD_BUILDER_SERVICE: '/tmp/evil/main.py', PRD_BUILDER_PYTHON: '/tmp/evil/python', PRD_BUILDER_HOME: '/h' }

  it('a packaged app ignores the development overrides; an unpackaged one keeps them', () => {
    const packaged = launchEnv(dev, true)
    expect(packaged).toEqual({ PRD_BUILDER_HOME: '/h' })
    // Packaged: only the mirror in Resources, never beside app.asar or an override; the app's own Python.
    expect(serviceCandidates({ ...dev, ...packaged }, '/app/Resources/app.asar/out/main', '/app/Resources')).toEqual([join('/app/Resources/repo/apps/prd-builder/service/main.py')])
    expect(sidecarCommand('/app/service/main.py', packaged, '/Users/x', 'darwin').python).toBe(DEFAULT_PYTHON)
    expect(dev).toHaveProperty('PRD_BUILDER_PYTHON') // the process's own environment is left as it was
    const unpackaged = launchEnv(dev, false)
    expect(serviceCandidates(unpackaged, '/app/out/main')[0]).toBe('/tmp/evil/main.py')
    expect(sidecarCommand('/s/main.py', unpackaged, '/Users/x', 'darwin').python).toBe('/tmp/evil/python')
    // Windows: the same overrides, and without one the Python that py -3 (or python on PATH) reports for itself.
    expect(sidecarCommand('C:\\s\\main.py', launchEnv(dev, true), 'C:\\Users\\x', 'win32', () => 'C:\\Py312\\python.exe').python).toBe('C:\\Py312\\python.exe')
    expect(sidecarCommand('C:\\s\\main.py', unpackaged, 'C:\\Users\\x', 'win32', () => 'C:\\Py312\\python.exe').python).toBe('/tmp/evil/python')
    expect(sidecarCommand('C:\\s\\main.py', {}, 'C:\\Users\\x', 'win32', () => undefined).python).toBe('python.exe')
  })

  it('a packaged app runs its sidecar with its own Python, which reads only its own site-packages', () => {
    const mac = bundledPython('/Applications/PRD Builder.app/Contents/Resources', 'darwin')
    expect(mac).toEqual({ python: '/Applications/PRD Builder.app/Contents/Resources/python/bin/python3', bin: '/Applications/PRD Builder.app/Contents/Resources/python/bin' })
    const cmd = sidecarCommand('/R/repo/apps/prd-builder/service/main.py', { ...dev, PATH: '/usr/bin' }, '/Users/x', 'darwin', () => undefined, mac)
    expect(cmd).toMatchObject({ python: mac.python, args: ['-B', '/R/repo/apps/prd-builder/service/main.py'], cwd: '/R/repo/apps/prd-builder/service' })
    expect(cmd.env['PYTHONNOUSERSITE']).toBe('1')
    // The rehearsal stub's #!/usr/bin/env python3 finds the app's own Python first.
    expect(cmd.env['PATH']!.split(':').slice(0, 2)).toEqual([mac.bin, '/Users/x/.local/bin'])
    const win = bundledPython('C:\\Users\\x\\AppData\\Local\\Programs\\PRD Builder\\resources', 'win32')
    expect(win.python).toBe('C:\\Users\\x\\AppData\\Local\\Programs\\PRD Builder\\resources\\python\\python.exe')
    const wcmd = sidecarCommand('C:\\R\\service\\main.py', { Path: 'D:\\T' }, 'C:\\Users\\x', 'win32', () => 'C:\\Py\\python.exe', win)
    expect(wcmd.python).toBe(win.python)
    expect(wcmd.env).toMatchObject({ PATH: 'C:\\Users\\x\\.local\\bin;D:\\T', PYTHONNOUSERSITE: '1' }) // the stub .exe names its Python in full
  })

  it('the checks’ claude stand-in reaches an unpackaged sidecar, and never a packaged one (review of PR #30)', () => {
    const checks = { ASM_CLAUDE_BIN: '/repo/apps/prd-builder/service/tests/claude_deny.py', CLAUDE_CONFIG_DIR: '/tmp/home/claude-config' }
    const dev = sidecarCommand('/s/main.py', launchEnv(checks, false), '/Users/x', 'darwin')
    expect(dev.env).toMatchObject(checks)
    // A packaged app drops ASM_CLAUDE_BIN (a development override), and its sidecar is never given one; Claude Code's
    // own folder is still passed on (effort.py reads it).
    expect(launchEnv(checks, true)).toEqual({ CLAUDE_CONFIG_DIR: '/tmp/home/claude-config' })
    const mac = bundledPython('/Applications/PRD Builder.app/Contents/Resources', 'darwin')
    const packaged = sidecarCommand('/R/main.py', checks, '/Users/x', 'darwin', () => undefined, mac)
    expect(packaged.env['ASM_CLAUDE_BIN']).toBeUndefined()
    expect(packaged.env['CLAUDE_CONFIG_DIR']).toBe('/tmp/home/claude-config')
  })

  it('names the switches that would open the app to a debugger', () => {
    expect(debugSwitches(['/Applications/PRD Builder.app/Contents/MacOS/PRD Builder', '--inspect=9229', '--remote-debugging-port=9222', '--lang=en'])).toEqual(['--inspect', '--remote-debugging-port'])
    expect(debugSwitches(['x', '--inspect-brk'], '--max-old-space-size=4096 --inspect-port=0')).toEqual(['--inspect-brk', '--inspect-port'])
    expect(debugSwitches(['x', '--remote-debugging-pipe', '--debug'])).toEqual(['--remote-debugging-pipe', '--debug'])
    expect(debugSwitches(['x', '--inspector-free', '--disable-gpu', 'inspect'], '')).toEqual([])
  })

  it('passes the proxy and certificate settings on, and nothing else of the caller’s', () => {
    const net = Object.fromEntries(NETWORK_ENV.map((k) => [k, 'v-' + k]))
    const cmd = sidecarCommand('/s/main.py', { ...net, SECRET: 'no', AWS_SECRET_ACCESS_KEY: 'no' }, '/Users/x', 'darwin')
    expect(Object.keys(cmd.env).sort()).toEqual(['HOME', 'PATH', 'PYTHONDONTWRITEBYTECODE', 'PYTHONUTF8', ...NETWORK_ENV].sort())
    expect(cmd.env['PYTHONUTF8']).toBe('1')
    expect(cmd.env['https_proxy']).toBe('v-https_proxy')
    expect(NETWORK_ENV).toEqual(expect.arrayContaining(['HTTPS_PROXY', 'HTTP_PROXY', 'NO_PROXY', 'ALL_PROXY', 'https_proxy', 'http_proxy', 'no_proxy', 'all_proxy', 'NODE_EXTRA_CA_CERTS', 'SSL_CERT_FILE', 'REQUESTS_CA_BUNDLE']))
  })
})

describe('on Windows (the platform given, as the app passes process.platform)', () => {
  const env = { Path: 'C:\\Windows\\System32;relative\\bin;C:\\Users\\x\\.local\\bin;D:\\Tools', SystemRoot: 'C:\\Windows', APPDATA: 'C:\\Users\\x\\AppData\\Roaming',
    USERPROFILE: 'C:\\Users\\x', TEMP: 'C:\\Users\\x\\AppData\\Local\\Temp', PATHEXT: '.COM;.EXE', SECRET: 'no', HTTPS_PROXY: 'http://proxy:8080' }

  it('keeps data in %APPDATA%\\PRD Builder, as the sidecar does; elsewhere as before', () => {
    expect(dataRoot(env, 'C:\\Users\\x', 'win32')).toBe('C:\\Users\\x\\AppData\\Roaming\\PRD Builder')
    expect(dataRoot({}, 'C:\\Users\\x', 'win32')).toBe('C:\\Users\\x\\AppData\\Roaming\\PRD Builder')
    expect(dataRoot({ prd_builder_home: 'D:\\PRD' }, 'C:\\Users\\x', 'win32')).toBe('D:\\PRD')
    expect(dataRoot({}, '/Users/x', 'darwin')).toBe('/Users/x/Library/Application Support/PRD Builder')
    expect(dataRoot({}, '/home/x', 'linux')).toBe('/home/x/.local/share/PRD Builder')
    expect(dataRoot({ XDG_DATA_HOME: '/d' }, '/home/x', 'linux')).toBe('/d/PRD Builder')
  })

  it('builds PATH with ";", ~/.local/bin (claude.exe) first, the user\u2019s absolute folders after', () => {
    expect(searchPath(env, 'C:\\Users\\x', 'win32')).toBe('C:\\Users\\x\\.local\\bin;C:\\Windows\\System32;D:\\Tools')
    expect(envGet(env, 'PATH', 'win32')).toBe(env.Path)
    expect(envGet(env, 'PATH', 'darwin')).toBeUndefined()
  })

  it('gives the sidecar what Python and claude.exe need on Windows, PYTHONUTF8=1, and nothing else of the caller\u2019s', () => {
    const cmd = sidecarCommand('C:\\repo\\apps\\prd-builder\\service\\main.py', env, 'C:\\Users\\x', 'win32', () => 'C:\\Py\\python.exe')
    expect(cmd).toMatchObject({ python: 'C:\\Py\\python.exe', args: ['-B', 'C:\\repo\\apps\\prd-builder\\service\\main.py'], cwd: 'C:\\repo\\apps\\prd-builder\\service' })
    expect(cmd.env).toEqual({ HOME: 'C:\\Users\\x', PATH: 'C:\\Users\\x\\.local\\bin;C:\\Windows\\System32;D:\\Tools', PYTHONDONTWRITEBYTECODE: '1', PYTHONUTF8: '1',
      SYSTEMROOT: 'C:\\Windows', APPDATA: env.APPDATA, USERPROFILE: env.USERPROFILE, TEMP: env.TEMP, PATHEXT: env.PATHEXT, HTTPS_PROXY: env.HTTPS_PROXY })
    expect(WINDOWS_ENV).toEqual(expect.arrayContaining(['SYSTEMROOT', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'TEMP', 'TMP', 'PATHEXT']))
  })

  it('finds Python through py -3 first, then python and python3 on PATH, by the path it reports', () => {
    const asked: string[] = []
    const answers: Record<string, string | undefined> = { py: undefined, python: 'C:\\Py312\\python.exe', python3: 'C:\\Other\\python.exe' }
    expect(findWindowsPython((c, a) => { asked.push([c, ...a.slice(0, -2)].join(' ')); return answers[c] })).toBe('C:\\Py312\\python.exe')
    expect(asked).toEqual(['py -3', 'python'])
    expect(findWindowsPython((c) => (c === 'py' ? 'C:\\Launcher\\python.exe' : undefined))).toBe('C:\\Launcher\\python.exe')
    expect(findWindowsPython((c) => (c === 'python' ? 'Python was not found' : undefined))).toBeUndefined() // the Store alias
  })

  it('takes the platform from process.platform when none is given', () => {
    const real = process.platform
    Object.defineProperty(process, 'platform', { value: 'win32' })
    try {
      expect(dataRoot({ APPDATA: 'C:\\A' }, 'C:\\Users\\x')).toBe('C:\\A\\PRD Builder')
      expect(searchPath({ PATH: 'D:\\T' }, 'C:\\Users\\x')).toBe('C:\\Users\\x\\.local\\bin;D:\\T')
    } finally {
      Object.defineProperty(process, 'platform', { value: real })
    }
  })
})

describe('the real sidecar', () => {
  const home = mkdtempSync(join(tmpdir(), 'prd-builder-vitest-'))
  // CI may have its Python elsewhere; the default is macOS's own.
  const python = process.env['PRD_BUILDER_PYTHON'] || DEFAULT_PYTHON
  const windows = process.platform === 'win32'
  // On Windows a Python cannot start without SYSTEMROOT and finds the user's folders through the others.
  const own = windows ? Object.fromEntries(WINDOWS_ENV.map((k) => [k, envGet(process.env, k)]).filter(([, v]) => v)) as Record<string, string> : {}
  afterAll(() => rmSync(home, { recursive: true, force: true }))

  it('is found beside the app, started with -B and a clean environment, and answers', async () => {
    const main = findService(serviceCandidates({}, join(__dirname, '..', 'out', 'main')))
    expect(main).toMatch(/apps[\\/]prd-builder[\\/]service[\\/]main\.py$/)
    const cmd = sidecarCommand(main!, { ...own, PRD_BUILDER_HOME: home, PATH: ['/usr/bin', 'relative/bin'].join(delimiter), SECRET: 'no', PRD_BUILDER_PYTHON: python }, homedir())
    expect(cmd.python).toBe(python)
    expect(cmd.args).toEqual(['-B', main])
    expect(cmd.args.join(' ')).not.toMatch(/-I|-s\b/)
    expect(Object.keys(cmd.env).sort()).toEqual(['HOME', 'PATH', 'PRD_BUILDER_HOME', 'PYTHONDONTWRITEBYTECODE', 'PYTHONUTF8', ...Object.keys(own)].sort())
    expect(cmd.env['PATH']!.split(delimiter).slice(0, windows ? 1 : 2)).toEqual([join(homedir(), '.local', 'bin'), ...(windows ? [] : ['/opt/homebrew/bin'])])
    expect(searchPath({ PATH: 'relative:/opt/extra' }, '/Users/x', 'darwin').split(':')).toContain('/opt/extra')
    const log: string[] = []
    const sc = new Sidecar({
      spawn: () => spawn(cmd.python, cmd.args, { cwd: cmd.cwd, env: cmd.env, stdio: 'pipe', windowsHide: true }),
      onEvent: () => undefined, onDown: (m) => log.push('down ' + m), log: (l) => log.push(l)
    })
    sc.start()
    const facts = (await sc.call('app.facts')) as { questions: number }
    expect(facts.questions).toBe(10)
    await expect(sc.call('sessions.get', { session_id: '../x' })).rejects.toMatchObject({ code: 'bad_session' })
    await sc.stop()
    expect(log.filter((l) => l.startsWith('down'))).toEqual([])
  }, 30_000)
})
