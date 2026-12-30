import type { Category, OfferCondition } from '../types/api'

export interface DemoProduct {
  id: string
  category: Category
  name: string
  variant: string
  condition: OfferCondition
  /** Integer centimes, calculated from the lowest offer in demo/*.csv. */
  startingPriceCentimes: number
  offerCount: number
  /** Query that isolates this variant in GET /api/search. */
  query: string
}

/*
 * Presentation-only snapshot mirrored from demo/Atlas.csv, demo/Rif.csv and
 * demo/Souss.csv. The homepage deliberately does not call GET /api/search:
 * that endpoint writes a search row and price observations to SQLite, which
 * would turn a page view into fake "history". Re-check these values if the
 * demo catalogues change.
 */
export const IPHONE_17_256_NEW: DemoProduct = {
  id: 'iphone-17-256-new',
  category: 'phone',
  name: 'iPhone 17',
  variant: '256 GB',
  condition: 'new',
  startingPriceCentimes: 999_000,
  offerCount: 3,
  query: 'iPhone 17 256GB',
}

export const FEATURED_DEMO_PRODUCTS: readonly DemoProduct[] = [
  IPHONE_17_256_NEW,
  {
    id: 'galaxy-s25-128-new',
    category: 'phone',
    name: 'Galaxy S25',
    variant: '128 GB',
    condition: 'new',
    startingPriceCentimes: 730_000,
    offerCount: 3,
    query: 'Galaxy S25 128GB',
  },
  {
    id: 'thinkpad-t14-gen-3-used',
    category: 'laptop',
    name: 'ThinkPad T14 Gen 3',
    variant: 'i5 / 16 GB / 512 GB',
    condition: 'used',
    startingPriceCentimes: 430_000,
    offerCount: 3,
    query: 'ThinkPad T14',
  },
  {
    id: 'samsung-55du7000-new',
    category: 'TV',
    name: 'Samsung 55DU7000',
    variant: '55 in',
    condition: 'new',
    startingPriceCentimes: 510_000,
    offerCount: 3,
    query: 'Samsung 55DU7000',
  },
]

export const DEMO_CATALOGUE_NOTE =
  'Static snapshot of the three fictional catalogues in demo/. No live retailer data.'
