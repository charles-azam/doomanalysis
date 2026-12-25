import type { APIRoute, GetStaticPaths } from 'astro'
import { frontFilm } from '../../../components/century/front-film.ts'
import { openedOf } from '../../../components/century/opened.ts'
import { writtenBooks } from '../../../model/century/published.ts'

/** The futures that take turns on the front page, one a day, as its globe plays them. */
export const getStaticPaths = (() => writtenBooks().map((book) => ({ params: { seed: String(book.seed) } }))) satisfies GetStaticPaths
export const GET: APIRoute = ({ params }) => Response.json(frontFilm({ volume: openedOf({ seed: Number(params.seed) }).volume }))
