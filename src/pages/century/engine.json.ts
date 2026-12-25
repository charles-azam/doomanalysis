import type { APIRoute } from 'astro'
import { loadSetup } from '../../model/century/load.ts'
import { slim } from '../../model/century/slim.ts'

/** Everything a century needs to run in the reader's browser. */
export const GET: APIRoute = () => new Response(JSON.stringify(slim({ setup: loadSetup({ from: 2025 }) })), { headers: { 'content-type': 'application/json' } })
