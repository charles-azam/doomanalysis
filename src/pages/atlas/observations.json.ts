import totals from '../../data/atlas/totals.json'
import { absolute } from '../../model/atlas-units.ts'
import observations from '../../data/atlas/observations.json'
import { join, readArchive } from '../../data/atlas/history.ts'
import { historyStart, lastYear, metrics, whr, imf } from '../../data/atlas/metrics.ts'

// Every published value, before any reading is withheld from the charts. Arrays start in `firstYear`.
export function GET() {
  const { rows, supplement, world } = join({ archive: readArchive({ path: 'src/data/atlas/history.json.gz' }) })
  return Response.json({
    firstYear: historyStart,
    lastYear,
    metrics,
    lifeEvaluation: whr,
    goodsTrade: imf,
    releases: observations.releases,
    world,
    rows,
    absolute,
    totals: { firstYear: historyStart, lastYear, names: totals.names, releases: totals.releases, values: supplement },
  })
}
