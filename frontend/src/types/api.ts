export const CATEGORIES = ['phone', 'TV', 'laptop'] as const

export type Category = (typeof CATEGORIES)[number]

export const CONDITIONS = ['all', 'new', 'used'] as const

export type Condition = (typeof CONDITIONS)[number]

export type OfferCondition = Exclude<Condition, 'all'>

export type CatalogueMode = 'demo' | 'approved'

export type SourceStatus = 'ok' | 'timeout' | 'unavailable'

/** One catalogue's outcome during a search (app.py: collect). */
export interface SourceResult {
  name: string
  status: SourceStatus
}

/** One retailer offer inside a comparable product group. */
export interface Offer {
  shop: string
  title: string
  /** Integer centimes. Convert with formatMad() before displaying. */
  centimes: number
  /** Null in demo mode; an approved HTTPS URL otherwise. */
  url: string | null
}

/** A comparable variant: model + storage/configuration + condition. */
export interface ProductGroup {
  model: string
  variant: string
  condition: OfferCondition
  key: string
  offers: Offer[]
}

/** GET /api/search response contract. */
export interface SearchResponse {
  mode: CatalogueMode
  sources: SourceResult[]
  groups: ProductGroup[]
  checked: string
}

/** GET /api/history response row. */
export interface HistoryObservation {
  shop: string
  centimes: number
  observed_at: string
}

/** One retailer offer from the latest recorded search for a product variant. */
export interface ProductOffer {
  shop: string
  /** Integer centimes. Convert with formatMad() before displaying. */
  centimes: number
  observed_at: string
  /** Null in demo mode or when no approved HTTPS URL is available. */
  url: string | null
}

/** GET /api/product response contract. */
export interface ProductDetailResponse {
  key: string
  model: string
  variant: string
  condition: OfferCondition
  mode: CatalogueMode
  offers: ProductOffer[]
  checked: string
}

/** Validated inputs for GET /api/search. */
export interface SearchQuery {
  q: string
  category: Category
  condition: Condition
}
