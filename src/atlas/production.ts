import type { Balance, Sheet } from './data.ts'

export function physicalPair({ s, row }: { s: Balance; row: Sheet }) {
  const field = (id: string) => {
    const value = row.values[id],
      term = s.terms.find((t) => t.id === id)
    if (!term || value == null) return
    if (term.unit && term.unit !== s.unit) throw new Error('Different units for ' + s.id)
    return { value, flagged: value < 0, name: term.name, status: row.status?.[id] }
  }
  const production = field(s.id === 'electricity' ? 'generation' : 'production')
  const use = field(s.id === 'electricity' ? 'demand' : s.group === 'food' ? 'supply' : s.group === 'materials' ? 'use' : 'consumption')
  if (!production && !use) return
  const max = Math.max(production?.value ?? 0, use?.value ?? 0)
  return { id: s.id, group: s.group, name: s.name, year: row.year, unit: s.unit, production, use, max }
}
