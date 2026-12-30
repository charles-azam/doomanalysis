import ifs from '../../data/century/ifs.json' with { type: 'json' }
import lucks from '../../data/century/lucks.json' with { type: 'json' }
import type { Hinge } from '../../model/century/hinge.ts'
import { loadWords } from '../../model/century/load.ts'
import replay from '../../data/century/replay.json' with { type: 'json' }
import { published, writtenBooks } from '../../model/century/published.ts'
import { volumeOf, type Opened } from './film.ts'
import { frontFilm, type FrontFilm } from './front-film.ts'
import { homes, lighter } from './homes.ts'
import { bare } from './passages.ts'
import type { LucksFile } from './lucks.ts'
import { minutesFor, minutesOf, type Written } from './shelf.ts'
import { tollOf } from './tolls.ts'
import type { Replay } from '../../model/century/replay.ts'

/** The histories written in full as their pages open them, and as the front page plays them. Each is played once while the site is built. */
const known = new Map<number, { opened: Opened; front: FrontFilm }>()
export const openedOf = ({ seed }: { seed: number }): Opened => bothOf({ seed: seed }).opened
export const frontOf = ({ seed }: { seed: number }): FrontFilm => bothOf({ seed: seed }).front
function bothOf({ seed }: { seed: number }): { opened: Opened; front: FrontFilm } {
  const found = known.get(seed)
  if (found) return found
  const { data, run, idle, setup } = published({ seed: seed }), killed = (key: string): number => { const event = run.events.find((entry) => entry.key === key); return event === undefined ? 0 : tollOf({ event: event, run: run, book: data.book }) }
  const words = loadWords(), volume = volumeOf({ run: run, data: data, words: words }), opened: Opened = { volume: volume, hinges: ((ifs as Record<string, Hinge[]>)[seed] ?? []).map((hinge) => ({ ...hinge, own: killed(hinge.key) })), lucks: (lucks as LucksFile)[seed] ?? {} }
  const both = { opened: opened, front: frontFilm({ volume: volume, run: run, words: words, idle: idle, setup: setup }) }
  known.set(seed, both)
  return both
}
/** The histories written in full as the shelf, the cards and the ends of the books offer them. */
export const offered = (): Written[] => writtenBooks().map((book): Written => ({
  seed: book.seed, title: bare(book.title), town: homes[book.seed]?.name ?? '', says: homes[book.seed]?.says ?? '', kind: homes[book.seed]?.kind ?? '', mood: homes[book.seed]?.mood ?? '', light: lighter.includes(book.seed),
  promise: bare(book.promise ?? ''), lead: book.lead ?? '', minutes: minutesOf({ book: book }), short: minutesFor({ book: book }), endings: Object.keys(book.endings ?? {}).length,
}))

/** The countries where there was fighting on the last day of 2000, for the way to the game. */
export const foughtIn2000 = (): string[] => (replay as unknown as Replay).starts['2000'].fighting

