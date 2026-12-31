import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SearchResponse } from '../types/api'
import { ApiError, getPriceHistory, getProductDetail, searchProducts } from './api'

function mockResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response
}

afterEach(() => {
  vi.unstubAllGlobals()
})

const sampleResponse: SearchResponse = {
  mode: 'demo',
  sources: [
    { name: 'Atlas', status: 'ok' },
    { name: 'Rif', status: 'timeout' },
  ],
  groups: [
    {
      model: 'iPhone 17',
      variant: '256 GB',
      condition: 'new',
      key: 'iPhone 17|256 GB|new',
      offers: [{ shop: 'Atlas', title: 'Apple iPhone 17 256 Go', centimes: 1_049_000, url: null }],
    },
  ],
  checked: '2026-12-30T18:00:00+00:00',
}

describe('searchProducts', () => {
  it('calls /api/search with the backend query parameters and returns the payload', async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse(200, sampleResponse))
    vi.stubGlobal('fetch', fetchMock)

    const result = await searchProducts({ q: 'iPhone 17', category: 'phone', condition: 'new' })

    expect(result).toEqual(sampleResponse)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/search?q=iPhone+17&category=phone&condition=new',
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    )
  })

  it('raises ApiError with the FastAPI detail for a non-2xx response', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(mockResponse(422, { detail: 'Enter a model name or number.' }))
    vi.stubGlobal('fetch', fetchMock)

    const error = await searchProducts({ q: '---', category: 'phone', condition: 'all' }).catch(
      (caught: unknown) => caught,
    )

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 422,
      detail: 'Enter a model name or number.',
      message: 'Enter a model name or number.',
    })
  })

  it('extracts the first FastAPI validation message from a detail array', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      mockResponse(422, {
        detail: [{ loc: ['query', 'q'], msg: 'String should have at least 1 character', type: 'string_too_short' }],
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(searchProducts({ q: '', category: 'phone', condition: 'all' })).rejects.toMatchObject({
      status: 422,
      detail: 'String should have at least 1 character',
    })
  })

  it('wraps network failures as an ApiError with status 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(searchProducts({ q: 'iPhone 17', category: 'phone', condition: 'all' })).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      message: 'Could not reach the PrixMaroc API. Is the backend running?',
    })
  })

  it('preserves an AbortError so callers can ignore outdated requests', async () => {
    const controller = new AbortController()
    controller.abort()
    const abortError = new DOMException('The operation was aborted.', 'AbortError')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError))

    await expect(
      searchProducts(
        { q: 'iPhone 17', category: 'phone', condition: 'all' },
        { signal: controller.signal },
      ),
    ).rejects.toBe(abortError)
  })

  it('preserves an AbortError raised while reading a successful response body', async () => {
    const controller = new AbortController()
    const abortError = new DOMException('The operation was aborted.', 'AbortError')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: vi.fn().mockImplementation(() => {
          controller.abort()
          return Promise.reject(abortError)
        }),
      } as unknown as Response),
    )

    await expect(
      searchProducts(
        { q: 'iPhone 17', category: 'phone', condition: 'all' },
        { signal: controller.signal },
      ),
    ).rejects.toBe(abortError)
  })

  it('preserves an AbortError raised while reading an error response body', async () => {
    const controller = new AbortController()
    const abortError = new DOMException('The operation was aborted.', 'AbortError')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: vi.fn().mockImplementation(() => {
          controller.abort()
          return Promise.reject(abortError)
        }),
      } as unknown as Response),
    )

    await expect(
      searchProducts(
        { q: 'iPhone 17', category: 'phone', condition: 'all' },
        { signal: controller.signal },
      ),
    ).rejects.toBe(abortError)
  })

  it('raises ApiError when a successful response is not valid JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: vi.fn().mockRejectedValue(new SyntaxError('Unexpected token')),
      } as unknown as Response),
    )

    await expect(
      searchProducts({ q: 'iPhone 17', category: 'phone', condition: 'all' }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 200,
      message: 'The API returned an unreadable response.',
    })
  })

  it('raises ApiError when a successful response does not match SearchResponse', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(mockResponse(200, { ...sampleResponse, mode: 'live' })),
    )

    await expect(
      searchProducts({ q: 'iPhone 17', category: 'phone', condition: 'all' }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 200,
      message: 'The API returned an unreadable response.',
    })
  })

  it('allows a valid empty groups result', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(mockResponse(200, { ...sampleResponse, groups: [] })),
    )

    await expect(
      searchProducts({ q: 'unknown', category: 'phone', condition: 'all' }),
    ).resolves.toMatchObject({ groups: [] })
  })
})

describe('getProductDetail', () => {
  const detailBody = {
    key: 'iPhone 17|256 GB|new',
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

  it('encodes the key and optional category', async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse(200, detailBody))
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      getProductDetail('iPhone 17|256 GB|new', { category: 'phone' }),
    ).resolves.toEqual(detailBody)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/product?key=iPhone+17%7C256+GB%7Cnew&category=phone',
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    )
  })

  it('omits category when it is not supplied', async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse(200, detailBody))
    vi.stubGlobal('fetch', fetchMock)

    await getProductDetail('iPhone 17|256 GB|new')

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/product?key=iPhone+17%7C256+GB%7Cnew',
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    )
  })

  it('raises ApiError when the product response does not match the contract', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        mockResponse(200, {
          ...detailBody,
          offers: [{ shop: 'Rif', centimes: '999000', observed_at: 'x', url: null }],
        }),
      ),
    )

    await expect(getProductDetail('iPhone 17|256 GB|new')).rejects.toMatchObject({
      name: 'ApiError',
      status: 200,
      message: 'The API returned an unreadable response.',
    })
  })

  it('surfaces a 404 FastAPI detail', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        mockResponse(404, { detail: 'No recorded observations for this product.' }),
      ),
    )

    await expect(getProductDetail('iPhone 17|1 TB|new')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      detail: 'No recorded observations for this product.',
    })
  })
})

describe('getPriceHistory', () => {
  it('encodes the group key in the query string', async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse(200, []))
    vi.stubGlobal('fetch', fetchMock)

    await expect(getPriceHistory('iPhone 17|256 GB|new')).resolves.toEqual([])
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/history?key=iPhone+17%7C256+GB%7Cnew',
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    )
  })

  it('accepts the backend observation shape', async () => {
    const rows = [
      { shop: 'Rif', centimes: 999000, observed_at: '2026-12-31T11:00:41+00:00' },
      { shop: 'Atlas', centimes: 1049000, observed_at: '2026-12-31T11:00:41+00:00' },
    ]
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse(200, rows)))

    await expect(getPriceHistory('iPhone 17|256 GB|new')).resolves.toEqual(rows)
  })

  it('raises ApiError when the history response does not match the contract', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        mockResponse(200, [{ shop: 'Rif', centimes: '999000', observed_at: 123 }]),
      ),
    )

    await expect(getPriceHistory('iPhone 17|256 GB|new')).rejects.toMatchObject({
      name: 'ApiError',
      status: 200,
      message: 'The API returned an unreadable response.',
    })
  })
})
