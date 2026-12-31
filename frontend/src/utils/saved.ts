import {
  CATEGORIES,
  CONDITIONS,
  type Category,
  type Condition,
  type OfferCondition,
} from '../types/api'
import type {
  SavedProduct,
  SavedProductInput,
  SavedSearch,
  SavedSearchInput,
  SavedWriteFailure,
} from '../types/saved'
import { validateSearchQuery } from './search'
import { toMadInputValue } from './searchFilters'

const MAX_LABEL_LENGTH = 160
const MAX_SHOPS = 40

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidIsoDate(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !Number.isNaN(Date.parse(value))
}

function isCategoryValue(value: unknown): value is Category {
  return typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value)
}

function isConditionValue(value: unknown): value is Condition {
  return typeof value === 'string' && (CONDITIONS as readonly string[]).includes(value)
}

function isOfferConditionValue(value: unknown): value is OfferCondition {
  return value === 'new' || value === 'used'
}

function isPriceCentimes(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function isPriceOrNull(value: unknown): value is number | null {
  return value === null || isPriceCentimes(value)
}

function isShortText(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= MAX_LABEL_LENGTH &&
    !value.includes('|')
  )
}

/** Stable identity for a saved product: category + model|variant|condition. */
export function makeSavedProductId(category: Category, key: string): string {
  return `${category}:${key}`
}

export function createSavedProduct(
  input: SavedProductInput,
  savedAt: string,
): SavedProduct | null {
  if (!isCategoryValue(input.category) || !isOfferConditionValue(input.condition)) {
    return null
  }
  if (!isShortText(input.model) || !isShortText(input.variant)) {
    return null
  }
  if (typeof input.key !== 'string') {
    return null
  }

  const model = input.model.trim()
  const variant = input.variant.trim()
  const expectedKey = `${model}|${variant}|${input.condition}`
  if (input.key !== expectedKey) {
    return null
  }

  if (!isPriceOrNull(input.lastPriceCentimes)) {
    return null
  }
  if (
    input.lastPriceObservedAt !== null &&
    !isValidIsoDate(input.lastPriceObservedAt)
  ) {
    return null
  }
  if (
    (input.lastPriceCentimes !== null && input.lastPriceObservedAt === null) ||
    (input.lastPriceCentimes === null && input.lastPriceObservedAt !== null)
  ) {
    return null
  }
  if (!isValidIsoDate(savedAt)) {
    return null
  }

  return {
    id: makeSavedProductId(input.category, input.key),
    category: input.category,
    key: input.key,
    model,
    variant,
    condition: input.condition,
    savedAt,
    lastPriceCentimes: input.lastPriceCentimes,
    lastPriceObservedAt: input.lastPriceObservedAt,
  }
}

export function parseSavedProduct(value: unknown): SavedProduct | null {
  if (!isRecord(value)) {
    return null
  }
  if (
    typeof value.id !== 'string' ||
    typeof value.savedAt !== 'string' ||
    !isCategoryValue(value.category) ||
    typeof value.key !== 'string' ||
    typeof value.model !== 'string' ||
    typeof value.variant !== 'string' ||
    !isOfferConditionValue(value.condition) ||
    !isPriceOrNull(value.lastPriceCentimes) ||
    (value.lastPriceObservedAt !== null && typeof value.lastPriceObservedAt !== 'string')
  ) {
    return null
  }

  const product = createSavedProduct(
    {
      category: value.category,
      key: value.key,
      model: value.model,
      variant: value.variant,
      condition: value.condition,
      lastPriceCentimes: value.lastPriceCentimes,
      lastPriceObservedAt: value.lastPriceObservedAt,
    },
    value.savedAt,
  )

  if (!product || product.id !== value.id) {
    return null
  }

  return product
}

/**
 * Canonical search URL for a saved search. It preserves the query and every
 * active filter, including repeated `shop` parameters and the sort order.
 */
export function buildSavedSearchUrl(input: SavedSearchInput): string {
  const params = new URLSearchParams()
  params.set('q', input.q.trim())
  params.set('category', input.category)
  params.set('condition', input.condition)

  if (input.minPriceCentimes !== null) {
    params.set('min', toMadInputValue(input.minPriceCentimes))
  }
  if (input.maxPriceCentimes !== null) {
    params.set('max', toMadInputValue(input.maxPriceCentimes))
  }

  const shops = Array.from(
    new Set(input.shops.map((shop) => shop.trim()).filter(Boolean)),
  ).sort((left, right) => left.localeCompare(right))
  for (const shop of shops) {
    params.append('shop', shop)
  }

  if (input.sort === 'highest') {
    params.set('sort', 'highest')
  }

  return `/search?${params.toString()}`
}

export function createSavedSearch(
  input: SavedSearchInput,
  savedAt: string,
): SavedSearch | null {
  if (!isCategoryValue(input.category) || !isConditionValue(input.condition)) {
    return null
  }
  if (typeof input.q !== 'string' || validateSearchQuery(input.q) !== null) {
    return null
  }
  if (
    !(input.minPriceCentimes === null || isPriceCentimes(input.minPriceCentimes)) ||
    !(input.maxPriceCentimes === null || isPriceCentimes(input.maxPriceCentimes))
  ) {
    return null
  }
  if (input.sort !== 'lowest' && input.sort !== 'highest') {
    return null
  }
  if (!isValidIsoDate(savedAt)) {
    return null
  }
  if (!Array.isArray(input.shops) || input.shops.length > MAX_SHOPS) {
    return null
  }

  const shops: string[] = []
  for (const rawShop of input.shops) {
    if (typeof rawShop !== 'string') {
      return null
    }
    const shop = rawShop.trim()
    if (!shop || shop.length > MAX_LABEL_LENGTH) {
      return null
    }
    shops.push(shop)
  }
  const uniqueShops = Array.from(new Set(shops)).sort((left, right) =>
    left.localeCompare(right),
  )

  const normalized: SavedSearchInput = {
    q: input.q.trim(),
    category: input.category,
    condition: input.condition,
    minPriceCentimes: input.minPriceCentimes,
    maxPriceCentimes: input.maxPriceCentimes,
    shops: uniqueShops,
    sort: input.sort,
  }

  return {
    id: buildSavedSearchUrl(normalized),
    q: normalized.q,
    category: normalized.category,
    condition: normalized.condition,
    minPriceCentimes: normalized.minPriceCentimes,
    maxPriceCentimes: normalized.maxPriceCentimes,
    shops: uniqueShops,
    sort: normalized.sort,
    savedAt,
  }
}

export function parseSavedSearch(value: unknown): SavedSearch | null {
  if (!isRecord(value)) {
    return null
  }
  if (
    typeof value.id !== 'string' ||
    typeof value.q !== 'string' ||
    !isCategoryValue(value.category) ||
    !isConditionValue(value.condition) ||
    !(value.minPriceCentimes === null || isPriceCentimes(value.minPriceCentimes)) ||
    !(value.maxPriceCentimes === null || isPriceCentimes(value.maxPriceCentimes)) ||
    !Array.isArray(value.shops) ||
    (value.sort !== 'lowest' && value.sort !== 'highest') ||
    typeof value.savedAt !== 'string'
  ) {
    return null
  }

  const search = createSavedSearch(
    {
      q: value.q,
      category: value.category,
      condition: value.condition,
      minPriceCentimes: value.minPriceCentimes,
      maxPriceCentimes: value.maxPriceCentimes,
      shops: value.shops as string[],
      sort: value.sort,
    },
    value.savedAt,
  )

  if (!search || search.id !== value.id) {
    return null
  }

  return search
}

const savedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

export function formatSavedDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return `${savedDateFormatter.format(date)} UTC`
}

export function savedWriteFailureMessage(reason: SavedWriteFailure | undefined): string {
  switch (reason) {
    case 'quota':
      return 'Browser storage is full. Remove a saved item and try again.'
    case 'unavailable':
      return 'Browser storage is unavailable, so nothing could be changed.'
    default:
      return 'This item could not be saved.'
  }
}
