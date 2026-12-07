// @vitest-environment node
// B82: Save the request writes the sidecar's request text, exactly, where the operator chooses (decision.saveRequest).
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ dest: '', canceled: false, asked: [] as string[], request: { practice: false, fingerprint: 'ab12', text: 'PRD Builder: decision request\n\nFingerprint ab12\n', name: 'Demo_Board_approval_request.txt' } as Record<string, unknown> }))
vi.mock('electron', () => ({
  app: { getPath: () => '/tmp', getLocaleCountryCode: () => 'US' },
  BrowserWindow: { fromWebContents: () => undefined },
  dialog: { showSaveDialog: async (o: { defaultPath?: string }) => { state.asked.push(o.defaultPath ?? ''); return { canceled: state.canceled, filePath: state.dest } }, showOpenDialog: async () => ({ canceled: true, filePaths: [] }) }
}))
vi.mock('../electron/main/adapt', () => ({ adapt: async (_ctx: unknown, m: string) => (m === 'decision.request' ? state.request : {}) }))

import { MAIN_METHODS } from '../shared/bridge'
import { mainHandlers } from '../electron/main/main-methods'

const inst = { instruction_id: 'PRDS-x-1', instructor_id: 'B', instructor_role: 'AI Governance Board', record_type: 'GATE', product_id: 'p', payload: { gate: 'Gate 0', outcome: 'approved', date: '2026-11-18' } }
let dir = ''
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'board-request-')); state.dest = join(dir, 'out.txt'); state.canceled = false; state.asked = [] })
afterEach(() => rmSync(dir, { recursive: true, force: true }))
const save = (p: unknown) => mainHandlers({ ctx: {} as never, printUrl: '', printPreload: '' })['decision.saveRequest'](p, undefined)

describe('decision.saveRequest', () => {
  it('is one of main’s own methods', () => {
    expect(MAIN_METHODS).toContain('decision.saveRequest')
  })

  it('writes the request text exactly, and offers the sidecar’s file name', async () => {
    const r = await save({ id: 's1', instruction: inst })
    expect(r).toMatchObject({ saved: true, name: 'out.txt' })
    expect(readFileSync(state.dest, 'utf8')).toBe(state.request['text'])
    expect(state.asked[0]).toMatch(/Demo_Board_approval_request\.txt$/)
  })

  it('writes nothing when the operator cancels', async () => {
    state.canceled = true
    expect(await save({ id: 's1', instruction: inst })).toEqual({ saved: false })
    expect(existsSync(state.dest)).toBe(false)
  })

  it('has nothing to save in a practice run', async () => {
    state.request = { practice: true }
    await expect(save({ id: 's1', instruction: inst })).rejects.toMatchObject({ code: 'practice_run' })
    expect(existsSync(state.dest)).toBe(false)
    state.request = { practice: false, fingerprint: 'ab12', text: 'x', name: 'n.txt' }
  })

  it('needs a session and a previewed decision', async () => {
    await expect(save({ id: '', instruction: inst })).rejects.toMatchObject({ code: 'bad_params' })
    await expect(save({ id: 's1' })).rejects.toMatchObject({ code: 'bad_params' })
  })
})
