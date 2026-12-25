import { sharesIn, write, type Book } from './book.ts'
import { endingOf, noteOf, type Note } from './notes.ts'
import type { Century, EventType } from './setup.ts'
import type { Words } from './words.ts'

/** Everything a page needs to show one history beside its globe, small enough to sit in the page. */
export type BookData = {
  book: Book
  notes: Record<string, Note>
  ids: string[]
  /** One byte for each country and year from 2025: its life score out of 100, plus 128 in a year of war; 127 where there is no record. */
  shades: string
  /** World totals by year. `life` is the life score out of 100, the average of the four shares after it. */
  world: { people: number[]; warming: number[]; wars: number[]; income: number[]; life: number[]; health: number[]; safety: number[]; comfort: number[]; surroundings: number[] }
  /** What the globe points to, year by year. */
  scenes: { n: number; year: number; type: EventType; places: string[]; label: string }[]
  dead: number
  /** The year the record breaks off, in a century that does not reach 2100. */
  stops: number | null
}
const loud = new Set<EventType>(['war-start', 'conflict-rise', 'interstate-war', 'interstate-rise', 'nuclear-use', 'pandemic', 'hazard', 'famine', 'coup', 'uprising', 'takeover', 'ai', 'ruin', 'shortage'])

/** The numbers of the events a text cites, in the order they come. */
export function cited({ book }: { book: Book }): number[] {
  const text = [...book.chapters.flatMap((chapter) => [...chapter.paragraphs, ...chapter.elsewhere]), ...book.closing].join(' ')
  return [...new Set([...text.matchAll(/\{(\d+)\}/g)].map((found) => Number(found[1])))]
}
function pack({ bytes }: { bytes: Uint8Array }): string {
  let text = ''
  for (let at = 0; at < bytes.length; at += 8192) text += String.fromCharCode(...bytes.subarray(at, at + 8192))
  return btoa(text)
}
export function unpack({ text }: { text: string }): Uint8Array {
  return Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0))
}

export function tell({ century, words, book }: { century: Century; words: Words; book?: Book }): BookData {
  const told = book ?? write({ century: century, words: words })
  const n = century.ids.length, s = century.series
  const bytes = new Uint8Array(s.pop.length)
  const until = century.stopped === null ? bytes.length : (century.stopped - century.from) * n
  for (let at = 0; at < bytes.length; at++) bytes[at] = at >= until ? 127 : Math.round(25 * (s.health[at] + s.safety[at] + s.comfort[at] + s.surroundings[at])) + (s.civil[at] === 2 || s.interstate[at] === 2 ? 128 : 0)
  const marks = cited({ book: told })
  const notes: Record<string, Note> = {}
  // The causes of what the text cites are kept too, three steps back, so that a reader can follow a chain.
  let edge = marks
  for (let depth = 0; depth < 4 && edge.length > 0; depth++) {
    for (const mark of edge) if (century.events[mark] && !notes[mark]) notes[mark] = noteOf({ event: century.events[mark], century: century, words: words })
    edge = edge.flatMap((mark) => notes[mark]?.because.map((cause) => cause.n) ?? []).filter((mark) => !notes[mark])
  }
  const inText = new Set(marks)
  const round = (values: number[], digits: number): number[] => values.map((value) => Number(value.toFixed(digits)))
  const four = century.world.map((entry) => sharesIn({ century: century, year: entry.year }))
  return {
    book: told, notes: notes, ids: century.ids, shades: pack({ bytes: bytes }),
    world: {
      people: round(century.world.map((w) => w.pop / 1e9), 2), warming: round(century.world.map((w) => w.warming), 2), income: century.world.map((w) => Math.round(w.gdp / w.pop)),
      life: round(century.world.map((w) => w.living * 100), 1), health: round(four.map((s) => s.health * 100), 1), safety: round(four.map((s) => s.safety * 100), 1), comfort: round(four.map((s) => s.comfort * 100), 1), surroundings: round(four.map((s) => s.surroundings * 100), 1),
      wars: century.world.map((_, year) => { let wars = 0; for (let i = 0; i < n; i++) wars += Number(s.civil[year * n + i] === 2); return wars }),
    },
    // A war between states that ended with a winner is shown where it was lost.
    scenes: century.events.filter((event) => inText.has(event.n) && event.places.length > 0).map((event) => ({ event: event, ending: endingOf({ event: event }) })).filter(({ event, ending }) => loud.has(event.type) || (ending !== null && ending.winner !== null))
      .map(({ event, ending }) => ({ n: event.n, year: event.year, type: event.type, places: ending !== null && ending.winner !== null ? [ending.loser, ending.winner] : event.places.slice(0, 3), label: notes[event.n].label })),
    dead: Math.round(century.world[century.world.length - 1].dead), stops: century.stopped,
  }
}
