import { readFileSync, writeFileSync } from 'node:fs'
import { century } from '../../src/model/century/engine.ts'
import { bornFrom, lifeOf } from '../../src/model/century/life.ts'
import type { FirstLives } from '../../src/model/century/lives-first.ts'
import { loadOdds } from '../../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../../src/model/century/load.ts'
import type { ShelfFile } from '../../src/components/century/shelf.ts'
import { stamped } from './stamp.ts'

/**
 * The first life a reader gets, by country and year of birth: in the one of the futures on the shelf where most different things happen in that country. A thing
 * that fewer than one future in twenty holds there counts against it, and a record that breaks off is dealt as rarely as records break off in all the futures.
 * Run it after scripts/century/shelf.ts. Writes src/data/century/first-lives.json in less than a minute.
 * nice node --experimental-strip-types scripts/century/first-lives.ts
 */
const setup = loadSetup({ from: 2025 }), words = loadWords()
const all = JSON.parse(readFileSync('src/data/century/futures.json', 'utf8')) as { futures: number; living: number[] }
const stopped = all.living.filter((living) => living === 0).length
/** One letter names a future, so thirty-six of the shelf at most: every record that stops, and the others by their numbers. */
const { spines } = JSON.parse(readFileSync('src/data/century/shelf.json', 'utf8')) as ShelfFile, bySeed = [...spines].sort((a, b) => Number(b.stops !== null) - Number(a.stops !== null) || a.seed - b.seed).slice(0, 36)
const runs = bySeed.map((spine) => century({ setup: setup, seed: spine.seed, to: 2100 })).sort((a, b) => a.seed - b.seed)
/** The first year of each stretch of births, and a year within it to try. */
const from = [bornFrom, 1965, 1990, 2012], births = [1950, 1978, 2001, 2030]
const rare = 0.05, tried = 5

type Found = { k: number; score: number }
const none: Found = { k: -1, score: -Infinity }
const choices = setup.start.countries.flatMap(({ iso3 }) => {
  const odds = loadOdds({ iso3: iso3 })
  // Lives are told only in the futures with the most kinds of events in this country, and in all of those that break off.
  const kinds = runs.map((run) => new Set(run.events.filter((event) => event.places.includes(iso3)).map((event) => event.type)).size)
  const looked = runs.map((_, k) => k).filter((k) => runs[k].stopped === null).sort((a, b) => kinds[b] - kinds[a] || a - b).slice(0, tried)
  const scoreOf = ({ k, born }: { k: number; born: number }): Found => {
    const life = lifeOf({ person: { born: born, iso3: iso3 }, century: runs[k], setup: setup, words: words, odds: odds })
    const home = life.moments.filter((moment) => runs[k].events[moment.n].places.includes(iso3)), met = new Map<string, number>()
    // The second thing of a kind counts for half, the third for a third.
    const told = home.reduce((sum, moment) => { const { type } = runs[k].events[moment.n], times = (met.get(type) ?? 0) + 1; met.set(type, times); return sum + moment.size / times }, 0)
    return { k: k, score: told + met.size - 4 * home.filter((moment) => moment.kind !== null && (odds.ever[moment.kind]?.at(-1) ?? 1) < rare).length }
  }
  const best = ({ of, born }: { of: number[]; born: number }): Found => of.map((k) => scoreOf({ k: k, born: born })).sort((a, b) => b.score - a.score)[0] ?? none
  const breaks = runs.flatMap((run, k) => (run.stopped === null ? [] : [k]))
  return births.map((born, at) => ({ iso3: iso3, at: at, whole: best({ of: looked, born: born }), broken: best({ of: breaks, born: born }) }))
})
// Records that break off go where they lose the least, at most once in a country.
const most = Math.round((choices.length * stopped) / all.futures), ends = new Map<string, number>()
for (const { iso3, at, broken } of [...choices].sort((a, b) => (b.broken.score - b.whole.score) - (a.broken.score - a.whole.score))) if (broken.k >= 0 && ends.size < most && !ends.has(iso3)) ends.set(iso3, at)
const of: Record<string, string> = {}
for (const { iso3, at, whole, broken } of choices) of[iso3] = (of[iso3] ?? '') + (ends.get(iso3) === at ? broken : whole).k.toString(36)
const file: FirstLives = { futures: all.futures, stopped: stopped, seeds: runs.map((run) => run.seed), from: from, of: of }
writeFileSync('src/data/century/first-lives.json', `${JSON.stringify(file)}\n`)
stamped({ results: ['first-lives.json'] })
const letters = Object.values(of).join('')
console.log(`${stopped} of ${all.futures} futures break off, so ${most} of ${choices.length} first lives do.`)
for (const [k, run] of runs.entries()) console.log(`${run.seed}${run.stopped === null ? '' : `, stops in ${run.stopped}`}: ${letters.split(k.toString(36)).length - 1}`)
