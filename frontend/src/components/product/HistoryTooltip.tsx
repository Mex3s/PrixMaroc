import { formatMad } from '../../utils/format'

export interface HistoryTooltipProps {
  active?: boolean
  label?: string | number
  payload?: ReadonlyArray<{
    name?: string | number
    value?: unknown
    color?: string
    payload?: { fullLabel?: string }
  }>
}

/** Tooltip body shared by the Recharts line chart; no chart library import. */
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
