import type {
  Category,
  OfferCondition,
  ProductOffer,
} from '../types/api'

export interface ParsedProductKey {
  model: string
  variant: string
  condition: OfferCondition
}

export interface ComparedProductOffer extends ProductOffer {
  isLowest: boolean
  differenceCentimes: number
}

export interface ProductOfferComparison {
  offers: ComparedProductOffer[]
  lowestPriceCentimes: number | null
  highestPriceCentimes: number | null
  spreadCentimes: number
}

export function parseProductKey(key: string): ParsedProductKey | null {
  const parts = key.split('|')
  if (parts.length !== 3) {
    return null
  }

  const [model, variant, condition] = parts
  if (!model || !variant || (condition !== 'new' && condition !== 'used')) {
    return null
  }

  return { model, variant, condition }
}

export function buildProductUrl(key: string, category?: Category | null): string {
  const params = new URLSearchParams()
  if (category) {
    params.set('category', category)
  }
  const query = params.toString()
  return `/product/${encodeURIComponent(key)}${query ? `?${query}` : ''}`
}

/** Only internal search URLs from navigation state are accepted as back targets. */
export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  if (value !== '/search' && !value.startsWith('/search?')) {
    return null
  }
  if (value.includes('//') || value.includes('\\')) {
    return null
  }
  return value
}

export function returnPathFromState(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('from' in state)) {
    return null
  }
  return safeReturnPath((state as { from?: unknown }).from)
}

/** Approved retailer links must be absolute HTTPS URLs without credentials. */
export function isApprovedOfferUrl(value: string | null | undefined): value is string {
  if (!value) {
    return false
  }

  try {
    const url = new URL(value)
    return (
      url.protocol === 'https:' &&
      url.hostname.length > 0 &&
      url.username === '' &&
      url.password === ''
    )
  } catch {
    return false
  }
}

export function compareProductOffers(
  offers: readonly ProductOffer[],
): ProductOfferComparison {
  const sorted = offers
    .slice()
    .sort(
      (left, right) =>
        left.centimes - right.centimes ||
        left.shop.localeCompare(right.shop) ||
        left.observed_at.localeCompare(right.observed_at),
    )

  if (sorted.length === 0) {
    return {
      offers: [],
      lowestPriceCentimes: null,
      highestPriceCentimes: null,
      spreadCentimes: 0,
    }
  }

  const lowest = sorted[0]!.centimes
  const highest = sorted[sorted.length - 1]!.centimes

  return {
    lowestPriceCentimes: lowest,
    highestPriceCentimes: highest,
    spreadCentimes: highest - lowest,
    offers: sorted.map((offer) => ({
      ...offer,
      isLowest: offer.centimes === lowest,
      differenceCentimes: offer.centimes - lowest,
    })),
  }
}
