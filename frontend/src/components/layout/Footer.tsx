import { Link } from 'react-router-dom'
import { NAV_CATEGORIES } from '../../data/categories'
import { Logo } from '../ui/Logo'

const footerLinkClass =
  'text-sm text-paper/70 underline-offset-4 transition-colors hover:text-paper hover:underline hover:decoration-accent hover:decoration-2'

export function Footer() {
  return (
    <footer className="theme-dark border-t border-line-dark bg-ink text-paper">
      <div className="shell py-14 md:py-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <Logo />
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-paper/65">
              A Moroccan electronics price comparison platform. PrixMaroc groups like-for-like
              variants, ranks offers by price and records observations when a search is run.
            </p>

            <div className="mt-6 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[4px] border border-line-dark bg-ink-raised px-3 py-2.5">
              <span className="inline-flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-success-bright">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success-bright" />
                Demo mode
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-paper/60">
                Fictional shops · No live retailers
              </span>
            </div>
          </div>

          <nav aria-label="Footer" className="lg:col-span-2 lg:col-start-7">
            <h2 className="tech-label text-paper/60">Explore</h2>
            <ul className="mt-5 space-y-3">
              {NAV_CATEGORIES.map((item) => (
                <li key={item.category}>
                  <Link to={item.href} className={footerLinkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/saved" className={footerLinkClass}>
                  Saved searches
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className={footerLinkClass}>
                  How it works
                </Link>
              </li>
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <h2 className="tech-label text-paper/60">Academic project</h2>
            <dl className="mt-5 space-y-4 text-sm">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/60">Team</dt>
                <dd className="mt-1 text-paper/80">Group 8 — Master IPS</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/60">
                  Institution
                </dt>
                <dd className="mt-1 text-paper/80">
                  Mohammed V University
                  <br />
                  Faculty of Sciences Rabat
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-paper/60">Context</dt>
                <dd className="mt-1 text-paper/80">Software engineering project · 2026–2027</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-12 grid gap-6 border-t border-line-dark pt-7 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-8">
            <h2 className="tech-label text-accent">Data accuracy</h2>
            <p className="mt-3 max-w-3xl text-[13px] leading-relaxed text-paper/65">
              PrixMaroc is a local academic prototype. No live retailer is connected. In demo mode,
              shops, products and prices are fictional and must not be treated as real market prices.
              Price history consists only of observations recorded when a search is run; it is not a
              verified 30-day market record or evidence that a price is currently available.
            </p>
          </div>
          <div className="text-[13px] leading-relaxed text-paper/60 lg:col-span-4 lg:text-right">
            <p>© 2026 PrixMaroc · Academic prototype</p>
            <p className="mt-1">Not affiliated with any retailer or manufacturer.</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
