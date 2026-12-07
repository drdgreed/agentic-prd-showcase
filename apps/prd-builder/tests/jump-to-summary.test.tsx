// B60: the jump button shows only when the page's end is below the window, and takes you there.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { JumpToSummary } from '../src/components/JumpToSummary'

afterEach(() => { cleanup(); vi.restoreAllMocks() })

const endAt = (top: number) => vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ top } as DOMRect)

describe('Jump to the summary (B60)', () => {
  it('is absent on a short page, whose end is in view', () => {
    endAt(100)
    render(<JumpToSummary id="x-end" />)
    expect(screen.queryByRole('button', { name: 'Jump to the summary' })).toBeNull()
  })
  it('shows on a long page and scrolls to the end, without animation when motion is reduced', () => {
    endAt(5000)
    const scroll = vi.fn()
    HTMLElement.prototype.scrollIntoView = scroll
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} })) as never
    render(<JumpToSummary id="x-end" />)
    fireEvent.click(screen.getByRole('button', { name: 'Jump to the summary' }))
    expect(scroll).toHaveBeenCalledWith({ behavior: 'auto', block: 'end' })
    expect(document.activeElement?.id).toBe('x-end')
  })
})
