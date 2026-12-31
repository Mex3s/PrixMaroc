import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { reloadSavedStorageForTests } from './services/savedStorage'

function openAt(path: string) {
  window.history.replaceState({}, '', path)
  return render(<App />)
}

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState({}, '', '/')
})

describe('App routes and shared layout', () => {
  it('wraps the homepage in the site layout with navigation and footer', () => {
    openAt('/')

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    const footer = screen.getByRole('contentinfo')
    expect(footer).toHaveTextContent('PrixMaroc')
    expect(footer).toHaveTextContent('Demo mode')
    expect(footer).toHaveTextContent('Group 8 — Master IPS')
    expect(footer).toHaveTextContent('Mohammed V University')
    expect(footer).toHaveTextContent('Faculty of Sciences Rabat')
    expect(footer).toHaveTextContent('No live retailer is connected')
    expect(document.title).toBe('PrixMaroc — Compare electronics prices in Morocco')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('renders the search results route with the passed search contract and fetches once', async () => {
    const responseBody = {
      mode: 'demo',
      sources: [{ name: 'Atlas', status: 'ok' }],
      groups: [
        {
          model: 'ThinkPad T14 Gen 3',
          variant: 'i5 / 16 GB / 512 GB',
          condition: 'used',
          key: 'ThinkPad T14 Gen 3|i5 / 16 GB / 512 GB|used',
          offers: [
            { shop: 'Atlas', title: 'Lenovo ThinkPad T14 Gen 3', centimes: 465_000, url: null },
          ],
        },
      ],
      checked: '2026-12-31T11:00:41+00:00',
    }
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue(responseBody),
    } as unknown as Response)
    vi.stubGlobal('fetch', fetchMock)

    openAt('/search?q=ThinkPad+T14&category=laptop&condition=used')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/thinkpad t14/i)
    expect(await screen.findByRole('article')).toHaveTextContent('ThinkPad T14 Gen 3')
    expect(screen.getByRole('article')).toHaveTextContent('4,650 MAD')
    expect(document.title).toBe('Search · ThinkPad T14 · PrixMaroc')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/search?q=ThinkPad+T14&category=laptop&condition=used',
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    )
  })

  it('opens product details from a direct URL without calling /api/search', async () => {
    const key = 'iPhone 17|256 GB|new'
    const detail = {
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
      ],
      checked: '2026-12-31T11:00:41+00:00',
    }
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      if (url.startsWith('/api/product')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: vi.fn().mockResolvedValue(detail),
        } as unknown as Response)
      }
      if (url.startsWith('/api/history')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: vi.fn().mockResolvedValue([]),
        } as unknown as Response)
      }
      return Promise.reject(new Error(`Unexpected request: ${url}`))
    })
    vi.stubGlobal('fetch', fetchMock)

    openAt(`/product/${encodeURIComponent(key)}?category=phone`)

    expect(await screen.findByRole('heading', { level: 1, name: 'iPhone 17' })).toBeInTheDocument()
    expect(screen.getByText('256 GB')).toBeInTheDocument()
    expect(screen.getByText('No price history yet.')).toBeInTheDocument()
    expect(document.title).toBe('iPhone 17 256 GB · PrixMaroc')
    expect(screen.getByRole('link', { name: /back to results/i })).toHaveAttribute(
      'href',
      '/search',
    )
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls.some(([input]) => String(input).startsWith('/api/search'))).toBe(
      false,
    )
  })

  it('navigates from search results to details and back with filters and cached results intact', async () => {
    const key = 'iPhone 17|256 GB|new'
    const searchPath = '/search?q=iPhone+17&category=phone&condition=all&sort=highest&shop=Rif'
    const searchResponse = {
      mode: 'demo',
      sources: [{ name: 'Rif', status: 'ok' }],
      groups: [
        {
          model: 'iPhone 17',
          variant: '256 GB',
          condition: 'new',
          key,
          offers: [{ shop: 'Rif', title: 'iPhone 17 256 GB', centimes: 999_000, url: null }],
        },
      ],
      checked: '2026-12-31T11:00:41+00:00',
    }
    const detail = {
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
      ],
      checked: '2026-12-31T11:00:41+00:00',
    }
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      const body = url.startsWith('/api/search')
        ? searchResponse
        : url.startsWith('/api/product')
          ? detail
          : []
      return Promise.resolve({
        ok: true,
        status: 200,
        json: vi.fn().mockResolvedValue(body),
      } as unknown as Response)
    })
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    openAt(searchPath)
    const card = await screen.findByRole('article')
    expect(within(card).getByText('iPhone 17')).toBeInTheDocument()

    await user.click(
      within(card).getByRole('link', { name: /view product details for iphone 17 256 gb new/i }),
    )

    expect(await screen.findByRole('heading', { level: 1, name: 'iPhone 17' })).toBeInTheDocument()
    await waitFor(() => {
      expect(window.location.pathname).toBe(`/product/${encodeURIComponent(key)}`)
      expect(window.location.search).toBe('?category=phone')
    })
    const backLink = screen.getByRole('link', { name: /back to results/i })
    expect(backLink).toHaveAttribute('href', searchPath)

    await user.click(backLink)

    expect(await screen.findAllByRole('article')).toHaveLength(1)
    await waitFor(() => {
      expect(`${window.location.pathname}${window.location.search}`).toBe(searchPath)
    })
    const searchCalls = fetchMock.mock.calls.filter(([input]) =>
      String(input).startsWith('/api/search'),
    )
    expect(searchCalls).toHaveLength(1)
  })

  it('explains an invalid search query without contacting the backend', () => {
    openAt('/search?q=---&category=phone&condition=all')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/another look/i)
    expect(screen.getByRole('main')).toHaveTextContent(
      'Enter a model name or number (for example, iPhone 17). No request was sent to the backend',
    )
    expect(fetch).not.toHaveBeenCalled()
  })

  it('renders the saved page with device-storage empty states and no API call', () => {
    openAt('/saved')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Saved on this device.')
    expect(screen.getByRole('main')).toHaveTextContent('local storage')
    expect(screen.getByText('No saved products yet.')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /products/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /searches/i })).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('saves a product and search, keeps status on the product page and persists to /saved after reload', async () => {
    const key = 'iPhone 17|256 GB|new'
    const checked = '2026-12-31T11:00:41+00:00'
    const searchResponse = {
      mode: 'demo',
      sources: [{ name: 'Rif', status: 'ok' }],
      groups: [
        {
          model: 'iPhone 17',
          variant: '256 GB',
          condition: 'new',
          key,
          offers: [{ shop: 'Rif', title: 'iPhone 17 256 GB', centimes: 999_000, url: null }],
        },
      ],
      checked,
    }
    const detail = {
      key,
      model: 'iPhone 17',
      variant: '256 GB',
      condition: 'new',
      mode: 'demo',
      offers: [{ shop: 'Rif', centimes: 999_000, observed_at: checked, url: null }],
      checked,
    }
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      const body = url.startsWith('/api/search')
        ? searchResponse
        : url.startsWith('/api/product')
          ? detail
          : []
      return Promise.resolve({
        ok: true,
        status: 200,
        json: vi.fn().mockResolvedValue(body),
      } as unknown as Response)
    })
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    const view = openAt('/search?q=iPhone+17&category=phone&condition=all')
    const card = await screen.findByRole('article')

    await user.click(
      within(card).getByRole('button', { name: 'Save iPhone 17 256 GB (new)' }),
    )
    expect(
      within(card).getByRole('button', {
        name: 'Remove iPhone 17 256 GB (new) from saved items',
      }),
    ).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Save search for “iPhone 17”' }))
    expect(
      screen.getByRole('button', {
        name: 'Remove search for “iPhone 17” from saved items',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByRole('link', { name: 'Saved items, 2 saved' })).toBeInTheDocument()

    const productLink = within(card).getByRole('link', {
      name: /view product details for iphone 17 256 gb new/i,
    })
    await user.click(productLink)

    expect(await screen.findByRole('heading', { level: 1, name: 'iPhone 17' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Remove iPhone 17 256 GB (new) from saved items',
      }),
    ).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('link', { name: 'Saved items, 2 saved' }))
    await waitFor(() => {
      expect(window.location.pathname).toBe('/saved')
    })
    expect(screen.getByRole('tab', { name: /products/i })).toHaveTextContent('1')
    expect(screen.getByRole('tab', { name: /searches/i })).toHaveTextContent('1')
    expect(screen.getByRole('heading', { level: 3, name: 'iPhone 17' })).toBeInTheDocument()
    expect(screen.getByText(/saved price snapshot only/i)).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /searches/i }))
    expect(
      screen.getByRole('heading', { level: 3, name: '“iPhone 17”' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /repeat search/i })).toHaveAttribute(
      'href',
      '/search?q=iPhone+17&category=phone&condition=all',
    )

    const callsBeforeReload = fetchMock.mock.calls.length
    view.unmount()
    reloadSavedStorageForTests()
    openAt('/saved')

    expect(screen.getByRole('heading', { level: 3, name: 'iPhone 17' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /searches/i })).toHaveTextContent('1')
    expect(fetchMock).toHaveBeenCalledTimes(callsBeforeReload)
    expect(
      fetchMock.mock.calls.filter(([input]) => String(input).startsWith('/api/search')),
    ).toHaveLength(1)
  })

  it('renders a not-found page for unknown routes', () => {
    openAt('/not-a-real-page')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/no such\s*page/i)
    expect(screen.getByRole('link', { name: /back to homepage/i })).toHaveAttribute('href', '/')
    expect(fetch).not.toHaveBeenCalled()
  })
})
