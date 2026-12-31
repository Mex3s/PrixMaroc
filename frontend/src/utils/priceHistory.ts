import type { HistoryObservation } from '../types/api'

export const HISTORY_COLORS = [
  '#101010',
  '#ff6c2f',
  '#16794a',
  '#3b5bdb',
  '#8b3d9e',
  '#8a5a00',
] as const

export interface HistorySeries {
  shop: string
  dataKey: string
  color: string
}

export interface HistoryChartRow {
  label: string
  fullLabel: string
  iso: string
  [key: string]: string | number | null
}

export interface LatestHistoryCheck {
  observedAt: string
  offers: HistoryObservation[]
  lowest: HistoryObservation
  tiedShops: string[]
}

export interface PriceHistorySummary {
  rows: HistoryChartRow[]
  series: HistorySeries[]
  shops: string[]
  observationCount: number
  checkCount: number
  min: HistoryObservation | null
  max: HistoryObservation | null
  latest: LatestHistoryCheck | null
  isSingleCheck: boolean
}

const fullDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

const axisDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

function parsedTime(iso: string): number {
  const time = Date.parse(iso)
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time
}

export function formatObservationDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return `${fullDateFormatter.format(date)} UTC`
}

export function formatHistoryAxisLabel(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return axisDateFormatter.format(date)
}

/**
 * Build chart rows straight from recorded observations. Missing shop checks
 * stay null (a gap in the line) and are never interpolated or invented.
 */
export function buildPriceHistory(
  observations: readonly HistoryObservation[],
): PriceHistorySummary {
  const checks = new Map<string, Map<string, number>>()
  const sortedObservations = observations
    .slice()
    .sort(
      (left, right) =>
        parsedTime(left.observed_at) - parsedTime(right.observed_at) ||
        left.observed_at.localeCompare(right.observed_at) ||
        left.shop.localeCompare(right.shop),
    )

  for (const observation of sortedObservations) {
    let offers = checks.get(observation.observed_at)
    if (!offers) {
      offers = new Map<string, number>()
      checks.set(observation.observed_at, offers)
    }
    offers.set(observation.shop, observation.centimes)
  }

  const shops = Array.from(new Set(sortedObservations.map((item) => item.shop))).sort(
    (left, right) => left.localeCompare(right),
  )
  const series: HistorySeries[] = shops.map((shop, index) => ({
    shop,
    dataKey: `shop_${index}`,
    color: HISTORY_COLORS[index % HISTORY_COLORS.length]!,
  }))

  const orderedChecks = Array.from(checks.entries()).sort(
    (left, right) =>
      parsedTime(left[0]) - parsedTime(right[0]) || left[0].localeCompare(right[0]),
  )

  const rows: HistoryChartRow[] = orderedChecks.map(([iso, offers]) => {
    const row: HistoryChartRow = {
      label: formatHistoryAxisLabel(iso),
      fullLabel: formatObservationDate(iso),
      iso,
    }
    shops.forEach((shop, index) => {
      row[`shop_${index}`] = offers.get(shop) ?? null
    })
    return row
  })

  let min: HistoryObservation | null = null
  let max: HistoryObservation | null = null
  for (const observation of sortedObservations) {
    if (!min || observation.centimes < min.centimes) {
      min = observation
    }
    if (!max || observation.centimes > max.centimes) {
      max = observation
    }
  }

  let latest: LatestHistoryCheck | null = null
  const latestEntry = orderedChecks[orderedChecks.length - 1]
  if (latestEntry) {
    const [observedAt, offersByShop] = latestEntry
    const offers = Array.from(offersByShop.entries())
      .map(([shop, centimes]) => ({ shop, centimes, observed_at: observedAt }))
      .sort(
        (left, right) =>
          left.centimes - right.centimes || left.shop.localeCompare(right.shop),
      )
    const lowest = offers[0]!
    latest = {
      observedAt,
      offers,
      lowest,
      tiedShops: offers
        .filter((offer) => offer.centimes === lowest.centimes)
        .map((offer) => offer.shop),
    }
  }

  return {
    rows,
    series,
    shops,
    observationCount: observations.length,
    checkCount: orderedChecks.length,
    min,
    max,
    latest,
    isSingleCheck: orderedChecks.length <= 1,
  }
}
