import { outputByCountry } from '../../../data/atlas/output.ts'
import observations from '../../../data/atlas/observations.json'
import type { Economy } from '../../../data/atlas/metrics.ts'
import { profileStats, type Output } from '../../../model/reliance.ts'
export function getStaticPaths() {
  const rows = outputByCountry()
  return (observations.rows as unknown as Economy[]).map(({ id, iso2, series }) => ({
    params: { id },
    props: {
      rows: rows[id],
      country: { id, iso2, series: Object.fromEntries(profileStats.map(([code]) => [code, series[code]])) },
    },
  }))
}
export function GET({ props }: { props: { rows: Output[]; country: Pick<Economy, 'id' | 'iso2' | 'series'> } }) {
  return Response.json(props)
}
