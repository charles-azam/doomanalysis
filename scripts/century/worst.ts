import { writeFileSync } from 'node:fs'
import { century } from '../../src/model/century/engine.ts'
import { published } from '../../src/model/century/published.ts'
import { examplesOf, killedBy, kinds, seenIn, worstOf, type Seen, type Told } from '../../src/model/century/worst.ts'
import { marksIn, openedAt } from '../../src/components/century/passages.ts'
import type { Counter } from './counter.ts'

/**
 * The bad side of the futures: every kind of catastrophe with its dead and one future that shows it, the wars of each pair, the shortages, and the life of each country in its bad futures.
 * Writes src/data/century/worst.json for the front page, on the middle assumption. pass.ts runs it. The futures are those of levels.json and ends.json.
 */
/** How many futures the maps are taken from: the first of the ten thousand. */
const shown = 1000

export const worst: Counter<Seen[]> = {
  needs: (futures) => ({ severe: futures }),
  open: () => { const part: Seen[] = []; return { start: () => ({ run }) => void part.push(seenIn({ run: run })), part: () => part } },
  write: ({ parts, folder, setup }) => {
    const seen = parts.flat().sort((a, b) => a.seed - b.seed), examples: Record<string, NonNullable<Told['example']>> = {}, counted = worstOf({ seen: seen, ids: [], examples: {} })
    for (const { id, years, listed = false } of kinds) {
      // A map is taken from the first futures, and only from one whose text, opened at the year of the event, tells it.
      for (const { seed, struck } of examplesOf({ seen: seen.slice(0, shown), id: id, middle: counted.kinds[id]?.dead[1] ?? 1 })) {
        const { data, run } = published({ seed: seed })
        // A war is told from the year it began, and taken out by its beginning.
        const end = run.events.find(({ key }) => key === struck.key)!, cause = id === 'war' ? run.events.find(({ n }) => n === end.because.find((from) => run.events.some((event) => event.n === from)))! : end
        if (!marksIn(openedAt({ chapters: data.book.chapters, notes: data.notes, year: cause.year, also: listed })?.content ?? '').includes(cause.n)) continue
        const without = century({ setup: setup, seed: seed, to: 2100, response: 'severe', removed: new Set([cause.key]), scales: run.scales })
        examples[id] = { seed: seed, year: cause.year, dead: Number(struck.size.toPrecision(3)), killed: killedBy({ run: run, without: without, year: cause.year, years: years }) }
        break
      }
    }
    const file = worstOf({ seen: seen, ids: setup.start.countries.map(({ iso3 }) => iso3), examples: examples })
    writeFileSync(`${folder}/worst.json`, `${JSON.stringify(file)}\n`)
    for (const [id, told] of Object.entries(file.kinds)) console.log(id, told.futures, told.dead.join(' '), 'mean', told.mean, 'year', told.year, 'example', told.example?.seed, told.example?.year, told.example?.dead)
    return ['worst.json']
  },
}
