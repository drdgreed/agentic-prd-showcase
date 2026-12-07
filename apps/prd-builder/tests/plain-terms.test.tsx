// C-0096: "person" and "tenant" explain themselves wherever the questions use them, from src/help/plain-words.json.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { PlainTerms } from '../src/components/PlainTerms'
import plain from '../src/help/plain-words.json'

afterEach(cleanup)

describe('plain-language terms', () => {
  it('turns person and tenant into tooltips with the file’s own wording, once each', () => {
    render(<p><PlainTerms text="Who is affected: a person, a tenant, another tenant, or people?" /></p>)
    const tenant = screen.getByText('tenant', { selector: '[tabindex]' })
    expect(tenant.getAttribute('aria-describedby')).toBe(screen.getByText(plain.terms.tenant.text).id)
    expect(screen.getByText('person', { selector: '[tabindex]' })).toBeTruthy()
    expect(screen.getAllByRole('tooltip', { hidden: true })).toHaveLength(2)  // "another tenant" and "people" repeat a meaning already given
  })

  it('leaves text with none of the words as it is', () => {
    const { container } = render(<p><PlainTerms text="Who owns it?" /></p>)
    expect(container.textContent).toBe('Who owns it?')
    expect(screen.queryAllByRole('tooltip', { hidden: true })).toHaveLength(0)
  })
})
