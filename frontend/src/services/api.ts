import type {
  Category,
  HistoryObservation,
  Offer,
  OfferCondition,
  ProductDetailResponse,
  ProductGroup,
  ProductOffer,
  SearchQuery,
  SearchResponse,
  SourceResult,
} from '../types/api'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

const NETWORK_ERROR_MESSAGE = 'Could not reach the PrixMaroc API. Is the backend running?'
const UNREADABLE_RESPONSE_MESSAGE = 'The API returned an unreadable response.'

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isOfferCondition(value: unknown): value is OfferCondition {
  return value === 'new' || value === 'used'
}

function isSourceResult(value: unknown): value is SourceResult {
  return (
    isRecord(value) &&
    typeof value.name === 'string' &&
    (value.status === 'ok' || value.status === 'timeout' || value.status === 'unavailable')
  )
}

function isOffer(value: unknown): value is Offer {
  return (
    isRecord(value) &&
    typeof value.shop === 'string' &&
    typeof value.title === 'string' &&
    typeof value.centimes === 'number' &&
    Number.isInteger(value.centimes) &&
    (value.url === null || typeof value.url === 'string')
  )
}

function isProductGroup(value: unknown): value is ProductGroup {
  return (
    isRecord(value) &&
    typeof value.model === 'string' &&
    typeof value.variant === 'string' &&
    isOfferCondition(value.condition) &&
    typeof value.key === 'string' &&
    Array.isArray(value.offers) &&
    value.offers.every(isOffer)
  )
}

function isSearchResponse(value: unknown): value is SearchResponse {
  return (
    isRecord(value) &&
    (value.mode === 'demo' || value.mode === 'approved') &&
    Array.isArray(value.sources) &&
    value.sources.every(isSourceResult) &&
    Array.isArray(value.groups) &&
    value.groups.every(isProductGroup) &&
    typeof value.checked === 'string'
  )
}

function isHistoryObservation(value: unknown): value is HistoryObservation {
  return (
    isRecord(value) &&
    typeof value.shop === 'string' &&
    typeof value.centimes === 'number' &&
    Number.isInteger(value.centimes) &&
    typeof value.observed_at === 'string'
  )
}

function isHistoryResponse(value: unknown): value is HistoryObservation[] {
  return Array.isArray(value) && value.every(isHistoryObservation)
}

function isProductOffer(value: unknown): value is ProductOffer {
  return (
    isRecord(value) &&
    typeof value.shop === 'string' &&
    typeof value.centimes === 'number' &&
    Number.isInteger(value.centimes) &&
    typeof value.observed_at === 'string' &&
    (value.url === null || typeof value.url === 'string')
  )
}

function isProductDetailResponse(value: unknown): value is ProductDetailResponse {
  return (
    isRecord(value) &&
    typeof value.key === 'string' &&
    typeof value.model === 'string' &&
    typeof value.variant === 'string' &&
    isOfferCondition(value.condition) &&
    (value.mode === 'demo' || value.mode === 'approved') &&
    Array.isArray(value.offers) &&
    value.offers.every(isProductOffer) &&
    typeof value.checked === 'string'
  )
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}

function isAborted(signal: AbortSignal | undefined, error: unknown): boolean {
  return signal?.aborted === true || isAbortError(error)
}

function extractDetail(payload: unknown): string | null {
  if (!isRecord(payload) || !('detail' in payload)) {
    return null
  }

  const detail = payload.detail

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

async function request<T>(
  path: string,
  signal: AbortSignal | undefined,
  isValid: (payload: unknown) => payload is T,
): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { Accept: 'application/json' },
      signal,
    })
  } catch (error) {
    if (isAborted(signal, error)) {
      throw error
    }
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0)
  }

  if (!response.ok) {
    let detail: string | null = null

    try {
      detail = extractDetail(await response.json())
    } catch (error) {
      if (isAborted(signal, error)) {
        throw error
      }
      // Non-JSON error body: fall back to the HTTP status below.
    }

    throw new ApiError(
      detail ?? `The API returned an error (${response.status}).`,
      response.status,
      detail,
    )
  }

  let payload: unknown

  try {
    payload = await response.json()
  } catch (error) {
    if (isAborted(signal, error)) {
      throw error
    }
    throw new ApiError(UNREADABLE_RESPONSE_MESSAGE, response.status)
  }

  if (!isValid(payload)) {
    throw new ApiError(UNREADABLE_RESPONSE_MESSAGE, response.status)
  }

  return payload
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

  return request<SearchResponse>(
    `/api/search?${params.toString()}`,
    options.signal,
    isSearchResponse,
  )
}

/** GET /api/history — recorded observations for one product-group key. */
export function getPriceHistory(
  key: string,
  options: { signal?: AbortSignal } = {},
): Promise<HistoryObservation[]> {
  const params = new URLSearchParams({ key })
  return request<HistoryObservation[]>(
    `/api/history?${params.toString()}`,
    options.signal,
    isHistoryResponse,
  )
}

/**
 * GET /api/product — read-only metadata and latest offers for one recorded
 * product group. Unlike /api/search it never writes to SQLite.
 */
export function getProductDetail(
  key: string,
  options: { category?: Category; signal?: AbortSignal } = {},
): Promise<ProductDetailResponse> {
  const params = new URLSearchParams({ key })
  if (options.category) {
    params.set('category', options.category)
  }
  return request<ProductDetailResponse>(
    `/api/product?${params.toString()}`,
    options.signal,
    isProductDetailResponse,
  )
}
