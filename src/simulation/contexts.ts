import { register } from '../atlas/mobilization.ts'
import { society } from '../atlas/society.ts'
import { histories } from '../atlas/conflict.ts'
import { places } from '../atlas/data.ts'
export function historiesForWorld() {
  const book = register()
  return Object.fromEntries(
    places.map(({ iso }) => {
      const political = society[iso] ?? []
      const current = political.find((v) => v.year === 2025)
      const violence = histories[iso]?.find((v) => v.year === 2025)
      return [
        iso,
        {
          benchmark: book.forecasts.find((r) => r.iso === iso)?.p.transition,
          party: current?.party,
          business: current?.business,
          activity: current?.activity,
          intra: violence?.intra,
          communal: violence?.communal,
        },
      ]
    }),
  )
}
