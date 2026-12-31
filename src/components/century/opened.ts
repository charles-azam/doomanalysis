import { loadWords } from '../../model/century/load.ts'
import { published } from '../../model/century/published.ts'
import { volumeOf } from './film.ts'
import { frontFilm, type FrontFilm } from './front-film.ts'

/** The futures that take turns on the front page, as its globe plays them. Each is played once while the site is built. */
const known = new Map<number, FrontFilm>()
export function frontOf({ seed }: { seed: number }): FrontFilm {
  const found = known.get(seed)
  if (found) return found
  const { data, run, idle, setup } = published({ seed: seed }), words = loadWords()
  const front = frontFilm({ volume: volumeOf({ run: run, data: data, words: words }), run: run, words: words, idle: idle, setup: setup })
  known.set(seed, front)
  return front
}
