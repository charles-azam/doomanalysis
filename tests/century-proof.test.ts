import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { figure } from '../scripts/century/guide-figures.ts'
import { fought, stories } from '../src/data/century/replay-verdict.ts'
import { warmingFrom } from '../src/model/century/climate.ts'
import { century } from '../src/model/century/engine.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { outsideOf, scoreOf, valueOf, type EnergyRecord, type Famines, type History, type Miss, type Replay, type Rivals, type Score, type Total } from '../src/model/century/replay.ts'
import { bestOf, fallen, shared, special } from '../src/model/century/replay-words.ts'
import { heaviest, rests, type Weight, type Weights } from '../src/model/century/weights-file.ts'

const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as T
const past = ['replay', 'fresh'].flatMap((name) => Object.values(read<Replay>(name).starts)).sort((a, b) => a.from - b.from), history = read<History>('history')
const near = (a: number, b: number, message: string, within = 2e-3): void => assert.ok(Math.abs(a - b) < within, `${message}: ${a}, not ${b}`)
const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length

test('A number from outside the record that the engine reads at a start is given to a simple forecast too', () => {
  // Made up: from three starts the engine misses income by 0.30, 0.40 and 0.50, and the average since 1870 by 0.40, 0.40 and 0.40.
  const gdp = past[0].quantities.find((miss) => miss.id === 'gdp')!
  const made = ([engine, since, own, others]: number[], from: number): Score => ({ ...past[0], from: from, quantities: [{ ...gdp, engine: engine, since: since, shared: own, still: others, trend: others, pace: others, peers: others, lead: { ...gdp.lead, low: -0.1, high: 0.2 } } as Miss] })
  const scores = [made([0.3, 0.4, 0.3, 0.6], 1980), made([0.4, 0.4, 0.5, 0.6], 1990), made([0.5, 0.4, 0.4, 0.6], 2000)]
  assert.deepEqual(scores.map(({ quantities: [miss] }) => bestOf({ miss: miss }).id), ['since', 'since', 'since'], 'it is a rival like the others')
  const said = shared({ scores: scores })!
  assert.match(said, /^On income no lead of the engine is beyond luck\./)
  assert.match(said, /gives every country that average, the engine is closer from one of three starts, level from one and further off from one\./)
  assert.match(said, /Beside the others alone it is closer from three of three starts\./)
  assert.match(said, /own pace of the world it is closer from one of three starts, level from one and further off from one: that is what its rules for single countries add\.$/)
  assert.equal(shared({ scores: [{ ...past[0], quantities: [{ ...gdp, since: undefined }] }] }), undefined, 'a file written before it says nothing')

  // A real start: the numbers come out of the setup that the runs read, and the forecasts out of the record and one line of arithmetic.
  const setup = loadSetup({ from: 2000 }), outside = outsideOf({ setup: setup }), runs = [1, 2, 3].map((seed) => century({ setup: setup, seed: seed, to: 2025, quiet: true }))
  const score = scoreOf({ start: setup.start, runs: runs, history: history, rival: read<Rivals>('rival')[2000], to: 2025, past: {}, famines: read<Famines>('famines'), takeovers: setup.pairs.takeovers, energy: read<{ record: EnergyRecord }>('energy').record, outside: outside })
  assert.equal(outside.since, setup.rates.growth.world.usual)
  assert.equal(outside.shared, setup.rates.growth.world.mean)
  const miss = score.quantities.find((entry) => entry.id === 'gdp')!, at = (iso3: string, year: number): number | null => valueOf({ history: history, iso3: iso3, name: 'gdp', year: year })
  const missed = (pace: number): number => mean(setup.start.countries.flatMap(({ iso3 }) => {
    const now = at(iso3, 2000), until = [2025, 2024, 2023, 2022].find((year) => at(iso3, year) !== null)
    return now === null || until === undefined ? [] : [Math.abs(Math.log(now) + pace * (until - 2000) - Math.log(at(iso3, until)!))]
  }))
  near(miss.since!, missed(outside.since), 'every country at the average since 1870')
  near(miss.shared!, missed(outside.shared), 'every country at the pace of the world')
  assert.ok(score.quantities.filter((entry) => entry.id !== 'gdp').every((entry) => entry.since === undefined && entry.shared === undefined))
  // Warming: as much carbon each year as at the start, turned into degrees by the engine's own published numbers.
  const total = (id: string): Total => score.totals.find((entry) => entry.id === id)!, { sensitivity, each, most } = outside.climate
  near(total('warming').rules!.burnt! - total('warming').rules!.still!, warmingFrom({ carbon: 25 * runs[0].world[0].net, years: 25, sensitivity: sensitivity, others: { each: each, most: most, luck: 0 } }), 'warming')
  assert.ok(total('income').rules!.since! > total('income').rules!.still!)
  assert.deepEqual(special.map(({ id }) => id), ['ages', 'since', 'burnt'])

  // Once the starts have been run with it, no reader meets a win on income without the rival that shares its number.
  for (const start of past) { const row = start.quantities.find((entry) => entry.id === 'gdp')!; if (row.since !== undefined) assert.ok(row.engine / row[bestOf({ miss: row }).id]! >= row.engine / row.since - 1e-9) }
  assert.equal(figure({ key: 'past.income' }), shared({ scores: past }) ?? '')
})

test('What matters most is told over all futures and over those that reach 2100, one beside the other', () => {
  const weight = (name: string, share: number): Weight => ({ id: name, name: name, share: share, low: share, high: share })
  const every = (weights: Weight[]): Weights['outcomes'] => ({ living: weights, income: weights, people: weights, warming: weights, dead: weights, wars: weights })
  const made: Weights = { futures: 100, stopped: 0.05, outcomes: every([weight('Growth', 0.1), weight('The bomb', 0.42), weight('Escape', 0.38), weight('Climate', 0.25)]), lasting: every([weight('Growth', 0.54), weight('The bomb', 0.3), weight('Escape', 0)]) }
  assert.deepEqual(heaviest({ weights: made, set: 'outcomes', id: 'living' }).map((entry) => entry.name), ['The bomb', 'Escape'], 'the first, and what weighs six tenths of it')
  assert.equal(rests({ weights: made, id: 'living', name: 'the life score' }), 'Over all futures, the life score in 2100 rests most on the bomb (42%) and escape (38%). Among the futures that reach 2100, it rests most on growth (54%).')

  // The guide and the page say both, and the share of futures that stop is not taken from the smaller set of these weights.
  const said = rests({ weights: read<Weights>('weights'), id: 'living', name: 'the life score' }), guide = readFileSync('research/century/engine.md', 'utf8')
  assert.ok(guide.includes(said), 'the finding of the guide')
  const table = guide.split('\n').find((line) => line.includes('Over all futures (') && line.startsWith('|'))
  assert.ok(table !== undefined && table.includes('Among those that reach 2100'), 'its table')
  const page = readFileSync('src/components/century/Weights.astro', 'utf8')
  assert.ok(page.includes("id: 'outcomes'") && page.includes("id: 'lasting'") && page.includes('rests({') && !page.includes('weights.stopped'))
})

test('The fall of conflict stands beside what the last starts made of the years since', () => {
  const start = (from: number, middle: number): Score => ({ ...past[0], from: from, to: 2025, totals: [{ id: 'now', name: 'Countries in conflict', unit: '', truth: 30, low: 1, middle: middle, high: 60 }] })
  // One start foresaw half of what came and the other three fifths of it: missed by 2 and 1.67 times, 1.83 on average.
  assert.equal(fallen({ scores: [start(2010, 15), start(1980, 90), start(2005, 18)], middle: 12, none: 28 }), 'The starts of 2005 and 2010 foresaw 18 and 15 for 2025, and 30 came. Missed in the same proportion, the 12 of 2100 would be 22. If riches brought no peace, it would be 28.')
  const said = figure({ key: 'slope.missed' })!
  assert.ok(readFileSync('research/century/engine.md', 'utf8').includes(said))
  assert.match(readFileSync('src/components/century/method/Slopes.astro', 'utf8'), /fallen\(\{/)

  // Famines: how many it named, and how many the poorest countries would have named.
  const all = (of: (score: Score) => number): number => past.reduce((sum, score) => sum + of(score), 0), hungry = figure({ key: 'past.hungry' })!
  for (const count of [all((score) => score.famine.places), all((score) => score.famine.named), all((score) => score.famine.poorest)]) assert.ok(hungry.includes(` ${count} `), `${count} in “${hungry}”`)
  assert.ok(readFileSync('research/century/engine.md', 'utf8').includes(hungry))
})

test('A war that is told names both sides, and nobody is a people or a faith', () => {
  const { starts } = read<Replay>('replay')
  // The page tells the start of 2000.
  for (const story of stories({ score: starts['2000'], history: history, names: new Map() })) if (/\bwar\b/i.test(story.text)) assert.match(story.text, /: .+ fought .+\.$/, `${story.name}: ${story.text}`)
  // Every country where a war came after 2000 can be picked by the next set of runs.
  for (const risk of starts['2000'].risk.filter((entry) => entry.war)) assert.ok(risk.iso3 in fought, `${risk.name}: who fought whom?`)
  for (const text of Object.values(fought)) assert.doesNotMatch(text, /muslim|christian|sunni|shia|kurds\b|tuareg|hutu|tutsi|armenians|ukrainians|russians/i)
})
