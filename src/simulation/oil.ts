export const fuels = {
  distillate: 'Distillate fuel oil',
  gasoline: 'Motor gasoline',
  other: 'Other petroleum liquids',
  lpg: 'Liquefied petroleum gases',
  jet: 'Jet fuel',
  residual: 'Residual fuel oil',
  kerosene: 'Kerosene',
}
export type Fuel = keyof typeof fuels
export const fuelKeys = Object.keys(fuels) as Fuel[]
export type FuelRow = Record<Fuel | 'total', number>
export type OilData = {
  series: Record<number, FuelRow>
  source: { url: string; sha256: string; release: string }
  unit: string
  status: string
}
export function phaseout({ row, removed }: { row: FuelRow; removed: Fuel[] }) {
  const volume = (list: Fuel[]) => list.reduce((sum, key) => sum + row[key], 0)
  const sum = volume(fuelKeys)
  const lost = volume(fuelKeys.filter((key) => removed.includes(key)))
  return { lost, remaining: sum - lost, share: lost / sum, residual: row.total - sum }
}
