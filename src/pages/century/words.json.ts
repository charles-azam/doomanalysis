import type { APIRoute } from 'astro'
import { loadWords } from '../../model/century/load.ts'

/** The names and titles a history can quote. The sentences of each country are in their own files, local/<ISO3>.json. */
export const GET: APIRoute = () => new Response(JSON.stringify({ ...loadWords(), local: {} }), { headers: { 'content-type': 'application/json' } })
