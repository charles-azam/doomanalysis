import type { APIRoute } from 'astro'
import { openedOf } from '../../../components/century/opened.ts'
import type { ShelfFile } from '../../../components/century/shelf.ts'
import shelf from '../../../data/century/shelf.json'

export const getStaticPaths = () => (shelf as ShelfFile).spines.map((spine) => ({ params: { seed: String(spine.seed) } }))
/** A future of the shelf as its page opens it: the future of the day, and those in which the first lives are told. */
export const GET: APIRoute = ({ params }) => new Response(JSON.stringify(openedOf({ seed: Number(params.seed) })), { headers: { 'content-type': 'application/json' } })
