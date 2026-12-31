import { StrictMode } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  SAVED_STORAGE_KEY,
  addSavedProduct,
} from '../services/savedStorage'
import type {
  HistoryObservation,
  ProductDetailResponse,
} from '../types/api'
import ProductDetailPage from './ProductDetailPage'

const key = 'iPhone 17|256 GB|new'

const demoDetail: ProductDetailResponse = {
  key,
  model: 'iPhone 17',
  variant: '256 GB',
  condition: 'new',
  mode: 'demo',
  offers: [
    {
      shop: 'Rif',
      centimes: 999_000,
      observed_at: '2026-12-31T11:00:41+00:00',
      url: null,
    },
    {
      shop: 'Atlas',
      centimes: 1_049_000,
      observed_at: '2026-12-31T11:00:41+00:00',
      url: null,
    },
    {
      shop: 'Souss',
      centimes: 1_070_000,
      observed_at: '2026-12-31T11:00:41+00:00',
      url: null,
    },
  ],
  checked: '2026-12-31T11:00:41+00:00',
}

const multiHistory: HistoryObservation[] = [
  { shop: 'Rif', centimes: 999_000, observed_at: '2026-12-30T10:00:00+00:00' },
  { shop: 'Atlas', centimes: 1_049_000, observed_at: '2026-12-30T10:00:00+00:00' },
  { shop: 'Souss', centimes: 1_070_000, observed_at: '2026-12-30T10:00:00+00:00' },
  { shop: 'Rif', centimes: 989_000, observed_at: '2026-12-31T11:00:41+00:00' },
  { shop: 'Atlas', centimes: 1_049_000, observed_at: '2026-12-31T11:00:41+00:00' },
]

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response
}

function urlOf(input: RequestInfo | URL): string {
  return typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
}

function mockApi(options: {
  detail?: ProductDetailResponse
  detailStatus?: number
  detailBody?: unknown
  history?: HistoryObservation[]
  historyStatus?: number
  historyBody?: unknown
}) {
  const fetchMock = vi.fn((input: RequestInfo | URL) => {
    const url = urlOf(input)
    if (url.startsWith('/api/product')) {
      const status = options.detailStatus ?? 200
      return Promise.resolve(
        jsonResponse(
          status,
          options.detailBody ?? (status >= 400 ? { detail: 'Product lookup failed.' } : options.detail ?? demoDetail),
        ),
      )
    }
    if (url.startsWith('/api/history')) {
      const status = options.historyStatus ?? 200
      return Promise.resolve(
        jsonResponse(
          status,
          options.historyBody ?? (status >= 400 ? { detail: 'History lookup failed.' } : options.history ?? multiHistory),
        ),
      )
    }
    return Promise.reject(new Error(`Unexpected request: ${url}`))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function renderPage(
  initial:
    | string
    | {
        pathname: string
        search?: string
        state?: unknown
      } = `/product/${encodeURIComponent(key)}?category=phone`,
  options: { strict?: boolean } = {},
) {
  const entry =
    typeof initial === 'string'
      ? initial
      : {
          pathname: initial.pathname,
          search: initial.search ?? '',
          state: initial.state,
        }
  const tree = (
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/product/:key" element={<ProductDetailPage />} />
      </Routes>
    </MemoryRouter>
  )
  return render(options.strict ? <StrictMode>{tree}</StrictMode> : tree)
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ProductDetailPage', () => {
  it('loads product details, offers and price history from a direct URL', async () => {
    const fetchMock = mockApi({})

    renderPage()

    expect(screen.getByText('Loading product details…')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: 'iPhone 17' })).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getAllByText('Rif').length).toBeGreaterThan(0)
    })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/product?${new URLSearchParams({ key, category: 'phone' }).toString()}`,
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    )
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/history?${new URLSearchParams({ key }).toString()}`,
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    )
    expect(fetchMock.mock.calls.some(([input]) => urlOf(input).startsWith('/api/search'))).toBe(false)

    expect(screen.getByRole('link', { name: /back to results/i })).toHaveAttribute('href', '/search')
    expect(screen.getByText('256 GB')).toBeInTheDocument()
    expect(screen.getAllByText('New').length).toBeGreaterThan(0)
    expect(screen.getAllByText('9,990 MAD').length).toBeGreaterThan(0)
    expect(screen.getByText('710 MAD')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /illustration of a smartphone/i })).toBeInTheDocument()
    expect(document.title).toBe('iPhone 17 256 GB · PrixMaroc')

    const note = screen.getByRole('note')
    expect(note).toHaveTextContent(/fictional shops and prices/i)
    expect(screen.queryByRole('link', { name: /visit shop/i })).not.toBeInTheDocument()
    expect(screen.getAllByText('Demo offer — no link')).toHaveLength(3)

    const table = screen.getByRole('table')
    const rows = within(table).getAllByRole('row')
    expect(rows).toHaveLength(4)
    expect(within(rows[1]!).getByText('Rif')).toBeInTheDocument()
    expect(within(rows[1]!).getByText('Lowest')).toBeInTheDocument()
    expect(within(rows[1]!).getByText('Lowest price')).toBeInTheDocument()
    expect(within(rows[1]!).getByText('31 Dec 2026, 11:00 UTC')).toBeInTheDocument()
    expect(within(rows[2]!).getByText('Atlas')).toBeInTheDocument()
    expect(within(rows[2]!).getByText('+500 MAD vs lowest')).toBeInTheDocument()
    expect(within(rows[3]!).getByText('+710 MAD vs lowest')).toBeInTheDocument()

    expect(screen.getByRole('heading', { name: /price observations over time/i })).toBeInTheDocument()
    expect(
      screen.getByText(/not continuous market tracking and not verified historical/i),
    ).toBeInTheDocument()
    expect(screen.getAllByText('9,890 MAD').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('10,700 MAD').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Latest price')).toBeInTheDocument()
    // The Recharts chart body loads on demand once observations exist.
    expect(await screen.findByTestId('price-history-chart', {}, { timeout: 5000 })).toBeInTheDocument()
    expect(document.querySelectorAll('.recharts-line')).toHaveLength(3)
  })

  it('preserves the previous search and filters in the back-to-results link', async () => {
    mockApi({})
    const from =
      '/search?q=iPhone+17&category=phone&condition=new&min=9000&shop=Rif&sort=highest'

    renderPage({
      pathname: `/product/${encodeURIComponent(key)}`,
      search: '?category=phone',
      state: { from },
    })

    expect(screen.getByRole('link', { name: /back to results/i })).toHaveAttribute('href', from)
    expect(await screen.findByRole('heading', { level: 1, name: 'iPhone 17' })).toBeInTheDocument()
  })

  it('highlights tied lowest offers and only links approved HTTPS retailers', async () => {
    mockApi({
      detail: {
        ...demoDetail,
        mode: 'approved',
        offers: [
          {
            shop: 'Rif',
            centimes: 999_000,
            observed_at: '2026-12-31T11:00:41+00:00',
            url: 'https://rif.example/iphone-17',
          },
          {
            shop: 'Atlas',
            centimes: 999_000,
            observed_at: '2026-12-31T11:00:41+00:00',
            url: 'https://atlas.example/iphone-17',
          },
          {
            shop: 'Souss',
            centimes: 1_049_000,
            observed_at: '2026-12-31T11:00:41+00:00',
            url: 'http://souss.example/not-approved',
          },
        ],
      },
    })

    renderPage()
    const table = await screen.findByRole('table')

    expect(screen.getByText('2 offers tied for lowest')).toBeInTheDocument()
    expect(screen.getByText('500 MAD')).toBeInTheDocument()
    expect(screen.queryByRole('note')).not.toBeInTheDocument()

    const links = within(table).getAllByRole('link', { name: /visit shop/i })
    expect(links).toHaveLength(2)
    expect(links[0]).toHaveAttribute('href', 'https://atlas.example/iphone-17')
    expect(links[1]).toHaveAttribute('href', 'https://rif.example/iphone-17')
    expect(links[1]).toHaveAttribute('target', '_blank')
    expect(links[1]).toHaveAttribute('rel', 'noopener noreferrer')
    expect(within(table).getAllByText('Lowest')).toHaveLength(2)
    expect(within(table).getByText('No approved link')).toBeInTheDocument()
    expect(within(table).queryByRole('link', { name: /souss/i })).not.toBeInTheDocument()
  })

  it('deduplicates detail and history requests under React StrictMode', async () => {
    let resolveProduct!: (response: Response) => void
    let resolveHistory!: (response: Response) => void
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = urlOf(input)
      if (url.startsWith('/api/product')) {
        return new Promise<Response>((resolve) => {
          resolveProduct = resolve
        })
      }
      return new Promise<Response>((resolve) => {
        resolveHistory = resolve
      })
    })
    vi.stubGlobal('fetch', fetchMock)

    renderPage(undefined, { strict: true })

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2)
    })
    expect(fetchMock.mock.calls.filter(([input]) => urlOf(input).startsWith('/api/product'))).toHaveLength(1)
    expect(fetchMock.mock.calls.filter(([input]) => urlOf(input).startsWith('/api/history'))).toHaveLength(1)

    resolveProduct(jsonResponse(200, demoDetail))
    resolveHistory(jsonResponse(200, multiHistory))

    expect(await screen.findByRole('heading', { level: 1, name: 'iPhone 17' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('shows a detail error with a working retry action', async () => {
    let productCalls = 0
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = urlOf(input)
      if (url.startsWith('/api/product')) {
        productCalls += 1
        if (productCalls === 1) {
          return Promise.resolve(jsonResponse(503, { detail: 'Catalogues are unavailable.' }))
        }
        return Promise.resolve(jsonResponse(200, demoDetail))
      }
      return Promise.resolve(jsonResponse(200, multiHistory))
    })
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Could not load this product.')
    expect(alert).toHaveTextContent('Catalogues are unavailable.')

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'iPhone 17' })).toBeInTheDocument()
    expect(
      fetchMock.mock.calls.filter(([input]) => urlOf(input).startsWith('/api/product')),
    ).toHaveLength(2)
    expect(
      fetchMock.mock.calls.filter(([input]) => urlOf(input).startsWith('/api/history')),
    ).toHaveLength(1)
  })

  it('shows a history error with an independent retry action', async () => {
    let historyCalls = 0
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = urlOf(input)
      if (url.startsWith('/api/product')) {
        return Promise.resolve(jsonResponse(200, demoDetail))
      }
      historyCalls += 1
      if (historyCalls === 1) {
        return Promise.resolve(jsonResponse(500, { detail: 'History storage is locked.' }))
      }
      return Promise.resolve(jsonResponse(200, multiHistory))
    })
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()
    expect(await screen.findByRole('heading', { level: 1, name: 'iPhone 17' })).toBeInTheDocument()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Could not load price history.')
    expect(alert).toHaveTextContent('History storage is locked.')

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByTestId('price-history-chart', {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(historyCalls).toBe(2)
    expect(
      fetchMock.mock.calls.filter(([input]) => urlOf(input).startsWith('/api/product')),
    ).toHaveLength(1)
  })

  it('shows a 404 not-found state without a history section', async () => {
    mockApi({
      detailStatus: 404,
      detailBody: { detail: 'No recorded observations for this product.' },
    })

    renderPage(`/product/${encodeURIComponent('iPhone 17|1 TB|new')}?category=phone`)

    expect(
      await screen.findByRole('heading', { level: 1, name: /no recorded product found/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'No recorded observations for this product.',
    )
    expect(screen.getByRole('link', { name: /new search/i })).toHaveAttribute('href', '/search')
    expect(screen.queryByRole('heading', { name: /price observations over time/i })).not.toBeInTheDocument()
  })

  it('handles an empty history response without drawing a chart', async () => {
    mockApi({ history: [] })

    renderPage()
    expect(await screen.findByText('No price history yet.')).toBeInTheDocument()
    expect(screen.queryByTestId('price-history-chart')).not.toBeInTheDocument()
  })

  it('handles a single recorded check and notes that no interpolation happens', async () => {
    mockApi({
      history: [
        { shop: 'Rif', centimes: 999_000, observed_at: '2026-12-31T11:00:41+00:00' },
      ],
    })

    renderPage()
    expect(await screen.findByText(/only one recorded check so far/i)).toBeInTheDocument()
    expect(screen.getByTestId('price-history-chart')).toBeInTheDocument()
    expect(document.querySelectorAll('.recharts-line')).toHaveLength(1)
  })

  it('does not request the API for a malformed product key', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    renderPage('/product/not-a-key?category=phone')

    expect(screen.getByRole('heading', { level: 1, name: 'Product not found.' })).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows a fallback when a direct URL has no category illustration', async () => {
    mockApi({})

    renderPage(`/product/${encodeURIComponent(key)}`)
    expect(await screen.findByRole('heading', { level: 1, name: 'iPhone 17' })).toBeInTheDocument()
    expect(screen.getByText(/category illustration unavailable/i)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /back to results/i }),
    ).toHaveAttribute('href', '/search')
    expect(
      screen.getByRole('button', { name: 'Save iPhone 17 256 GB (new)' }),
    ).toBeDisabled()
    expect(screen.getByText(/saving needs a category/i)).toBeInTheDocument()
    expect(window.localStorage.getItem(SAVED_STORAGE_KEY)).toBeNull()
  })

  it('saves and removes the product with its latest recorded price snapshot', async () => {
    const fetchMock = mockApi({})
    const user = userEvent.setup()

    renderPage()
    expect(await screen.findByRole('heading', { level: 1, name: 'iPhone 17' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Save iPhone 17 256 GB (new)' }))

    const savedButton = screen.getByRole('button', {
      name: 'Remove iPhone 17 256 GB (new) from saved items',
    })
    expect(savedButton).toHaveAttribute('aria-pressed', 'true')
    expect(savedButton).toHaveTextContent('Saved')
    expect(await screen.findByText('iPhone 17 256 GB (new) saved on this device.')).toBeInTheDocument()

    const stored = JSON.parse(window.localStorage.getItem(SAVED_STORAGE_KEY) ?? '{}')
    expect(stored.products).toHaveLength(1)
    expect(stored.products[0]).toMatchObject({
      id: 'phone:iPhone 17|256 GB|new',
      category: 'phone',
      key,
      model: 'iPhone 17',
      variant: '256 GB',
      condition: 'new',
      lastPriceCentimes: 999_000,
      lastPriceObservedAt: demoDetail.checked,
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)

    await user.click(savedButton)

    expect(
      screen.getByRole('button', { name: 'Save iPhone 17 256 GB (new)' }),
    ).toHaveAttribute('aria-pressed', 'false')
    expect(JSON.parse(window.localStorage.getItem(SAVED_STORAGE_KEY) ?? '{}').products).toEqual(
      [],
    )
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('shows an existing bookmark as saved on the product page', async () => {
    const result = addSavedProduct({
      category: 'phone',
      key,
      model: 'iPhone 17',
      variant: '256 GB',
      condition: 'new',
      lastPriceCentimes: 999_000,
      lastPriceObservedAt: demoDetail.checked,
    })
    expect(result).toEqual({ ok: true })
    mockApi({})

    renderPage()
    expect(await screen.findByRole('heading', { level: 1, name: 'iPhone 17' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Remove iPhone 17 256 GB (new) from saved items',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
  })
})
