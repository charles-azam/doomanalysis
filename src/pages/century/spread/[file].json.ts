import type { APIRoute, GetStaticPaths } from 'astro'
import { loadOdds, loadWorldOdds, oddsFiles } from '../../../model/century/load-odds.ts'

export const getStaticPaths: GetStaticPaths = () => [...oddsFiles(), 'world'].map((file) => ({ params: { file: file } }))
/** What all the futures hold for one country, or the facts of today behind events that belong to the whole world. */
export const GET: APIRoute = ({ params }) => new Response(JSON.stringify(params.file === 'world' ? loadWorldOdds() : loadOdds({ iso3: params.file ?? '' })), { headers: { 'content-type': 'application/json' } })
