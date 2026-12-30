/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Category, OfferCondition } from '../types/api'
import {
  FEATURED_DEMO_PRODUCTS,
  IPHONE_17_256_NEW,
  type DemoProduct,
} from './demoCatalog'

interface CsvRow {
  title: string
  category: Category
  condition: OfferCondition
  price_mad: string
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = []
  let cell = ''
  let quoted = false

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index]

    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        cell += '"'
        index += 1
      } else {
        quoted = !quoted
      }
    } else if (character === ',' && !quoted) {
      cells.push(cell)
      cell = ''
    } else {
      cell += character
    }
  }

  cells.push(cell)
  return cells
}

function readDemoRows(): CsvRow[] {
  // Vitest runs with frontend/ as its working directory.
  const demoDirectory = resolve(process.cwd(), '..', 'demo')

  return readdirSync(demoDirectory)
    .filter((file) => file.endsWith('.csv'))
    .flatMap((file) => {
      const [headerLine, ...lines] = readFileSync(join(demoDirectory, file), 'utf8')
        .replace(/^\uFEFF/, '')
        .trim()
        .split(/\r?\n/)
      const columns = parseCsvLine(headerLine ?? '')

      return lines
        .filter((line) => line.trim().length > 0)
        .map((line) => {
          const cells = parseCsvLine(line)
          return Object.fromEntries(columns.map((column, index) => [column, cells[index] ?? ''])) as unknown as CsvRow
        })
    })
}

function madToCentimes(value: string): number {
  const normalised = value
    .trim()
    .replace(/\s*(mad|dh|dhs)\s*$/i, '')
    .replace(/\s/g, '')
    .replace(/\.(?=\d{3}(?:[.,]|$))/g, '')
    .replace(',', '.')
  return Math.round(Number(normalised) * 100)
}

const ACCESSORY =
  /\b(coque|case|cover|chargeur|charger|cable|protector|verre|housse|etui|protection|remote|telecommande)\b/

function normalise(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/iphone\s*(\d+)/g, 'iphone $1')
    .replace(/(\d+)\s*(gb|go)\b/g, '$1gb')
    .replace(/\b(pro|max|plus|ultra)(?=\d)/g, '$1 ')
}

function titleCase(value: string): string {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase())
}

/** Mirrors identify() in matching.py for the documented demo catalogue. */
function identify(title: string, category: Category): [string, string] | null {
  const cleaned = normalise(title)

  if (ACCESSORY.test(cleaned)) {
    return null
  }

  if (category === 'phone') {
    const iphone = /^(?:apple )?iphone (\d{2})( pro max| pro| plus|e)? (\d+)gb$/.exec(cleaned)
    if (iphone) {
      const [, number, variant, storage] = iphone
      return [`iPhone ${number}${variant ? titleCase(variant) : ''}`, `${storage} GB`]
    }

    const galaxy = /^(?:samsung )?galaxy s(\d{2})( ultra| plus)? (\d+)gb$/.exec(cleaned)
    if (galaxy) {
      const [, number, variant, storage] = galaxy
      return [`Galaxy S${number}${variant ? titleCase(variant) : ''}`, `${storage} GB`]
    }
  }

  if (category === 'TV' && /^samsung (?:tv )?55du7000(?: tv)?$/.test(cleaned)) {
    return ['Samsung 55DU7000', '55 in']
  }

  if (category === 'laptop' && cleaned === 'lenovo thinkpad t14 gen 3 i5 16gb 512gb') {
    return ['ThinkPad T14 Gen 3', 'i5 / 16 GB / 512 GB']
  }

  return null
}

/** Mirrors match() in matching.py, including accessory and iPhone Pro rules. */
function offersFor(product: DemoProduct, rows: CsvRow[]): CsvRow[] {
  const query = normalise(product.query)
  const words = query.split(' ')

  return rows.filter((row) => {
    if (row.category !== product.category || row.condition !== product.condition) {
      return false
    }

    const identified = identify(row.title, row.category)
    if (!identified) {
      return false
    }

    const [model, variant] = identified
    const searchableWords = normalise(`${row.title} ${model} ${variant}`).split(' ')
    if (words.length === 0 || !words.every((word) => searchableWords.includes(word))) {
      return false
    }

    const target = /\biphone \d{2}e?(?: pro max| pro| plus)?\b/.exec(query)
    return !target || target[0] === normalise(model)
  })
}

describe('featured demo catalogue snapshot', () => {
  it('matches offer counts and lowest prices in demo/*.csv', () => {
    const rows = readDemoRows()

    for (const product of FEATURED_DEMO_PRODUCTS) {
      const offers = offersFor(product, rows)
      const lowest = Math.min(...offers.map((offer) => madToCentimes(offer.price_mad)))

      expect(offers, `${product.id} offer count`).toHaveLength(product.offerCount)
      expect(lowest, `${product.id} starting price`).toBe(product.startingPriceCentimes)
    }
  })

  it('uses the iPhone 17 256 GB new variant as the hero product', () => {
    expect(FEATURED_DEMO_PRODUCTS[0]).toBe(IPHONE_17_256_NEW)
    expect(IPHONE_17_256_NEW.startingPriceCentimes).toBe(999_000)
    expect(IPHONE_17_256_NEW.offerCount).toBe(3)
  })
})
