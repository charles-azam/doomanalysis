import { readFileSync } from 'node:fs'
import { trade } from '../../atlas/data.ts'
export const getStaticPaths = () => Object.keys(trade.countries).map((iso) => ({ params: { iso } }))
export const GET = ({ params }: { params: { iso: string } }) =>
  new Response(readFileSync('src/data/atlas/trade/' + params.iso + '.json', 'utf8'), { headers: { 'Content-Type': 'application/json' } })
