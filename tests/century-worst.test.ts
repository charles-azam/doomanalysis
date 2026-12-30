import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import totals from '../src/data/atlas/totals.json' with { type: 'json' }
import endsFile from '../src/data/century/ends.json' with { type: 'json' }
import levelsFile from '../src/data/century/levels.json' with { type: 'json' }
import middleFile from '../src/data/century/middle.json' with { type: 'json' }
import { ahead, nations } from '../src/data/century/nations.ts'
import { metrics, type Economy } from '../src/data/atlas/metrics.ts'
import { amountOf, amountSaid, withTotals, type Supplement } from '../src/model/atlas-units.ts'
import { marksIn, openedAt } from '../src/components/century/passages.ts'
import { published } from '../src/model/century/published.ts'
import type { LevelsFile } from '../src/model/century/levels.ts'
import type { Happening } from '../src/model/century/setup.ts'
import { examplesOf, killedBy, kinds, seenIn, worstOf, type Seen, type WorstFile } from '../src/model/century/worst.ts'

type Run = Parameters<typeof seenIn>[0]['run']
const event = (part: Partial<Happening> & Pick<Happening, 'n' | 'year' | 'type'>): Happening => ({ key: `e${part.n}`, places: [], because: [], ...part })
/** Two countries over three years. */
const mock = ({ seed, stopped = null, score, events }: { seed: number; stopped?: number | null; score: number[]; events: Happening[] }): Run =>
  ({ seed: seed, stopped: stopped, ids: ['IND', 'PAK'], world: [2025, 2026, 2027].map((year) => ({ year: year })), series: { score: Float32Array.from(score) }, events: events }) as unknown as Run

test('mock futures: a war of today is not a new one, a future that ends is the worst there is, and each kind keeps its dead', () => {
  const calm = seenIn({ run: mock({ seed: 1, score: [0.5, 0.4, 0.3, 0.2, 0.6, 0.5], events: [
    event({ n: 0, year: 2026, type: 'interstate-war', detail: 'known', places: ['RUS', 'UKR'] }), event({ n: 1, year: 2027, type: 'interstate-end', places: ['RUS', 'UKR'], size: 500_000, because: [0] }),
    event({ n: 2, year: 2026, type: 'interstate-war', places: ['PAK', 'IND'] }), event({ n: 3, year: 2027, type: 'interstate-end', places: ['PAK', 'IND'], size: 200_000, because: [2] }),
    event({ n: 4, year: 2027, type: 'shortage', about: 'grain', size: 2.4 }), event({ n: 5, year: 2027, type: 'shortage', about: 'oil', size: 1.4 }),
  ] }) })
  assert.deepEqual(calm.wars, { 'IND-PAK': { year: 2026, allOut: 2027, nuclear: null } })
  assert.deepEqual([Object.keys(calm.struck), calm.struck.war.size, calm.struck.war.alone, calm.dear], [['war'], 200_000, true, ['grain']])
  assert.deepEqual([calm.last, calm.worst].map((row) => row.map((value) => Number(value.toFixed(2)))), [[0.6, 0.5], [0.3, 0.2]])
  const over = seenIn({ run: mock({ seed: 2, stopped: 2027, score: [0.5, 0.4, 0.3, 0.2, 0.1, 0.1], events: [event({ n: 0, year: 2026, type: 'interstate-war', places: ['EST', 'RUS'] }), event({ n: 1, year: 2027, type: 'nuclear-use', detail: 'general', places: ['EST', 'RUS'], size: 5e9, because: [0] })] }) })
  assert.deepEqual([over.last, over.worst, over.wars['NATO-RUS'], over.struck.general.size], [[0, 0], [0, 0], { year: 2026, allOut: 2027, nuclear: 2027 }, 5e9])
  const seen: Seen[] = [calm, over], file = worstOf({ seen: seen, ids: ['IND', 'PAK'], examples: {} })
  assert.deepEqual([file.futures, file.ended, file.anyDear, file.dear], [2, 1, 1, { grain: 1 }])
  assert.deepEqual([file.kinds.general.futures, file.kinds.general.mean, file.places.IND], [1, 2.5e9, [0, 0.6, 0.6, 0.3, 0]])
  assert.deepEqual(file.wars.find(([pair]) => pair === 'NATO-RUS'), ['NATO-RUS', 1, 1, 1, 1, 1])
  assert.deepEqual(examplesOf({ seen: seen, id: 'war', middle: 200_000 }).map(({ seed }) => seed), [1])
  assert.deepEqual(examplesOf({ seen: seen, id: 'ruin', middle: 1e9 }), [])
})

test('mock replay: whom an event kills is what the same future without it spares', () => {
  const run = (killed: number[]) => ({ from: 2025, stopped: null, ids: ['A', 'B'], world: [{}, {}, {}], series: { pop: Float32Array.from([1000, 100, 990, 90, 980, 80]), killed: Float32Array.from(killed), slow: new Float32Array(6) } }) as unknown as Parameters<typeof killedBy>[0]['run']
  assert.deepEqual(killedBy({ run: run([0, 0, 10, 20, 5, 0]), without: run([0, 0, 0, 0, 6, 0]), year: 2026, years: 10 }), { A: 9, B: 200 })
})

const file = JSON.parse(readFileSync('src/data/century/worst.json', 'utf8')) as WorstFile
test('the bad side counts the same futures as the rest of the site', () => {
  const levels = levelsFile as unknown as LevelsFile, share = (count: number): number => count / file.futures
  assert.deepEqual([file.futures, file.ended], [10000, endsFile.rows.severe.ended])
  // The bomb can also end a war that was already being fought at the start, which the other file leaves out.
  for (const [pair, ...counts] of levels.rows.severe.wars.slice(0, 20)) { const own = file.wars.find((war) => war[0] === pair)!; counts.forEach((other, at) => assert.ok(Math.abs(share(own[at + 1] as number) - other) < 0.006, `${pair}: ${share(own[at + 1] as number)} and ${other}`)) }
  for (const { places, share: other } of middleFile.checks.nuclearBy.slice(0, 6)) { const own = file.wars.find(([pair]) => pair === places.join('-')); if (own !== undefined) assert.ok(Math.abs(share(own[5]) - other) < 0.003, `${places.join('-')}: ${share(own[5])} and ${other}`) }
  for (const [pair, first, second, third, allOut, nuclear] of file.wars) assert.ok(first <= second && second <= third && nuclear <= allOut && allOut <= third, pair)
})

test('a bad future is worse than today nearly everywhere, and its worst year worse still', () => {
  assert.deepEqual(Object.keys(file.places).sort(), nations.map(({ iso3 }) => iso3).sort())
  const now = (iso3: string): number => ahead.countries[iso3].score[0][1], places = Object.entries(file.places)
  for (const [iso3, [low, middle, high, worstMiddle, worstBad]] of places) {
    assert.ok(low <= middle && middle <= high && worstBad <= worstMiddle && worstMiddle <= middle && worstBad <= low, iso3)
    // Those that end are left out of the country pages: with them the bad future is worse.
    assert.ok(low <= ahead.countries[iso3].score.at(-1)![0] + 0.006, iso3)
  }
  assert.ok(places.filter(([iso3, row]) => row[0] < now(iso3)).length > 0.8 * places.length)
  assert.ok(places.every(([iso3, row]) => row[4] < now(iso3)))
  assert.ok(file.places.ZAF[0] < now('ZAF'), 'South Africa')
})

test('every kind of catastrophe has a future that shows it, with the dead that the map tells', () => {
  assert.deepEqual(Object.keys(file.kinds).sort(), kinds.map(({ id }) => id).sort())
  for (const { id, years, least } of kinds) {
    const { dead, example, futures } = file.kinds[id]
    assert.ok(futures > 50 && dead[0] <= dead[1] && dead[1] <= dead[2] && dead[0] >= least, id)
    assert.ok(example !== null && example.seed <= file.futures && example.dead >= dead[0] && example.dead <= dead[2] && example.year + years - 1 <= 2101, id)
    assert.ok(Object.values(example.killed).some((share) => share >= 1), `${id}: nobody is seen to die on the map`)
  }
})

test('the future named beside a map holds that catastrophe, its text opens on it, and the map holds its dead', () => {
  for (const { id, years, listed = false, is } of kinds) {
    const example = file.kinds[id].example!, { data, run } = published({ seed: example.seed })
    const told = run.events.find((event) => is(event) && (id === 'war' ? event.year >= example.year : event.year === example.year) && Number(event.size?.toPrecision(3)) === example.dead)
    assert.ok(told !== undefined, `${id}: not in future ${example.seed}`)
    const opened = openedAt({ chapters: data.book.chapters, notes: data.notes, year: example.year, also: listed }), cited = marksIn(opened?.content ?? '')
    assert.equal(opened?.year, example.year, `${id}: the text of future ${example.seed} opens elsewhere`)
    assert.ok(cited.includes(told.n) || told.because.some((n) => cited.includes(n)), `${id}: the text of future ${example.seed} does not tell it`)
    const before = (example.year - 2026) * run.ids.length, dead = run.ids.reduce((sum, iso3, at) => sum + (example.killed[iso3] / 1000) * run.series.pop[before + at], 0)
    // What a war sets off, and what heat adds over the decades of an epidemic, can add to its own dead.
    if (id !== 'war') assert.ok(Math.abs(dead / example.dead - 1) < (years > 10 ? 0.15 : 0.05), `${id}: ${dead.toPrecision(3)} on the map, ${example.dead} told`)
  }
})

test('a share of output never stands without its dollars, which agree with the output of the year', () => {
  const shares = metrics.filter(([, , unit]) => unit === '% GDP')
  assert.ok(shares.length >= 10)
  const extra = totals.values as unknown as Supplement, all = (observations.rows as unknown as Economy[]).map((row) => withTotals({ row: row, extra: extra[row.id] ?? {} }))
  for (const [code] of shares) {
    const beside = amountOf({ code: code })
    assert.ok(beside?.unit === 'USD', code)
    let compared = 0, off = 0, bare = 0
    for (const { series } of all) (series[code] ?? []).forEach((share, at) => {
      const gdp = series['NY.GDP.MKTP.CD']?.[at], dollars = series[beside.code]?.[at]
      if (share == null || gdp == null) return
      if (dollars == null) { bare++; return }
      compared++
      if (Math.abs(dollars - (share / 100) * gdp) > 0.02 * Math.max(Math.abs(dollars), 0.005 * gdp)) off++
    })
    assert.ok(compared > 500 && off < 0.05 * compared && bare < 0.03 * compared, `${code}: ${off} of ${compared} disagree, ${bare} without an amount`)
  }
  assert.equal(amountOf({ code: 'NY.GDP.PCAP.CD' }), undefined)
  assert.deepEqual([amountSaid({ value: 91_200_000_000, unit: 'USD' }), amountSaid({ value: -3.42e9, unit: '2015 US$' }), amountSaid({ value: 47_212_345, unit: 'people' })], ['$91.2B', '−$3.42B of 2015', '47.2M people'])
})
