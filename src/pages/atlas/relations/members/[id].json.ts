import { records } from '../../../../model/relations/files.ts'
import type { Members } from '../../../../model/relations/representation.ts'
import observations from '../../../../data/atlas/observations.json' with { type: 'json' }

export function getStaticPaths() {
  const panels = records<Members>('members')
  return observations.rows.map(({ id }) => ({
    params: { id },
    props: { members: panels[id] ?? { profiles: [], roles: [] } },
  }))
}
export function GET({ props }: { props: { members: Members } }) {
  return Response.json(props.members)
}
