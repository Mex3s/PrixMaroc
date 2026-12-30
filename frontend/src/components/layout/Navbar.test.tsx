import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { Navbar } from './Navbar'

function renderNavbar() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Navbar />
    </MemoryRouter>,
  )
}

describe('Navbar', () => {
  it('renders the primary category links, saved searches and search access', () => {
    renderNavbar()

    expect(screen.getByRole('link', { name: 'PRIX/MAROC — home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Smartphones' })).toHaveAttribute(
      'href',
      '/search?category=phone&condition=all',
    )
    expect(screen.getByRole('link', { name: 'Laptops' })).toHaveAttribute(
      'href',
      '/search?category=laptop&condition=all',
    )
    expect(screen.getByRole('link', { name: 'Televisions' })).toHaveAttribute(
      'href',
      '/search?category=TV&condition=all',
    )
    expect(screen.getByRole('link', { name: 'Saved searches' })).toHaveAttribute('href', '/saved')
    expect(screen.getByRole('link', { name: 'Search PrixMaroc' })).toHaveAttribute('href', '/#search')
  })

  it('opens the mobile panel, locks scrolling and closes on Escape with focus restored', async () => {
    const user = userEvent.setup()
    renderNavbar()

    const menuButton = screen.getByRole('button', { name: 'Open navigation menu' })
    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getAllByRole('link', { name: 'Smartphones' })).toHaveLength(1)

    await user.click(menuButton)

    expect(screen.getByRole('button', { name: 'Close navigation menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getAllByRole('link', { name: 'Smartphones' })).toHaveLength(2)
    expect(screen.getAllByRole('link', { name: 'Smartphones' })[1]).toHaveFocus()
    expect(screen.getByRole('link', { name: 'Search products' })).toHaveAttribute('href', '/#search')
    expect(document.body.style.overflow).toBe('hidden')

    await user.keyboard('{Escape}')

    expect(screen.getByRole('button', { name: 'Open navigation menu' })).toHaveFocus()
    expect(screen.getAllByRole('link', { name: 'Smartphones' })).toHaveLength(1)
    expect(document.body.style.overflow).toBe('')
  })
})
