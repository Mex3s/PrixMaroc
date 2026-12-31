import type {
  SavedData,
  SavedMutationResult,
  SavedProduct,
  SavedProductInput,
  SavedSearch,
  SavedSearchInput,
} from '../types/saved'
import {
  createSavedProduct,
  createSavedSearch,
  parseSavedProduct,
  parseSavedSearch,
} from '../utils/saved'

export const SAVED_STORAGE_KEY = 'prixmaroc:saved:v1'
const STORAGE_VERSION = 1

export type SavedReadIssue = 'corrupt' | 'unavailable' | null

export interface SavedSnapshot {
  data: SavedData
  /**
   * `corrupt` means the stored payload (or part of it) was unreadable and
   * only valid entries are shown. `unavailable` means localStorage is blocked.
   */
  readIssue: SavedReadIssue
}

function emptyData(): SavedData {
  return { products: [], searches: [] }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function isQuotaError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false
  }
  const candidate = error as { name?: unknown; code?: unknown }
  return (
    candidate.name === 'QuotaExceededError' ||
    candidate.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    candidate.code === 22 ||
    candidate.code === 1014
  )
}

function loadSnapshot(): SavedSnapshot {
  const storage = getStorage()
  if (!storage) {
    return { data: emptyData(), readIssue: 'unavailable' }
  }

  let raw: string | null
  try {
    raw = storage.getItem(SAVED_STORAGE_KEY)
  } catch {
    return { data: emptyData(), readIssue: 'unavailable' }
  }

  if (raw === null) {
    return { data: emptyData(), readIssue: null }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { data: emptyData(), readIssue: 'corrupt' }
  }

  if (
    !isRecord(parsed) ||
    parsed.version !== STORAGE_VERSION ||
    !Array.isArray(parsed.products) ||
    !Array.isArray(parsed.searches)
  ) {
    return { data: emptyData(), readIssue: 'corrupt' }
  }

  let recovered = false
  const products: SavedProduct[] = []
  const seenProducts = new Set<string>()
  for (const entry of parsed.products) {
    const product = parseSavedProduct(entry)
    if (!product || seenProducts.has(product.id)) {
      recovered = true
      continue
    }
    seenProducts.add(product.id)
    products.push(product)
  }

  const searches: SavedSearch[] = []
  const seenSearches = new Set<string>()
  for (const entry of parsed.searches) {
    const search = parseSavedSearch(entry)
    if (!search || seenSearches.has(search.id)) {
      recovered = true
      continue
    }
    seenSearches.add(search.id)
    searches.push(search)
  }

  return {
    data: { products, searches },
    readIssue: recovered ? 'corrupt' : null,
  }
}

let snapshot: SavedSnapshot = loadSnapshot()
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

function reloadFromStorage(): void {
  snapshot = loadSnapshot()
  emit()
}

function persist(nextData: SavedData): SavedMutationResult {
  const storage = getStorage()
  if (!storage) {
    return { ok: false, reason: 'unavailable' }
  }

  try {
    storage.setItem(
      SAVED_STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION,
        products: nextData.products,
        searches: nextData.searches,
      }),
    )
  } catch (error) {
    return { ok: false, reason: isQuotaError(error) ? 'quota' : 'unavailable' }
  }

  snapshot = { data: nextData, readIssue: null }
  emit()
  return { ok: true }
}

export function subscribeSavedStorage(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Stable snapshot for useSyncExternalStore; changes only after a write/event. */
export function getSavedSnapshot(): SavedSnapshot {
  return snapshot
}

export function addSavedProduct(input: SavedProductInput): SavedMutationResult {
  const product = createSavedProduct(input, new Date().toISOString())
  if (!product) {
    return { ok: false, reason: 'invalid' }
  }

  const current = snapshot.data
  if (current.products.some((entry) => entry.id === product.id)) {
    return { ok: true, duplicate: true }
  }

  return persist({
    ...current,
    products: [product, ...current.products],
  })
}

export function removeSavedProduct(id: string): SavedMutationResult {
  const current = snapshot.data
  if (!current.products.some((entry) => entry.id === id)) {
    return { ok: true }
  }

  return persist({
    ...current,
    products: current.products.filter((entry) => entry.id !== id),
  })
}

export function addSavedSearch(input: SavedSearchInput): SavedMutationResult {
  const search = createSavedSearch(input, new Date().toISOString())
  if (!search) {
    return { ok: false, reason: 'invalid' }
  }

  const current = snapshot.data
  if (current.searches.some((entry) => entry.id === search.id)) {
    return { ok: true, duplicate: true }
  }

  return persist({
    ...current,
    searches: [search, ...current.searches],
  })
}

export function removeSavedSearch(id: string): SavedMutationResult {
  const current = snapshot.data
  if (!current.searches.some((entry) => entry.id === id)) {
    return { ok: true }
  }

  return persist({
    ...current,
    searches: current.searches.filter((entry) => entry.id !== id),
  })
}

export function clearAllSavedItems(): SavedMutationResult {
  const storage = getStorage()
  if (!storage) {
    return { ok: false, reason: 'unavailable' }
  }

  try {
    storage.removeItem(SAVED_STORAGE_KEY)
  } catch {
    return { ok: false, reason: 'unavailable' }
  }

  snapshot = { data: emptyData(), readIssue: null }
  emit()
  return { ok: true }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== null && event.key !== SAVED_STORAGE_KEY) {
      return
    }
    reloadFromStorage()
  })
}

/** Re-read localStorage into the module snapshot (simulates a fresh page load). */
export function reloadSavedStorageForTests(): void {
  snapshot = loadSnapshot()
  emit()
}

/** Clear the key and module snapshot between tests. */
export function resetSavedStorageForTests(): void {
  try {
    getStorage()?.removeItem(SAVED_STORAGE_KEY)
  } catch {
    // Storage may be intentionally unavailable in a test.
  }
  snapshot = loadSnapshot()
  emit()
}
