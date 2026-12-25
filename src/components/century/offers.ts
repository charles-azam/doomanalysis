import type { Opened } from './film.ts'
import { marksIn, tellingOf, type Passage } from './passages.ts'
import type { Cut } from './taking.ts'
import { crowd, livesOf } from './tolls.ts'
import { people } from '../../model/century/measure.ts'
import type { EventType } from '../../model/century/setup.ts'

/** An event that a reader is offered to take out of a history. */
export type Offer = {
  cut: Cut; type: EventType; /** The passage that tells it. */ at: string | null
  /** Whether the author wrote another last page for a century without it. */ ending: boolean
  /** Who acted, where the event is named after them (film.ts). */ who: string | null
  /** The lives that hang on it, in a few words. */ says: string | null
  /** Whether it is known what the history is without it: another last page, or a century played again. */ known: boolean
  /** Whether it is one of the three that are named first in the list, and marked in the text. */ first: boolean
}

/** How many are named first. */
const firsts = 3
/**
 * The events to take out of a history, those that change it most first: the ones for which its author wrote another last page, then the others whose absence changes the most lives, by what is already
 * known of them (hinge.ts) and else by the people they killed. A history told by the program has the heaviest events of its film, those that a passage tells.
 */
export function offersOf({ volume: { data, cores, film }, hinges, passages }: Pick<Opened, 'volume' | 'hinges'> & { passages: Passage[] }): Offer[] {
  const told = new Set(passages.flatMap((passage) => marksIn(passage.content))), endings = Object.keys(data.book.endings ?? {}).map(Number)
  const byKey = new Map(Object.values(data.notes).map((note) => [note.key, note.n]))
  const known = new Map(hinges.flatMap((hinge) => { const n = byKey.get(hinge.key), lives = livesOf({ own: hinge.own, spared: hinge.spared ?? 0, alive: hinge.alive ?? 0 }); return n === undefined || lives === null || !told.has(n) ? [] : [[n, lives] as const] }))
  const beats = [...film].sort((a, b) => a.rank - b.rank).map((beat) => beat.n)
  const weighed = [...new Set([...endings, ...known.keys(), ...beats.filter((n) => told.has(n))])].filter((n) => data.notes[n]?.cut).map((n) => {
    const lives = known.get(n), dead = cores[n]?.dead ?? 0, ending = endings.includes(n), rank = beats.indexOf(n)
    return { n: n, ending: ending, lives: lives, dead: dead, weight: (ending ? 1e11 : 0) + Math.max(lives?.count ?? 0, dead) - (rank < 0 ? beats.length : rank) }
  }).sort((a, b) => b.weight - a.weight)
  return weighed.filter((entry, k) => k < firsts || entry.ending || entry.lives !== undefined).map(({ n, ending, lives, dead }, k) => {
    const note = data.notes[n]
    return {
      cut: { key: note.key, label: note.label, year: note.year }, type: note.type, at: tellingOf({ passages: passages, n: n, year: note.year })?.id ?? null, ending: ending, known: ending || lives !== undefined, first: k < firsts, who: cores[n]?.who ?? null,
      says: lives !== undefined ? `without it, ${crowd({ count: lives.count })} ${lives.text}` : dead >= 1000 ? `${people(dead)} killed` : null,
    }
  })
}
