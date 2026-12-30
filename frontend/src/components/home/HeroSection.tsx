import { HomeSearchForm } from '../search/HomeSearchForm'
import { HeroDeviceStage } from './HeroDeviceStage'

export function HeroSection() {
  return (
    <section aria-labelledby="hero-heading" className="theme-dark relative overflow-hidden bg-ink text-paper">
      <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0" />

      <div className="shell relative grid gap-10 pb-14 pt-8 sm:pt-10 md:pb-16 md:pt-14 lg:grid-cols-12 lg:items-center lg:gap-8 lg:pb-20 lg:pt-16 xl:gap-12">
        <div className="min-w-0 lg:col-span-8 xl:col-span-7">
          <div className="reveal flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="inline-flex items-center gap-2 rounded-[4px] border border-line-dark bg-ink-raised px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-paper/70">
              <span aria-hidden="true" className="h-1.5 w-1.5 bg-accent" />
              Demo catalogue · Morocco
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">
              MAD / Like-for-like
            </span>
          </div>

          <h1
            id="hero-heading"
            className="reveal reveal-1 mt-6 font-display text-[clamp(2.75rem,7.1vw,6.75rem)] font-bold uppercase leading-[0.86] tracking-[-0.06em] text-paper"
          >
            <span className="block">Compare</span>
            <span className="block">Smarter.</span>
            <span className="block text-accent">Pay less.</span>
          </h1>

          <p className="reveal reveal-2 mt-6 max-w-xl text-base leading-relaxed text-paper/70 md:text-lg">
            Compare electronics prices across Moroccan retailers and find the right offer for your
            budget.
          </p>

          <div className="reveal reveal-3 mt-8 max-w-2xl">
            <HomeSearchForm />
          </div>
        </div>

        <div className="reveal reveal-4 min-w-0 lg:col-span-4 xl:col-span-5">
          <HeroDeviceStage />
        </div>
      </div>
    </section>
  )
}
