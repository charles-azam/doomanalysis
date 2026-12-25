import type { APIRoute } from 'astro'
import { openedOf } from '../../../components/century/opened.ts'
import type { ShelfFile } from '../../../components/century/shelf.ts'
import { turnsOf } from '../../../components/century/today.ts'
import shelf from '../../../data/century/shelf.json'

export const getStaticPaths = () => turnsOf({ spines: (shelf as ShelfFile).spines }).map((seed) => ({ params: { seed: String(seed) } }))
/** A history written in full, for the first page on the day on which it is today's future. */
export const GET: APIRoute = ({ params }) => new Response(JSON.stringify(openedOf({ seed: Number(params.seed) })), { headers: { 'content-type': 'application/json' } })
