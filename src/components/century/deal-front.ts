import { volumeOf } from './film.ts'
import { frontFilm, type FrontFilm } from './front-film.ts'
import { engineData, wordData } from './runtime.ts'
import { century } from '../../model/century/engine.ts'
import { idleOf } from '../../model/century/idle.ts'
import { tell } from '../../model/century/telling.ts'

/** Any one of the futures, computed here and now in the reader's browser. Loaded only when somebody asks for it: the engine and its data are large. */
export async function dealFront({ seed }: { seed: number }): Promise<FrontFilm> {
  const [setup, words] = await Promise.all([engineData(), wordData()]), { idle, watch } = idleOf({ setup: setup }), run = century({ setup: setup, seed: seed, to: 2100, watch: watch })
  return frontFilm({ volume: volumeOf({ run: run, data: tell({ century: run, words: words }), words: words }), run: run, words: words, idle: idle, setup: setup })
}
