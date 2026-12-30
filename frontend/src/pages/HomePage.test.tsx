import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FEATURED_DEMO_PRODUCTS } from '../data/demoCatalog'
import { buildCategoryUrl, buildSearchUrl } from '../utils/search'
import HomePage from './HomePage'

function renderHomePage() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <HomePage />
    </MemoryRouter>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('HomePage', () => {
  it('renders the complete review homepage without calling the API', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    renderHomePage()

    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading).toHaveTextContent(/compare\s*smarter\.\s*pay less\./i)

    // Search access: input, category select, submit button and example queries.
    expect(screen.getByRole('search', { name: /search the demo catalogue/i })).toBeInTheDocument()
    expect(screen.getByLabelText('Product or model')).toHaveValue('')
    expect(screen.getByLabelText('Category')).toHaveValue('phone')
    expect(screen.getByRole('button', { name: /compare prices/i })).toBeInTheDocument()
    for (const example of ['iPhone 17', 'Galaxy S25', 'ThinkPad T14', '55DU7000']) {
      expect(screen.getByRole('button', { name: `Use example search: ${example}` })).toBeInTheDocument()
    }

    // Hero snapshot is visibly labelled as static demo data.
    expect(screen.getByText('Static CSV snapshot')).toBeInTheDocument()
    expect(screen.getByText('No API request on page view')).toBeInTheDocument()
    const hero = screen.getByRole('region', { name: /compare\s*smarter/i })
    expect(within(hero).getByText('9,990 MAD')).toBeInTheDocument()

    // Three editorial category entries.
    expect(screen.getByRole('heading', { level: 2, name: /three categories/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: /smart\s*phones/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Laptops' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: /tele\s*visions/i })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Explore smartphones' })).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Explore laptops' })).toHaveAttribute(
      'href',
      buildCategoryUrl('laptop'),
    )
    expect(screen.getAllByRole('link', { name: 'Explore televisions' })).toHaveLength(2)

    // Featured variants use the static snapshot and pass precise queries.
    for (const product of FEATURED_DEMO_PRODUCTS) {
      const conditionLabel = product.condition === 'new' ? 'new' : 'used'
      const expectedHref = buildSearchUrl({
        q: product.query,
        category: product.category,
        condition: product.condition,
      })
      const link = screen.getByRole('link', {
        name: `Compare prices for ${product.name} ${product.variant}, ${conditionLabel}`,
      })
      expect(link).toHaveAttribute('href', expectedHref)
    }
    expect(screen.getByText('No API call on page load')).toBeInTheDocument()

    // How it works.
    expect(screen.getByRole('heading', { level: 2, name: /three steps/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Search' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Compare' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: 'Choose your retailer' })).toBeInTheDocument()

    expect(fetchMock).not.toHaveBeenCalled()
  })
})
