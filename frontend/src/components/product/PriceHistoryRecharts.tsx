import { useMemo, useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import type { HistoryObservation } from '../../types/api'
import { formatMad } from '../../utils/format'
import { buildPriceHistory } from '../../utils/priceHistory'
import { HistoryTooltip } from './HistoryTooltip'

interface PriceHistoryRechartsProps {
  observations: readonly HistoryObservation[]
}

/**
 * Recharts-powered chart body. Loaded on demand (only when real observations
 * exist) so the Recharts bundle never blocks the homepage, search or product
 * information; missing checks remain gaps (`connectNulls={false}`).
 */
export default function PriceHistoryRecharts({ observations }: PriceHistoryRechartsProps) {
  const reducedMotion = usePrefersReducedMotion()
  const summary = useMemo(() => buildPriceHistory(observations), [observations])
  const [hiddenSeries, setHiddenSeries] = useState<ReadonlySet<string>>(() => new Set())

  function toggleSeries(shop: string) {
    setHiddenSeries((previous) => {
      const next = new Set(previous)
      if (next.has(shop)) {
        next.delete(shop)
      } else if (next.size < summary.series.length - 1) {
        next.add(shop)
      }
      return next
    })
  }

  if (summary.observationCount === 0) {
    return null
  }

  const chartDescription = `Recorded price history chart for ${summary.shops.join(', ')} across ${summary.checkCount} recorded ${
    summary.checkCount === 1 ? 'check' : 'checks'
  }.`
  const visibleSeries = summary.series.filter((series) => !hiddenSeries.has(series.shop))
  const hiddenCount = summary.series.length - visibleSeries.length

  return (
    <div className="overflow-hidden rounded-[4px] border border-line bg-white">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-paper/40 px-4 py-4 md:px-6">
        <div>
          <p className="tech-label text-[10px] text-muted">Recorded observations (MAD) · UTC</p>
          <p className="mt-1.5 font-mono text-[11px] text-ink/65">
            {summary.observationCount} {summary.observationCount === 1 ? 'reading' : 'readings'} ·{' '}
            {summary.checkCount} {summary.checkCount === 1 ? 'check' : 'checks'} ·{' '}
            {summary.shops.length} {summary.shops.length === 1 ? 'retailer' : 'retailers'}
          </p>
        </div>
        <ul
          className="flex flex-wrap items-center gap-1.5"
          aria-label="Chart legend — toggle retailers"
        >
          {summary.series.map((series) => {
            const hidden = hiddenSeries.has(series.shop)
            return (
              <li key={series.shop}>
                <button
                  type="button"
                  onClick={() => toggleSeries(series.shop)}
                  aria-pressed={!hidden}
                  disabled={!hidden && visibleSeries.length === 1}
                  aria-label={`${series.shop} line${hidden ? ', hidden — show' : ' — hide'}`}
                  className={`inline-flex min-h-8 items-center gap-2 rounded-[4px] border px-2.5 text-xs font-medium transition-[border-color,background-color,opacity,transform] duration-200 ease-signal active:scale-[0.97] ${
                    hidden
                      ? 'border-line bg-white text-muted opacity-60 hover:opacity-100'
                      : 'border-ink/15 bg-white text-ink hover:border-ink/50'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: hidden ? 'transparent' : series.color,
                      boxShadow: hidden ? `inset 0 0 0 1.5px ${series.color}` : undefined,
                    }}
                  />
                  <span className={hidden ? 'line-through decoration-muted/60' : undefined}>
                    {series.shop}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="px-2 pb-5 pt-4 sm:px-4 md:px-6 md:pb-6">
        {summary.isSingleCheck && (
          <p className="mb-4 rounded-[4px] border border-line bg-paper/60 px-3.5 py-2.5 text-xs leading-relaxed text-ink/70">
            Only one recorded check so far. Future searches for this variant add more points; no
            prices are estimated or interpolated between checks.
          </p>
        )}

        <div
          className="h-[290px] w-full sm:h-[340px]"
          role="img"
          aria-label={chartDescription}
          data-testid="price-history-chart"
        >
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 720, height: 320 }}
          >
            <LineChart
              data={summary.rows}
              margin={{ top: 10, right: 14, bottom: 4, left: 0 }}
              accessibilityLayer
            >
              <CartesianGrid stroke="#dad9d4" strokeDasharray="3 5" vertical={false} />
              <XAxis
                dataKey="iso"
                tickFormatter={(iso: string) =>
                  summary.rows[0]?.iso.slice(0, 10) === summary.rows.at(-1)?.iso.slice(0, 10)
                    ? iso.slice(11, 19)
                    : iso.slice(5, 10)
                }
                padding={{ left: 4, right: 4 }}
                minTickGap={12}
                interval="preserveStartEnd"
                tickMargin={10}
                height={34}
                tick={{ fill: '#67665f', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                tickLine={false}
                axisLine={{ stroke: '#dad9d4' }}
              />
              <YAxis
                width="auto"
                domain={['auto', 'auto']}
                tickCount={4}
                tickFormatter={(value: number) =>
                  formatMad(Math.round(value), { includeCurrency: false })
                }
                tick={{ fill: '#67665f', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={<HistoryTooltip />}
                cursor={{ stroke: '#101010', strokeOpacity: 0.22, strokeDasharray: '3 3' }}
                wrapperStyle={{ outline: 'none', zIndex: 10 }}
                isAnimationActive={false}
              />
              {visibleSeries.map((series) => (
                <Line
                  key={series.shop}
                  type="linear"
                  dataKey={series.dataKey}
                  name={series.shop}
                  stroke={series.color}
                  strokeWidth={2.25}
                  dot={{ r: 3.5, strokeWidth: 1.5, stroke: '#ffffff', fill: series.color }}
                  activeDot={{ r: 5.5, strokeWidth: 2, stroke: '#ffffff', fill: series.color }}
                  connectNulls={false}
                  isAnimationActive={!reducedMotion}
                  animationDuration={450}
                  animationEasing="ease-out"
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          <p className="max-w-2xl text-xs leading-relaxed text-muted">
            Gaps show where a shop had no recorded offer.
          </p>
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setHiddenSeries(new Set())}
              className="inline-flex min-h-8 items-center rounded-[4px] border border-line bg-white px-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink transition-colors hover:border-ink"
            >
              Show all shops
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
