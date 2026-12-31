import { StrictMode } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SearchResponse } from '../types/api'
import SearchResultsPage from './SearchResultsPage'

const sampleResponse: SearchResponse = {
  mode: 'demo',
  sources: [
    { name: 'Atlas', status: 'ok' },
    { name: 'Rif', status: 'ok' },
    { name: 'Souss', status: 'ok' },
  ],
  groups: [
    {
      model: 'iPhone 17',
      variant: '256 GB',
      condition: 'new',
      key: 'iPhone 17|256 GB|new',
      offers: [
        { shop: 'Rif', title: 'IPHONE17 256GB', centimes: 999_000, url: null },
        { shop: 'Atlas', title: 'Apple iPhone 17 256 Go', centimes: 1_049_000, url: null },
        { shop: 'Souss', title: 'Apple iPhone 17 256 GB', centimes: 1_070_000, url: null },
      ],
    },
    {
      model: 'iPhone 17',
      variant: '256 GB',
      condition: 'used',
      key: 'iPhone 17|256 GB|used',
      offers: [
        { shop: 'Rif', title: 'iPhone 17 256 Go', centimes: 810_000, url: null },
        { shop: 'Atlas', title: 'iPhone 17 256GB', centimes: 860_000, url: null },
      ],
    },
    {
      model: 'iPhone 17',
      variant: '512 GB',
      condition: 'new',
      key: 'iPhone 17|512 GB|new',
      offers: [
        { shop: 'Souss', title: 'iPhone 17 512GB', centimes: 1_170_000, url: null },
        { shop: 'Atlas', title: 'iPhone 17 512 GB', centimes: 1_199_000, url: null },
      ],
    },
  ],
  checked: '2026-12-31T11:00:41+00:00',
}

function mockJsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response
}

function LocationEcho() {
  const location = useLocation()
  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>
}

function ProductRouteStub() {
  const location = useLocation()
  const params = useParams<{ key: string }>()
  const from = (location.state as { from?: string } | null)?.from ?? ''
  return (
    <div>
      <p data-testid="product-key">{params.key}</p>
      <p data-testid="product-from">{from}</p>
      {from && <Link to={from}>Return to results</Link>}
    </div>
  )
}

function renderPage(
  initial = '/search?q=iPhone+17&category=phone&condition=all',
  options: { strict?: boolean } = {},
) {
  const tree = (
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route
          path="/search"
          element={
            <>
              <SearchResultsPage />
              <LocationEcho />
            </>
          }
        />
        <Route path="/product/:key" element={<ProductRouteStub />} />
      </Routes>
    </MemoryRouter>
  )

  return render(options.strict ? <StrictMode>{tree}</StrictMode> : tree)
}

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.style.overflow = ''
})

describe('SearchResultsPage', () => {
  it('shows a loading state, calls the API once and renders product comparisons', async () => {
    let resolveFetch!: (response: Response) => void
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve
        }),
    )
    vi.stubGlobal('fetch', fetchMock)

    renderPage()

    expect(screen.getByText('Checking catalogues…')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/search?q=iPhone+17&category=phone&condition=all',
      expect.objectContaining({
        headers: { Accept: 'application/json' },
        signal: expect.any(AbortSignal),
      }),
    )

    resolveFetch(mockJsonResponse(200, sampleResponse))

    const cards = await screen.findAllByRole('article')
    expect(cards).toHaveLength(3)

    // Lowest starting price first: used 256 GB, new 256 GB, new 512 GB.
    expect(cards[0]).toHaveTextContent('Used')
    expect(cards[0]).toHaveTextContent('8,100 MAD')
    expect(cards[1]).toHaveTextContent('New')
    expect(cards[1]).toHaveTextContent('256 GB')
    expect(cards[1]).toHaveTextContent('9,990 MAD')
    expect(cards[2]).toHaveTextContent('512 GB')
    expect(cards[2]).toHaveTextContent('11,700 MAD')

    const usedCard = cards[0]!
    expect(within(usedCard).getByText('iPhone 17')).toBeInTheDocument()
    expect(within(usedCard).getByText('256 GB')).toBeInTheDocument()
    expect(within(usedCard).getByRole('img')).toBeInTheDocument()
    expect(within(usedCard).getAllByText('Lowest price')).toHaveLength(1)
    expect(within(usedCard).getByText('+500 MAD vs lowest')).toBeInTheDocument()
    expect(within(usedCard).getByText('2 offers')).toBeInTheDocument()

    expect(screen.getByText('3 variants · 7 offers')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/search?q=iPhone+17&category=phone&condition=all',
    )
  })

  it('filters and sorts locally while preserving state in the URL without refetching', async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockJsonResponse(200, sampleResponse))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()
    await screen.findAllByRole('article')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await user.selectOptions(screen.getByLabelText('Condition'), 'new')
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/search?q=iPhone+17&category=phone&condition=new',
      )
    })
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(
      screen.getAllByRole('article').some((card) => card.textContent?.includes('Used')),
    ).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await user.selectOptions(screen.getByLabelText('Sort'), 'highest')
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('sort=highest')
    })
    expect(screen.getAllByRole('article')[0]).toHaveTextContent('512 GB')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('checkbox', { name: 'Atlas' }))
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('shop=Atlas')
    })
    const shiftedCard = screen.getAllByText('11,990 MAD')[0]!.closest('article')!
    expect(within(shiftedCard).getByText('512 GB')).toBeInTheDocument()
    expect(within(shiftedCard).queryByText('+500 MAD vs lowest')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const minInput = screen.getByLabelText('Minimum price in MAD')
    const maxInput = screen.getByLabelText('Maximum price in MAD')
    await user.type(minInput, '9000')
    await user.type(maxInput, '11000')
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('min=9000')
      expect(screen.getByTestId('location')).toHaveTextContent('max=11000')
    })
    expect(screen.queryByText('512 GB')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: /reset all filters/i }))
    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/search?q=iPhone+17&category=phone&condition=all',
      )
    })
    expect(screen.getAllByRole('article')).toHaveLength(3)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('shows a filtered empty state with a working reset action', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(mockJsonResponse(200, sampleResponse)),
    )
    const user = userEvent.setup()

    renderPage()
    await screen.findAllByRole('article')

    await user.type(screen.getByLabelText('Maximum price in MAD'), '1000')
    expect(await screen.findByText('No offers match these filters.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^reset all filters$/i }))
    expect(await screen.findAllByRole('article')).toHaveLength(3)
  })

  it('fetches once when the category filter changes and keeps the other parameters', async () => {
    const tvResponse: SearchResponse = {
      ...sampleResponse,
      groups: [
        {
          model: 'Samsung 55DU7000',
          variant: '55 in',
          condition: 'new',
          key: 'Samsung 55DU7000|55 in|new',
          offers: [
            { shop: 'Souss', title: 'Samsung TV 55DU7000', centimes: 519_000, url: null },
            { shop: 'Atlas', title: 'Samsung TV 55DU7000', centimes: 535_000, url: null },
          ],
        },
      ],
    }
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockJsonResponse(200, sampleResponse))
      .mockResolvedValueOnce(mockJsonResponse(200, tvResponse))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()
    await screen.findAllByRole('article')

    await user.selectOptions(screen.getByLabelText('Category'), 'TV')

    expect(await screen.findByText('Samsung 55DU7000')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/search?q=iPhone+17&category=TV&condition=all',
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    )
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/search?q=iPhone+17&category=TV&condition=all',
    )
  })

  it('opens a product card and reuses the cached search when returning to results', async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockJsonResponse(200, sampleResponse))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    const initial =
      '/search?q=iPhone+17&category=phone&condition=all&sort=highest&shop=Rif&shop=Atlas'
    const expectedFrom = '/search?q=iPhone+17&category=phone&condition=all&sort=highest&shop=Rif&shop=Atlas'

    renderPage(initial)
    const cards = await screen.findAllByRole('article')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const productLink = within(cards[0]!).getByRole('link', {
      name: /view product details for iphone 17 512 gb new/i,
    })
    expect(productLink).toHaveAttribute(
      'href',
      `/product/${encodeURIComponent('iPhone 17|512 GB|new')}?category=phone`,
    )
    await user.click(productLink)

    expect(screen.getByTestId('product-key')).toHaveTextContent('iPhone 17|512 GB|new')
    expect(screen.getByTestId('product-from')).toHaveTextContent(expectedFrom)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('link', { name: /return to results/i }))

    expect(await screen.findAllByRole('article')).toHaveLength(3)
    expect(screen.getByTestId('location')).toHaveTextContent(expectedFrom)
    // Returning to the same query/filters uses the short-lived cache instead of
    // issuing another /api/search request and another SQLite write.
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('deduplicates the initial request under React StrictMode', async () => {
    let resolveFetch!: (response: Response) => void
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve
        }),
    )
    vi.stubGlobal('fetch', fetchMock)

    renderPage(undefined, { strict: true })

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1)
    })
    resolveFetch(mockJsonResponse(200, sampleResponse))
    expect(await screen.findAllByRole('article')).toHaveLength(3)
  })

  it('shows an error state with the FastAPI detail and retries the request', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        mockJsonResponse(503, { detail: 'Configure one to three CSV catalogues.' }),
      )
      .mockResolvedValueOnce(mockJsonResponse(200, sampleResponse))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Could not load catalogues.')
    expect(alert).toHaveTextContent('Configure one to three CSV catalogues.')

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findAllByRole('article')).toHaveLength(3)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('shows an empty catalogue state when the API returns no groups', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        mockJsonResponse(200, { ...sampleResponse, groups: [] }),
      ),
    )

    renderPage('/search?q=doesnotexist&category=phone&condition=all')

    expect(await screen.findByText('No matching offers.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /search another product/i })).toHaveAttribute(
      'href',
      '/#search',
    )
  })

  it('does not request the API for a missing or invalid query', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const { unmount } = renderPage('/search?category=phone&condition=all')
    expect(screen.getByRole('heading', { name: /start with/i })).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    unmount()

    renderPage('/search?q=---&category=phone&condition=all')
    expect(screen.getByRole('heading', { name: /another look/i })).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('opens a responsive filter drawer, updates filters and closes with Escape', async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockJsonResponse(200, sampleResponse))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()
    await screen.findAllByRole('article')

    const filtersButton = screen.getByRole('button', { name: /^filters$/i })
    await user.click(filtersButton)

    const dialog = screen.getByRole('dialog', { name: /refine comparison/i })
    expect(document.body.style.overflow).toBe('hidden')
    expect(within(dialog).getByRole('button', { name: 'Close filters' })).toHaveFocus()

    await user.selectOptions(within(dialog).getByLabelText('Condition'), 'used')
    expect(screen.getByTestId('location')).toHaveTextContent('condition=used')
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await user.click(within(dialog).getByRole('button', { name: /show 1 variant/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.body.style.overflow).toBe('')
    expect(filtersButton).toHaveFocus()

    await user.click(filtersButton)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(filtersButton).toHaveFocus()
  })
})
