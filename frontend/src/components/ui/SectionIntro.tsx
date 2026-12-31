import type { ReactNode } from 'react'
import { Reveal } from './Reveal'

interface SectionIntroProps {
  headingId?: string
  index: string
  label: string
  title: ReactNode
  description: ReactNode
  tone?: 'light' | 'dark'
}

/** Shared section masthead: index, technical label, display title, summary. */
export function SectionIntro({
  headingId,
  index,
  label,
  title,
  description,
  tone = 'light',
}: SectionIntroProps) {
  const isDark = tone === 'dark'

  return (
    <Reveal>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 bg-accent" />
        <span
          className={`font-mono text-xs font-medium tracking-[0.14em] ${isDark ? 'text-accent' : 'text-ink'}`}
        >
          {index}
        </span>
        <span aria-hidden="true" className={`h-px w-7 ${isDark ? 'bg-paper/25' : 'bg-ink/20'}`} />
        <span className={`tech-label ${isDark ? 'text-paper/55' : 'text-muted'}`}>{label}</span>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-8">
        <h2
          id={headingId}
          className={`font-display text-[clamp(2.25rem,5vw,4.75rem)] font-semibold uppercase leading-[0.92] tracking-[-0.05em] lg:col-span-7 ${
            isDark ? 'text-paper' : 'text-ink'
          }`}
        >
          {title}
        </h2>
        <p
          className={`max-w-md text-[15px] leading-relaxed md:text-base lg:col-span-5 lg:justify-self-end ${
            isDark ? 'text-paper/60' : 'text-ink/65'
          }`}
        >
          {description}
        </p>
      </div>
    </Reveal>
  )
}
