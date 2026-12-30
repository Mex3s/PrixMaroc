import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../hooks/usePageTitle'

/** Review gate for Phase 3. Saved-search persistence arrives in Phase 6. */
export default function SavedPendingPage() {
  usePageTitle('Saved searches · PrixMaroc')

  return (
    <section className="bg-paper text-ink">
      <div className="shell py-16 md:py-24">
        <div className="max-w-3xl">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="h-1.5 w-1.5 bg-accent" />
            <span className="tech-label text-muted">Saved searches · Phase 6 review gate</span>
          </div>

          <h1 className="mt-6 font-display text-[clamp(2.4rem,5.8vw,4.8rem)] font-semibold uppercase leading-[0.92] tracking-[-0.05em]">
            Saved searches
            <br />
            arrive in Phase 6.
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-ink/65">
            The route is ready. In the next build, saved searches will be stored locally in this
            browser with <code className="rounded-[3px] bg-white px-1.5 py-0.5 font-mono text-[13px] text-ink">localStorage</code>{' '}
            until backend persistence is implemented. Repeating a saved search will run it again; it
            will not reopen a frozen historical snapshot.
          </p>

          <div className="mt-10 grid gap-px overflow-hidden rounded-[4px] border border-line bg-line sm:grid-cols-2">
            <div className="bg-white p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Planned</p>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">
                Save a search, view saved searches, repeat a query and delete an entry.
              </p>
            </div>
            <div className="bg-white p-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Not yet included</p>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">
                No search is saved in this build and no backend storage is simulated.
              </p>
            </div>
          </div>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/" className="btn btn-dark">
              <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
              Back to homepage
            </Link>
            <Link to="/#search" className="btn btn-outline">
              Search another product
              <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
