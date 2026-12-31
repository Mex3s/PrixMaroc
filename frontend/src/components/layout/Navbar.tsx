import { Menu, Search, X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { NAV_CATEGORIES } from '../../data/categories'
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock'
import { useSavedItems } from '../../hooks/useSavedItems'
import { Logo } from '../ui/Logo'

const desktopLinkClass =
  "relative py-2 text-sm font-medium tracking-[-0.005em] text-paper/75 transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-accent after:content-[''] after:transition-transform after:duration-200 after:ease-signal hover:text-paper hover:after:scale-x-100"

export function Navbar() {
  const location = useLocation()
  const savedItems = useSavedItems()
  const savedCount =
    savedItems.data.products.length + savedItems.data.searches.length
  const savedAriaLabel =
    savedCount > 0 ? `Saved items, ${savedCount} saved` : 'Saved items'
  const [menu, setMenu] = useState({ open: false, locationKey: location.key })
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const menuPanelRef = useRef<HTMLDivElement>(null)

  // A navigation to another URL closes the panel without a setState-in-effect.
  const isOpen = menu.open && menu.locationKey === location.key

  useBodyScrollLock(isOpen)

  useEffect(() => {
    const panel = menuPanelRef.current

    if (!isOpen || !panel) {
      return
    }

    const focusable = Array.from(panel.querySelectorAll<HTMLElement>('a[href]'))
    const firstLink = focusable[0]
    const lastLink = focusable[focusable.length - 1]
    const menuButton = menuButtonRef.current

    firstLink?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenu({ open: false, locationKey: location.key })
        menuButtonRef.current?.focus()
        return
      }

      if (event.key !== 'Tab' || !firstLink || !lastLink || !menuButton) {
        return
      }

      const active = document.activeElement

      if (event.shiftKey) {
        if (active === firstLink || active === panel) {
          event.preventDefault()
          menuButton.focus()
        } else if (active === menuButton) {
          event.preventDefault()
          lastLink.focus()
        }
      } else if (active === lastLink) {
        event.preventDefault()
        menuButton.focus()
      } else if (active === menuButton) {
        event.preventDefault()
        firstLink.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, location.key])

  function toggleMenu() {
    setMenu({ open: !isOpen, locationKey: location.key })
  }

  function closeMenu() {
    setMenu({ open: false, locationKey: location.key })
  }

  return (
    <header className="theme-dark sticky top-0 z-50 border-b border-line-dark bg-ink">
      <div className="shell flex h-[var(--header-height)] items-center justify-between gap-4">
        <Logo onClick={closeMenu} />

        <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex xl:gap-8">
          {NAV_CATEGORIES.map((item) => (
            <Link key={item.category} to={item.href} className={desktopLinkClass}>
              {item.label}
            </Link>
          ))}
          <NavLink
            to="/saved"
            aria-label={savedAriaLabel}
            className={({ isActive }) => `${desktopLinkClass} ${isActive ? 'text-paper after:scale-x-100' : ''}`}
          >
            <span className="inline-flex items-center gap-1.5">
              Saved
              {savedCount > 0 && (
                <span
                  aria-hidden="true"
                  className="inline-flex min-w-5 items-center justify-center rounded-[3px] bg-accent px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-ink"
                >
                  {savedCount}
                </span>
              )}
            </span>
          </NavLink>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/#search"
            aria-label="Search PrixMaroc"
            title="Search"
            className="hidden h-10 w-10 items-center justify-center rounded-[4px] border border-line-dark text-paper/80 transition-colors hover:border-paper/50 hover:text-paper sm:inline-flex"
          >
            <Search size={17} strokeWidth={1.75} aria-hidden="true" />
          </Link>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={toggleMenu}
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[4px] border border-line-dark text-paper transition-colors hover:border-paper/50 lg:hidden"
          >
            {isOpen ? (
              <X size={20} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {isOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={closeMenu}
            className="menu-backdrop fixed inset-0 top-[var(--header-height)] z-30 bg-ink/50 backdrop-blur-[2px] lg:hidden"
          />
          <div
            ref={menuPanelRef}
            id="mobile-navigation"
            className="menu-panel fixed inset-x-0 top-[var(--header-height)] z-40 flex h-[calc(100dvh-var(--header-height))] flex-col overflow-y-auto overscroll-contain border-t border-line-dark bg-ink lg:hidden"
          >
            <nav aria-label="Mobile primary" className="shell flex flex-1 flex-col py-3">
              <ul>
                {NAV_CATEGORIES.map((item, index) => (
                  <li
                    key={item.category}
                    className="menu-item"
                    style={{ '--menu-index': index } as CSSProperties}
                  >
                    <Link
                      to={item.href}
                      onClick={closeMenu}
                      className="group/link flex items-baseline justify-between gap-4 border-b border-line-dark py-4 font-display text-[1.75rem] font-semibold uppercase leading-none tracking-[-0.035em] text-paper transition-colors hover:text-accent"
                    >
                      <span className="inline-flex items-baseline gap-3">
                        <span
                          aria-hidden="true"
                          className="font-mono text-[10px] font-normal tracking-[0.14em] text-paper/45 transition-colors group-hover/link:text-accent"
                        >
                          0{index + 1}
                        </span>
                        {item.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className="font-mono text-[10px] font-normal uppercase tracking-[0.14em] text-paper/50 transition-transform duration-200 ease-signal group-hover/link:translate-x-1"
                      >
                        Explore
                      </span>
                    </Link>
                  </li>
                ))}
                <li
                  className="menu-item"
                  style={{ '--menu-index': NAV_CATEGORIES.length } as CSSProperties}
                >
                  <NavLink
                    to="/saved"
                    onClick={closeMenu}
                    aria-label={savedAriaLabel}
                    className="group/link flex items-baseline justify-between gap-4 border-b border-line-dark py-4 font-display text-[1.75rem] font-semibold uppercase leading-none tracking-[-0.035em] text-paper transition-colors hover:text-accent"
                  >
                    <span>Saved</span>
                    <span
                      aria-hidden="true"
                      className="font-mono text-[10px] font-normal tracking-[0.14em] text-paper/60"
                    >
                      {savedCount} saved
                    </span>
                  </NavLink>
                </li>
              </ul>

              <Link
                to="/#search"
                onClick={closeMenu}
                className="menu-item btn btn-primary mt-6 w-full"
                style={{ '--menu-index': NAV_CATEGORIES.length + 1 } as CSSProperties}
              >
                <Search size={16} strokeWidth={2} aria-hidden="true" />
                Search products
              </Link>

              <div
                className="menu-item mt-auto pt-10"
                style={{ '--menu-index': NAV_CATEGORIES.length + 2 } as CSSProperties}
              >
                <p className="flex flex-wrap items-center justify-between gap-2 border-t border-line-dark pb-2 pt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">
                  <span className="inline-flex items-center gap-2">
                    <span aria-hidden="true" className="h-1.5 w-1.5 bg-accent" />
                    Demo mode
                  </span>
                  <span>Fictional catalogue data</span>
                </p>
              </div>
            </nav>
          </div>
        </>
      )}
    </header>
  )
}
