import type { Category, Condition, OfferCondition } from './api'

export type SavedSortOrder = 'lowest' | 'highest'

/**
 * A product bookmarked for later comparison. Identity is category + product
 * key (model + variant + condition). `lastPriceCentimes` is only a snapshot
 * from the last time the item was saved; it is never presented as a live price.
 */
export interface SavedProduct {
  id: string
  category: Category
  key: string
  model: string
  variant: string
  condition: OfferCondition
  savedAt: string
  lastPriceCentimes: number | null
  lastPriceObservedAt: string | null
}

export interface SavedProductInput {
  category: Category
  key: string
  model: string
  variant: string
  condition: OfferCondition
  lastPriceCentimes: number | null
  lastPriceObservedAt: string | null
}

/** A saved search with all active filters. `id` is its canonical /search URL. */
export interface SavedSearch {
  id: string
  q: string
  category: Category
  condition: Condition
  minPriceCentimes: number | null
  maxPriceCentimes: number | null
  shops: string[]
  sort: SavedSortOrder
  savedAt: string
}

export interface SavedSearchInput {
  q: string
  category: Category
  condition: Condition
  minPriceCentimes: number | null
  maxPriceCentimes: number | null
  shops: readonly string[]
  sort: SavedSortOrder
}

export interface SavedData {
  products: SavedProduct[]
  searches: SavedSearch[]
}

export type SavedWriteFailure = 'unavailable' | 'quota' | 'invalid'

export interface SavedMutationResult {
  ok: boolean
  /** True when an identical product/search was already stored. */
  duplicate?: boolean
  reason?: SavedWriteFailure
}
