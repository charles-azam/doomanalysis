import { economies } from '../../../data/atlas/france-economy.ts'
import observations from '../../../data/atlas/observations.json'
import type { Account } from '../../../model/economy.ts'
export function getStaticPaths() {
  const data = economies(observations.rows.map((r) => r.id))
  return [...data].map(([id, account]) => ({ params: { id }, props: { account } }))
}
export function GET({ props }: { props: { account: Account } }) {
  return Response.json(props.account)
}
