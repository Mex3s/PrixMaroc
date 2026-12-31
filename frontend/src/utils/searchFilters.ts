import type {
  Condition,
  Offer,
  ProductGroup,
  SearchResponse,
} from '../types/api'

export type SortOrder = 'lowest' | 'highest'

export interface ComparisonFilters {
  condition: Condition
  minPriceCentimes: number | null
  maxPriceCentimes: number | null
  shops: readonly string[]
  sort: SortOrder
}

export interface ComparedOffer extends Offer {
  /** True for every offer tied at the lowest price in the group. */
  isLowest: boolean
  /** Price difference from the cheapest comparable offer, in centimes. */
  differenceCentimes: number
}

export interface ComparedGroup extends Omit<ProductGroup, 'offers'> {
  offers: ComparedOffer[]
  startingPriceCentimes: number
}

/** Parse a MAD amount from a URL or number input into integer centimes. */
export function parseMadPrice(raw: string | null | undefined): number | null {
  if (!raw) {
    return null
  }

  const value = raw.trim().replace(/[\s,]/g, '')
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) {
    return null
  }

  const centimes = Math.round(Number(value) * 100)
  return Number.isFinite(centimes) ? centimes : null
}

/** URL representation of a centimes value for the MAD price inputs. */
export function toMadInputValue(centimes: number | null): string {
  return centimes === null ? '' : String(centimes / 100)
}

export function parseSortOrder(raw: string | null | undefined): SortOrder {
  return raw === 'highest' ? 'highest' : 'lowest'
}

export function availableShopsFromResponse(response: SearchResponse | null): string[] {
  if (!response) {
    return []
  }

  const shops = new Set<string>()
  for (const group of response.groups) {
    for (const offer of group.offers) {
      if (offer.shop.trim()) {
        shops.add(offer.shop)
      }
    }
  }

  return Array.from(shops).sort((left, right) => left.localeCompare(right))
}

export function countActiveFilters(filters: ComparisonFilters): number {
  let count = 0
  if (filters.condition !== 'all') count += 1
  if (filters.minPriceCentimes !== null) count += 1
  if (filters.maxPriceCentimes !== null) count += 1
  count += filters.shops.length
  if (filters.sort !== 'lowest') count += 1
  return count
}

/**
 * Filter comparable groups and offers locally, keeping variants and
 * conditions separated, then sort groups by their filtered starting price.
 * Input data is never mutated.
 */
export function compareGroups(
  groups: readonly ProductGroup[],
  filters: ComparisonFilters,
): ComparedGroup[] {
  const selectedShops = new Set(filters.shops)
  const compared: ComparedGroup[] = []

  for (const group of groups) {
    if (filters.condition !== 'all' && group.condition !== filters.condition) {
      continue
    }

    const offers = group.offers
      .filter((offer) => {
        if (selectedShops.size > 0 && !selectedShops.has(offer.shop)) {
          return false
        }
        if (filters.minPriceCentimes !== null && offer.centimes < filters.minPriceCentimes) {
          return false
        }
        if (filters.maxPriceCentimes !== null && offer.centimes > filters.maxPriceCentimes) {
          return false
        }
        return true
      })
      .slice()
      .sort(
        (left, right) =>
          left.centimes - right.centimes ||
          left.shop.localeCompare(right.shop) ||
          left.title.localeCompare(right.title),
      )

    if (offers.length === 0) {
      continue
    }

    const startingPriceCentimes = offers[0]!.centimes

    compared.push({
      model: group.model,
      variant: group.variant,
      condition: group.condition,
      key: group.key,
      startingPriceCentimes,
      offers: offers.map((offer) => ({
        ...offer,
        isLowest: offer.centimes === startingPriceCentimes,
        differenceCentimes: offer.centimes - startingPriceCentimes,
      })),
    })
  }

  return compared.sort((left, right) => {
    const priceDifference =
      filters.sort === 'highest'
        ? right.startingPriceCentimes - left.startingPriceCentimes
        : left.startingPriceCentimes - right.startingPriceCentimes

    return (
      priceDifference ||
      left.model.localeCompare(right.model) ||
      left.variant.localeCompare(right.variant)
    )
  })
}
