import type { ChainId } from '../model/chain.ts'

/**
 * The few figures that are not on Wikipedia and that the site's owner asked for by name.
 * Each is restated, never quoted, and marked as outside Wikipedia wherever it is shown.
 */
export type OutsideFact = { id: string; chains: ChainId[]; text: string; source: string; url: string; date: string }

/** The best model's score on the Artificial Analysis Progress Index at three dates. */
export const indexPoints = [
  { year: 2022.87, value: 125, label: 'November 2022' },
  { year: 2025.7, value: 263, label: 'September 2025' },
  { year: 2026.86, value: 359, label: 'November 2026' },
]

const first = indexPoints[0]
const last = indexPoints[indexPoints.length - 1]
/** Index points gained per year on a straight line from the first point to the last. */
export const indexSlope = (last.value - first.value) / (last.year - first.year)

export const outsideFacts: OutsideFact[] = [
  {
    id: 'progress_index',
    chains: ['ai'],
    text: `Artificial Analysis Progress Index (not Wikipedia): the best AI model scored ${indexPoints.map((point) => `${point.value} in ${point.label}`).join(', ')}. A straight line from the first score to the last gains ${indexSlope.toFixed(0)} points a year.`,
    source: 'Artificial Analysis',
    url: 'https://artificialanalysis.ai/evaluations/artificial-analysis-progress-index',
    date: '2026-11-26',
  },
]
