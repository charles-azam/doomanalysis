import type { APIRoute, GetStaticPaths } from 'astro'
import { countryFiles, loadFacts } from '../../../model/century/load.ts'

export const getStaticPaths: GetStaticPaths = () => [...countryFiles().map((file) => file.iso3), 'world'].map((file) => ({ params: { file: file } }))
/** The facts of today, with their sources, behind one country's entries. */
export const GET: APIRoute = ({ params }) => new Response(JSON.stringify(loadFacts({ file: params.file ?? 'world' })), { headers: { 'content-type': 'application/json' } })
