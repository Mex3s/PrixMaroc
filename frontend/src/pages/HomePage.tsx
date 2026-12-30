import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { CategoryShowcase } from '../components/home/CategoryShowcase'
import { HeroSection } from '../components/home/HeroSection'
import { HowItWorks } from '../components/home/HowItWorks'
import { FeaturedProductsSection } from '../components/products/FeaturedProductsSection'
import { usePageTitle } from '../hooks/usePageTitle'

export default function HomePage() {
  usePageTitle('PrixMaroc — Compare electronics prices in Morocco')
  const location = useLocation()

  // #search comes from the header search button; other hashes are normal
  // in-page anchors such as #how-it-works from the footer.
  useEffect(() => {
    const id = location.hash.slice(1)
    if (!id) {
      return
    }

    const frame = window.requestAnimationFrame(() => {
      const target = document.getElementById(id)
      if (!target) {
        return
      }

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      target.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: id === 'search' ? 'center' : 'start',
      })

      if (id === 'search') {
        const input = document.getElementById('home-search')
        if (input instanceof HTMLInputElement) {
          input.focus({ preventScroll: true })
        }
      }
    })

    return () => window.cancelAnimationFrame(frame)
  }, [location.hash, location.key])

  return (
    <>
      <HeroSection />
      <CategoryShowcase />
      <FeaturedProductsSection />
      <HowItWorks />
    </>
  )
}
