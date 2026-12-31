import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

interface RevealProps {
  children: ReactNode
  /** Extra classes applied to the wrapper (layout/spacing only). */
  className?: string
  /** Stagger delay in ms (capped so long grids never wait too long). */
  delay?: number
  /** Render as another element when the wrapper would break semantics. */
  as?: 'div' | 'li' | 'section' | 'article'
  /** Inline style merged with the CSS custom property. */
  style?: CSSProperties
}

/**
 * Scroll-triggered reveal using IntersectionObserver.
 *
 * - Adds `.is-revealed` the first time the element enters the viewport.
 * - Never hides content permanently: without IO support, or when reduced
 *   motion is requested, content is visible immediately.
 * - Unobserves after the first reveal so scrolling has no ongoing cost.
 */
export function Reveal({ children, className = '', delay = 0, as = 'div', style }: RevealProps) {
  const Tag = as
  const ref = useRef<HTMLElement | null>(null)
  const [revealed, setRevealed] = useState(() => {
    if (typeof window === 'undefined') {
      return true
    }
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return reduceMotion || typeof IntersectionObserver !== 'function'
  })

  useEffect(() => {
    const node = ref.current
    if (!node || revealed) {
      return
    }

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion || typeof IntersectionObserver !== 'function') {
      // Both fallbacks were handled in the initial state; nothing to observe.
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true)
            observer.disconnect()
            break
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [revealed])

  const mergedStyle = {
    ...style,
    '--motion-delay': `${Math.min(delay, 360)}ms`,
  } as CSSProperties

  return (
    <Tag
      // The union of intrinsic elements shares the HTMLElement shape here.
      ref={ref as never}
      className={`reveal-on-scroll ${revealed ? 'is-revealed' : ''} ${className}`.trim()}
      style={mergedStyle}
      data-revealed={revealed ? 'true' : 'false'}
    >
      {children}
    </Tag>
  )
}
