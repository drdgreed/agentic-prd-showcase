// B67: Files offers the whole PRD set as one Word document or one PDF (exports.save with bundle 'set'), beside Save all files.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { App } from '../src/app/App'
import { forgetAll } from '../src/app/kept'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'
import type { PrdBuilderBridge } from '../shared/bridge'

afterEach(() => { cleanup(); forgetAll(); vi.unstubAllEnvs() })

async function atFiles(wrap?: (b: PrdBuilderBridge, saves: Record<string, unknown>[]) => PrdBuilderBridge) {
  const saves: Record<string, unknown>[] = []
  window.history.replaceState(null, '', '/?seed=files&live')
  vi.stubEnv('MODE', 'web')
  const mock = createMockBridge({ latencyMs: 0, checkMs: 0 })
  const spy: PrdBuilderBridge = {
    on: mock.on.bind(mock),
    invoke: ((m: string, p?: Record<string, unknown>) => { if (m === 'exports.save') saves.push(p!); return (mock.invoke as (m: string, p?: unknown) => Promise<unknown>)(m, p) }) as PrdBuilderBridge['invoke']
  }
  setBridgeForTests(wrap ? wrap(spy, saves) : spy)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Project Meridian' }))
  await screen.findByRole('heading', { name: 'Your files', level: 1 })
  await screen.findByRole('heading', { name: 'What happens next' })
  return saves
}

describe('Save the PRD set as one document', () => {
  it('offers Word first, then PDF, and nothing else', async () => {
    await atFiles()
    fireEvent.click(screen.getByRole('button', { name: 'Save the PRD set as one document' }))
    const items = screen.getAllByRole('button').filter((b) => /\(\.(docx|pdf|md|zip)\)/.test(b.textContent ?? '') && b.closest('ul')?.previousElementSibling?.textContent === 'Save the PRD set as one document')
    expect(items.map((b) => b.textContent)).toEqual(['Word document (.docx)', 'PDF (.pdf)'])
  })

  it('asks for the set as one Word document and says where it was saved', async () => {
    const saves = await atFiles()
    fireEvent.click(screen.getByRole('button', { name: 'Save the PRD set as one document' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Word document (.docx)' }).at(-1)!)
    expect(await screen.findByText(/^Saved to .* as .*PRD_set\.docx\.$/)).toBeTruthy()
    expect(saves.at(-1)).toMatchObject({ bundle: 'set', format: 'docx' })
    expect(saves.at(-1)).not.toHaveProperty('file_id')
  })

  it('asks for a PDF, and Save all files is still the .zip', async () => {
    const saves = await atFiles()
    fireEvent.click(screen.getByRole('button', { name: 'Save the PRD set as one document' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'PDF (.pdf)' }).at(-1)!)
    expect(await screen.findByText(/PRD_set\.pdf/)).toBeTruthy()
    expect(saves.at(-1)).toMatchObject({ bundle: 'set', format: 'pdf' })
    fireEvent.click(screen.getByRole('button', { name: 'Save all files' }))
    expect(await screen.findByText(/^Done\. Your files are packaged in/)).toBeTruthy()
    expect(saves.at(-1)).toMatchObject({ bundle: 'all', format: 'zip' })
  })

  it('names a file that was left out, and says it plainly when nothing could be saved', async () => {
    await atFiles((b) => ({
      on: b.on,
      invoke: ((m: string, p?: unknown) => {
        if (m === 'exports.save' && (p as { format: string }).format === 'docx') return Promise.resolve({ saved: true, name: 'X_PRD_set.docx', folder: '~/Downloads', left_out: ['Operations (S5)'] })
        if (m === 'exports.save') return Promise.reject({ code: 'set_unreadable', message: 'None of the PRD set’s files could be read, so nothing was saved.' })
        return (b.invoke as (m: string, p?: unknown) => Promise<unknown>)(m, p)
      }) as PrdBuilderBridge['invoke']
    }))
    fireEvent.click(screen.getByRole('button', { name: 'Save the PRD set as one document' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Word document (.docx)' }).at(-1)!)
    expect(await screen.findByText(/Left out because it could not be read or converted: Operations \(S5\)\./)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Save the PRD set as one document' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'PDF (.pdf)' }).at(-1)!)
    expect(await screen.findByText(/nothing was saved/)).toBeTruthy()
  })
})
