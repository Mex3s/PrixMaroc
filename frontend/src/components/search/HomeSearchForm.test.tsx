import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HomeSearchForm } from './HomeSearchForm'

function LocationEcho() {
  const location = useLocation()
  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>
}

function renderForm() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HomeSearchForm />} />
        <Route path="/search" element={<LocationEcho />} />
      </Routes>
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('HomeSearchForm', () => {
  it('shows an accessible error for a blank submit and never calls the API', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderForm()

    const input = screen.getByLabelText('Product or model')
    await user.click(screen.getByRole('button', { name: /compare prices/i }))

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a product name or model.')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveFocus()
    expect(screen.queryByTestId('location')).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects punctuation-only input before navigation', async () => {
    const user = userEvent.setup()
    renderForm()

    const input = screen.getByLabelText('Product or model')
    await user.type(input, '---')
    await user.click(screen.getByRole('button', { name: /compare prices/i }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a model name or number (for example, iPhone 17).',
    )
    expect(screen.queryByTestId('location')).not.toBeInTheDocument()
  })

  it('clears the error while the user edits the input', async () => {
    const user = userEvent.setup()
    renderForm()

    const input = screen.getByLabelText('Product or model')
    await user.click(screen.getByRole('button', { name: /compare prices/i }))
    expect(screen.getByRole('alert')).toBeInTheDocument()

    await user.type(input, 'i')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('navigates to /search with trimmed q, category and condition=all', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    renderForm()

    await user.type(screen.getByLabelText('Product or model'), '  iPhone 17  ')
    await user.selectOptions(screen.getByLabelText('Category'), 'phone')
    await user.click(screen.getByRole('button', { name: /compare prices/i }))

    expect(screen.getByTestId('location')).toHaveTextContent(
      '/search?q=iPhone+17&category=phone&condition=all',
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('fills query and category from an example chip', async () => {
    const user = userEvent.setup()
    renderForm()

    await user.click(screen.getByRole('button', { name: 'Use example search: ThinkPad T14' }))

    expect(screen.getByLabelText('Product or model')).toHaveValue('ThinkPad T14')
    expect(screen.getByLabelText('Category')).toHaveValue('laptop')
    expect(screen.getByLabelText('Product or model')).toHaveFocus()

    await user.click(screen.getByRole('button', { name: /compare prices/i }))
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/search?q=ThinkPad+T14&category=laptop&condition=all',
    )
  })
})
