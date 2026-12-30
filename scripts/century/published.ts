import { readFileSync, writeFileSync } from 'node:fs'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { auc, valueOf, type History } from '../../src/model/century/replay.ts'
import { stamped } from './stamp.ts'

/**
 * The engine on the question of a published forecast. Hegre and others (2013) gave every country a chance of conflict inside it in each year. Their forecasts were scored on 2001 to 2009, made with data to 2000,
 * and on 2010 to 2018, made in 2011 with data to 2009 (Hegre, Nygård and Landsverk 2021, table 1). The engine starts in 2000 and in 2010 and is scored the same way: every country and every year is one case.
 * nice node --experimental-strip-types scripts/century/published.ts [runs, 1000]: writes src/data/century/published.json
 */
export type Marks = { auc: number; sure: { hits: number; alarms: number }; likely: { hits: number; alarms: number } }
export type Published = {
  source: { who: string; url: string }; runs: number
  /** `past`: the order by who fought at the start, then by years of conflict in the 20 before it. `stays`: whoever fought at the start fights on. */
  tests: { from: number; years: [number, number]; cases: number; fought: number; expected: number; engine: Marks; past: number; stays: { hits: number; alarms: number }; published: Marks & { years: [number, number] } }[]
  /** The countries most at risk in 2018, thirty of them, and how many had a conflict: the engine's list, that of the past alone, and the published one. */
  top: { year: number; of: number; fought: number; engine: number; past: number; published: number; publishedFought: number }
}
const source = { who: 'Hegre, Nygård and Landsverk 2021', url: 'https://academic.oup.com/isq/article/65/3/660/6104425' }
const theirs: Record<number, Published['tests'][number]['published']> = {
  2000: { years: [2001, 2009], auc: 0.944, sure: { hits: 0.369, alarms: 0.01 }, likely: { hits: 0.662, alarms: 0.037 } },
  2010: { years: [2010, 2018], auc: 0.919, sure: { hits: 0.275, alarms: 0.006 }, likely: { hits: 0.657, alarms: 0.035 } },
}
const history = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as History
const short = (value: number): number => Number(value.toFixed(3))
type Case = { iso3: string; year: number; chance: number; before: number; start: boolean; happened: boolean }
const rates = ({ cases, says }: { cases: readonly Case[]; says: (entry: Case) => boolean }): { hits: number; alarms: number } => {
  const share = (rows: readonly Case[]): number => short(rows.filter(says).length / rows.length)
  return { hits: share(cases.filter((entry) => entry.happened)), alarms: share(cases.filter((entry) => !entry.happened)) }
}

/** Every country that was a state at the start, in every year after it: the share of runs with a conflict inside, and what came. */
function casesOf({ from, to, runs }: { from: number; to: number; runs: number }): Case[] {
  const setup = loadSetup({ from: from }), { countries } = setup.start, n = countries.length, seen = new Float64Array((to - from) * n)
  for (let seed = 1; seed <= runs; seed++) {
    const { civil } = century({ setup: setup, seed: seed, to: to, quiet: true }).series
    for (let at = 0; at < seen.length; at++) seen[at] += Number(civil[n + at] > 0) / runs
  }
  const fought = (iso3: string, year: number): boolean => (valueOf({ history: history, iso3: iso3, name: 'civil', year: year }) ?? 0) > 0
  return countries.flatMap((country, i) => (country.since !== undefined ? [] : Array.from({ length: to - from }, (_, k) => ({
    iso3: country.iso3, year: from + 1 + k, chance: seen[k * n + i], before: Array.from({ length: 20 }, (_, back) => Number(fought(country.iso3, from - back)) * (back === 0 ? 20 : 1)).reduce((sum, value) => sum + value, 0), start: fought(country.iso3, from), happened: fought(country.iso3, from + 1 + k),
  }))))
}

const runs = Number(process.argv[2] ?? 1000), made = [{ from: 2000, to: 2009 }, { from: 2010, to: 2018 }].map(({ from, to }) => ({ from: from, to: to, cases: casesOf({ from: from, to: to, runs: runs }) }))
const last = made[1].cases.filter((entry) => entry.year === 2018), most = 30
const named = (of: (entry: Case) => number): number => [...last].sort((a, b) => of(b) - of(a)).slice(0, most).filter((entry) => entry.happened).length
const result: Published = {
  source: source, runs: runs,
  tests: made.map(({ from, to, cases }) => ({
    from: from, years: [from + 1, to], cases: cases.length, fought: cases.filter((entry) => entry.happened).length, expected: Math.round(cases.reduce((sum, entry) => sum + entry.chance, 0)),
    engine: { auc: short(auc({ cases: cases })), sure: rates({ cases: cases, says: (entry) => entry.chance > 0.5 }), likely: rates({ cases: cases, says: (entry) => entry.chance > 0.3 }) },
    past: short(auc({ cases: cases.map((entry) => ({ chance: entry.before, happened: entry.happened })) })), stays: rates({ cases: cases, says: (entry) => entry.start }), published: theirs[from],
  })),
  top: { year: 2018, of: most, fought: last.filter((entry) => entry.happened).length, engine: named((entry) => entry.chance), past: named((entry) => entry.before), published: 26, publishedFought: 35 },
}
writeFileSync('src/data/century/published.json', `${JSON.stringify(result)}\n`)
stamped({ results: ['published.json'], of: 'past' })
console.log(JSON.stringify(result, null, 1))
