import type { APIRoute } from 'astro'
import { loadWords } from '../../model/century/load.ts'

/** The name of each country as it stands in a sentence, for the preview of a shared life (worker/index.ts). */
export const GET: APIRoute = () => new Response(JSON.stringify(loadWords().names), { headers: { 'content-type': 'application/json' } })
