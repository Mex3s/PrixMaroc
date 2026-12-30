import { Link } from 'react-router-dom'

interface LogoProps {
  className?: string
  onClick?: () => void
}

/** Original PRIX/MAROC wordmark. The slash is the single accent detail. */
export function Logo({ className = '', onClick }: LogoProps) {
  return (
    <Link
      to="/"
      onClick={onClick}
      aria-label="PRIX/MAROC — home"
      className={`group inline-flex shrink-0 items-baseline font-display text-[1.4rem] font-bold leading-none tracking-[-0.055em] text-paper md:text-[1.5rem] ${className}`}
    >
      <span>PRIX</span>
      <span
        aria-hidden="true"
        className="mx-[0.06em] inline-block font-medium text-accent transition-transform duration-200 ease-signal group-hover:translate-x-[1px] group-hover:-translate-y-[1px]"
      >
        /
      </span>
      <span className="font-medium">MAROC</span>
    </Link>
  )
}
