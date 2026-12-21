import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { MineralMarkets } from '../../../../model/resources/minerals.ts'
export function getStaticPaths() {
  const data = JSON.parse(
    gunzipSync(readFileSync('src/data/atlas/resources/mineral-trade.json.gz')).toString(),
  ) as Record<string, MineralMarkets>
  return Object.entries(data).map(([id, markets]) => ({ params: { id }, props: { markets } }))
}
export function GET({ props }: { props: { markets: MineralMarkets } }) {
  return Response.json(props.markets)
}
