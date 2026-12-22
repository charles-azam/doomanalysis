import { records } from '../../../../model/relations/files.ts'
import type { Events } from '../../../../model/relations/conflict.ts'
import type { ArchivePart, IncidentFile } from '../../../../model/relations/incidents.ts'

export function getStaticPaths() {
  const events = records<Events>('events')
  const files = records<ArchivePart>('incidents')
  return Object.entries(files).map(([batch, years]) => {
    const country = events[batch.slice(0, 3)]
    const props: IncidentFile = {}
    for (const [key, rows] of Object.entries(years)) {
      const year = Number(key)
      const { actors, regions } = country[year]
      props[year] = { rows, actors, regions: regions.map(([name]) => name) }
    }
    return { params: { batch }, props }
  })
}
export function GET({ props }: { props: IncidentFile }) {
  return Response.json(props)
}
