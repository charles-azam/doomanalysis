import type { APIRoute } from 'astro'
import { landOf } from '../../../components/century/cinema/land.ts'

/** The land as the film draws it. */
export const GET: APIRoute = () => new Response(JSON.stringify(landOf()), { headers: { 'content-type': 'application/json' } })
