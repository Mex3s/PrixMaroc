import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { HistoryObservation } from '../../types/api'
import { HistoryTooltip, PriceHistoryChart } from './PriceHistoryChart'

const firstCheck: HistoryObservation[] = [
  { shop: 'Rif', centimes: 999_000, observed_at: '2026-12-30T10:00:00+00:00' },
  { shop: 'Atlas', centimes: 1_049_000, observed_at: '2026-12-30T10:00:00+00:00' },
  { shop: 'Souss', centimes: 1_070_000, observed_at: '2026-12-30T10:00:00+00:00' },
]

const secondCheck: HistoryObservation[] = [
  { shop: 'Rif', centimes: 989_000, observed_at: '2026-12-31T11:00:41+00:00' },
  { shop: 'Atlas', centimes: 1_049_000, observed_at: '2026-12-31T11:00:41+00:00' },
]

describe('PriceHistoryChart', () => {
  it('shows an explicit empty state with no observations', () => {
    render(<PriceHistoryChart observations={[]} />)

    expect(screen.getByText('No price history yet.')).toBeInTheDocument()
    expect(screen.queryByTestId('price-history-chart')).not.toBeInTheDocument()
  })

  it('renders a single observation as one point and explains the single check', async () => {
    const { container } = render(
      <PriceHistoryChart
        observations={[
          { shop: 'Rif', centimes: 999_000, observed_at: '2026-12-30T10:00:00+00:00' },
        ]}
      />,
    )

    // The Recharts body is code-split; wait for it to resolve.
    expect(await screen.findByTestId('price-history-chart', {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.getByText(/only one recorded check so far/i)).toBeInTheDocument()
    expect(container.querySelectorAll('.recharts-line')).toHaveLength(1)
    expect(screen.getByText('Rif')).toBeInTheDocument()
  })

  it('renders separate lines for each retailer and leaves missing checks as gaps', async () => {
    const { container } = render(
      <PriceHistoryChart observations={[...firstCheck, ...secondCheck]} />,
    )

    expect(await screen.findByTestId('price-history-chart', {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByText(/only one recorded check so far/i)).not.toBeInTheDocument()
    expect(container.querySelectorAll('.recharts-line')).toHaveLength(3)
    expect(container.querySelectorAll('.recharts-line-dot')).toHaveLength(5)
    expect(screen.getByText('Atlas')).toBeInTheDocument()
    expect(screen.getByText('Rif')).toBeInTheDocument()
    expect(screen.getByText('Souss')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /recorded price history chart/i })).toHaveAccessibleName(
      /Atlas, Rif, Souss across 2 recorded checks/,
    )
  })
})

describe('HistoryTooltip', () => {
  it('shows the observation date and MAD prices for active series', () => {
    render(
      <HistoryTooltip
        active
        payload={[
          {
            name: 'Rif',
            value: 999_000,
            color: '#101010',
            payload: { fullLabel: '31 Dec 2026, 11:00 UTC' },
          },
          {
            name: 'Atlas',
            value: 1_049_000,
            color: '#ff6c2f',
            payload: { fullLabel: '31 Dec 2026, 11:00 UTC' },
          },
        ]}
      />,
    )

    expect(screen.getByText('31 Dec 2026, 11:00 UTC')).toBeInTheDocument()
    expect(screen.getByText('Rif')).toBeInTheDocument()
    expect(screen.getByText('9,990 MAD')).toBeInTheDocument()
    expect(screen.getByText('Atlas')).toBeInTheDocument()
    expect(screen.getByText('10,490 MAD')).toBeInTheDocument()
  })

  it('renders nothing when inactive', () => {
    const { container } = render(<HistoryTooltip active={false} payload={[]} />)
    expect(container).toBeEmptyDOMElement()
  })
})
