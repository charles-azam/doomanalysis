import type { APIRoute, GetStaticPaths } from 'astro'
import { loadWords } from '../../../model/century/load.ts'
import type { Telling } from '../../../model/century/local.ts'

/** The sentences written for the events of one country. */
export const getStaticPaths: GetStaticPaths = () => Object.values(loadWords().local).map((telling) => ({ params: { iso3: telling.iso3 }, props: { telling: telling } }))
export const GET: APIRoute<{ telling: Telling }> = ({ props }) => new Response(JSON.stringify(props.telling), { headers: { 'content-type': 'application/json' } })
