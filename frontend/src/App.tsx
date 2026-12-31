import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { SiteLayout } from './components/layout/SiteLayout'
import HomePage from './pages/HomePage'
import NotFoundPage from './pages/NotFoundPage'
import SavedPage from './pages/SavedPage'
import SearchResultsPage from './pages/SearchResultsPage'

// The product detail route (and its Recharts dependency) is split out of the
// initial bundle so the homepage/search/saved flows stay light.
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'))

function RouteLoading() {
  return (
    <section className="bg-paper text-ink" aria-busy="true">
      <div className="shell py-8 md:py-12">
        <p role="status" className="tech-label text-[10px] text-muted">
          Loading product details…
        </p>
        <div
          aria-hidden="true"
          className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-8"
        >
          <div className="min-h-[20rem] animate-pulse rounded-[4px] border border-line bg-white">
            <div className="m-6 h-[calc(100%-3rem)] rounded-[4px] bg-paper/70" />
          </div>
          <div className="flex flex-col justify-center gap-4 rounded-[4px] border border-line bg-white p-6 md:p-7">
            <div className="h-3 w-28 animate-pulse rounded-[2px] bg-paper" />
            <div className="h-12 w-2/3 animate-pulse rounded-[2px] bg-paper" />
            <div className="h-4 w-1/3 animate-pulse rounded-[2px] bg-paper" />
            <div className="h-px w-full bg-line" />
            <div className="h-12 w-1/2 animate-pulse rounded-[2px] bg-paper" />
            <div className="h-16 w-full animate-pulse rounded-[2px] bg-paper/70" />
          </div>
        </div>
      </div>
    </section>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path="search" element={<SearchResultsPage />} />
          <Route
            path="product/:key"
            element={
              <Suspense fallback={<RouteLoading />}>
                <ProductDetailPage />
              </Suspense>
            }
          />
          <Route path="saved" element={<SavedPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
