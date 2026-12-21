import { records } from '../../../../model/relations/files.ts'
import type { History, Events } from '../../../../model/relations/conflict.ts'

export function getStaticPaths() {
  const events = records<Events>('events')
  const history = records<History>('history')
  return Object.entries(history).map(([id, entry]) => ({ params: { id }, props: { ...entry, events: events[id] } }))
}
export function GET({ props }: { props: History & { events: Events } }) {
  return Response.json(props)
}
