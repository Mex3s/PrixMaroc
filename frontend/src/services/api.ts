import type {
  HistoryObservation,
  SearchQuery,
  SearchResponse,
} from '../types/api'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

/**
 * Error raised for network failures and non-2xx API responses.
 * status === 0 means the request never reached FastAPI.
 */
export class ApiError extends Error {
  readonly status: number
  readonly detail: string | null

  constructor(message: string, status: number, detail: string | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

function extractDetail(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null || !('detail' in payload)) {
    return null
  }

  const detail = (payload as { detail: unknown }).detail

  if (typeof detail === 'string') {
    return detail
  }

  if (Array.isArray(detail)) {
    const first: unknown = detail[0]
    if (
      typeof first === 'object' &&
      first !== null &&
      'msg' in first &&
      typeof (first as { msg: unknown }).msg === 'string'
    ) {
      return (first as { msg: string }).msg
    }
  }

  return null
}

async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: 'application/json' },
      signal,
    })
  } catch (error) {
    if (signal?.aborted) {
      throw error
    }
    throw new ApiError('Could not reach the PrixMaroc API. Is the backend running?', 0)
  }

  if (!response.ok) {
    let detail: string | null = null

    try {
      detail = extractDetail(await response.json())
    } catch {
      // Non-JSON error body: fall back to the HTTP status below.
    }

    throw new ApiError(
      detail ?? `The API returned an error (${response.status}).`,
      response.status,
      detail,
    )
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new ApiError('The API returned an unreadable response.', response.status)
  }
}

/** GET /api/search — saves a search and observations on the backend. */
export function searchProducts(
  query: SearchQuery,
  options: { signal?: AbortSignal } = {},
): Promise<SearchResponse> {
  const params = new URLSearchParams({
    q: query.q,
    category: query.category,
    condition: query.condition,
  })

  return request<SearchResponse>(`/api/search?${params.toString()}`, options.signal)
}

/** GET /api/history — recorded observations for one product-group key. */
export function getPriceHistory(
  key: string,
  options: { signal?: AbortSignal } = {},
): Promise<HistoryObservation[]> {
  const params = new URLSearchParams({ key })
  return request<HistoryObservation[]>(`/api/history?${params.toString()}`, options.signal)
}
