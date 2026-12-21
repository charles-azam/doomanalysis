import { commonNames } from './trade-products.ts'
import names from '../data/atlas/product-names.json' with { type: 'json' }
import { farmLabels } from '../data/atlas/farm-labels.ts'
import { crops, farmInputs } from './agriculture.ts'
const short: Record<string, string> = {
  ...farmLabels,
  ...farmInputs,
  ...commonNames,
  '7113': 'Jewellery',
  '4202': 'Luggage, bags & cases',
  '3304': 'Cosmetics & skincare',
  '3303': 'Perfume & toilet water',
  '8544': 'Insulated wire & cable',
  '8901': 'Passenger & cargo ships',
  '3826': 'Biodiesel & blends',
  '9504': 'Consoles & table games',
  '9102': 'Watches, non-precious cases',
  '7219': 'Stainless steel sheet',
  '6907': 'Ceramic tiles',
  '9403': 'Furniture & parts',
  '8411': 'Jet engines & gas turbines',
}
export const long = names as Record<string, string>
export const productName = (code: string) => short[code] ?? crops[code]?.[1] ?? long[code]

// HS 9999 is the classification's unspecified category and has no BACI observations.
export const headings = Object.keys(long).filter((code) => code !== '9999')
const aliases: Record<string, string> = {
  '2709': 'crude oil petroleum',
  '2711': 'gas lng propane methane',
  '8542': 'chips microchips semiconductors processors',
  '8517': 'smartphones mobile phones telecom',
  '8703': 'cars automobiles ev',
  '8507': 'battery batteries lithium ion',
  '8802': 'planes airplanes aircraft',
  '1001': 'wheat grain',
  '8541': 'photovoltaics solar panels',
  '1201': 'soy soya soybeans',
  '2716': 'electricity power',
}
const text = Object.fromEntries(
  headings.map((code) => [code, [code, productName(code), long[code], aliases[code]].join(' ').toLowerCase()]),
)
export function productMatches({ code, query }: { code: string; query: string }) {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text[code]?.includes(word))
}

export function productPriority({ code, query }: { code: string; query: string }) {
  const term = query.trim().toLowerCase()
  if (!term) return 0
  const label = productName(code).toLowerCase()
  if (code === term || label === term) return 0
  if (code.startsWith(term) || label.startsWith(term) || (aliases[code] ?? '').includes(term)) return 1
  return 2
}
