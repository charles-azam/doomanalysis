import type { APIRoute } from 'astro'
import counted from '../../data/century/behind.json'
import type { Counted } from '../../model/century/behind-file.ts'

/** How often each pair of states fights and each country starves or is struck, for the panel that says why something happened. */
export const GET: APIRoute = () => new Response(JSON.stringify(counted satisfies Counted), { headers: { 'content-type': 'application/json' } })
