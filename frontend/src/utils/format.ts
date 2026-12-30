/**
 * Convert an integer amount of centimes into a Moroccan dirham string.
 * All arithmetic is integer-based so 9,990.50 MAD never becomes 9990.499999.
 */
export function formatMad(centimes: number, options: { includeCurrency?: boolean } = {}): string {
  if (!Number.isInteger(centimes)) {
    throw new RangeError('Price must be an integer number of centimes.')
  }

  const negative = centimes < 0
  const absolute = Math.abs(centimes)
  const whole = Math.floor(absolute / 100)
  const fraction = absolute % 100
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const amount = fraction === 0 ? grouped : `${grouped}.${String(fraction).padStart(2, '0')}`
  const currency = options.includeCurrency === false ? '' : ' MAD'

  return `${negative ? '-' : ''}${amount}${currency}`
}

export function formatOfferCount(count: number): string {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError('Offer count must be a non-negative integer.')
  }

  return `${count} ${count === 1 ? 'offer' : 'offers'}`
}
