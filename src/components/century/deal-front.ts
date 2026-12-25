import { volumeOf } from './film.ts'
import { frontFilm, type FrontFilm } from './front-film.ts'
import { play, wordData } from './runtime.ts'
import { tell } from '../../model/century/telling.ts'

/** Any one of the futures, computed here and now in the reader's browser. Loaded only when somebody asks for it: the engine and its data are large. */
export async function dealFront({ seed }: { seed: number }): Promise<FrontFilm> {
  const [century, words] = await Promise.all([play({ seed: seed }), wordData()])
  return frontFilm({ volume: volumeOf({ run: century, data: tell({ century: century, words: words }), words: words }) })
}
