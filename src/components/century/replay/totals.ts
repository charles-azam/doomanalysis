import type { Score, Total } from '../../../model/century/replay.ts'

/** The totals of the world that the pages of the replay show: their names, units and digits. */
const shown: Record<string, { name: string; unit: string; write: (value: number) => string }> = {
  people: { name: 'People', unit: 'billion', write: (value) => value.toFixed(2) },
  income: { name: 'Income per person', unit: '$ a year', write: (value) => (Math.round(value / 100) * 100).toLocaleString('en-US') },
  life: { name: 'Life expectancy', unit: 'years', write: (value) => value.toFixed(1) },
  births: { name: 'Births per woman', unit: '', write: (value) => value.toFixed(2) },
  child: { name: 'Child deaths', unit: 'in 1,000 births', write: (value) => value.toFixed(0) },
  democracy: { name: 'Liberal democracy, average of all countries', unit: 'of 1', write: (value) => value.toFixed(2) },
  carbon: { name: 'Carbon dioxide', unit: 'billion tonnes', write: (value) => value.toFixed(1) },
  energy: { name: 'World energy', unit: 'exajoules', write: (value) => value.toFixed(0) },
  oil: { name: 'World oil', unit: 'exajoules', write: (value) => value.toFixed(0) },
  clean: { name: 'Clean share of power', unit: '%', write: (value) => value.toFixed(1) },
  warming: { name: 'Warming since 1850 to 1900', unit: '°C', write: (value) => value.toFixed(2) },
}
/** The totals of a score in the order of the page, each with the year it is for. */
export type Shown = Total & { name: string; unit: string; note: string; write: (value: number) => string }
export const totalsOf = ({ score }: { score: Score }): Shown[] => Object.entries(shown).flatMap(([id, row]) => {
  const total = score.totals.find((entry) => entry.id === id)
  return total === undefined ? [] : [{ ...total, ...row, note: [row.unit, /\d{4}$/.exec(total.name)?.[0] ?? String(score.to)].filter(Boolean).join(', ') }]
})
/** How far the engine's middle run lay from what came, as a share of what came: below zero it was too low. */
export const offOf = ({ middle, truth }: Pick<Total, 'middle' | 'truth'>): number => (middle - truth) / Math.abs(truth)
