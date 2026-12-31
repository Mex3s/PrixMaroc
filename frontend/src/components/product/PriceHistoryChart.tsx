import { Suspense, lazy, useMemo } from 'react'
import type { HistoryObservation } from '../../types/api'
import { buildPriceHistory } from '../../utils/priceHistory'

export { HistoryTooltip } from './HistoryTooltip'

// Recharts is the heaviest dependency in the app. It is only fetched when a
// product actually has recorded observations to plot.
const PriceHistoryRecharts = lazy(() => import('./PriceHistoryRecharts'))

interface PriceHistoryChartProps {
  observations: readonly HistoryObservation[]
}

function ChartLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="overflow-hidden rounded-[4px] border border-line bg-white"
    >
      <div className="border-b border-line bg-paper/40 px-4 py-4 md:px-6">
        <p className="tech-label text-[10px] text-muted">Preparing chart…</p>
      </div>
      <div aria-hidden="true" className="px-4 pb-5 pt-4 md:px-6 md:pb-6">
        <div className="h-[290px] w-full animate-pulse rounded-[2px] bg-paper/70 sm:h-[340px]" />
      </div>
    </div>
  )
}

export function PriceHistoryChart({ observations }: PriceHistoryChartProps) {
  const empty = useMemo(
    () => buildPriceHistory(observations).observationCount === 0,
    [observations],
  )

  if (empty) {
    return (
      <div className="rounded-[4px] border border-line bg-white p-6 md:p-8">
        <p className="tech-label text-[10px] text-muted">No recorded points</p>
        <h3 className="mt-3 font-display text-2xl font-semibold tracking-[-0.035em] text-ink">
          No price history yet.
        </h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/65">
          Re-run a search for this variant later to record another observation. Nothing is drawn
          here until a real reading exists.
        </p>
      </div>
    )
  }

  return (
    <Suspense fallback={<ChartLoadingFallback />}>
      <PriceHistoryRecharts observations={observations} />
    </Suspense>
  )
}
