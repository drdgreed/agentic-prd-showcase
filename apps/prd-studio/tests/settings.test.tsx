// Settings → Models file (D44, D48): "Use PRD Studio’s own" says what it did with the button's verb, and clears an
// error an earlier choice left; the renderer cannot set a path itself.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Method, PrdStudioBridge } from '../shared/bridge'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'

afterEach(() => cleanup())

/** The mock, whose second models-file dialog fails (as a dialog that could not open would). */
function bridge(): PrdStudioBridge {
  const mock = createMockBridge()
  let picks = 0
  return {
    invoke: (async (method: Method, ...params: unknown[]) => {
      if (method === 'settings.pick' && ++picks === 2) throw { code: 'dialog_failed', message: 'The window to choose a file did not open. Try again.' }
      return (mock.invoke as (m: Method, ...p: unknown[]) => Promise<unknown>)(method, ...params)
    }) as PrdStudioBridge['invoke'],
    on: mock.on.bind(mock)
  }
}

describe('Settings → Models file', () => {
  it('Use PRD Studio’s own says "Using PRD Studio’s own models file." and clears the earlier error', async () => {
    setBridgeForTests(bridge())
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Settings' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Choose a file' }))
    expect(await screen.findByText('Models file chosen and saved.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Choose a file' }))
    expect(await screen.findByText('The window to choose a file did not open. Try again.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Use PRD Studio’s own' }))
    expect(await screen.findByText('Using PRD Studio’s own models file.')).toBeTruthy()
    await waitFor(() => expect(screen.queryByText('The window to choose a file did not open. Try again.')).toBeNull())
    expect(screen.queryByText(/chosen and saved/)).toBeNull()
  })

  it('a cancelled dialog says nothing was chosen, by saying nothing; counts that cannot be read say "Not known yet."', async () => {
    const mock = createMockBridge()
    setBridgeForTests({
      invoke: (async (method: Method, ...params: unknown[]) => {
        if (method === 'settings.pick') return { ...(await mock.invoke('settings.get')), picked: false }  // the dialog was cancelled
        if (method === 'app.facts') throw { code: 'sidecar_down', message: 'The helper did not answer.' }
        return (mock.invoke as (m: Method, ...p: unknown[]) => Promise<unknown>)(method, ...params)
      }) as PrdStudioBridge['invoke'],
      on: mock.on.bind(mock)
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Settings' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Choose a file' }))
    fireEvent.click(screen.getByRole('button', { name: 'Choose a folder' }))
    expect(await screen.findByText('Not known yet.')).toBeTruthy()
    await new Promise((r) => setTimeout(r, 400))
    expect(screen.queryByText(/chosen and saved/)).toBeNull()
    expect(screen.getByText('Not set yet.')).toBeTruthy()
  })

  it('the renderer can empty the models file or the shared folder, never set a path', async () => {
    const b = createMockBridge()
    await expect(b.invoke('settings.set', { models_file: '/Users/jane/models.yaml' })).rejects.toMatchObject({ code: 'pick_only' })
    await expect(b.invoke('settings.set', { shared_folder: '~/Shared' })).rejects.toMatchObject({ code: 'pick_only' })
    expect((await b.invoke('settings.set', { models_file: '' })).models_file).toBe('')
  })
})
