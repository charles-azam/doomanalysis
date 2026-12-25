import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { shareOver, sizeAt, topOf } from '../src/model/century/deadly.ts'
import { agedOnly, century, withPeers, yearOf } from '../src/model/century/engine.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { lineOf, outsideOf, scoreOf, valueOf, type EnergyRecord, type Famines, type History, type Rivals, type Score, type UnThen } from '../src/model/century/replay.ts'
import { bestOf, lost, older, paced } from '../src/model/century/replay-words.ts'
import type { Century, Setup, Start } from '../src/model/century/setup.ts'
import { acting, newInKind } from '../src/model/century/world-files.ts'

const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as T
const sum = (values: readonly number[]): number => values.reduce((all, value) => all + value, 0)
const sorted = (values: readonly number[]): number[] => [...values].sort((a, b) => a - b)
const history = read<History>('history'), starts = ['1980', '1985', '1990', '1995', '2000', '2005', '2010', '2025']
const setup = loadSetup({ from: 2025 }), iso = setup.start.countries.map((country) => country.iso3), count = iso.length

type Moved = { run: Century; moves: Float64Array; old: Float64Array }
/** Futures to 2060, with what came to each country or left it in each year, per person, and the share of its people aged 65 or more in 2050. */
const futures: Moved[] = Array.from({ length: 40 }, (_, seed) => {
  const before = new Float64Array(count), moves = new Float64Array(count * 36), old = new Float64Array(count)
  const run = century({ setup: setup, seed: seed + 1, to: 2060, quiet: true, watch: ({ year, when, countries }) => {
    for (const c of countries) {
      const people = c.ages.reduce((all, value) => all + value, 0)
      if (when === 'before moves') before[c.at] = people
      else if (when === 'after moves') moves[(year - 2025) * count + c.at] = people / before[c.at] - 1
      else if (year === 2050) old[c.at] = c.old
    }
  } })
  return { run: run, moves: moves, old: old }
})

test('Great earthquakes, floods and storms strike countries without a named danger, as often as on record, and none is counted twice', () => {
  const general = new Set(setup.hazards.filter((hazard) => hazard.general).map((hazard) => hazard.id)), named = new Set(setup.hazards.filter((hazard) => !hazard.general).flatMap((hazard) => hazard.places))
  const struck = futures.flatMap(({ run }) => run.events.filter((event) => event.type === 'hazard' && general.has(event.about ?? '')))
  const each = struck.length / futures.length / 35
  // The list of EM-DAT holds about one in two years that no named danger of hazards.json would have caused.
  assert.ok(each > 0.2 && each < 0.7, `${each.toFixed(2)} a year`)
  assert.ok(new Set(struck.filter((event) => !named.has(event.places[0])).map((event) => event.places[0])).size > 30, 'they strike many countries that have no danger of their own')
  for (const event of struck) assert.ok(event.places.length === 1 && (event.size ?? 0) >= 100)
  const dead = sum(futures.flatMap(({ run }) => run.events.filter((event) => event.type === 'hazard' && event.year > 2026).map((event) => event.size ?? 0))) / futures.length / 34
  assert.ok(dead > 8_000 && dead < 80_000, `${Math.round(dead)} dead a year, about 25,000 on record`)
  // With the named dangers gone the record's own chance comes back to the countries that had them.
  const alone: Setup = { ...setup, hazards: setup.hazards.filter((hazard) => hazard.general) }, holds = (runs: readonly Century[]): number => runs.flatMap((run) => run.events.filter((event) => event.about === 'great-earthquake' && named.has(event.places[0]))).length
  const without = Array.from({ length: 12 }, (_, seed) => century({ setup: alone, seed: seed + 1, to: 2060, quiet: true }))
  assert.ok(holds(without) > holds(futures.slice(0, 12).map(({ run }) => run)), 'a named danger comes off the chance of its country')
})

test('A disaster can kill more than any since 1965, never more than any in history, and its chance is the same wherever it is read', () => {
  for (const from of starts) {
    const { kinds, worst } = loadSetup({ from: Number(from) }).disasters
    for (const kind of Object.values(kinds)) for (const people of [2e6, 5e7, 1.4e9]) {
      const least = Math.min(1000, Math.max(100, people * 1e-4)), top = topOf({ kind: kind, worst: worst, people: people, least: least }), sizes = Array.from({ length: 1001 }, (_, k) => sizeAt({ kind: kind, place: k / 1001, top: top }))
      assert.ok(top * least <= kind.tail.most + 1 && top * least <= people * worst + 1 && sizes.every((size, k) => size >= 0.99 && size <= top + 1e-9 && (k === 0 || size >= sizes[k - 1])), `${from} ${people}`)
      for (const times of [4, 10, 50].filter((each) => each < top)) assert.ok(Math.abs(shareOver({ kind: kind, times: times, top: top }) - sizes.filter((size) => size >= times).length / sizes.length) < 0.01, `${from} ${times}`)
    }
  }
  const { flood } = setup.disasters.kinds, top = topOf({ kind: flood, worst: setup.disasters.worst, people: 1.4e9, least: 1000 })
  assert.ok(1000 * Math.max(...flood.sizes) < 31_000 && shareOver({ kind: flood, times: 100, top: top }) > 0.003, 'a flood can kill 100,000')
})

test('No great earthquake or storm comes where the ground and the sea make none, from any start', () => {
  for (const from of starts) {
    const { earthquake, flood, storm } = loadSetup({ from: Number(from) }).disasters.kinds
    // Germany, Britain, Poland, Sweden, Chad and Brazil had 100,000 dead in earthquakes, and Mali, Azerbaijan and Burundi in storms.
    for (const calm of ['DEU', 'GBR', 'POL', 'SWE', 'TCD', 'BRA', 'AUS', 'NGA']) assert.equal(earthquake.places[calm], undefined, `an earthquake in ${calm} from ${from}`)
    for (const inland of ['MLI', 'AZE', 'BDI', 'TCD', 'DEU', 'POL', 'AFG']) assert.equal(storm.places[inland], undefined, `a storm in ${inland} from ${from}`)
    for (const known of ['IRN', 'IDN', 'JPN', 'CHL', 'HTI', 'TUR']) assert.ok(earthquake.places[known] !== undefined, `${known} from ${from}`)
    for (const known of ['PHL', 'BGD', 'HND', 'HTI', 'USA']) assert.ok(storm.places[known] !== undefined, `${known} from ${from}`)
    assert.ok(Object.keys(flood.places).length > 150)
  }
  for (const { run } of futures) for (const event of run.events) {
    const kind = (event.about ?? '').match(/^great-(earthquake|storm)$/)?.[1] as 'earthquake' | 'storm' | undefined
    if (kind) assert.ok(setup.disasters.kinds[kind].places[event.places[0]] !== undefined, `${event.about} in ${event.places[0]}`)
  }
})

test('An eruption that nobody can place has its dead as well as its damage', () => {
  const nowhere = setup.hazards.find((hazard) => hazard.kind !== 'pandemic' && hazard.places.length === 0 && !hazard.general)!
  const run = century({ setup: { ...setup, hazards: [{ ...nowhere, yearly: 1 }] }, seed: 3, to: 2028, quiet: true })
  const event = run.events.find((entry) => entry.about === nowhere.id)!, at = event.year - run.from, killed = iso.map((_, i) => run.series.killed[at * count + i])
  assert.ok(sum(killed) >= 0.98 * (event.size ?? 0) && (event.size ?? 0) > 1000, `${Math.round(sum(killed))} of ${event.size}`)
  assert.ok(killed.every((dead) => dead > 0), 'every country loses people')
})

test('No start takes the year of a disaster for the level of a country', () => {
  for (const from of starts) {
    const start = read<Start>(`starts/${from}`), year = start.year
    for (const country of start.countries) {
      const life = (at: number): number | null => valueOf({ history: history, iso3: country.iso3, name: 'life', year: at })
      // The record of 2024 and 2025 is not in history.json for every country: a start is held to the years that are.
      const blow = [year - 2, year - 1, year].find((at) => { const [far, then, now, last] = [life(at - 4), life(at - 1), life(at), life(year)]; return far !== null && then !== null && now !== null && last !== null && then - now > 3 && then > far && last < then - 1 })
      if (blow !== undefined) assert.ok(country.dip !== undefined && country.life > life(blow)! + 2.5, `${country.iso3} starts ${from} on ${country.life} years, ${life(blow)} in ${blow}`)
    }
  }
  for (const [iso3, level] of [['PSE', 76], ['LBY', 74]] as const) {
    const i = iso.indexOf(iso3), entry = setup.start.countries[i], [{ run }] = futures
    assert.ok(entry.life > level && entry.dip !== undefined, `${iso3} starts on ${entry.life}`)
    assert.ok(Math.abs(run.series.life[i] - (entry.life - entry.dip.life)) < 0.01, 'the first year shows the blow')
// In Palestine the war goes on, and takes lives anew each year.
    if (iso3 === 'LBY') assert.ok(sorted(futures.map((future) => future.run.series.life[5 * count + i]))[20] > level, 'back in five years')
  }
})

test('The largest countries gain and lose people as they have on record', () => {
  const spread = (iso3: string): number => { const i = iso.indexOf(iso3), all = sorted(futures.filter(({ run }) => run.stopped === null).map(({ moves }) => 100 * sum(Array.from({ length: 10 }, (_, k) => moves[(16 + k) * count + i])))); return all[Math.round(0.9 * (all.length - 1))] - all[Math.round(0.1 * (all.length - 1))] }
  // Ten-year averages in people per 1,000 a year. With one size for all countries they lay 3.9 apart in China, whose decades on record lie half a person apart.
  assert.ok(spread('CHN') < 3, `China: ${spread('CHN').toFixed(1)}`)
  // Over forty futures a spread is known to about a sixth of itself.
  assert.ok(spread('IDN') < 4.8 && spread('IND') < 3.4, `Indonesia ${spread('IDN').toFixed(1)}, India ${spread('IND').toFixed(1)}`)
  assert.ok(spread('MEX') > spread('CHN') && spread('BGD') > spread('IND'), 'a country that has strayed far still does')
  const { own } = setup.rates.moves
  assert.ok(['CHN', 'IND', 'BRA', 'IDN'].every((iso3) => own[iso3] < 0.9) && own.MEX > 1 && own.BGD > 1)
  // Sized by how far they lay from no moves at all, countries of steady immigration had the widest luck of all, and six futures in ten had a decade of net emigration from the United States. None of 21 such decades on record had one.
  assert.ok(own.USA < 1.05 && own.CAN < 1.3 && own.AUS < 1.3, `${own.USA}, ${own.CAN}, ${own.AUS}`)
  const lost = futures.filter(({ moves }) => [6, 16].some((first) => sum(Array.from({ length: 10 }, (_, k) => moves[(first + k) * count + iso.indexOf('USA')])) < 0)).length
  assert.ok(lost <= 0.25 * futures.length, `${lost} futures of ${futures.length} with a decade in which more left the United States than came`)
})

test('Hunger takes the smallest first, and the child deaths of the year show it', () => {
  // Somalia in 2011: 1.6% of the people died of hunger, half of them under five, and the United Nations count 357 child deaths in 1,000 where 185 were usual.
  const entry = loadSetup({ from: 2010 }).start.countries.find((country) => country.iso3 === 'SOM')!
  const after = (killed: Partial<Record<'starved' | 'elders' | 'fallen' | 'alike', number>>): ReturnType<typeof yearOf> => yearOf({ entry: entry, people: setup.people, ...killed })
  const calm = after({}), hungry = after({ starved: 0.016 }), struck = after({ alike: 0.016 }), ill = after({ elders: 0.002 }), fought = after({ fallen: 0.002 })
  const small = (of: Float64Array): number => sum([...of.slice(1, 5)]), all = (of: Float64Array): number => sum([...of])
  const missing = (of: ReturnType<typeof yearOf>): number => all(calm.ages) - all(of.ages)
  assert.ok(Math.abs(missing(hungry) / missing(struck) - 1) < 0.1, 'as many die')
  assert.ok((small(calm.ages) - small(hungry.ages)) / missing(hungry) > 0.33 && (small(calm.ages) - small(struck.ages)) / missing(struck) < 0.2, 'more of them children')
  assert.ok(hungry.child > 300 && hungry.child < 420, `${hungry.child.toFixed(0)} child deaths in 1,000`)
  assert.ok(Math.abs(calm.child - entry.child) < 0.5 && ill.child === calm.child && fought.child === calm.child, 'an epidemic like COVID-19 and battle show no child deaths')
  assert.ok(all(ill.ages.slice(65)) < all(calm.ages.slice(65)) && small(ill.ages) === small(calm.ages), 'such an epidemic takes the old')
  const past = loadSetup({ from: 1980 }), n = past.start.countries.length
  const rises = Array.from({ length: 12 }, (_, seed) => century({ setup: past, seed: seed + 1, to: 2025, quiet: true })).flatMap(({ events, series, from }) => events.filter((event) => event.type === 'famine' && event.year > 1981).flatMap((event) => {
    const i = past.start.countries.findIndex((country) => country.iso3 === event.places[0]), now = (event.year - from) * n + i
    return series.killed[now] > 0.01 * series.pop[now] ? [series.child[now] / series.child[now - n]] : []
  }))
  assert.ok(rises.length > 5 && sorted(rises)[Math.floor(rises.length / 2)] > 1.3, `${rises.length} famines, a rise of ${sorted(rises)[Math.floor(rises.length / 2)]}`)
})

test('Every start breathes the air of its own year, told the same way', () => {
  const clean = (iso3: string): number => setup.start.countries[iso.indexOf(iso3)].cleanAir
  // The counts of 2017 gave China 0.19, Turkey 0.08 and Ethiopia 0.23, beside averages of 32, 26 and 24 micrograms in 2023.
  assert.ok(clean('CHN') > 0.5 && clean('TUR') > 0.75 && clean('ETH') > 0.8 && clean('IND') < 0.2, `${clean('CHN')}, ${clean('TUR')}, ${clean('ETH')}, ${clean('IND')}`)
  for (const from of starts) {
    const { countries } = loadSetup({ from: Number(from) }).start, measured = countries.filter((country) => country.pm25 !== null).sort((a, b) => a.pm25! - b.pm25!)
    for (const [k, country] of measured.entries()) if (k > 0) assert.ok(country.cleanAir <= measured[k - 1].cleanAir + 1e-3, `${country.iso3} from ${from}`)
    assert.ok(countries.every((country) => country.cleanAir >= 0 && country.cleanAir <= 1))
  }
})

test('The first year of a start has the births and deaths that were counted', () => {
  for (const from of starts.map(Number)) {
    const past = loadSetup({ from: from }), { countries } = past.start
    let births = 0, born = 0, apart = 0, seen = 0
    for (const entry of countries) {
      if (entry.dip !== undefined || entry.civil === 2 || entry.interstate === 2) continue
      const people = 1000 * sum(entry.ages), year = yearOf({ entry: entry, people: past.people })
      births += year.births; born += (entry.born * people) / 1000; apart += Math.abs(Math.log(((year.births + people - sum([...year.ages])) * 1000) / (entry.died * people))); seen++
    }
    // The year runs from the middle of the start to the middle of the next, so a few more die than were counted. By the tables alone the deaths of a country lie 3.5 to 4.8% from its count.
    assert.ok(Math.abs(births / born - 1) < 0.02 && apart / seen < 0.027, `${from}: births ${(births / born).toFixed(3)} of the record, deaths ${(100 * apart / seen).toFixed(1)}% from it`)
  }
})

test('Workers leave the Gulf before they are old', () => {
  for (const [iso3, least, most] of [['ARE', 0.01, 0.07], ['QAT', 0.01, 0.07], ['KWT', 0.03, 0.115], ['SAU', 0.05, 0.12]] as const) {
    // By the United Nations 2.1, 3.0, 6.6 and 8.2%. With one rate of return for the six, 9.6, 10.8, 12.5 and 7.7%.
    const middle = sorted(futures.map(({ old }) => old[iso.indexOf(iso3)]))[20]
    assert.ok(middle > least && middle < most, `${iso3}: ${(100 * middle).toFixed(1)}% of 65 or more in 2050`)
  }
})

test('Each century draws its pace of child deaths, as far from the middle as such a middle has missed', () => {
  const { child } = setup.rates.health, at = (strays: number): Setup => ({ ...setup, rates: { ...setup.rates, health: { ...setup.rates.health, child: { ...child, strays: strays } } } })
  assert.ok(child.baseLately > child.base + 0.003 && child.strays > 0.004, 'the fall has slowed since 2015, and rules of its kind have missed')
  const fall = (of: Setup, seed: number): number => { const { series } = century({ setup: of, seed: seed, to: 2035, quiet: true }); return sum(iso.map((_, i) => Math.log(series.child[i] / series.child[10 * count + i]))) / count }
  const strayed = Array.from({ length: 12 }, (_, k) => fall(setup, k + 1) - fall(at(0), k + 1))
  assert.ok(strayed.some((value) => value > 0.01) && strayed.some((value) => value < -0.01), strayed.map((value) => value.toFixed(3)).join(', '))
  // The pace lies anywhere between that of the average person’s country and that of the middle one: a middle country that is 2 points a year faster moves some centuries by hardly anything and others by most of it.
  const typical = (pace: number): Setup => ({ ...at(0), edges: { ...setup.edges, typical: pace } }), taken = Array.from({ length: 12 }, (_, k) => (fall(typical(-0.05), k + 1) - fall(typical(-0.03), k + 1)) / 0.2)
  assert.ok(taken.every((part) => part > -0.02 && part < 1.02) && Math.min(...taken) < 0.35 && Math.max(...taken) > 0.55, taken.map((part) => part.toFixed(2)).join(', '))
})

test('The slow waves do not hang on where the decades are cut, and begin with a draw', () => {
  // Read off one cut, the wave of democracy came out at 0.0011 from 2000 and 2010 and at 0.0042 to 0.0049 from 1995, 2005 and 2025.
  const waves = [1995, 2000, 2005, 2010, 2025].map((from) => loadSetup({ from: from }).rates.democracy.wave.slow.spread)
  assert.ok(Math.max(...waves) < 1.5 * Math.min(...waves), waves.map((wave) => wave.toFixed(4)).join(', '))
  // From waves that began at nothing, the world's births three years on lay in half the range they need.
  const past = loadSetup({ from: 2010 }), n = past.start.countries.length
  const births = Array.from({ length: 30 }, (_, seed) => { const { series } = century({ setup: past, seed: seed + 1, to: 2011, quiet: true }); return sum(past.start.countries.map((_, i) => Math.log(series.fertility[n + i] / series.fertility[i]))) / n })
  const mean = sum(births) / births.length, { shared = 0 } = past.rates.health.births.slow
  assert.ok(Math.sqrt(sum(births.map((value) => (value - mean) ** 2)) / births.length) > 0.8 * shared, 'the first year already strays as a decade does')
})

test('Ordinary medicine is in the fitted pace of health and moves nothing on top of it', () => {
  const ordinary = setup.technologies.filter((technology) => !newInKind.includes(technology.id) && (technology.effects.childDeaths !== undefined || technology.effects.lifeExpectancy !== undefined))
  assert.ok(ordinary.length > 10)
  for (const technology of ordinary) assert.ok(acting({ technology: technology }).childDeaths === undefined && acting({ technology: technology }).lifeExpectancy === undefined, technology.id)
  const louder = (ids: readonly string[]): Setup => ({ ...setup, technologies: setup.technologies.map((technology) => (ids.includes(technology.id) ? { ...technology, years: { p10: 2028, p50: 2030, p90: 2032 }, effects: { ...technology.effects, childDeaths: 0.5, lifeExpectancy: 8 } } : technology)) })
  const lives = (of: Setup): number => { const { series } = century({ setup: of, seed: 5, to: 2075, quiet: true }); return sum(iso.map((_, i) => series.life[50 * count + i])) / count }
  const known = new Map(setup.technologies.map((technology) => [technology.id, technology]))
  /** The same years of arrival, with and without the louder effects. */
  const plain = (ids: readonly string[]): Setup => { const of = louder(ids); return { ...of, technologies: of.technologies.map((technology) => ({ ...technology, effects: known.get(technology.id)!.effects })) } }
  const ids = ordinary.map(({ id }) => id)
  assert.equal(lives(louder(ids)), lives(plain(ids)))
  assert.ok(lives(louder(newInKind)) > lives(plain(newInKind)) + 0.5, 'what is new in kind does move lives')
})

test('People who live by the table die as the table says', () => {
  const [entry] = setup.start.countries, people = setup.people, women = { ...entry, ages: entry.ages.map((_, group) => (group === 5 ? 1000 : 0)), women: 0.5, dip: { life: 0, child: 0 } }
  /** Everyone born in one year followed to the end, with nobody else born. */
  const lived = ({ life, child }: { life: number; child: number }): number => {
    const born = (of: { life: number; child: number }): Float64Array => agedOnly({ entry: { ...women, life: of.life, child: of.child }, people: people, years: 1, moves: 0, told: () => ({ fertility: 3, ...of }) })
    // At one child death in 100,000 the newborn of the year are the births.
    const births = born({ life: life, child: 0.01 })[0]
    const rest = Array.from({ length: 105 }, (_, k) => agedOnly({ entry: { ...women, life: life, child: child }, people: people, years: k + 1, moves: 0, told: (ahead) => ({ fertility: ahead === 1 ? 3 : 0, life: life, child: child }) })[Math.min(100, k)])
    return sum(rest.slice(0, 100)) / births + rest[100] / births
  }
  for (const [life, child] of [[55, 110], [73, 22], [80, 5]] as const) {
    const found = lived({ life: life, child: child })
    assert.ok(Math.abs(found - life) < 0.3, `${life} years by the table, ${found.toFixed(2)} lived`)
  }
})

test('The health share of the life score follows the dead of the year and never rises as lives shorten', () => {
  const from = loadSetup({ from: 1980 }), run = century({ setup: from, seed: 2, to: 2025, quiet: true }), all = from.start.countries.length
  let fell = 0, short = 0
  for (let k = 1; k <= 45; k++) for (let i = 0; i < all; i++) {
    const [now, before] = [k * all + i, (k - 1) * all + i], less = run.series.life[before] - run.series.life[now]
    if (less < 0.3) continue
    fell++
    if (run.series.life[now] < 50) short++
    assert.ok(run.series.health[now] <= run.series.health[before] + 1e-4, `${from.start.countries[i].name} in ${1980 + k}: ${less.toFixed(1)} years less and a health share of ${run.series.health[now].toFixed(3)} after ${run.series.health[before].toFixed(3)}`)
  }
  assert.ok(fell > 50 && short > 10, `${fell} falls, ${short} of them under 50 years`)
})

test('The level of the pace of health is the one of the average person before the start', () => {
  for (const from of [1980, 1990, 2000]) {
    const { life } = loadSetup({ from: from }).rates.health
    const gaps = Array.from({ length: 20 }, (_, k) => from - 20 + k).map((year) => {
      const rows = Object.keys(history.countries).flatMap((iso3) => { const [now, next, people] = [valueOf({ history: history, iso3: iso3, name: 'life', year: year }), valueOf({ history: history, iso3: iso3, name: 'life', year: year + 1 }), valueOf({ history: history, iso3: iso3, name: 'pop', year: year })]; return now === null || next === null || people === null ? [] : [{ people: people, gap: Math.max(-3, Math.min(2, next - now)) - life.base - life.below * Math.min(0, now - 80) }] })
      return sum(rows.map((row) => row.people * row.gap)) / sum(rows.map((row) => row.people))
    })
    // The rule of the middle country fell short by 0.08, 0.06 and 0.04 years a year.
    assert.ok(Math.abs(sum(gaps) / 20) < 0.02, `${from}: ${(sum(gaps) / 20).toFixed(3)}`)
  }
})

test('The democracy of the world is scored, and moves in ten years as far as it has', () => {
  const average = (run: Century, k: number): number => sum(iso.map((_, i) => run.series.libdem[k * count + i])) / count
  const steps = futures.filter(({ run }) => run.stopped === null).flatMap(({ run }) => [5, 15, 25].map((k) => average(run, k + 10) - average(run, k))), mean = sum(steps) / steps.length
  const spread = Math.sqrt(sum(steps.map((step) => (step - mean) ** 2)) / steps.length)
  // 0.044 to 0.052 on the record since 1960. A yearly wave alone gave 0.023.
  assert.ok(spread > 0.032 && spread < 0.075, `${spread.toFixed(3)} in ten years`)
})

test('The replay scores democracy and meets a forecast that knows how old people are, and no coups are counted as won', () => {
  const past = loadSetup({ from: 2000 }), runs = Array.from({ length: 8 }, (_, seed) => century({ setup: past, seed: seed, to: 2025, quiet: true }))
  const score: Score = scoreOf({ start: past.start, runs: runs, history: history, rival: read<Rivals>('rival')['2000'], to: 2025, past: past.pairs.past['2000'] ?? {}, un: read<{ projections: UnThen[] }>('world/un-then').projections.find((entry) => entry.start === 2000), famines: read<Famines>('famines'), takeovers: past.pairs.takeovers, energy: read<{ record: EnergyRecord }>('energy').record, outside: outsideOf({ setup: past }) })
  const total = score.totals.find((entry) => entry.id === 'democracy')!, path = score.paths.find((entry) => entry.id === 'democracy')!
  assert.ok(total.truth > 0.3 && total.truth < 0.45 && total.low <= total.middle && total.middle <= total.high && total.rules?.still !== undefined)
  assert.ok(Math.abs(path.truth[25] - total.truth) < 1e-3 && path.truth.length === 26, 'its years are scored too')
  const people = score.quantities.find((miss) => miss.id === 'pop')!, rest = score.quantities.filter((miss) => miss.id !== 'pop')
  assert.ok(people.ages !== undefined && people.ages < Math.min(people.still, people.trend, people.pace, people.peers), 'knowing the ages helps')
  assert.equal(bestOf({ miss: people }).id, 'ages')
  assert.ok(rest.every((miss) => miss.ages === undefined))
  assert.match(older({ scores: [score] }) ?? '', /^On people the engine’s typical miss is 0\.\d+ times that of the forecast that knows how old they are, and 0\.\d+ times that of the best of the others\.$/)
  assert.match(lost({ scores: [score, { ...score, from: 2005 }] }), /The two starts overlap, and the rules were chosen after these scores were seen\.$/)
  const coups = (rate: number): string => paced({ scores: [{ ...score, totals: score.totals.map((entry) => (entry.id === 'coups' ? { ...entry, rate: rate } : entry)) }] })
  assert.equal(coups(0), coups(score.totals.find((entry) => entry.id === 'coups')!.truth), 'the total of coups moves no count of wins')
})

test('Births and life expectancy take half of each year from the simple rule that came closest before the start, and all of their luck', () => {
  const rules = ['still', 'trend', 'pace', 'peers'] as const, kinds = [['life', 'life'], ['births', 'fertility'], ['child', 'child'], ['carbon', 'co2'], ['democracy', 'libdem']] as const
  for (const from of starts) {
    const { simple } = loadSetup({ from: Number(from) }).rates, last = Math.min(Number(from), 2023)
    for (const [kind] of kinds) {
      const { rule, miss, spans, weight } = simple[kind], seen = Object.values(spans), cases = sum(seen.map((entry) => entry.spans))
      for (const name of rules) assert.ok(Math.abs(sum(seen.map((entry) => entry.spans * entry[name])) / cases - miss[name]) < 1e-4 && miss[rule] <= miss[name], `${rule} against ${name} for ${kind} from ${from}`)
      assert.ok(Object.entries(spans).every(([span, entry]) => entry.spans <= last - 1960 - Number(span) + 1), 'no span ends after the start')
      assert.equal(weight, kind === 'life' || kind === 'births' ? 0.5 : 0)
    }
    // The line is that of the replay, drawn on nothing later than the start.
    for (const [kind, name] of kinds.slice(0, 2)) if (simple[kind].rule === 'peers') {
      const at = (iso3: string, year: number): number | null => valueOf({ history: history, iso3: iso3, name: name, year: year })
      const line = lineOf({ trails: iso.flatMap((iso3) => { const now = at(iso3, last), before = at(iso3, last - 20); return now === null || before === null ? [] : [{ before: before, change: now - before, years: 20 }] }) }), [base, slope] = simple[kind].line
      for (const level of kind === 'life' ? [50, 70, 80] : [1.5, 4, 6]) assert.ok(Math.abs(line.base + line.slope * level - base - slope * level) < (kind === 'life' ? 0.02 : 0.004), `${kind} from ${from} at ${level}: ${line.base + line.slope * level}, ${base + slope * level}`)
      assert.ok(kind === 'life' || simple[kind].base === base)
    }
  }
  // The same futures with none, half and all of the rule: the year's change moves in step with the share, and by the same amount whatever luck and wars the future holds.
  const shared = (weight: number): Setup => ({ ...setup, rates: { ...setup.rates, simple: { ...setup.rates.simple, life: { ...setup.rates.simple.life, weight: weight }, births: { ...setup.rates.simple.births, weight: weight } } } })
  const [none, half, whole] = [0, 0.5, 1].map((weight) => [1, 2, 3].map((seed) => century({ setup: shared(weight), seed: seed, to: 2026, quiet: true })))
  for (const id of ['life', 'fertility'] as const) {
    const moved = (runs: Century[], seed: number, i: number): number => runs[seed].series[id][count + i] - none[seed].series[id][count + i], most = (values: number[]): number => sorted(values.map(Math.abs))[Math.floor(0.95 * values.length)]
    const all = iso.map((_, i) => moved(whole, 0, i)), gaps = [0, 1, 2].flatMap((seed) => iso.map((_, i) => moved(half, seed, i) - moved(whole, seed, i) / 2))
    assert.ok(most(all) > 0.01 && most(gaps) < 0.02 * most(all), `half of ${id}: ${most(gaps)} beside ${most(all)}`)
    if (id === 'life') assert.ok(most(iso.map((_, i) => moved(half, 1, i) - moved(half, 2, i))) < 0.05 * most(all), 'luck comes whole on top')
  }
  // No start has tested the rule for more than 45 years.
  const told = (ahead: number): number => withPeers({ own: 0.2, simple: { ...setup.rates.simple.life, base: 0.4, slope: 0, weight: 0.5 }, level: 75, ahead: ahead })
  for (const [ahead, change] of [[1, 0.3], [45, 0.3], [67.5, 0.25], [90, 0.2], [120, 0.2]]) assert.ok(Math.abs(told(ahead) - change) < 1e-9, `${told(ahead)} after ${ahead} years`)
})
