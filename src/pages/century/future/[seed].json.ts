import type { APIRoute } from 'astro'
import { openedOf } from '../../../components/century/opened.ts'
import { writtenBooks } from '../../../model/century/published.ts'

export const getStaticPaths = () => writtenBooks().map((book) => ({ params: { seed: String(book.seed) } }))
/** A history written in full, for the first page on the day on which it is today's future. */
export const GET: APIRoute = ({ params }) => new Response(JSON.stringify(openedOf({ seed: Number(params.seed) })), { headers: { 'content-type': 'application/json' } })
