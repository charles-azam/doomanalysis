import { writeFileSync } from 'node:fs'
import { century } from '../../src/model/century/engine.ts'
import { oldOf } from '../../src/model/century/fights.ts'
import { published } from '../../src/model/century/published.ts'
import { examplesOf, killedBy, kinds, seenIn, worstOf, type Seen, type Told } from '../../src/model/century/worst.ts'
import { nearestIn } from '../../src/components/century/front-film.ts'
import { frontOf } from '../../src/components/century/opened.ts'
import { marksIn, openedAt } from '../../src/components/century/passages.ts'
import type { Setup } from '../../src/model/century/setup.ts'
import type { Counter } from './counter.ts'

/**
 * The bad side of the futures: every kind of catastrophe with its dead and one future that shows it, the wars of each pair, the civil wars of each country, how the wars of today end, the shortages, and the life of each country in its bad futures.
 * Writes src/data/century/worst.json for the front page, on the middle assumption. pass.ts runs it. The futures are those of levels.json and ends.json.
 */
/** How many futures the maps are taken from: the first of the ten thousand. */
const shown = 1000
/** Whether the text of a future, opened at a year, opens on that year and tells an event. */
function tells({ data, n, year, also }: { data: ReturnType<typeof published>['data']; n: number; year: number; also: boolean }): boolean {
  const opened = openedAt({ chapters: data.book.chapters, notes: data.notes, year: year, also: also })
  return opened?.year === year && marksIn(opened.content).includes(n)
}
/** One future for the map of each kind, taken from the first of the ten thousand: its dead are near the middle of all, its text, opened at the year of the event, tells it, and the page of that future counts the same dead. */
export function shownOf({ seen, middles, setup }: { seen: Seen[]; middles: Record<string, Told>; setup: Setup }): Record<string, NonNullable<Told['example']>> {
  const examples: Record<string, NonNullable<Told['example']>> = {}
  for (const { id, years, listed = false } of kinds) {
    for (const { seed, struck } of examplesOf({ seen: seen.slice(0, shown), id: id, middle: middles[id]?.dead[1] ?? 1 })) {
      const { data, run } = published({ seed: seed })
      // A war is told from the year it began, and taken out by its beginning.
      const end = run.events.find(({ key }) => key === struck.key)!, cause = id === 'war' ? run.events.find(({ n }) => n === end.because.find((from) => run.events.some((event) => event.n === from)))! : end
      if (!tells({ data: data, n: cause.n, year: cause.year, also: listed })) continue
      // The page of a future adds what heat kills over the decades of an epidemic: a reader must not find two numbers for one event.
      const entry = nearestIn({ entries: frontOf({ seed: seed }).entries, year: cause.year, killed: struck.size })
      if (entry === null || Math.abs(entry.dead / struck.size - 1) >= 0.05) continue
      const without = century({ setup: setup, seed: seed, to: 2100, response: 'severe', removed: new Set([cause.key]), scales: run.scales })
      const at = run.ids.indexOf(cause.places[0]), people = run.series.pop[(cause.year - run.from) * run.ids.length + at]
      // Two futures drift apart, and what differs elsewhere years later is not the war's doing: its dead are those of its own country, or of its two sides.
      const all = id === 'civil' ? { [cause.places[0]]: Number(((1000 * struck.size) / people).toPrecision(2)) } : killedBy({ run: run, without: without, year: cause.year, years: years })
      const killed = id === 'war' ? Object.fromEntries(Object.entries(all).filter(([iso3]) => cause.places.includes(iso3))) : all
      // One in a thousand is the least that the map can show. A war of giants can kill as many as it takes, and neither side be coloured.
      if (!Object.values(killed).some((dead) => dead >= 1)) continue
      examples[id] = { seed: seed, year: cause.year, dead: Number(struck.size.toPrecision(3)), killed: killed }
      break
    }
  }
  return examples
}

export const worst: Counter<Seen[]> = {
  needs: (futures) => ({ severe: futures }),
  open: ({ setup }) => { const part: Seen[] = [], old = oldOf({ setup: setup }); return { start: () => ({ run }) => void part.push(seenIn({ run: run, old: old })), part: () => part } },
  write: ({ parts, folder, setup }) => {
    const seen = parts.flat().sort((a, b) => a.seed - b.seed), examples = shownOf({ seen: seen, middles: worstOf({ seen: seen, ids: [], examples: {} }).kinds, setup: setup })
    const file = worstOf({ seen: seen, ids: setup.start.countries.map(({ iso3 }) => iso3), examples: examples })
    writeFileSync(`${folder}/worst.json`, `${JSON.stringify(file)}\n`)
    for (const [id, told] of Object.entries(file.kinds)) console.log(id, told.futures, told.dead.join(' '), 'mean', told.mean, 'year', told.year, 'example', told.example?.seed, told.example?.year, told.example?.dead)
    console.log(JSON.stringify(file.wars.slice(0, 12)), JSON.stringify(file.dear), file.anyDear)
    console.log('new civil wars a future', file.fights.each.join(' '), 'FRA', JSON.stringify(file.fights.civil.FRA))
    for (const [id, { on, over, ways, again, dead }] of Object.entries(file.fights.today)) console.log(id, 'on in 2030', on[2030 - file.fights.first], 'over', over.join(' '), JSON.stringify(ways), 'back', again, 'dead', dead.join(' '))
    return ['worst.json']
  },
}
