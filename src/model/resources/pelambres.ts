import reports from '../../data/atlas/resources/pelambres.json' with { type: 'json' }

export const { series: balances, project } = reports
export type Balance = (typeof balances)[number]
export const balanceLabels = {
  ore: 'Rock mass · Mt',
  copper: 'Est. copper · Mt',
  grade: 'Copper grade · %',
  price: 'Assumed price · US$/lb',
}
export type Basis = keyof typeof balanceLabels
export function metal({ tonnes, cu }: { tonnes: number; cu: number }) {
  return (tonnes * cu) / 100
}
export function annualBalance({ row, basis }: { row: Balance; basis: Basis }) {
  const value = (entry: Balance['reserve'] | Balance['resource']) => {
    switch (basis) {
      case 'ore':
        return entry.tonnes
      case 'copper':
        return metal(entry)
      case 'grade':
        return entry.cu
      case 'price':
        return entry.price
    }
  }
  const resource = value(row.resource)
  const reserve = value(row.reserve)
  const share = basis === 'ore' || basis === 'copper' ? reserve / resource : undefined
  const notes = row.source + '#page=' + row.notePage
  return {
    year: row.year,
    resource,
    reserve,
    share,
    notes,
    orePage: basis === 'price' ? notes : row.source + '#page=' + row.orePage,
    resourcePage: basis === 'price' ? notes : row.source + '#page=' + row.resourcePage,
  }
}

// Engineering scale of the additional ore in the environmental filing.
// A rate benchmark cannot turn it into a reserve, forecast or mine life.
export function sizeAtRate({ oreMt, ktPerDay }: { oreMt: number; ktPerDay: number }) {
  if (!Number.isFinite(oreMt) || oreMt < 0 || !Number.isFinite(ktPerDay) || ktPerDay <= 0)
    throw RangeError('Invalid mass or rate')
  return (oreMt * 1000) / (ktPerDay * 365)
}
