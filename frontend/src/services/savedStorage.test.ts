import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SavedProductInput, SavedSearchInput } from '../types/saved'
import { createSavedProduct, createSavedSearch } from '../utils/saved'
import {
  SAVED_STORAGE_KEY,
  addSavedProduct,
  addSavedSearch,
  clearAllSavedItems,
  getSavedSnapshot,
  reloadSavedStorageForTests,
  removeSavedProduct,
  removeSavedSearch,
} from './savedStorage'

const productInput: SavedProductInput = {
  category: 'phone',
  key: 'iPhone 17|256 GB|new',
  model: 'iPhone 17',
  variant: '256 GB',
  condition: 'new',
  lastPriceCentimes: 999_000,
  lastPriceObservedAt: '2026-12-31T11:00:41+00:00',
}

const searchInput: SavedSearchInput = {
  q: 'iPhone 17',
  category: 'phone',
  condition: 'new',
  minPriceCentimes: 900_000,
  maxPriceCentimes: 1_100_000,
  shops: ['Rif', 'Atlas'],
  sort: 'highest',
}

function rawEnvelope(products: unknown[] = [], searches: unknown[] = []) {
  return JSON.stringify({ version: 1, products, searches })
}

let localStorageDescriptor: PropertyDescriptor | undefined

beforeEach(() => {
  localStorageDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')
})

afterEach(() => {
  vi.restoreAllMocks()
  if (localStorageDescriptor) {
    Object.defineProperty(window, 'localStorage', localStorageDescriptor)
  }
})

function restoreLocalStorage() {
  if (localStorageDescriptor) {
    Object.defineProperty(window, 'localStorage', localStorageDescriptor)
  }
}

describe('savedStorage service', () => {
  it('adds, persists, prevents duplicate products and removes them', () => {
    expect(addSavedProduct(productInput)).toEqual({ ok: true })
    const snapshot = getSavedSnapshot()
    expect(snapshot.data.products).toHaveLength(1)
    expect(snapshot.data.products[0]).toMatchObject({
      id: 'phone:iPhone 17|256 GB|new',
      model: 'iPhone 17',
      variant: '256 GB',
      category: 'phone',
      condition: 'new',
      lastPriceCentimes: 999_000,
    })

    const stored = JSON.parse(window.localStorage.getItem(SAVED_STORAGE_KEY) ?? '{}')
    expect(stored.version).toBe(1)
    expect(stored.products).toHaveLength(1)

    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    expect(addSavedProduct(productInput)).toEqual({ ok: true, duplicate: true })
    expect(setItem).not.toHaveBeenCalled()
    expect(getSavedSnapshot().data.products).toHaveLength(1)
    setItem.mockRestore()

    reloadSavedStorageForTests()
    expect(getSavedSnapshot().data.products).toHaveLength(1)

    expect(removeSavedProduct('phone:iPhone 17|256 GB|new')).toEqual({ ok: true })
    expect(getSavedSnapshot().data.products).toHaveLength(0)
    expect(JSON.parse(window.localStorage.getItem(SAVED_STORAGE_KEY) ?? '{}').products).toEqual(
      [],
    )
  })

  it('adds, prevents duplicate searches, restores filters and removes them', () => {
    expect(addSavedSearch(searchInput)).toEqual({ ok: true })
    const search = getSavedSnapshot().data.searches[0]!
    expect(search).toMatchObject({
      id: '/search?q=iPhone+17&category=phone&condition=new&min=9000&max=11000&shop=Atlas&shop=Rif&sort=highest',
      q: 'iPhone 17',
      category: 'phone',
      condition: 'new',
      minPriceCentimes: 900_000,
      maxPriceCentimes: 1_100_000,
      shops: ['Atlas', 'Rif'],
      sort: 'highest',
    })

    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    expect(
      addSavedSearch({ ...searchInput, shops: ['Atlas', 'Rif', 'Rif'] }),
    ).toEqual({ ok: true, duplicate: true })
    expect(setItem).not.toHaveBeenCalled()
    expect(getSavedSnapshot().data.searches).toHaveLength(1)
    setItem.mockRestore()

    expect(removeSavedSearch(search.id)).toEqual({ ok: true })
    expect(getSavedSnapshot().data.searches).toHaveLength(0)
  })

  it('recovers from malformed JSON and drops invalid stored entries', () => {
    window.localStorage.setItem(SAVED_STORAGE_KEY, '{not json')
    reloadSavedStorageForTests()
    expect(getSavedSnapshot()).toMatchObject({
      data: { products: [], searches: [] },
      readIssue: 'corrupt',
    })

    const product = createSavedProduct(productInput, '2026-12-31T12:45:00.000Z')!
    const search = createSavedSearch(searchInput, '2026-12-31T12:45:00.000Z')!
    window.localStorage.setItem(
      SAVED_STORAGE_KEY,
      rawEnvelope(
        [product, { ...product, id: 'wrong-id' }, 'junk'],
        [search, { q: 'missing fields' }],
      ),
    )
    reloadSavedStorageForTests()
    expect(getSavedSnapshot().data.products).toEqual([product])
    expect(getSavedSnapshot().data.searches).toEqual([search])
    expect(getSavedSnapshot().readIssue).toBe('corrupt')

    // A later successful save replaces the damaged payload with valid data.
    expect(addSavedProduct({ ...productInput, variant: '512 GB', key: 'iPhone 17|512 GB|new' })).toEqual({
      ok: true,
    })
    expect(getSavedSnapshot().readIssue).toBeNull()
    const recovered = JSON.parse(window.localStorage.getItem(SAVED_STORAGE_KEY) ?? '{}')
    expect(recovered.products).toHaveLength(2)
    expect(recovered.searches).toHaveLength(1)
  })

  it('handles unavailable storage without pretending a write succeeded', () => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Storage is blocked.', 'SecurityError')
      },
    })

    reloadSavedStorageForTests()
    expect(getSavedSnapshot()).toMatchObject({
      data: { products: [], searches: [] },
      readIssue: 'unavailable',
    })
    expect(addSavedProduct(productInput)).toEqual({
      ok: false,
      reason: 'unavailable',
    })
    expect(addSavedSearch(searchInput)).toEqual({
      ok: false,
      reason: 'unavailable',
    })
    expect(getSavedSnapshot().data.products).toHaveLength(0)

    restoreLocalStorage()
    reloadSavedStorageForTests()
    expect(getSavedSnapshot().readIssue).toBeNull()
  })

  it('reports quota failures and keeps the previous snapshot', () => {
    const fakeStorage = {
      getItem: vi.fn(() => null),
      setItem: vi.fn(() => {
        throw new DOMException('Storage is full.', 'QuotaExceededError')
      }),
      removeItem: vi.fn(),
    } as unknown as Storage
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get: () => fakeStorage,
    })

    reloadSavedStorageForTests()
    expect(addSavedProduct(productInput)).toEqual({ ok: false, reason: 'quota' })
    expect(getSavedSnapshot().data.products).toEqual([])
    expect(fakeStorage.setItem).toHaveBeenCalled()

    restoreLocalStorage()
    reloadSavedStorageForTests()
  })

  it('synchronizes with other browser tabs through storage events', () => {
    const product = createSavedProduct(productInput, '2026-12-31T12:45:00.000Z')!
    const search = createSavedSearch(searchInput, '2026-12-31T12:45:00.000Z')!

    window.localStorage.setItem(
      SAVED_STORAGE_KEY,
      rawEnvelope([product], [search]),
    )
    window.dispatchEvent(
      new StorageEvent('storage', { key: SAVED_STORAGE_KEY }),
    )
    expect(getSavedSnapshot().data.products).toEqual([product])
    expect(getSavedSnapshot().data.searches).toEqual([search])

    // Unrelated storage keys leave this store untouched.
    const unaffected = getSavedSnapshot()
    window.localStorage.setItem('some-other-key', '1')
    window.dispatchEvent(new StorageEvent('storage', { key: 'some-other-key' }))
    expect(getSavedSnapshot()).toBe(unaffected)

    // Removing the key in another tab (or clearing all storage) empties this tab.
    window.localStorage.removeItem(SAVED_STORAGE_KEY)
    window.dispatchEvent(new StorageEvent('storage', { key: SAVED_STORAGE_KEY }))
    expect(getSavedSnapshot().data).toEqual({ products: [], searches: [] })
  })

  it('clears every saved item and reports unavailable storage on clear', () => {
    addSavedProduct(productInput)
    addSavedSearch(searchInput)
    expect(getSavedSnapshot().data.products).toHaveLength(1)
    expect(getSavedSnapshot().data.searches).toHaveLength(1)

    expect(clearAllSavedItems()).toEqual({ ok: true })
    expect(getSavedSnapshot().data).toEqual({ products: [], searches: [] })
    expect(window.localStorage.getItem(SAVED_STORAGE_KEY)).toBeNull()

    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Storage is blocked.', 'SecurityError')
      },
    })
    expect(clearAllSavedItems()).toEqual({ ok: false, reason: 'unavailable' })
    restoreLocalStorage()
  })
})
