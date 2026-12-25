import type { APIRoute, GetStaticPaths } from 'astro'
import { frontFilm } from '../../../components/century/front-film.ts'
import { openedOf } from '../../../components/century/opened.ts'
import type { ShelfFile } from '../../../components/century/shelf.ts'
import { turnsOf } from '../../../components/century/today.ts'
import shelf from '../../../data/century/shelf.json'

/** The futures that take turns on the front page, one a day, as its globe plays them. */
export const getStaticPaths = (() => turnsOf({ spines: (shelf as ShelfFile).spines }).map((seed) => ({ params: { seed: String(seed) } }))) satisfies GetStaticPaths
export const GET: APIRoute = ({ params }) => Response.json(frontFilm({ volume: openedOf({ seed: Number(params.seed) }).volume }))
