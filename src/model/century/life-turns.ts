import { people } from './book.ts'
import { passed as overtaken, peak as fullest, type Line } from './life-lines.ts'
import { mapWays, type Ways } from './life-share.ts'
import { capital } from './life-words.ts'
import type { Century, Setup } from './setup.ts'
import type { Words } from './words.ts'

/** Something that had turned in a country's own figures, and the ways to say it in the year it is told. A turn that no longer holds by then says nothing. */
export type Turn = { year: number; text: (year: number, dealt: (lines: readonly Line[]) => Ways) => string[] | Ways }

/** Years when something about the country itself turned: a neighbour was passed, the people were at their most. What it earns and how long it lives stand in the small lines under an entry. */
export function turnsOf({ century, setup, iso3, place, words, from, to }: { century: Century; setup: Setup; iso3: string; place: string; words: Words; from: number; to: number }): Turn[] {
  const Place = capital(place)
  const years = Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => from + k)
  const at = (year: number, id: string): number => (year - century.from) * century.ids.length + century.ids.indexOf(id)
  const turns: (Turn & { rank: number })[] = []
  const pop = (year: number): number => century.series.pop[at(year, iso3)]
  const struck = (year: number, id: string): boolean => { const k = at(year, id); return century.series.killed[k] > 0.003 * century.series.pop[k] || century.series.civil[k] === 2 || century.series.interstate[k] === 2 }
  const span = (a: number, b: number): number[] => Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => a + k).filter((year) => year >= century.from && year <= century.to)
  const peak = span(century.from, century.to).reduce((best, year) => (pop(year) > pop(best) ? year : best), century.from)
  // A people that is at its most because the next year killed many is not a subject for a remark.
  if (century.stopped === null && peak > from + 4 && peak < Math.min(to, 2096) && !span(peak, peak + 3).some((year) => struck(year, iso3))) turns.push({ year: peak, rank: 2, text: (_, dealt) => mapWays({ ways: dealt(fullest), by: (text) => text.replaceAll('{people}', people(pop(peak))).replaceAll('{People}', capital(people(pop(peak)))).replaceAll('{place}', place).replaceAll('{Place}', Place).replaceAll('{year}', String(peak)).replaceAll('{Year}', String(peak)) }) })
  // Countries are compared by output per person: middle incomes rest on surveys of different years.
  const output = (year: number, id = iso3): number => century.series.gdp[at(year, id)]
  const passed = (setup.start.countries[century.ids.indexOf(iso3)].borders).flatMap((id) => {
    if (output(from, id) < output(from) * 1.15) return []
    const year = years.find((y) => y + 6 <= to && [0, 1, 2, 3, 4, 5, 6].every((k) => output(y + k) > output(y + k, id)))
    // Overtaking a neighbour at war, or one that has just buried many of its people, is not something to be pleased about.
    if (year === undefined || span(Math.max(from, year - 10), year + 2).some((when) => struck(when, id))) return []
    return [{ year: year, id: id, size: century.series.pop[at(year, id)] }]
  }).sort((a, b) => b.size - a.size)[0]
  const other = passed ? (words.names[passed.id] ?? passed.id) : ''
  if (passed) turns.push({ year: passed.year, rank: 0, text: (now, dealt) => {
    const that = now === passed.year ? 'That year' : `In ${passed.year}`
    return mapWays({ ways: dealt(overtaken), by: (text) => text.replaceAll('{When}', that).replaceAll('{place}', place).replaceAll('{other}', other) })
  } })
  return turns.sort((a, b) => a.rank - b.rank || a.year - b.year)
}
