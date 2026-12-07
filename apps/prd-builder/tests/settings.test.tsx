// Settings → Models file (D44, D48): "Use PRD Builder’s own" says what it did with the button's verb, and clears an
// error an earlier choice left; the renderer cannot set a path itself.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Method, PrdBuilderBridge } from '../shared/bridge'
import { App } from '../src/app/App'
import { setBridgeForTests } from '../src/bridge'
import { createMockBridge } from '../src/bridge/mock'

afterEach(() => cleanup())

/** The mock, whose second models-file dialog fails (as a dialog that could not open would). */
function bridge(): PrdBuilderBridge {
  const mock = createMockBridge()
  let picks = 0
  return {
    invoke: (async (method: Method, ...params: unknown[]) => {
      if (method === 'settings.pick' && ++picks === 2) throw { code: 'dialog_failed', message: 'The window to choose a file did not open. Try again.' }
      return (mock.invoke as (m: Method, ...p: unknown[]) => Promise<unknown>)(method, ...params)
    }) as PrdBuilderBridge['invoke'],
    on: mock.on.bind(mock)
  }
}

describe('Settings → Models file', () => {
  it('Use PRD Builder’s own says "Using PRD Builder’s own models file." and clears the earlier error', async () => {
    setBridgeForTests(bridge())
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change Set up' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Choose a file' }))
    expect(await screen.findByText('Models file chosen and saved.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Choose a file' }))
    expect(await screen.findByText('The window to choose a file did not open. Try again.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Use PRD Builder’s own' }))
    expect(await screen.findByText('Using PRD Builder’s own models file.')).toBeTruthy()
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
      }) as PrdBuilderBridge['invoke'],
      on: mock.on.bind(mock)
    })
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change Set up' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Choose a file' }))
    fireEvent.click(screen.getByRole('button', { name: 'Choose a folder' }))
    expect(await screen.findByText('Not known yet.')).toBeTruthy()
    await new Promise((r) => setTimeout(r, 400))
    expect(screen.queryByText(/chosen and saved/)).toBeNull()
    expect(screen.getByText('Not set yet.')).toBeTruthy()
  })

  it('the spending cap takes up to 25 dollars and refuses 26 (B71)', async () => {
    setBridgeForTests(createMockBridge())
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change Set up' }))
    const cap = await screen.findByLabelText('US dollars')
    const refusal = 'Type an amount in dollars, more than 0 and up to 25, for example 10.'
    for (const bad of ['26', '1000', '0']) {
      fireEvent.change(cap, { target: { value: bad } })
      fireEvent.click(screen.getByRole('button', { name: 'Save settings' }))
      expect(await screen.findByText(refusal)).toBeTruthy()
    }
    fireEvent.change(cap, { target: { value: '25' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }))
    await waitFor(() => expect(screen.queryByText(refusal)).toBeNull())
  })

  it('the renderer can empty the models file or the shared folder, never set a path', async () => {
    const b = createMockBridge()
    await expect(b.invoke('settings.set', { models_file: '/Users/jane/models.yaml' })).rejects.toMatchObject({ code: 'pick_only' })
    await expect(b.invoke('settings.set', { shared_folder: '~/Shared' })).rejects.toMatchObject({ code: 'pick_only' })
    expect((await b.invoke('settings.set', { models_file: '' })).models_file).toBe('')
  })
})

describe('Set up: Name and Role (B78, David, 2026-11-16)', () => {
  it('Role’s hint is on the label’s line, after it, so the two boxes start on one line; Name is unchanged', async () => {
    setBridgeForTests(createMockBridge())
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Change Set up' }))
    const name = await screen.findByLabelText('Name')
    const role = screen.getByLabelText('Role')
    const hint = screen.getByText('Optional, such as AI Product Owner.')
    // The row above the box holds the label and the hint together (jsdom has no layout; the Playwright check measures it).
    expect(role.previousElementSibling).toBe(hint.parentElement)
    expect(hint.parentElement).toBe(screen.getByText('Role').parentElement)
    expect(hint.parentElement!.children).toHaveLength(2)
    expect(name.previousElementSibling).toBe(screen.getByText('Name'))  // no hint: the label alone, as before
    expect(role.getAttribute('aria-describedby')).toBe(hint.id)  // still read with the box
  })
})
