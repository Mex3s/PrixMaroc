import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../hooks/usePageTitle'

export default function NotFoundPage() {
  usePageTitle('Page not found · PrixMaroc')

  return (
    <section className="bg-paper text-ink">
      <div className="shell py-20 md:py-32">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-[0.14em] text-ink">
            <span aria-hidden="true" className="h-1.5 w-1.5 bg-accent" />
            404 / NOT FOUND
          </p>
          <h1 className="mt-5 font-display text-[clamp(2.6rem,6.5vw,5.5rem)] font-semibold uppercase leading-[0.9] tracking-[-0.055em]">
            No such
            <br />
            page.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-ink/65">
            The address does not match a route in this PrixMaroc build. Return to the homepage to
            continue browsing.
          </p>
          <Link to="/" className="btn btn-dark mt-8">
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
            Back to homepage
          </Link>
        </div>
      </div>
    </section>
  )
}
