import { useMemo } from 'react'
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

interface HistoryTooltipProps {
  active?: boolean
  label?: string | number
  payload?: ReadonlyArray<{
    name?: string | number
    value?: unknown
    color?: string
    payload?: { fullLabel?: string }
  }>
}

export function HistoryTooltip({ active, label, payload }: HistoryTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null
  }

  const items = payload.filter(
    (item): item is typeof item & { value: number } => typeof item.value === 'number',
  )
  if (items.length === 0) {
    return null
  }

  const dateLabel = items[0]?.payload?.fullLabel ?? String(label ?? '')

  return (
    <div className="rounded-[4px] border border-line bg-white p-3 shadow-[0_12px_30px_rgb(16_16_16_/_0.12)]">
      <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">{dateLabel}</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((item) => (
          <li key={String(item.name)} className="flex items-center justify-between gap-6 text-xs">
            <span className="flex items-center gap-2 font-medium text-ink">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color ?? '#101010' }}
              />
              {String(item.name)}
            </span>
            <span className="font-mono text-[11px] font-medium text-ink">
              {formatMad(item.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

interface PriceHistoryChartProps {
  observations: readonly HistoryObservation[]
}

export function PriceHistoryChart({ observations }: PriceHistoryChartProps) {
  const reducedMotion = usePrefersReducedMotion()
  const summary = useMemo(() => buildPriceHistory(observations), [observations])

  if (summary.observationCount === 0) {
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

  const chartDescription = `Recorded price history chart for ${summary.shops.join(', ')} across ${summary.checkCount} recorded ${
    summary.checkCount === 1 ? 'check' : 'checks'
  }.`

  return (
    <div className="rounded-[4px] border border-line bg-white p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="tech-label text-[10px] text-muted">Recorded observations (MAD)</p>
          <p className="mt-1.5 font-mono text-[11px] text-ink/65">
            {summary.observationCount} {summary.observationCount === 1 ? 'reading' : 'readings'} ·{' '}
            {summary.checkCount} {summary.checkCount === 1 ? 'check' : 'checks'} ·{' '}
            {summary.shops.length} {summary.shops.length === 1 ? 'retailer' : 'retailers'}
          </p>
        </div>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Chart legend">
          {summary.series.map((series) => (
            <li key={series.shop} className="flex items-center gap-2 text-xs font-medium text-ink">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: series.color }}
              />
              {series.shop}
            </li>
          ))}
        </ul>
      </div>

      {summary.isSingleCheck && (
        <p className="mt-4 rounded-[4px] border border-line bg-paper/60 px-3.5 py-2.5 text-xs leading-relaxed text-ink/70">
          Only one recorded check so far. Future searches for this variant add more points; no
          prices are estimated or interpolated between checks.
        </p>
      )}

      <div
        className="mt-5 h-[300px] w-full sm:h-[340px]"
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
            margin={{ top: 8, right: 40, bottom: 8, left: 4 }}
            accessibilityLayer
          >
            <CartesianGrid stroke="#dad9d4" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              minTickGap={24}
              tick={{ fill: '#67665f', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
              tickLine={false}
              axisLine={{ stroke: '#dad9d4' }}
            />
            <YAxis
              width={76}
              domain={['auto', 'auto']}
              tickFormatter={(value: number) => formatMad(Math.round(value), { includeCurrency: false })}
              tick={{ fill: '#67665f', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={<HistoryTooltip />}
              cursor={{ stroke: '#dad9d4', strokeWidth: 1 }}
              wrapperStyle={{ outline: 'none' }}
              isAnimationActive={false}
            />
            {summary.series.map((series) => (
              <Line
                key={series.shop}
                type="linear"
                dataKey={series.dataKey}
                name={series.shop}
                stroke={series.color}
                strokeWidth={2}
                dot={{ r: 3.5, strokeWidth: 0, fill: series.color }}
                activeDot={{ r: 5, strokeWidth: 0, fill: series.color }}
                connectNulls={false}
                isAnimationActive={!reducedMotion}
                animationDuration={450}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-muted">
        Missing shop checks stay as gaps. Lines connect only real recorded observations; no
        historical value is fabricated or interpolated.
      </p>
    </div>
  )
}
