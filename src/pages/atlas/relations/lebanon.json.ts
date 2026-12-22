import { archiveText, records } from '../../../model/relations/files.ts'
import { population } from '../../../data/atlas/society/population.ts'
import { firstYear } from '../../../model/society/population.ts'
import { connections } from '../../../model/relations/lebanon-accounts.ts'
import type { Events, History, Total } from '../../../model/relations/conflict.ts'
import type { LebanonBook, Local } from '../../../model/relations/lebanon.ts'

export function GET() {
  const local = JSON.parse(archiveText('lebanon')) as Local
  const deaths = records<Record<number, Total>>('deaths')
  const residentEstimates = population.LBN.stats.population
  const events = records<Events>('events').LBN
  const result: LebanonBook = {
    ...local,
    ...connections({ history: records<History>('history'), events }),
    eventYears: Object.keys(events).map(Number),
    population: Object.fromEntries(residentEstimates.map((v, i) => [firstYear + i, v])),
    deaths: { LBN: deaths.LBN, CHE: deaths.CHE },
  }
  return Response.json(result)
}
