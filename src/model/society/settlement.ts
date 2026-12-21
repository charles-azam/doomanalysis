import { populationLayer, type FieldLayer } from '../earth/field.ts'
import { figure } from './figures.ts'

export const gridDates = [1975, 1990, 2000, 2010, 2020] as const
export type GridDate = (typeof gridDates)[number]
export type GridChoice = GridDate | 'change'
export function gridChoice(value: string | null): GridChoice {
  return value === 'change' ? 'change' : (gridDates.find((year) => year === Number(value)) ?? 2020)
}
export function closestGrid(year: number) {
  return gridDates.findLast((date) => date <= year) ?? gridDates[0]
}
const change: FieldLayer = {
  ...populationLayer,
  title: 'Change in population density',
  detail: '1975 → 2020 · Residents gained or lost per km² of the full cell · 5′',
  url: '/atlas/society/density-change.bin',
  decode: (raw) => Math.sign(raw - 32767) * Math.expm1(Math.abs(raw - 32767) / 2500),
  format: (value) => figure({ value, signed: true, decimals: Math.abs(value) < 10 ? 2 : 0 }),
  stops: [
    [-1000, '#1c425d'],
    [-50, '#48819d'],
    [-5, '#adc7d0'],
    [0, '#f8f6ee'],
    [5, '#f3d09d'],
    [50, '#cc783e'],
    [1000, '#852416'],
  ],
}
const layers = new Map<GridChoice, FieldLayer>([
  [2020, populationLayer],
  ['change', change],
])
for (const year of gridDates) {
  if (year === 2020) continue
  layers.set(year, {
    ...populationLayer,
    detail: year + ' · Residents per km² of the full grid cell · 5′',
    url: '/atlas/society/density-' + year + '.bin',
  })
}
export function settlementLayer(date: GridChoice) {
  return layers.get(date)!
}
