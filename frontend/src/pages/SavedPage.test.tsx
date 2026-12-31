import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  SAVED_STORAGE_KEY,
  reloadSavedStorageForTests,
} from '../services/savedStorage'
import type {
  SavedProduct,
  SavedProductInput,
  SavedSearch,
  SavedSearchInput,
} from '../types/saved'
import {
  createSavedProduct,
  createSavedSearch,
} from '../utils/saved'
import SavedPage from './SavedPage'

const SAVED_AT = '2026-12-31T12:45:00.000Z'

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

const secondSearchInput: SavedSearchInput = {
  q: 'MacBook Air',
  category: 'laptop',
  condition: 'all',
  minPriceCentimes: null,
  maxPriceCentimes: 1_500_000,
  shops: [],
  sort: 'lowest',
}

function makeProduct(overrides: Partial<SavedProductInput> = {}): SavedProduct {
  const product = createSavedProduct({ ...productInput, ...overrides }, SAVED_AT)
  if (!product) throw new Error('Test product input is invalid.')
  return product
}

function makeSearch(overrides: Partial<SavedSearchInput> = {}): SavedSearch {
  const search = createSavedSearch({ ...searchInput, ...overrides }, SAVED_AT)
  if (!search) throw new Error('Test search input is invalid.')
  return search
}

function seedSaved(products: SavedProduct[] = [], searches: SavedSearch[] = []) {
  window.localStorage.setItem(
    SAVED_STORAGE_KEY,
    JSON.stringify({ version: 1, products, searches }),
  )
  reloadSavedStorageForTests()
}

function LocationEcho() {
  const location = useLocation()
  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>
}

function renderSaved(initial = '/saved') {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route
          path="/saved"
          element={
            <>
              <SavedPage />
              <LocationEcho />
            </>
          }
        />
        <Route path="*" element={<p>Other route</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  document.body.style.overflow = ''
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.style.overflow = ''
})

describe('SavedPage', () => {
  it('shows empty states, item counts and keyboard-operable tabs', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderSaved()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Saved on this device.',
    )
    expect(screen.getByText(/browser's local storage on this device only/i)).toBeInTheDocument()
    expect(screen.getByText('No saved products yet.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /search products/i })).toHaveAttribute(
      'href',
      '/#search',
    )

    const productsTab = screen.getByRole('tab', { name: /products/i })
    const searchesTab = screen.getByRole('tab', { name: /searches/i })
    expect(productsTab).toHaveTextContent('0')
    expect(searchesTab).toHaveTextContent('0')
    expect(productsTab).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel')).toHaveAttribute(
      'aria-labelledby',
      'saved-tab-products',
    )

    productsTab.focus()
    await user.keyboard('{ArrowRight}')

    expect(searchesTab).toHaveFocus()
    expect(searchesTab).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('No saved searches yet.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /start a search/i })).toHaveAttribute(
      'href',
      '/#search',
    )
    expect(screen.getByTestId('location')).toHaveTextContent('/saved?tab=searches')

    await user.keyboard('{Home}')
    expect(productsTab).toHaveFocus()
    expect(productsTab).toHaveAttribute('aria-selected', 'true')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows a saved product snapshot with a clear non-current-price warning and removes it', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    seedSaved([makeProduct()], [])

    renderSaved(`/saved?tab=products`)

    expect(screen.getByRole('tab', { name: /products/i })).toHaveTextContent('1')
    expect(screen.getByRole('tab', { name: /searches/i })).toHaveTextContent('0')

    const card = screen.getByRole('heading', { level: 3, name: 'iPhone 17' }).closest('article')!
    expect(card).toHaveTextContent('256 GB')
    expect(card).toHaveTextContent('New')
    expect(card).toHaveTextContent('9,990 MAD')
    expect(card).toHaveTextContent('Observed 31 Dec 2026, 11:00 UTC')
    expect(card).toHaveTextContent('Saved 31 Dec 2026, 12:45 UTC')
    expect(card).toHaveTextContent(/saved price snapshot only — not a current verified price/i)

    expect(within(card).getByRole('link', { name: /view product details/i })).toHaveAttribute(
      'href',
      `/product/${encodeURIComponent('iPhone 17|256 GB|new')}?category=phone`,
    )

    await user.click(
      within(card).getByRole('button', {
        name: 'Remove iPhone 17 256 GB (new) from saved items',
      }),
    )

    expect(screen.queryByRole('heading', { level: 3, name: 'iPhone 17' })).not.toBeInTheDocument()
    expect(screen.getByText('No saved products yet.')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /products/i })).toHaveTextContent('0')
    expect(
      screen.getByText('iPhone 17 256 GB (new) removed from saved items.'),
    ).toBeInTheDocument()
    expect(JSON.parse(window.localStorage.getItem(SAVED_STORAGE_KEY) ?? '{}').products).toEqual(
      [],
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows saved searches with every filter, a repeat link and removal', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    seedSaved([], [makeSearch(), makeSearch(secondSearchInput)])

    renderSaved('/saved?tab=searches')

    expect(screen.getByRole('tab', { name: /products/i })).toHaveTextContent('0')
    expect(screen.getByRole('tab', { name: /searches/i })).toHaveTextContent('2')

    const phoneCard = screen
      .getByRole('heading', { level: 3, name: '“iPhone 17”' })
      .closest('article')!
    expect(phoneCard).toHaveTextContent('Smartphones')
    expect(phoneCard).toHaveTextContent('New')
    expect(phoneCard).toHaveTextContent('9,000 MAD – 11,000 MAD')
    expect(phoneCard).toHaveTextContent('Atlas, Rif')
    expect(phoneCard).toHaveTextContent('Highest price first')
    expect(phoneCard).toHaveTextContent('Saved 31 Dec 2026, 12:45 UTC')
    expect(within(phoneCard).getByRole('link', { name: /repeat search/i })).toHaveAttribute(
      'href',
      '/search?q=iPhone+17&category=phone&condition=new&min=9000&max=11000&shop=Atlas&shop=Rif&sort=highest',
    )

    const laptopCard = screen
      .getByRole('heading', { level: 3, name: '“MacBook Air”' })
      .closest('article')!
    expect(laptopCard).toHaveTextContent('Laptops')
    expect(laptopCard).toHaveTextContent('All conditions')
    expect(laptopCard).toHaveTextContent('Up to 15,000 MAD')
    expect(laptopCard).toHaveTextContent('All shops')
    expect(laptopCard).toHaveTextContent('Lowest price first')
    expect(within(laptopCard).getByRole('link', { name: /repeat search/i })).toHaveAttribute(
      'href',
      '/search?q=MacBook+Air&category=laptop&condition=all&max=15000',
    )

    await user.click(
      within(phoneCard).getByRole('button', {
        name: 'Remove search for “iPhone 17” from saved items',
      }),
    )

    expect(phoneCard).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: '“MacBook Air”' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /searches/i })).toHaveTextContent('1')
    expect(
      screen.getByText('Saved search for “iPhone 17” removed.'),
    ).toBeInTheDocument()
    expect(JSON.parse(window.localStorage.getItem(SAVED_STORAGE_KEY) ?? '{}').searches).toHaveLength(
      1,
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('cancels clear-all with Escape and clears only after confirmation', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    seedSaved([makeProduct()], [makeSearch()])

    renderSaved()
    const clearButton = screen.getByRole('button', { name: /^clear all$/i })
    await user.click(clearButton)

    let dialog = screen.getByRole('alertdialog', { name: /clear all saved items/i })
    expect(dialog).toHaveTextContent('1 saved product and 1 saved search')
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus()
    expect(document.body.style.overflow).toBe('hidden')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(clearButton).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
    expect(screen.getByRole('heading', { level: 3, name: 'iPhone 17' })).toBeInTheDocument()

    await user.click(clearButton)
    dialog = screen.getByRole('alertdialog', { name: /clear all saved items/i })
    await user.click(within(dialog).getByRole('button', { name: /^clear all$/i }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByText('No saved products yet.')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /products/i })).toHaveTextContent('0')
    expect(screen.getByRole('tab', { name: /searches/i })).toHaveTextContent('0')
    expect(
      screen.getByText('All saved items were removed from this device.'),
    ).toBeInTheDocument()
    expect(window.localStorage.getItem(SAVED_STORAGE_KEY)).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('warns about corrupted storage and still shows valid saved entries', () => {
    seedSaved([makeProduct()], [])
    window.localStorage.setItem(
      SAVED_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        products: [makeProduct(), { id: 'broken' }, 'junk'],
        searches: [],
      }),
    )
    reloadSavedStorageForTests()

    renderSaved()

    expect(screen.getByText(/some saved data.*could not be read/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'iPhone 17' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /products/i })).toHaveTextContent('1')
  })

  it('explains unavailable browser storage without crashing', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')

    try {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('Storage is blocked.', 'SecurityError')
        },
      })
      reloadSavedStorageForTests()

      renderSaved()

      expect(screen.getByRole('alert')).toHaveTextContent(
        /browser storage is blocked or unavailable/i,
      )
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        'Saved on this device.',
      )
      expect(screen.getByText('No saved products yet.')).toBeInTheDocument()
      expect(fetchMock).not.toHaveBeenCalled()
    } finally {
      if (descriptor) {
        Object.defineProperty(window, 'localStorage', descriptor)
      }
      reloadSavedStorageForTests()
    }
  })

  it('synchronizes saved items when another browser tab updates storage', async () => {
    const user = userEvent.setup()
    renderSaved()

    expect(screen.getByText('No saved products yet.')).toBeInTheDocument()

    act(() => {
      seedSaved([makeProduct()], [makeSearch()])
      window.dispatchEvent(
        new StorageEvent('storage', { key: SAVED_STORAGE_KEY }),
      )
    })

    expect(screen.getByRole('heading', { level: 3, name: 'iPhone 17' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /products/i })).toHaveTextContent('1')
    expect(screen.getByRole('tab', { name: /searches/i })).toHaveTextContent('1')

    await user.click(screen.getByRole('tab', { name: /searches/i }))
    expect(
      screen.getByRole('heading', { level: 3, name: '“iPhone 17”' }),
    ).toBeInTheDocument()

    act(() => {
      seedSaved([], [])
      window.dispatchEvent(
        new StorageEvent('storage', { key: SAVED_STORAGE_KEY }),
      )
    })

    await waitFor(() => {
      expect(screen.getByText('No saved searches yet.')).toBeInTheDocument()
    })
    expect(screen.getByRole('tab', { name: /products/i })).toHaveTextContent('0')
    expect(screen.getByRole('tab', { name: /searches/i })).toHaveTextContent('0')
  })
})
