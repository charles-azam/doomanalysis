import type { Sheet } from './data.ts'

export const sectors = [
  'wheat',
  'rice',
  'maize',
  'cereals',
  'soybeans',
  'pulses',
  'potatoes',
  'oils',
  'fruit',
  'vegetables',
  'milk',
  'meat',
]
export const cut = 0.3
export const harvestCut = 0.1

/** Compare independent one-year interventions against the same observed supply.
 * Missing stocks do not imply that there was no change in inventories. */
export function foodShock({ sheet }: { sheet?: Sheet }) {
  if (!sheet || sheet.year !== 2024) return
  const { supply, imports, production, stocks } = sheet.values
  if (!(supply > 0) || !(imports >= 0)) return
  const lost = imports * cut
  const flexible = Number.isFinite(stocks) ? Math.max(0, stocks) : undefined
  const after = (loss: number) => (flexible === undefined ? undefined : Math.max(0, loss - flexible))
  return {
    supply,
    imports,
    production,
    stocks,
    lost,
    flexible,
    buffered: after(lost),
    combined: after(lost / 2),
    harvest: production >= 0 ? production * harvestCut : undefined,
  }
}

/** An aggregate proportional-rationing case, holding exports, stocks, other
 * generation and electricity trade fixed. No capacity or fuel-switching model. */
export function gasShock({ gas, electricity }: { gas?: Sheet; electricity?: Sheet }) {
  if (!gas || gas.year !== 2025) return
  const { consumption, imports } = gas.values
  if (!(consumption > 0) || !(imports >= 0)) return
  const lost = cut * imports
  const base = { consumption, imports, lost, share: lost / consumption }
  if (!electricity || electricity.year !== gas.year || lost > consumption) return { ...base, power: undefined }
  const { gas: generation, demand } = electricity.values
  if (!(generation >= 0) || !(demand > 0)) return { ...base, power: undefined }
  const twh = generation * base.share
  return { ...base, power: { generation, demand, twh, share: twh / demand } }
}

export function asShare({ amount, base }: { amount?: number; base: number }) {
  if (amount === undefined || !(base > 0)) return '—'
  const value = (100 * amount) / base
  return value > 0 && value < 0.05 ? 'Under 0.1%' : value.toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%'
}
