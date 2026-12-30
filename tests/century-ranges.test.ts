import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gatherer, middleOf } from '../scripts/century/middle.ts'
import { century } from '../src/model/century/engine.ts'
import { growthSources } from '../src/model/century/growth-words.ts'
import { loadSetup } from '../src/model/century/load.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'
import { behind, fewest, middleYears, type Line, type Middle, type Range } from '../src/model/century/middle-file.ts'

type Futures = { futures: number; income: number[]; people: number[]; warming: number[]; ending: string[] }
const read = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T
const roads = { 'AI stalls': 'stall', 'AI is steady': 'steady', 'AI is fast': 'fast', 'AI explodes': 'explosive' } as const

/** Every quantity to which the method page (middle.json), the guide and the list of all futures give two values. A figure of the guide may be rounded. */
function disagreements({ middle, dated, futures, guide }: { middle: Middle; /** The futures in which the year of AI is drawn. */ dated: Middle; futures: Futures; guide: string }): string[] {
  const found: string[] = []
  const hold = ({ what, said, value, within }: { what: string; said: number; value: number; within: number }): void => { if (!(Math.abs(said - value) <= within * 1.001)) found.push(`${what}: ${said} and ${value}`) }
  /** Figures as the guide writes them: $91,000 stands for anything that rounds to it. */
  const told = ({ what, text, values, step }: { what: string; text: string; values: readonly number[]; step?: number }): void => {
    const figures = text.replaceAll(',', '').replaceAll('−', '-').match(/-?\d+(?:\.\d+)?/g) ?? []
    if (figures.length !== values.length) found.push(`${what}: the guide says “${text}”`)
    else figures.forEach((figure, k) => hold({ what: `${what}, guide and page`, said: Number(figure), value: values[k], within: (step ?? 10 ** -(figure.split('.')[1]?.length ?? 0)) / 2 }))
  }
  const marked = (key: string): string => guide.split(`<!--=${key}-->`)[1]?.split('<!--/-->')[0].trim() ?? ''
  const cells = (key: string, name: string): string[] => marked(key).split('\n').find((row) => row.startsWith(`| ${name}`))?.split('|').slice(1, -1).map((cell) => cell.trim()) ?? []
  const line = (of: Line): Range => middle.lines[of][middleYears.indexOf(2100)], [world] = middle.nations.groups
  const asRange = ([low, mid, high]: Range): number[] => [mid, low, high]

  // The page and the guide.
  told({ what: 'futures', text: marked('middle.futures'), values: [middle.futures] })
  for (const [of, name] of [['people', 'People in 2100'], ['births', 'Births per woman in 2100'], ['life', 'Life expectancy in 2100'], ['warming', 'Warming in 2100']] as const) told({ what: `${of} in 2100`, text: cells('table.beside', name).slice(1, 3).join(' '), values: asRange(line(of)) })
  told({ what: 'growth to 2100', text: cells('table.beside', 'Growth of income').slice(1, 3).join(' '), values: asRange(middle.growth) })
  told({ what: 'growth to 2100, first of the table', text: cells('table.growth', '**The site').slice(3, 5).join(' '), values: asRange(middle.growth) })
  told({ what: 'growth to 2100, the year of AI drawn', text: cells('table.growth', '**The year of AI drawn').slice(3, 5).join(' '), values: asRange(dated.growth) })
  told({ what: 'people, life and births by income', text: [1, 3, 5].map((k) => cells('table.groups', 'World')[k]).join(' '), values: [world.engine.people[1], world.engine.life[1], world.engine.births[1]] })
  for (const [name, road] of Object.entries(roads)) {
    const { income, growth, reached } = dated.roads![road]
    told({ what: `income, ${road}`, text: new RegExp(`${road} (\\$[\\d,]+)`).exec(marked('roads.sentence'))?.[1] ?? '', values: [income[1]], step: 1000 })
    told({ what: `growth, ${road}`, text: cells('table.growth', name).slice(2, 5).join(' '), values: [reached ?? NaN, ...asRange(growth ?? [NaN, NaN, NaN])] })
  }
  // The page with itself.
  for (const [of, whole, size] of [['people', world.engine.people, 1000], ['births', world.engine.births, 1], ['life', world.engine.life, 1]] as const) whole.forEach((value, k) => hold({ what: `${of} of the world, chart and table`, said: value / size, value: line(of)[k], within: 0.001 * line(of)[k] }))
  hold({ what: 'income and its growth', said: middle.lines.income[0][1] * Math.exp(0.75 * middle.growth[1]), value: line('income')[1], within: 0.001 * line('income')[1] })
  // The page and the list of all futures, which other pages read. Four figures are kept on one side, whole hundreds, millions and hundredths of a degree on the other.
  if (middle.futures !== futures.futures) found.push(`futures: ${middle.futures} on the method page and ${futures.futures} in futures.json`)
  const ends = (name: 'income' | 'people' | 'warming'): Range => {
    const values = futures[name].filter((_, k) => !['machines', 'war', 'plague'].includes(futures.ending[k])).sort((a, b) => a - b)
    return [0.1, 0.5, 0.9].map((share) => values[Math.min(values.length - 1, Math.floor(share * values.length))]) as Range
  }
  const listed = [
    { what: 'income in 2100', range: line('income'), all: ends('income'), unit: 100 }, { what: 'people in 2100', range: line('people'), all: ends('people'), unit: 0.001 }, { what: 'warming in 2100', range: line('warming'), all: ends('warming'), unit: 0.01 },
  ]
  for (const { what, range, all, unit } of listed) range.forEach((value, k) => hold({ what: `${what}, page and futures.json`, said: all[k] * unit, value: value, within: unit / 2 + 0.0005 * value }))
  return found
}

test('Runs gathered apart give the ranges of runs gathered together, and a future that stops counts up to then', () => {
  const setup = loadSetup({ from: 2025 }), runs = [1, 2, 3, 4].map((seed) => century({ setup: setup, seed: seed, to: 2100 }))
  const stopped = { ...century({ setup: setup, seed: 5, to: 2100 }), stopped: 2062 }
  // Two of these futures hold only events written here: three wars between great powers and one that is not, two uses of the bomb by one pair in one future, and rebels who win once in Mali and twice in Chad.
  const event = (entry: Pick<Happening, 'type' | 'places'> & Partial<Happening>, n: number): Happening => ({ n: n, year: 2050, key: `mock ${n}`, because: [], ...entry })
  runs[1] = { ...runs[1], events: ([
    { type: 'interstate-end', places: ['CHN', 'USA'], size: 200000 }, { type: 'interstate-end', places: ['RUS', 'GBR'], size: 3000 }, { type: 'interstate-end', places: ['IND', 'PAK'], size: 900000 },
    { type: 'nuclear-use', places: ['PAK', 'IND'] }, { type: 'nuclear-use', places: ['IND', 'PAK'], year: 2070 }, { type: 'conflict-end', places: ['TCD'], detail: 'rebel victory' },
  ] as const).map((entry, n) => event({ ...entry, places: [...entry.places] }, n)) } satisfies Century
  runs[2] = { ...runs[2], events: ([
    { type: 'interstate-end', places: ['FRA', 'RUS'], size: 160000 }, { type: 'nuclear-use', places: ['CHN', 'USA'] }, { type: 'nuclear-use', places: ['IND', 'PAK'] },
    { type: 'conflict-end', places: ['TCD'], detail: 'rebel victory' }, { type: 'conflict-end', places: ['MLI'], detail: 'rebel victory' }, { type: 'conflict-end', places: ['NER'], detail: 'agreement' },
  ] as const).map((entry, n) => event({ ...entry, places: [...entry.places] }, n)) } satisfies Century
  const together = gatherer({ setup: setup, count: 5 }), apart = [gatherer({ setup: setup, count: 2 }), gatherer({ setup: setup, count: 3 })]
  const all = [...runs, stopped]
  all.forEach((run, k) => { together.add({ run: run, k: k }); apart[Number(k > 1)].add({ run: run, k: k > 1 ? k - 2 : k }) })
  const middle = middleOf({ setup: setup, parts: [together.gathered] })
  assert.deepEqual(middleOf({ setup: setup, parts: apart.map((part) => part.gathered) }), middle)

  const running = (year: number): typeof all => all.filter((run) => run.stopped === null || year < run.stopped)
  assert.deepEqual(middle.running, middleYears.map((year) => running(year).length))
  assert.equal(behind({ middle: middle, year: 2060 }) - behind({ middle: middle, year: 2065 }), 1)
  for (const year of [2060, 2100]) {
    const people = running(year).map((run) => run.world[year - 2025].pop / 1e9).sort((a, b) => a - b)
    assert.equal(middle.lines.people[middleYears.indexOf(year)][1], Number(people[Math.floor(people.length / 2)].toPrecision(4)))
  }
  assert.equal(middle.all?.futures, 5)
  // Each future follows a reading or a panel, and what the two sides see adds up to what all see.
  const { readings, panels } = middle.voices!
  assert.equal(readings.futures + panels.futures, 5)
  for (const kind of ['escape', 'takeover', 'made', 'nuclear', 'taiwan'] as const) assert.ok(Math.abs(readings.ever[kind] * readings.futures + panels.ever[kind] * panels.futures - 5 * (middle.ever[kind]?.by2100 ?? 0)) < 0.01, kind)
  // AI does desk work by 2027 in all of them, so nothing is told by its path. Where its year is drawn there is more to tell.
  assert.deepEqual([middle.desk, middle.roads, middle.plain], [undefined, undefined, undefined])
  const drawn = gatherer({ setup: setup, count: 5 })
  for (let k = 0; k < 5; k++) drawn.add({ run: century({ setup: setup, seed: 1 + k, to: 2100, work: 'drawn' }), k: k })
  assert.ok(Object.values(middleOf({ setup: setup, parts: [drawn.gathered] }).desk!).every((share, k, all) => share >= 0 && share <= 1 && (k === 0 || share >= all[k - 1])), 'the chance that AI does desk work never falls with the years')
  // The two written futures alone.
  const few = gatherer({ setup: setup, count: 2 })
  runs.slice(1, 3).forEach((run, k) => few.add({ run: run, k: k }))
  const { greats, nuclearBy, rebels } = middleOf({ setup: setup, parts: [few.gathered] }).checks!
  assert.deepEqual(greats, { wars: 3, toll: 160000, large: 0.6667 })
  assert.deepEqual(nuclearBy, [{ places: ['IND', 'PAK'], names: ['India', 'Pakistan'], share: 1 }, { places: ['CHN', 'USA'], names: ['China', 'United States'], share: 0.5 }])
  assert.deepEqual(rebels, [{ place: 'TCD', name: 'Chad', share: 1 }, { place: 'MLI', name: 'Mali', share: 0.5 }])
  assert.equal(middle.conflicts?.length, 76)
  // The world among the emitters is the world of the panel, in million tonnes.
  assert.ok(Math.abs(middle.emitters![0].years[1][1] / 1000 - middle.lines.carbon[middleYears.indexOf(2050)][1]) < 0.02)
})

const middle = read<Middle>('src/data/century/middle.json'), dated = read<Middle>('src/data/century/middle-drawn.json'), futures = read<Futures>('src/data/century/futures.json'), guide = readFileSync('research/century/engine.md', 'utf8')
/** A middle.json older than the pass that writes all files at once rests on 300 futures, and does disagree. The next pass.ts replaces it. */
const old = middle.running === undefined

test('The method page and the guide give one value for each quantity', { todo: old && 'run pass.ts, then guide.ts' }, () => {
  assert.deepEqual(disagreements({ middle: middle, dated: dated, futures: futures, guide: guide }), [])
  // One figure moved on either side is found.
  const [low, mid, high] = dated.roads!.stall.income, moved = { ...dated, roads: { ...dated.roads, stall: { ...dated.roads!.stall, income: [low, 0.85 * mid, high] as Range } } }
  assert.deepEqual(disagreements({ middle: middle, dated: moved, futures: futures, guide: guide }).map((entry) => entry.split(':')[0]), ['income, stall, guide and page'])
  assert.ok(disagreements({ middle: middle, dated: dated, futures: futures, guide: guide.replace(/(\| Warming in 2100, °C \| )[\d.]+(?= \|)/, '$19.99') }).some((entry) => entry.startsWith('warming in 2100')))

  // Where AI does not explode the world grows as published sources have it, less what warming and crises cost: these futures are those where societies adapt badly, and the sources leave both out. A file written before it was so lacks these futures.
  const published = growthSources.reduce((sum, { whole, weight }) => sum + whole * weight, 0)
  if (dated.tame?.growth) assert.ok(published - dated.tame.growth[1] > 0 && published - dated.tame.growth[1] < 0.35, `they grow by ${dated.tame.growth[1]}% a year, the sources have ${published.toFixed(2)}% on average: run tune.ts --growth, then pass.ts --only drawn`)
  assert.ok(dated.plain!.growth![1] < dated.growth[1] - 0.1 && dated.growth[1] < middle.growth[1])

  // Every range rests on enough futures.
  assert.ok(behind({ middle: middle, year: 2100 }) >= fewest)
  for (const [road, { reached }] of Object.entries(dated.roads!)) assert.ok((reached ?? 0) >= fewest, `${road} has ${reached} futures`)
})
