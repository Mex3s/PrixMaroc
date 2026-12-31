import { ArrowLeftRight, Search, Store, type LucideIcon } from 'lucide-react'
import { Reveal } from '../ui/Reveal'
import { SectionIntro } from '../ui/SectionIntro'

interface Step {
  number: string
  title: string
  copy: string
  icon: LucideIcon
}

const STEPS: readonly Step[] = [
  {
    number: '01',
    title: 'Search',
    copy: 'Choose a category and enter a model name or number. PrixMaroc looks for comparable variants, not loosely similar products.',
    icon: Search,
  },
  {
    number: '02',
    title: 'Compare',
    copy: 'Offers from each available catalogue appear together, sorted from lowest to highest. Every tie for the lowest price is marked as lowest.',
    icon: ArrowLeftRight,
  },
  {
    number: '03',
    title: 'Choose your retailer',
    copy: 'Review the retailer and product title, inspect recorded price observations and open the original listing only when a verified link exists.',
    icon: Store,
  },
]

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="theme-dark border-y border-line-dark bg-ink-raised text-paper"
    >
      <div className="shell py-20 md:py-28 lg:py-32">
        <SectionIntro
          tone="dark"
          headingId="how-it-works-heading"
          index="03"
          label="How it works"
          title={
            <>
              Three steps.
              <br />
              No noise.
            </>
          }
          description="From a model name to a retailer offer, PrixMaroc keeps the path short and the comparison like-for-like."
        />

        <ol className="mt-12 grid border-t border-line-dark md:mt-16 lg:grid-cols-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon
            const isFirst = index === 0
            const isLast = index === STEPS.length - 1

            return (
              <Reveal
                as="li"
                key={step.number}
                delay={index * 90}
                className={`relative pt-7 md:pt-9 ${
                  isFirst
                    ? 'lg:pr-8 xl:pr-12'
                    : `mt-8 border-t border-line-dark lg:mt-0 lg:border-l lg:border-t-0 ${
                        isLast ? 'lg:pl-8 lg:pr-0 xl:pl-12' : 'lg:px-8 xl:px-12'
                      }`
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-sm font-medium tracking-[0.14em] text-accent">
                    {step.number}
                  </span>
                  <Icon size={21} strokeWidth={1.5} aria-hidden="true" className="text-paper/35" />
                </div>

                <h3 className="mt-10 font-display text-[clamp(1.85rem,3.1vw,2.8rem)] font-semibold uppercase leading-[0.95] tracking-[-0.04em] text-paper">
                  {step.title}
                </h3>
                <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-paper/60">{step.copy}</p>
              </Reveal>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
