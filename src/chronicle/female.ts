import frozen from '../../research/astra/national/female.json' with { type: 'json' }
import combined from '../../research/astra/national/history.json' with { type: 'json' }
import { baselineEnd, finish, windowResult, type History } from './threshold.ts'

// Run the historical rule on paired place-years only. Each population gets its own baseline.
// This comparison was added after elicitation and does not change any published judgment.
export const female: Record<string, History> = frozen
export function pairedWindows({ all, women }: { all: Record<string, History>; women: Record<string, History> }) {
  const counts = () => ({ total: 0, both: 0, femaleOnly: 0, combinedOnly: 0, neither: 0 })
  const tally = counts()
  const byPlace: Record<string, typeof tally> = {}
  for (const [iso, series] of Object.entries(all)) {
    const row = counts()
    byPlace[iso] = row
    if (!women[iso]) continue
    for (let end = 1964; end <= baselineEnd - (finish - baselineEnd); end++) {
      const a = windowResult({ series, end })
      const f = windowResult({ series: women[iso], end })
      if (!a || !f) continue
      const category =
        a.firstYear !== null ? (f.firstYear !== null ? 'both' : 'combinedOnly') : f.firstYear !== null ? 'femaleOnly' : 'neither'
      row.total++
      row[category]++
      tally.total++
      tally[category]++
    }
  }
  return { tally, byPlace }
}
export const paired = pairedWindows({ all: combined, women: female })
