// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { MAIN_METHODS } from '../shared/bridge'
import { makeInvoke, PLAIN, registerIpc, type InvokeDeps } from '../electron/main/ipc'
import { SidecarError } from '../electron/main/sidecar'

const APP = { senderFrame: { url: 'app://prd-builder/index.html' }, sender: 'wc' }

function deps(over: Partial<InvokeDeps> = {}) {
  const log: string[] = []
  const seen: string[] = []
  const d: InvokeDeps = {
    isAppUrl: (u) => u.startsWith('app://prd-builder/'),
    sidecar: async (m, p) => ({ from: 'sidecar', m, p }),
    main: Object.fromEntries(MAIN_METHODS.map((m) => [m, async (p: unknown, sender: unknown) => ({ from: 'main', m, p, sender })])),
    log: (l) => log.push(l),
    observe: (m) => seen.push(m),
    ...over
  }
  return { invoke: makeInvoke(d), log, seen }
}

describe('prdb:invoke', () => {
  it('routes main methods to main and the rest to the sidecar, inside an envelope', async () => {
    const { invoke, seen } = deps()
    expect(await invoke(APP, 'sessions.get', { id: 'a' })).toEqual({ ok: true, result: { from: 'sidecar', m: 'sessions.get', p: { id: 'a' } } })
    expect(await invoke(APP, 'exports.save', { id: 'a', format: 'pdf' })).toEqual({ ok: true, result: { from: 'main', m: 'exports.save', p: { id: 'a', format: 'pdf' }, sender: 'wc' } })
    expect(await invoke(APP, 'app.facts', null)).toMatchObject({ ok: true, result: { p: undefined } })
    expect(seen).toEqual(['sessions.get', 'exports.save', 'app.facts'])
  })

  it('refuses a method that is not on the allowlist, including main-only helpers', async () => {
    const { invoke, log } = deps()
    for (const m of ['files.path', 'exports.bundle', 'doors.ingestPreview', 'app.methods', 42, '__proto__']) {
      expect(await invoke(APP, m, {})).toEqual({ ok: false, error: { code: 'not_allowed', message: PLAIN.notAllowed(String(m)) } })
    }
    expect(log).toHaveLength(6)
  })

  it('refuses any page but the app’s own', async () => {
    const { invoke } = deps()
    for (const frame of [{ url: 'https://example.com/' }, { url: 'file:///etc/passwd' }, { url: 'app://evil/index.html' }, null]) {
      expect(await invoke({ senderFrame: frame }, 'sessions.list', null)).toEqual({ ok: false, error: { code: 'not_allowed', message: PLAIN.wrongPage } })
    }
  })

  it('keeps a plain error’s code and words; hides anything else and logs it', async () => {
    const plain = deps({ sidecar: async () => { throw new SidecarError('bad_session', 'That is not a PRD Builder session id.', { x: 1 }) } })
    expect(await plain.invoke(APP, 'sessions.get', { id: 'x' })).toEqual({ ok: false, error: { code: 'bad_session', message: 'That is not a PRD Builder session id.' } })
    const obj = deps({ sidecar: async () => { throw { code: 'confirm', message: 'Type the idea’s working name exactly to delete this session.' } } })
    expect(await obj.invoke(APP, 'sessions.delete', {})).toMatchObject({ ok: false, error: { code: 'confirm' } })
    const node = deps({ main: { 'exports.save': async () => { throw Object.assign(new Error("ENOENT: no such file, open '/Users/someone/x'"), { code: 'ENOENT' }) } } })
    const r = await node.invoke(APP, 'exports.save', {})
    expect(r).toEqual({ ok: false, error: { code: 'internal', message: PLAIN.internal } })
    expect(node.log.join('\n')).toMatch(/ENOENT/)
    expect(JSON.stringify(r)).not.toMatch(/Users/)
  })

  it('logs the method and the code, never the message, a file name or a page’s path (governance M7)', async () => {
    const plain = deps({ sidecar: async () => { throw new SidecarError('unsupported_type', '"Pay rise for Jane Doe.pptx" is a .pptx file.') } })
    await plain.invoke(APP, 'sessions.get', { id: 'x' })
    expect(plain.log).toEqual(['sessions.get -> unsupported_type'])
    const bug = deps({ main: { 'exports.save': async () => { throw new TypeError("Cannot read 'Jane Doe answers.md'") } } })
    await bug.invoke(APP, 'exports.save', {})
    expect(bug.log[0]).toMatch(/^exports\.save -> internal \(TypeError\) at /)
    expect(bug.log.join('\n')).not.toMatch(/Jane|answers\.md/)
    const other = deps()
    await other.invoke({ senderFrame: { url: 'file:///Users/jane/Secret%20plan.html' } }, 'sessions.list', null)
    expect(other.log).toEqual(['refused a request from file:'])
  })

  it('is registered on the prdb:invoke channel', async () => {
    const handlers: Record<string, (...a: never[]) => unknown> = {}
    registerIpc({ handle: (c, fn) => { handlers[c] = fn } }, { isAppUrl: () => true, sidecar: async () => 1, main: {}, log: () => undefined })
    expect(Object.keys(handlers)).toEqual(['prdb:invoke'])
    expect(await (handlers['prdb:invoke'] as unknown as (...a: unknown[]) => Promise<unknown>)(APP, 'app.facts', null)).toEqual({ ok: true, result: 1 })
  })
})
