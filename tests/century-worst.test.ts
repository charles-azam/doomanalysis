import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import totals from '../src/data/atlas/totals.json' with { type: 'json' }
import endsFile from '../src/data/century/ends.json' with { type: 'json' }
import historyFile from '../src/data/century/history.json' with { type: 'json' }
import levelsFile from '../src/data/century/levels.json' with { type: 'json' }
import middleFile from '../src/data/century/middle.json' with { type: 'json' }
import { ahead, nations } from '../src/data/century/nations.ts'
import { metrics, type Economy } from '../src/data/atlas/metrics.ts'
import { amountOf, amountSaid, withTotals, type Supplement } from '../src/model/atlas-units.ts'
import { marksIn, openedAt } from '../src/components/century/passages.ts'
import { nearestIn } from '../src/components/century/front-film.ts'
import { frontOf } from '../src/components/century/opened.ts'
import { published } from '../src/model/century/published.ts'
import type { LevelsFile } from '../src/model/century/levels.ts'
import type { Happening } from '../src/model/century/setup.ts'
import { allOut, back, beginningsOf, fightsIn, fightsOf, oldOf, ways } from '../src/model/century/fights.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { slowDeadOf } from '../src/model/century/measure.ts'
import { examplesOf, killedBy, kinds, seenIn, worstOf, type Seen, type WorstFile } from '../src/model/century/worst.ts'

type Run = Parameters<typeof seenIn>[0]['run']
const event = (part: Partial<Happening> & Pick<Happening, 'n' | 'year' | 'type'>): Happening => ({ key: `e${part.n}`, places: [], because: [], ...part })
/** Two countries over three years. */
const mock = ({ seed, stopped = null, score, events }: { seed: number; stopped?: number | null; score: number[]; events: Happening[] }): Run =>
  ({ seed: seed, stopped: stopped, from: 2025, to: 2027, ids: ['IND', 'PAK'], world: [2025, 2026, 2027].map((year) => ({ year: year })), series: { score: Float32Array.from(score), civil: new Uint8Array(6), fallen: new Float32Array(6) }, events: events }) as unknown as Run

test('mock futures: a war of today is not a new one, a future that ends is the worst there is, and each kind keeps its dead', () => {
  const calm = seenIn({ run: mock({ seed: 1, score: [0.5, 0.4, 0.3, 0.2, 0.6, 0.5], events: [
    event({ n: 0, year: 2026, type: 'interstate-war', detail: 'known', places: ['RUS', 'UKR'] }), event({ n: 1, year: 2027, type: 'interstate-end', places: ['RUS', 'UKR'], size: 500_000, because: [0] }),
    event({ n: 2, year: 2026, type: 'interstate-war', places: ['PAK', 'IND'] }), event({ n: 3, year: 2027, type: 'interstate-end', places: ['PAK', 'IND'], size: 500_000, because: [2] }),
    event({ n: 4, year: 2027, type: 'shortage', about: 'grain', size: 2.4 }), event({ n: 5, year: 2027, type: 'shortage', about: 'oil', size: 1.4 }),
  ] }), old: {} })
  assert.deepEqual(calm.wars, { 'IND-PAK': { year: 2026, allOut: 2027, nuclear: null } })
  assert.deepEqual([Object.keys(calm.struck), calm.struck.war.size, calm.struck.war.alone, calm.dear], [['war'], 500_000, true, ['grain']])
  assert.deepEqual([calm.last, calm.worst].map((row) => row.map((value) => Number(value.toFixed(2)))), [[0.6, 0.5], [0.3, 0.2]])
  const over = seenIn({ run: mock({ seed: 2, stopped: 2027, score: [0.5, 0.4, 0.3, 0.2, 0.1, 0.1], events: [event({ n: 0, year: 2026, type: 'interstate-war', places: ['EST', 'RUS'] }), event({ n: 1, year: 2027, type: 'nuclear-use', detail: 'general', places: ['EST', 'RUS'], size: 5e9, because: [0] })] }), old: {} })
  assert.deepEqual([over.last, over.worst, over.wars['NATO-RUS'], over.struck.general.size], [[0, 0], [0, 0], { year: 2026, allOut: 2027, nuclear: 2027 }, 5e9])
  const seen: Seen[] = [calm, over], file = worstOf({ seen: seen, ids: ['IND', 'PAK'], examples: {} })
  assert.deepEqual([file.futures, file.ended, file.anyDear, file.dear], [2, 1, 1, { grain: 1 }])
  assert.deepEqual([file.kinds.general.futures, file.kinds.general.mean, file.places.IND], [1, 2.5e9, [0, 0.6, 0.6, 0.3, 0]])
  assert.deepEqual(file.wars.find(([pair]) => pair === 'NATO-RUS'), ['NATO-RUS', 1, 1, 1, 1, 1])
  assert.deepEqual(examplesOf({ seen: seen, id: 'war', middle: 500_000 }).map(({ seed }) => seed), [1])
  assert.deepEqual(examplesOf({ seen: seen, id: 'ruin', middle: 1e9 }), [])
})

test('mock futures: today’s wars end in their own way, a war that flares up within four years is the same one, and a civil war keeps its dead', () => {
  const years = Array.from({ length: 21 }, (_, k) => 2025 + k), ids = ['SDN', 'FRA', 'UKR'], row = (one: (year: number) => number[]): number[] => years.flatMap(one)
  /** Sudan is at war to 2030, quiet in 2031 and 2032, and at war again to 2034: one war, settled in 2036. France has a civil war from 2040 to 2042. */
  const war = (year: number): number => Number(year <= 2030 || (year >= 2033 && year <= 2034)), later = (year: number): number => Number(year >= 2040 && year <= 2042)
  const run = ({ seed: 1, stopped: null, from: 2025, to: 2045, ids: ids, world: years.map((year) => ({ year: year, pop: 1e8 })), series: {
    score: Float32Array.from(row(() => [0.2, 0.9, 0.5])), civil: Uint8Array.from(row((year) => [year <= 2035 ? 1 + war(year) : 0, 2 * later(year), 0])), fallen: Float32Array.from(row((year) => [5000 * war(year), 200_000 * later(year), 0])),
  }, events: [
    event({ n: 0, year: 2028, type: 'interstate-end', places: ['RUS', 'UKR'], size: 700_000, detail: 'ceasefire line', because: [] }), event({ n: 1, year: 2031, type: 'conflict-cool', places: ['SDN'] }), event({ n: 2, year: 2033, type: 'conflict-rise', places: ['SDN'] }),
    event({ n: 3, year: 2034, type: 'interstate-war', places: ['UKR', 'RUS'] }), event({ n: 4, year: 2035, type: 'conflict-cool', places: ['SDN'] }), event({ n: 5, year: 2035, type: 'interstate-end', places: ['UKR', 'RUS'], size: 10_000, detail: 'won', about: 'UKR', because: [3] }),
    event({ n: 6, year: 2036, type: 'conflict-end', places: ['SDN'], detail: 'agreement' }), event({ n: 7, year: 2040, type: 'war-start', places: ['FRA'], about: 'FRA:quarrel' }), event({ n: 8, year: 2043, type: 'conflict-end', places: ['FRA'], detail: 'low activity' }),
  ] }) as unknown as Run
  const seen = seenIn({ run: run, old: { 'RUS-UKR': 455_000 } })
  assert.deepEqual(seen.fights.today, { SDN: { over: 2035, settled: 2036, way: 'deal', again: null, dead: 30_000 }, 'RUS-UKR': { over: 2028, settled: null, way: 'line', again: 2034, dead: 245_000 } })
  assert.deepEqual(seen.fights.civil.map(({ place, year, to, dead, about }) => [place, year, to, dead, about]), [['FRA', 2040, 2043, 600_000, 'FRA:quarrel']])
  assert.deepEqual([seen.struck.civil.size, seen.struck.civil.year, seen.struck.war], [600_000, 2040, undefined])
  const file = fightsOf({ seen: [seen.fights, { civil: [], today: { SDN: { over: null, settled: null, way: 'never', again: null, dead: 1000 } } }], ids: ids, years: [2035, 2050], from: 2025, to: 2045 })
  assert.deepEqual([file.each, file.civil.FRA, file.civil.SDN], [[0.5, 0.5, 0.5], { by: [0, 1], allOut: 1, about: [['FRA:quarrel', 1]] }, { by: [0, 0], allOut: 0, about: [] }])
  assert.deepEqual([file.today.SDN.on[0], file.today.SDN.on[2035 - file.first], file.today.SDN.ways, file.today['RUS-UKR'].again, file.today['RUS-UKR'].on.slice(0, 3)], [2, 1, { deal: 1, never: 1 }, 1, [1, 0, 0]])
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

test('civil wars are counted as on the country pages, and no more of them begin in a year than on the record', () => {
  const { civil, today, each, years } = file.fights, share = (count: number): number => count / file.futures
  assert.deepEqual(Object.keys(civil).sort(), nations.map(({ iso3 }) => iso3).sort())
  // Where a war is being fought today, the country page counts that one too.
  for (const { iso3 } of nations) {
    const { by, allOut: great, about } = civil[iso3]
    assert.ok(by.every((count, at) => at === 0 || count >= by[at - 1]) && great <= by[by.length - 1] && about.every(([id, count]) => id.startsWith(iso3) && count <= by[by.length - 1]), iso3)
    if (today[iso3] === undefined) assert.ok(Math.abs(share(by[by.length - 1]) - ahead.countries[iso3].dangers.civil) < 0.012, `${iso3}: ${share(by[by.length - 1])} and ${ahead.countries[iso3].dangers.civil}`)
  }
  assert.ok(civil.FRA.by[2] > 0 && civil.USA.by[2] > civil.FRA.by[2], 'none is spared by hand')
  const recorded = Object.values(historyFile.countries).reduce((sum, country) => sum + beginningsOf({ levels: country.civil }), 0) / (2026 - historyFile.from), coming = each[0] / (years[years.length - 1] - 2026)
  assert.ok(coming > 0.5 * recorded && coming < 1.5 * recorded, `${coming} a year ahead, ${recorded} on record`)
  assert.ok(each[2] < each[1] && each[1] < each[0])
})

test('every war of today ends in one way in each future, and all-out means deadlier than the war in Ukraine so far', () => {
  const old = oldOf({ setup: loadSetup({ from: 2025 }) })
  assert.ok(Math.abs(old['RUS-UKR'] / allOut - 1) < 0.02, `${old['RUS-UKR']} killed so far`)
  for (const id of ['RUS-UKR', 'SDN', 'YEM', 'MMR', 'PSE', 'COD']) assert.ok(file.fights.today[id] !== undefined, `${id} is missing`)
  for (const [id, { on, over, ways: counted, again, dead }] of Object.entries(file.fights.today)) {
    assert.equal(Object.values(counted).reduce((sum, count) => sum + count, 0), file.futures, id)
    assert.ok(Object.keys(counted).every((way) => way in ways) && on.every((count, at) => count <= (at === 0 ? file.futures : on[at - 1])) && again <= file.futures, id)
    assert.ok(over[0] <= over[1] && over[1] <= over[2] && over[0] >= 2027 && dead[0] <= dead[1] && dead[1] <= dead[2] && back === 10, id)
    // Half are over by the middle year.
    if (over[1] < 2100) assert.ok(on[over[1] - 2027] <= 0.5 * file.futures && (over[1] === 2027 || on[over[1] - 2028] >= 0.5 * file.futures), `${id}: ${over[1]}`)
  }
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

test('a map of the front page opens the page of its future on that very catastrophe', () => {
  const lanes: Record<string, string> = { general: 'war', regional: 'war', few: 'war', war: 'war', civil: 'civil', ruin: 'machines', escape: 'machines', made: 'disease', great: 'disease', covid: 'disease', slow: 'disease', famine: 'hunger', disaster: 'nature' }
  for (const { id } of kinds) {
    const { seed, year, dead } = file.kinds[id].example!, entry = nearestIn({ entries: frontOf({ seed: seed }).entries, year: year, killed: dead })
    assert.ok(entry !== null && entry.lane === lanes[id] && Math.abs(entry.dead / dead - 1) < 0.05, `${id}: future ${seed} opens on ${entry?.says}, ${entry?.dead} dead for ${dead}`)
  }
})

test('the future named beside a map holds that catastrophe, its text opens on it, and the map holds its dead', () => {
  const old = oldOf({ setup: loadSetup({ from: 2025 }) })
  for (const { id, years, listed = false, is } of kinds) {
    const example = file.kinds[id].example!, { data, run } = published({ seed: example.seed })
    // A civil war is known by the event that begins it, since no event holds its dead.
    const begun = id === 'civil' ? fightsIn({ run: run, old: old }).civil.find((war) => war.year === example.year && Number(war.dead.toPrecision(3)) === example.dead)?.key : undefined
    // The toll of an epidemic that kills for decades is what it has killed when the record stops, as on every page.
    const sizeOf = (event: Happening): number | undefined => (event.type === 'epidemic' ? slowDeadOf({ century: run, event: event }) : event.size)
    const told = run.events.find((event) => (id === 'civil' ? event.key === begun : is(event) && (id === 'war' ? event.year >= example.year : event.year === example.year) && Number(sizeOf(event)?.toPrecision(3)) === example.dead))
    assert.ok(told !== undefined, `${id}: not in future ${example.seed}`)
    const opened = openedAt({ chapters: data.book.chapters, notes: data.notes, year: example.year, also: listed }), cited = marksIn(opened?.content ?? '')
    assert.equal(opened?.year, example.year, `${id}: the text of future ${example.seed} opens elsewhere`)
    assert.ok(cited.includes(told.n) || told.because.some((n) => cited.includes(n)), `${id}: the text of future ${example.seed} does not tell it`)
    const before = (example.year - 2026) * run.ids.length, dead = run.ids.reduce((sum, iso3, at) => sum + (example.killed[iso3] / 1000) * run.series.pop[before + at], 0)
    // What a war sets off, and what heat adds over the decades of an epidemic, can add to its own dead.
    if (id !== 'war' && id !== 'civil') assert.ok(Math.abs(dead / example.dead - 1) < (years > 10 ? 0.15 : 0.05), `${id}: ${dead.toPrecision(3)} on the map, ${example.dead} told`)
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
  assert.equal(amountOf({ code: 'NY.GDP.PCAP.CD' })?.code, 'NY.GDP.MKTP.CD')
  assert.equal(amountOf({ code: 'FP.CPI.TOTL.ZG' }), undefined)
  assert.deepEqual([amountSaid({ value: 91_200_000_000, unit: 'USD' }), amountSaid({ value: -3.42e9, unit: '2015 US$' }), amountSaid({ value: 47_212_345, unit: 'people' })], ['$91.2B', '−$3.42B of 2015', '47.2M people'])
})
