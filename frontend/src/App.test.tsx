import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

function openAt(path: string) {
  window.history.replaceState({}, '', path)
  return render(<App />)
}

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState({}, '', '/')
})

describe('App routes and shared layout', () => {
  it('wraps the homepage in the site layout with navigation and footer', () => {
    openAt('/')

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    const footer = screen.getByRole('contentinfo')
    expect(footer).toHaveTextContent('PrixMaroc')
    expect(footer).toHaveTextContent('Demo mode')
    expect(footer).toHaveTextContent('Group 8 — Master IPS')
    expect(footer).toHaveTextContent('Mohammed V University')
    expect(footer).toHaveTextContent('Faculty of Sciences Rabat')
    expect(footer).toHaveTextContent('No live retailer is connected')
    expect(document.title).toBe('PrixMaroc — Compare electronics prices in Morocco')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('shows the Phase 4 review gate with the passed search contract and makes no request', () => {
    openAt('/search?q=ThinkPad+T14&category=laptop&condition=used')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/search is wired/i)
    const main = screen.getByRole('main')
    expect(main).toHaveTextContent('Phase 4 review gate')
    expect(main).toHaveTextContent('ThinkPad T14')
    expect(main).toHaveTextContent('Laptops')
    expect(main).toHaveTextContent('Used')
    expect(main).toHaveTextContent(/no price observations were recorded/i)
    expect(document.title).toBe('Search · PrixMaroc')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('explains an invalid search query without contacting the backend', () => {
    openAt('/search?q=---&category=phone&condition=all')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/another look/i)
    expect(screen.getByRole('main')).toHaveTextContent(
      'Enter a model name or number (for example, iPhone 17). No request was sent to the backend',
    )
    expect(fetch).not.toHaveBeenCalled()
  })

  it('shows the Phase 6 saved-search placeholder instead of fake saved data', () => {
    openAt('/saved')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/arrive in phase 6/i)
    expect(screen.getByRole('main')).toHaveTextContent('localStorage')
    expect(screen.getByRole('main')).toHaveTextContent('No search is saved in this build')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('renders a not-found page for unknown routes', () => {
    openAt('/not-a-real-page')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/no such\s*page/i)
    expect(screen.getByRole('link', { name: /back to homepage/i })).toHaveAttribute('href', '/')
    expect(fetch).not.toHaveBeenCalled()
  })
})
