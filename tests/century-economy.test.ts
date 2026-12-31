import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { energyGrowth } from '../src/model/century/energy.ts'
import { drawsOf } from '../src/model/century/draws.ts'
import { broughtBy, century, type Country } from '../src/model/century/engine.ts'
import { dilution, hostingOf } from '../src/model/century/hosts.ts'
import { loadSetup } from '../src/model/century/load.ts'
import type { Century, Setup } from '../src/model/century/setup.ts'

const setup = loadSetup({ from: 2025 })
const countries = setup.start.countries.length
const gulf = ['ARE', 'BHR', 'KWT', 'OMN', 'QAT', 'SAU']
const income = ({ run, place, year }: { run: Century; place: string; year: number }): number => run.series.gdp[(year - run.from) * run.ids.length + run.ids.indexOf(place)]
/** The people of some countries at each age. */
const byAge = (places: readonly Readonly<Country>[]): Float64Array => Float64Array.from({ length: 101 }, (_, at) => places.reduce((sum, c) => sum + c.ages[at], 0))
const named = (places: readonly Readonly<Country>[], iso3: string): Readonly<Country> => places.find((c) => c.iso3 === iso3)!

test('A country that has fallen comes back towards its own best years, and a war can still ruin it', () => {
  // By hand: in the same future, Senegal once had never known better, once had e times its income of 2025 fifteen years before. The Monetary Fund has no forecast for it, which would already hold its way back.
  const senegal = (best: [number, number][]): Century => century({ setup: { ...setup, rates: { ...setup.rates, growth: { ...setup.rates.growth, best: { ...setup.rates.growth.best, SEN: best } } } }, seed: 3, to: 2034, quiet: true })
  const plain = senegal([]), fallen = senegal([[2010, 1]]), lead = (year: number): number => Math.log(income({ run: fallen, place: 'SEN', year: year }) / income({ run: plain, place: 'SEN', year: year }))
  const { regain } = setup.rates.growth
  assert.ok(regain > 0.01 && regain < 0.06, `the way back is ${regain}`)
  assert.ok(Math.abs(lead(2026) - regain) < 0.3 * regain, `the first year gives ${lead(2026).toFixed(4)}, the fit ${regain.toFixed(4)}`)
  assert.ok(lead(2029) > 2.5 * regain, 'it goes on as long as the good years are remembered')
  assert.ok(lead(2034) - lead(2031) < regain, 'and ends once they are twenty years old')

  // Each start knows only the years before it.
  const known = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as { from: number; countries: Record<string, { gdp: (number | null)[] }> }
  const every = JSON.parse(readFileSync('src/data/century/rates.json', 'utf8')) as Record<string, Setup['rates']>
  for (const [start, rates] of Object.entries(every)) for (const [iso3, best] of Object.entries(rates.growth.best)) {
    assert.ok(best.every(([year, above], k) => year > Number(start) - 20 && year < Number(start) && above >= 0 && (k === 0 || (year > best[k - 1][0] && above <= best[k - 1][1]))), `${iso3} from ${start}`)
    const incomes = known.countries[iso3].gdp.slice(Math.max(0, Number(start) - 19 - known.from), Number(start) + 1 - known.from).filter((value) => value !== null)
    assert.ok(Math.abs(Math.max(...incomes) / incomes.at(-1)! - Math.exp(best[0][1])) < 0.02, `${iso3} from ${start}: the best of twenty years on the record`)
  }

  // On the real start: falls as deep and as rare as the record's. 3.4% of 177 countries lost half of their income over 65 years, 0.6% two thirds, none four fifths, and no country went from over $8,000 to under $1,000.
  // It holds a world that warmed little, so the mildest assumption is set against it.
  const runs = Array.from({ length: 120 }, (_, k) => century({ setup: setup, seed: 1 + k, to: 2100, quiet: true, response: 'mild' })).filter((run) => !run.stopped)
  const left = runs.flatMap((run) => run.ids.map((place) => income({ run: run, place: place, year: 2090 }) / income({ run: run, place: place, year: 2025 })))
  const under = (share: number): number => left.filter((value) => value < share).length / left.length
  // More than on the record, and some lose four fifths, which none has: research/century/next.md. These limits hold it where it is.
  assert.ok(under(0.5) > 0.003 && under(0.5) < 0.08, `${(100 * under(0.5)).toFixed(2)}% keep less than half`)
  assert.ok(under(0.2) < 0.02 && under(0.1) < 0.008, `${(100 * under(0.2)).toFixed(2)}% keep less than a fifth, ${(100 * under(0.1)).toFixed(2)}% less than a tenth`)
  const ruined = runs.filter((run) => run.ids.some((place) => income({ run: run, place: place, year: 2025 }) > 8000 && income({ run: run, place: place, year: 2100 }) < 1000))
  assert.ok(ruined.length <= 0.25 * runs.length, `${ruined.length} of ${runs.length} futures take a country from over $8,000 to under $1,000`)

  // Long wars go on ruining where few people live. On the record from 1960 to 2025, against the middle country, the ten with twelve years of war or more and under 30 million people in 2000 stood at 0.43 in the middle.
  // The five larger ones, Nigeria, Pakistan, Ethiopia, the Philippines and Myanmar, stood at 1.20: a war there is far from most people.
  const fates = runs.flatMap((run) => run.ids.map((place, at) => ({
    small: run.series.pop[at] < 30e6, poor: run.series.gdp[at] < 8000,
    war: Array.from({ length: 65 }, (_, k) => run.series.civil[(k + 1) * countries + at] === 2).filter(Boolean).length,
    kept: income({ run: run, place: place, year: 2090 }) / income({ run: run, place: place, year: 2025 }),
  })))
  const quantile = (values: number[], share: number): number => [...values].sort((a, b) => a - b)[Math.floor(share * values.length)]
  const torn = fates.filter(({ war, small }) => war >= 12 && small).map(({ kept }) => kept), large = fates.filter(({ war, small }) => war >= 12 && !small).map(({ kept }) => kept)
  const alike = quantile(fates.filter(({ war, poor }) => war === 0 && poor).map(({ kept }) => kept), 0.5), middle = quantile(left, 0.5)
  const lost = (values: number[]): number => values.filter((value) => value < 0.5).length / values.length
  assert.ok(torn.length > 120 && large.length > 120, `${torn.length} small and ${large.length} large countries with twelve years of war`)
  assert.ok(quantile(torn, 0.5) < 0.7 * alike && quantile(torn, 0.25) < 0.54 * middle, `long wars leave small countries ${(quantile(torn, 0.5) / alike).toFixed(2)} of what other poor ones have, one in four of them ${(quantile(torn, 0.25) / middle).toFixed(2)} of the middle country's income`)
  assert.ok(quantile(large, 0.5) > quantile(torn, 0.5), `and large ones ${(quantile(large, 0.5) / alike).toFixed(2)}`)
  // The rich who lose as much at peace sold oil or stood above all others.
  const still = fates.filter(({ war, poor }) => war === 0 && poor).map(({ kept }) => kept)
  assert.ok(lost(torn) > 2 * lost(still), `${(100 * lost(torn)).toFixed(1)}% of them lose half of their income, ${(100 * lost(still)).toFixed(1)}% of the other poor ones`)
})

test('No country sells more oil and gas than it makes', () => {
  const fuels = setup.goods.goods.filter((good) => good.id === 'oil' || good.id === 'gas')
  /** Dollars of oil and gas sold in 2024, and the share of the output of 2025. */
  const dollars = (iso3: string): number => fuels.reduce((sum, good) => sum + Math.max(0, -(good.net[iso3] ?? 0)) * 1e6, 0)
  const first = new Map(setup.start.countries.map((c) => [c.iso3, dollars(c.iso3) / (c.ages.reduce((sum, group) => sum + group, 0) * 1000 * c.gdp * setup.goods.dollars[c.iso3])]))
  assert.ok(Math.max(...first.values()) < 0.7 && first.get('SAU')! > 0.1, `the largest seller sells ${Math.max(...first.values()).toFixed(2)} of its output in 2025`)

  // Five futures in which a country in ruins once sold up to 66 times its output, and one in which oil hardly fades.
  let sellers = 0
  for (const seed of [2, 7, 270, 329, 335, 467]) {
    const sales: { year: number; iso3: string; sold: number; output: number }[] = []
    const run = century({ setup: setup, seed: seed, to: 2100, quiet: true, watch: ({ year, when, countries: places }) => {
      if (when === 'end') for (const c of places) if (dollars(c.iso3) > 0) sales.push({ year: year, iso3: c.iso3, sold: c.sold, output: c.pop * c.gdp * setup.goods.dollars[c.iso3] })
    } })
    for (const { year, iso3, sold, output } of sales) {
      const { oil } = run.world[year - run.from], what = `${iso3} in ${year}, future ${seed}`
      assert.ok(sold >= 0 && sold < 1, `${what}: sells ${sold.toFixed(2)} of its output`)
      assert.ok(sold <= first.get(iso3)! * oil * 1.001, `${what}: sells ${sold.toFixed(3)}, a share that never passes the first times the world's use`)
      assert.ok(sold * output <= dollars(iso3) * oil * 1.001, `${what}: sells more than in 2024 while the world burns ${oil.toFixed(2)} times as much`)
      sellers++
    }
  }
  assert.ok(sellers > 5000)
})

test('Nobody appears, vanishes or changes age by moving, and the Gulf does not grow by staying young', () => {
  for (const seed of [1, 270, 1093]) {
    let before: Float64Array = new Float64Array(101), after: Float64Array = new Float64Array(101), last: Float64Array | null = null, places: { iso3: string; ages: Float64Array }[] = []
    let worst = 0, years = 0
    century({ setup: setup, seed: seed, to: 2100, quiet: true, watch: ({ year, when, countries: now }) => {
      const people = byAge(now), what = `future ${seed}, ${year}`
      assert.ok(now.every((c) => c.ages.every((here) => here >= 0)), `${what}: fewer than nobody at some age`)
      if (when === 'before moves') {
        if (last) for (let at = 0; at <= 100; at++) assert.ok(Math.abs(people[at] - last[at]) <= 1e-9 * last[at], `${what}: people of ${at} change between two years`)
        before = people
      } else if (when === 'after moves') {
        for (let at = 0; at <= 100; at++) worst = Math.max(worst, Math.abs(people[at] / before[at] - 1))
        after = people
        places = now.map((c) => ({ iso3: c.iso3, ages: c.ages.slice() }))
      } else {
        // A year later everybody is a year older or dead, in every country, and the only new people are newborn.
        for (let at = 0; at < 99; at++) assert.ok(people[at + 1] <= after[at] && people[at + 1] > 0, `${what}: people of ${at}`)
        now.forEach((c, k) => { for (let at = 0; at < 99; at++) assert.ok(c.ages[at + 1] <= places[k].ages[at], `${what}: ${c.iso3} gains people of ${at + 1}`) })
        assert.ok(people[0] > 0)
        last = people
        years++
      }
    } })
    assert.ok(worst < 1e-12, `future ${seed}: moves change one age of the world by ${worst}`)
    assert.ok(years > 15)
  }

  // By hand: every worker of Qatar comes from Nepal. What Qatar gains at each age, Nepal loses.
  const only = (workers: Setup['workers'], to: number): { run: Century; places: Map<string, Float64Array> } => {
    const kept = new Map<string, Float64Array>()
    const run = century({ setup: { ...setup, workers: workers }, seed: 5, to: to, quiet: true, watch: ({ year, when, countries: now }) => { if (year === 2026 && when === 'after moves') for (const c of now) kept.set(c.iso3, c.ages.slice()) } })
    return { run: run, places: kept }
  }
  const without = only({}, 2026).places, nepal = only({ QAT: { NPL: 1 } }, 2026).places
  const gained = (iso3: string, at: number): number => nepal.get(iso3)![at] - without.get(iso3)![at]
  for (let at = 0; at <= 100; at++) assert.ok(Math.abs(gained('QAT', at) + gained('NPL', at)) < 1e-3, `at ${at}, Qatar gains ${gained('QAT', at)}, Nepal ${gained('NPL', at)}`)
  assert.ok(gained('QAT', 25) > 1000 && gained('QAT', 50) < -1000)
  assert.ok(gulf.every((iso3) => Object.values(setup.workers[iso3]).reduce((sum, share) => sum + share, 0) > 0.9), 'the six know where nine in ten of their workers come from')

  // The swap keeps the six young, and for the rule of growth they have the ages of the others.
  const young = only(setup.workers, 2045).run, old = only({}, 2045).run
  const lead = gulf.map((place) => Math.log(income({ run: young, place: place, year: 2045 }) / income({ run: old, place: place, year: 2045 })))
  assert.ok(Math.abs(lead.reduce((sum, value) => sum + value, 0) / lead.length) < 0.03, `twenty years of young workers change income by ${lead.map((value) => value.toFixed(3)).join(', ')}`)
})

test('A catastrophe leaves no more newborn than its survivors can have', () => {
  let ends = 0
  for (const seed of [1093, 1968, 1256, 480, 486, 1483]) {
    let usual = 0
    const run = century({ setup: setup, seed: seed, to: 2100, quiet: true, watch: ({ year, when, countries: now }) => {
      if (when !== 'end') return
      const people = now.reduce((sum, c) => sum + c.pop, 0), newborn = now.reduce((sum, c) => sum + c.ages[0], 0) / people
      assert.ok(newborn < 0.03 && (usual === 0 || newborn < 1.25 * usual), `future ${seed}: ${(100 * newborn).toFixed(1)}% of the people of ${year} are born that year`)
      usual = newborn
    } })
    // The history says how many are left: as many as the record does.
    if (run.stopped) {
      ends++
      const at = run.stopped - run.from
      assert.ok(run.world[at].pop < 0.5 * run.world[at - 1].pop, `future ${seed} ends in ${run.stopped}`)
    }
  }
  assert.ok(ends >= 1, 'one of these futures still ends in a catastrophe')
})

test('A country’s recent pace of health says nothing of what follows, its recent pace of births does', () => {
  // By hand: the same past start, where every country's last ten years had been two spreads better than the rule.
  const then = loadSetup({ from: 2000 }), { health } = then.rates
  const run = (named: 'child' | 'life' | 'births' | null): Century => {
    if (named === null) return century({ setup: then, seed: 11, to: 2010, quiet: true })
    const slow = health[named].slow, trend = Object.fromEntries(then.start.countries.map((c) => [c.iso3, 2 * slow.spread]))
    return century({ setup: { ...then, rates: { ...then.rates, health: { ...health, [named]: { ...health[named], slow: { ...slow, trend: trend } } } } }, seed: 11, to: 2010, quiet: true })
  }
  const plain = run(null)
  for (const named of ['child', 'life'] as const) assert.deepEqual(run(named).series[named], plain.series[named], named)
  assert.notDeepEqual(run('births').series.fertility, plain.series.fertility)
})

test('What sets a country apart is told against the others: longer lives everywhere speed up nobody', () => {
  // By hand, from 2000: one country lives ten years longer, then all of them do. Only the first grows faster for it.
  const then = loadSetup({ from: 2000 }), { lives } = then.rates.growth, one = 'PRY'
  const grown = (years: (iso3: string) => number): number => {
    const places = then.start.countries.map((c) => ({ ...c, life: c.life + years(c.iso3) }))
    const run = century({ setup: { ...then, start: { ...then.start, countries: places } }, seed: 4, to: 2001, quiet: true })
    return Math.log(income({ run: run, place: one, year: 2001 }) / income({ run: run, place: one, year: 2000 }))
  }
  const plain = grown(() => 0), alone = grown((iso3) => (iso3 === one ? 10 : 0)), all = grown(() => 10)
  assert.ok(lives > 0.005 && Math.abs(alone - plain - lives) < 0.05 * lives, `alone it gains ${alone - plain}, the rule says ${lives}`)
  assert.ok(Math.abs(all - plain) < 0.05 * lives, `with all the others it gains ${all - plain}`)
})

test('Each start reads the pace of the world and of its countries off the years before it', () => {
  const every = JSON.parse(readFileSync('src/data/century/rates.json', 'utf8')) as Record<string, Setup['rates']>
  const history = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as { from: number; countries: Record<string, { life: (number | null)[]; pop: (number | null)[] }> }
  // The numbers the fit steps the rules with are those of the engine.
  const [fit, engine] = ['scripts/century/fit.py', 'src/model/century/engine.ts'].map((file) => readFileSync(file, 'utf8'))
  for (const [said, done] of [
    ['SETTLED, NEARING, KEPT = 2.1, 0.045, 0.25', '+ 0.25 * (Math.min(entry.fertility, 2.1) - 1.6)'],
    ['LUCK = 0.035', "own: 0.045 * (c.settle - now)"],
    ['LUCK = 0.035', "nearing(c.fertility) + 0.035 * draws.normal('births'"],
    ['return (1e7 / people).clip(upper=BORNE)', 'Math.min(heaviest, 1e7 / c.pop)'],
    ['BORNE = 2.0', 'const heaviest = 2\n'],
  ]) assert.ok(fit.includes(said) && engine.includes(done), `${said} in fit.py, ${done} in the engine`)

  for (const [start, { growth, health }] of Object.entries(every)) {
    // Half the last thirty years, half the average since 1870. The years before 1980 were the fastest on record.
    const { mean, recent, usual } = growth.world
    assert.ok(Math.abs(mean - (recent + usual) / 2) < 2e-6 && usual < recent && usual > 0.013 && usual < 0.017, `${start}: ${recent}, ${usual}`)
    // Nobody runs away: long lives lengthen slower, much carbon grows slower, births settle under two children.
    assert.ok(health.life.below < 0 && health.carbon.level < 0, start)
    const { middle, century: shared, country } = health.births.settle
    assert.ok(middle > 1.1 && middle < 2 && shared > 0.1 && country > 0.1, `${start}: births settle at ${middle} ± ${shared} ± ${country}`)
    if (Number(start) === 2025) continue

    // Stepped through the twenty years before the start, the rule of life expectancy lands the average person near where he stood. The middle country gained less than China and India did, so the rule passes it.
    const misses = Object.values(history.countries).flatMap(({ life, pop }) => {
      const then = life[Number(start) - 20 - history.from], now = life[Number(start) - history.from]
      if (then == null || now == null) return []
      let at = then
      for (let year = 0; year < 20; year++) at += health.life.base + health.life.below * Math.min(0, at - 80)
      return [{ miss: at - now, people: pop[Number(start) - history.from] ?? 0 }]
    }).sort((a, b) => a.miss - b.miss)
    const typical = misses[Math.floor(misses.length / 2)].miss, average = misses.reduce((sum, row) => sum + row.miss * row.people, 0) / misses.reduce((sum, row) => sum + row.people, 0)
    assert.ok(misses.length > 150 && typical > -0.6 && typical < 1.8 && Math.abs(average) < (start === '1980' ? 3 : 0.8), `${start}: the middle country is missed by ${typical} years, the average person by ${average}`)
  }
  assert.ok(every['1980'].growth.world.mean < 0.022, 'the start of 1980 does not carry the fastest years on record on')
})

test('How far energy stops following income where people are rich is drawn once for each century', () => {
  // By hand, countries at $8,100 and at $60,000 that grow by 2%. At one end of the draw their energy grows alike, at the other the rich one’s grows by less, and halfway lies halfway.
  const poor = 0, rich = Math.log(60000) - 9
  const at = (level: number, draw: number): number => energyGrowth({ income: level, growth: 0.02, levels: draw, rule: setup.energy.income })
  assert.equal(at(poor, 0), at(rich, 0))
  assert.ok(at(poor, 1) - at(rich, 1) > 0.005)
  assert.ok(Math.abs(at(rich, 0.5) - (at(rich, 0) + at(rich, 1)) / 2) < 1e-12)

  // In a whole century the draw moves what the world asks for in energy, and little of it in the first ten years.
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9], middle = (list: number[]): number => [...list].sort((a, b) => a - b)[4]
  const asked = (seed: number, draw: number): number[] => { const run = century({ setup: setup, seed: seed, to: 2100, held: { 'energy levels off|0': draw }, quiet: true }); return [2035, 2100].map((year) => run.world[Math.min(year - 2025, run.world.length - 1)].asked) }
  const ratios = seeds.map((seed) => { const [none, full] = [asked(seed, 0), asked(seed, 1)]; return none.map((value, k) => value / full[k]) }), [soon, late] = [0, 1].map((k) => middle(ratios.map((ratio) => ratio[k])))
  assert.ok(Math.abs(soon - 1) < 0.05 && late > 1.15, `the world asks for ${soon.toFixed(2)} times as much in 2035 without it, ${late.toFixed(2)} times in 2100`)
})

test('To 2031 a country grows by what the Monetary Fund’s forecasts were worth, and only the middle year of that forecast goes on', () => {
  // By hand: the same future, where the Fund expects one point a year more of Kenya, on average or in the middle year.
  const kenya = (more: { outlook?: number; pace?: number }): number[] => {
    const places = setup.start.countries.map((c) => (c.iso3 === 'KEN' ? { ...c, outlook: c.outlook! + (more.outlook ?? 0), pace: c.pace! + (more.pace ?? 0) } : c))
    const run = century({ setup: { ...setup, start: { ...setup.start, countries: places } }, seed: 8, to: 2050, quiet: true })
    return [2031, 2050].map((year) => Math.log(income({ run: run, place: 'KEN', year: year })))
  }
  const [plain, mean, middle] = [kenya({}), kenya({ outlook: 0.01 }), kenya({ pace: 0.01 })]
  // Past forecasts for six years came true by about seven tenths, and the middle country grew by less than it was told.
  const { base, slope } = setup.fund
  assert.ok(slope > 0.6 && slope < 0.9 && base + slope * 2.26 < 1.8, `what came is ${base} + ${slope} times the forecast`)
  assert.ok(Math.abs(mean[0] - plain[0] - 0.06 * slope) < 0.012, `six years at a point more give ${mean[0] - plain[0]}`)
  assert.ok(Math.abs(middle[0] - plain[0]) < 1e-9 && middle[1] - plain[1] > 0.01, `the middle year moves nothing to 2031 and ${middle[1] - plain[1]} by 2050`)

  // The year in which the Gulf's ports are closed belongs to its forecast: no seller of oil starts on the rebound alone.
  for (const c of setup.start.countries.filter(({ iso3 }) => gulf.includes(iso3))) assert.ok(c.outlook! < 0.04 && c.outlook! > -0.02, `${c.iso3} is expected to grow by ${c.outlook} a year`)
})

test('What a year of war takes from growth falls with the number of people', () => {
  // By hand: Angola in 2000 with 10 million people, 100 million and 2 million, and a war that takes ten points of growth or nothing.
  const then = loadSetup({ from: 2000 }), { war } = then.rates.growth, angola = then.start.countries.find((c) => c.iso3 === 'AGO')!, people = angola.ages.reduce((sum, group) => sum + group, 0) * 1000
  assert.ok(angola.civil === 2 && war < 0)
  const taken = (size: number): number => {
    const places = then.start.countries.map((c) => (c.iso3 === 'AGO' ? { ...c, ages: c.ages.map((group) => (group * size) / people) } : c))
    const [none, ten] = [0, -0.1].map((harm) => century({ setup: { ...then, start: { ...then.start, countries: places }, rates: { ...then.rates, growth: { ...then.rates.growth, war: harm } } }, seed: 2, to: 2001, quiet: true }))
    assert.equal(ten.series.civil[ten.ids.length + ten.ids.indexOf('AGO')], 2)
    return Math.log(income({ run: none, place: 'AGO', year: 2001 }) / income({ run: ten, place: 'AGO', year: 2001 }))
  }
  const [small, usual, large] = [2e6, 1e7, 1e8].map(taken)
  assert.ok(Math.abs(usual - 0.1) < 0.01 && Math.abs(large / usual - 0.1) < 0.02 && Math.abs(small / usual - 2) < 0.1, `${small}, ${usual}, ${large}`)
})

test('A survey of who feels safe counts as far as people can speak, and a war with another state frightens too', () => {
  const now = century({ setup: setup, seed: 1, to: 2025, quiet: true }), safe = (iso3: string): number => now.series.safety[now.ids.indexOf(iso3)], entry = (iso3: string): (typeof setup.start.countries)[number] => setup.start.countries.find((c) => c.iso3 === iso3)!
  for (const { iso3 } of setup.start.countries.filter((c) => c.feelSafe !== null && c.libdem! > 0.2 && c.civil === 0 && !['UKR', 'ISR', 'IRN'].includes(c.iso3))) assert.ok(Math.abs(safe(iso3) - entry(iso3).feelSafe!) < 0.03, `${iso3}: ${safe(iso3)}, the survey ${entry(iso3).feelSafe}`)
  assert.ok(entry('RUS').feelSafe! > 0.9 && safe('RUS') < safe('USA'), `Russia at war: ${safe('RUS')}`)

  // By hand: the same Russia without its dead, then free as well.
  const russia = (as: Partial<(typeof setup.start.countries)[number]>): number => {
    const run = century({ setup: { ...setup, start: { ...setup.start, countries: setup.start.countries.map((c) => (c.iso3 === 'RUS' ? { ...c, ...as } : c)) } }, seed: 1, to: 2025, quiet: true })
    return run.series.safety[run.ids.indexOf('RUS')]
  }
  const free = russia({ libdem: 0.5 }), muted = russia({ libdem: 0 })
  assert.ok(muted < safe('RUS') && safe('RUS') < free && free < entry('RUS').feelSafe!, `${muted}, ${safe('RUS')}, ${free}`)
})

test('No shortage and no other blow comes in nearly every future at once', () => {
  // A war under way when trade was counted is in the count. Counted as a new loss, it made the same three shortages in 2027 in every future.
  const runs = Array.from({ length: 60 }, (_, seed) => century({ setup: setup, seed: seed, to: 2040, quiet: true }))
  const often = new Map<string, Set<number>>()
  for (const run of runs) for (const event of run.events) {
    // What a calendar holds, and what is known of 2026, is the same everywhere for a reason.
    if (event.detail === 'known' || event.type.startsWith('scheduled') || !['shortage', 'slump', 'famine', 'hazard', 'pandemic', 'interstate-war', 'war-start', 'coup'].includes(event.type)) continue
    // The war of 2026 in the Gulf is known too. Of the four stops of oil before it, one was followed by another the year after (1979 and 1980), and the engine gives 2027 the same quarter: it is held to that below.
    const stop = event.type === 'shortage' && event.about === 'oil' && event.year === 2027
    for (const key of [`${event.type} ${event.about ?? ''} ${event.places[0] ?? ''} in ${event.year}`, ...(stop ? ['oil in 2027'] : event.type === 'shortage' ? [`any shortage in ${event.year}`] : [])]) often.set(key, (often.get(key) ?? new Set()).add(run.seed))
  }
  for (const [what, seen] of often) assert.ok(seen.size <= 0.5 * runs.length, `${what}: ${seen.size} of ${runs.length} futures`)
  for (const year of [2027, 2028, 2029]) assert.ok((often.get(`any shortage in ${year}`)?.size ?? 0) <= 0.3 * runs.length, `${year}: a shortage in ${often.get(`any shortage in ${year}`)?.size} of ${runs.length} futures`)
  // Two standard errors of 60 futures around a quarter.
  const stops = (often.get('oil in 2027')?.size ?? 0) / runs.length
  assert.ok(stops >= 0.13 && stops <= 0.37, `oil stops in 2027 in ${stops} of the futures`)
})

test('AI that comes later to poor countries brings them all of its gains or part of them, as the century draws', () => {
  // By hand: the same future with AI’s part of growth and without it. A country that grows rich on the way kept its place in the queue only from this repair on: before, its delay shrank and the years between were lost.
  const readings = (setup.readings ?? []).map((reading) => ({ ...reading, remoteWork: { ...reading.remoteWork, explosive: 2032 } })), still = readings.map((reading) => ({ ...reading, growthBoost: { ...reading.growthBoost, explosive: 0 } }))
  // Five futures, and the middle one read: the wars and slumps of a single one move the poor by a tenth against the rich.
  const seeds = Array.from({ length: 60 }, (_, k) => k).filter((k) => { const run = century({ setup: { ...setup, readings: readings }, seed: k, to: 2100, quiet: true, work: 'drawn' }); return run.path === 'explosive' && run.stopped === null }).slice(0, 5)
  const runsAt = (seed: number, draw: number): Century[] => [readings, still].map((all) => century({ setup: { ...setup, readings: all }, seed: seed, to: 2100, held: { 'ai for the poor|0': draw }, quiet: true, work: 'drawn' }))
  const middle = (list: number[]): number => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]
  const gains = (seed: number, draw: number): [number, number] => {
    const [fast, none] = runsAt(seed, draw), gained = (iso3: string): number => Math.log(income({ run: fast, place: iso3, year: 2100 }) / income({ run: none, place: iso3, year: 2100 }))
    return [middle(setup.start.countries.filter((c) => c.gdp > 3000 && c.gdp < 8000).map((c) => gained(c.iso3))), middle(setup.start.countries.filter((c) => c.gdp > 40000 && !gulf.includes(c.iso3)).map((c) => gained(c.iso3)))]
  }
  assert.equal(seeds.length, 5)
  const all = seeds.map((seed) => [gains(seed, 1), gains(seed, 0)]), high = middle(all.map(([[poor, rich]]) => poor / rich)), low = middle(all.map(([, [less, kept]]) => less / kept)), moved = middle(all.map(([[, rich], [, kept]]) => Math.abs(kept / rich - 1)))
  assert.ok(all.every(([[, rich]]) => rich > 0.3) && high > 0.88, `poor countries gain ${high.toFixed(2)} of what rich ones do`)
  // At the other end the poor gain about half, as in the IMF's paper, and the rich as much as before.
  assert.ok(low < 0.75 && low > 0.4 && moved < 0.15, `at the low end the poor gain ${low.toFixed(2)} of what the rich do, and the rich move by ${moved.toFixed(2)}`)
})

test('Luck that sets countries apart does not move the world', () => {
  // The slow part of a country's growth is stretched here, or absent. Lucky countries weigh more every year: left in, that alone added half a point a year by the 2090s.
  const seeds = Array.from({ length: 160 }, (_, seed) => seed).filter((seed) => ['stall', 'steady'].includes(century({ setup: setup, seed: seed, to: 2026, quiet: true, work: 'drawn' }).path)).slice(0, 40)
  const runsWith = (growth: number): Century[] => seeds.map((seed) => century({ setup: { ...setup, tuned: { ...setup.tuned, widen: { ...setup.tuned.widen, growth: growth } } }, seed: seed, to: 2100, quiet: true, work: 'drawn' })).filter((run) => run.stopped === null)
  const pace = (runs: Century[], from: number, to: number): number => { const all = runs.map((run) => { const [a, b] = [from, to].map((year) => run.world[year - 2025]); return (100 * Math.log(b.gdp / b.pop / (a.gdp / a.pop))) / (to - from) }).sort((a, b) => a - b); return all[Math.floor(all.length / 2)] }
  const [narrow, wide] = [runsWith(0.2), runsWith(1.8)]
  assert.ok(Math.abs(pace(wide, 2050, 2100) - pace(narrow, 2050, 2100)) < 0.25, `after 2050 the world grows by ${pace(narrow, 2050, 2100).toFixed(2)}% a year with little luck and ${pace(wide, 2050, 2100).toFixed(2)}% with much`)
})

test('Where AI does not explode the world grows as five published sources have it, what they add is the same for every country, and no country runs away', () => {
  type Source = { id: string; value: number; aim?: [number, number]; weight?: number; times?: [number, number] }
  const projections = JSON.parse(readFileSync('src/data/century/projections.json', 'utf8')) as Source[], sources = projections.filter((entry) => entry.aim !== undefined), outlooks = setup.tuned.outlooks!
  assert.deepEqual(outlooks.map(({ id, weight }) => [id, weight]), sources.map(({ id, weight }) => [id, weight]), 'projections.json and tuned.json name other sources: run tune.ts --growth')
  assert.ok(Math.abs(outlooks.reduce((sum, { weight }) => sum + weight, 0) - 1) < 1e-9)
  // One revision of the scenarios for the world and for the countries.
  const { times } = JSON.parse(readFileSync('src/data/century/ssp.json', 'utf8')) as { times: Record<string, Record<string, [number, number]>> }
  for (const [name, [half, whole]] of Object.entries(times.World)) {
    const entry = projections.find(({ id }) => id === `growth-${name.toLowerCase()}`)!
    assert.deepEqual([entry.times, entry.value], [[half, whole], Number(((100 * Math.log(whole)) / 75).toFixed(2))], name)
    if (entry.aim) assert.deepEqual(entry.aim, [4 * Math.log(half), 2 * Math.log(whole / half)].map((pace) => Number(pace.toFixed(2))), name)
  }

  const runs = Array.from({ length: 100 }, (_, seed) => { const draws = drawsOf({ seed: seed }), { id } = draws.pick('growth source', 0, 0, outlooks, ({ weight }) => weight)!; return { aim: sources.find((entry) => entry.id === id)!.aim!, luck: draws.normal('long-run growth', 0, 0), run: century({ setup: setup, seed: seed, to: 2100, quiet: true, work: 'drawn' }) } }).filter(({ run }) => run.stopped === null)
  const middle = (values: number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)], mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length
  const world = (run: Century, from: number, to: number): number => { const [a, b] = [from, to].map((year) => run.world[year - 2025]); return (100 * Math.log(b.gdp / b.pop / (a.gdp / a.pop))) / (to - from) }
  /** How far the middle lies from the source that each future takes, with the luck of the long-run draw taken out: a hundred futures place it within about 0.15 of a point. */
  const missed = (rows: typeof runs, part: 0 | 1): number => {
    const all = rows.map(({ aim, luck, run }) => ({ luck: luck, off: world(run, [2025, 2050][part], [2050, 2100][part]) - aim[part] })), [x, y] = [mean(all.map((row) => row.luck)), mean(all.map((row) => row.off))]
    const slope = all.reduce((sum, row) => sum + (row.luck - x) * (row.off - y), 0) / all.reduce((sum, row) => sum + (row.luck - x) ** 2, 0)
    return middle(all.map((row) => row.off - slope * row.luck))
  }
  const tame = runs.filter(({ run }) => run.path !== 'explosive'), wild = runs.filter(({ run }) => run.path === 'explosive'), usual = runs.filter(({ run }) => ['stall', 'steady'].includes(run.path)), off = ([0, 1] as const).map((part) => missed(tame, part))
  assert.ok(off.every((points) => Math.abs(points) < 0.35), `they miss their sources by ${off.map((points) => points.toFixed(2)).join(' and ')} points a year`)
  assert.ok(missed(wild, 0) > 0.5 && missed(usual, 0) < off[0], 'AI that explodes comes on top, and AI that stalls or is steady lies below')

  // What a source adds comes in evenly over ten years once the Fund's forecasts have ended. While poor countries do not catch up, each gets it in proportion to how rich it is: whole at the frontier, nothing at a twentieth of it. By hand: the same future with the source and without it.
  const [with_, without] = [outlooks.slice(0, 1), []].map((of) => century({ setup: { ...setup, tuned: { ...setup.tuned, outlooks: of } }, seed: 3, to: 2040, quiet: true }))
  const lifted = (iso3s: string[], year: number): number => middle(iso3s.map((iso3) => { const at = (year - 2025) * with_.ids.length + with_.ids.indexOf(iso3); return 100 * Math.log(with_.series.gdp[at] / without.series.gdp[at]) }))
  const ranked = [...setup.start.countries].sort((a, b) => b.gdp - a.gdp).map((c) => c.iso3), rich = ranked.slice(0, 25), poor = ranked.slice(-45), brought = (year: number): number => 100 * Array.from({ length: year - 2031 }, (_, k) => broughtBy({ outlook: outlooks[0], year: 2032 + k })).reduce((sum, value) => sum + value, 0)
  for (const group of [rich, poor]) assert.ok(Math.abs(lifted(group, 2031)) < 1e-9, 'nothing is added while the Fund’s forecasts hold')
  for (const year of [2036, 2040]) {
    const [high, low] = [lifted(rich, year), lifted(poor, year)].map((value) => value / brought(year))
    assert.ok(high > 0.6 && high < 1.2 && low < 0.5 * high, `by ${year} the rich have ${high.toFixed(2)} of what the source adds and the poor ${low.toFixed(2)}`)
  }

  // The fastest country of over a million people grew by 7.1 to 8.8% a year over 25 years on the record, 8.0% in the middle. With the luck of the past kept whole it was 9.7% here.
  const fastest = (run: Century, from: number): number => Math.max(...run.ids.map((_, i) => { const at = (name: 'gdp' | 'pop', year: number): number => run.series[name][(year - 2025) * run.ids.length + i]; return at('pop', from) < 1e6 ? -Infinity : 4 * Math.log(at('gdp', from + 25) / at('gdp', from)) }))
  const quickest = mean([2025, 2050, 2075].map((from) => middle(usual.map(({ run }) => fastest(run, from)))))
  assert.ok(quickest > 6.8 && quickest < 8.9, `the fastest country of a future without unusual AI grows by ${quickest.toFixed(1)}% a year`)
})

test('A world that ages more grows less', () => {
  // By hand: the same futures where the share of people at the ages of work counts, and where it counts for nothing. Taken out of every country as an average of the same year, ageing cost the world nothing.
  const { work } = setup.rates.growth, growth = (share: number, seed: number): number[] => { const run = century({ setup: { ...setup, rates: { ...setup.rates, growth: { ...setup.rates.growth, work: share } } }, seed: seed, to: 2100, quiet: true }); return [2025, 2075].map((from) => { const [a, b] = [from, from + 25].map((year) => run.world[year - 2025]); return 4 * Math.log(b.gdp / b.pop / (a.gdp / a.pop)) }) }
  const costs = [3, 5, 8].map((seed) => { const [with_, none] = [growth(work, seed), growth(0, seed)]; return with_.map((value, k) => value - none[k]) }), [soon, late] = [0, 1].map((k) => costs.map((cost) => cost[k]).sort((a, b) => a - b)[1])
  assert.ok(work > 0.004 && late < -0.3 && late < soon - 0.2, `it moves growth by ${soon.toFixed(2)} points a year from 2025 to 2050 and by ${late.toFixed(2)} from 2075 to 2100`)
})

test('A country that takes in 5% of its people from a war is a little poorer and less safe than its twin after five years, and nearly level after twenty', () => {
  // By hand, first the rule alone: 1% who came in one year, then nobody. It stands where the study has it after 5 years, and after 20.
  const { output, homicides } = setup.hosts, hosting = hostingOf({ hosts: setup.hosts, work: 0.5, crime: 0.5 }), closing = Array.from({ length: 20 }, () => 0)
  const path = Array.from({ length: 30 }, (_, year) => dilution({ came: year === 0 ? [0.01, 0, 0] : [0, 0, 0], closing: closing, hosting: hosting })).map((_, year, all) => 100 * all.slice(0, year + 1).reduce((sum, value) => sum + value, 0))
  for (const [year, expected] of [[1, output.war.soon[1]], [5, output.war.soon[1]], [20, output.war.late[1]], [30, output.war.late[1]]]) assert.ok(Math.abs(path[year - 1] - expected) < 1e-9, `${path[year - 1]}% after ${year} years, ${expected}% in the study`)
  // Those from rich countries change no homicides, and no effect lies in the range of the others.
  assert.ok(hosting.homicides[2] === 0 && homicides.war[0] === 0 && homicides.poor[0] === 0 && Math.min(...hostingOf({ hosts: setup.hosts, work: 0.5, crime: 0.01 }).homicides) === 0)

  // Then in whole futures: Germany and a twin that takes in 5% more in 2032, with the ages of people from Syria.
  const kept = (seed: number, more: boolean): number[][] => {
    const years: number[][] = []
    century({ setup: setup, seed: seed, to: 2052, quiet: true, watch: ({ year, when, countries: places }) => {
      const host = named(places, 'DEU'), home = named(places, 'SYR'), people = (c: Readonly<Country>): number => c.ages.reduce((sum, value) => sum + value, 0)
      if (more && year === 2032 && when === 'after moves') {
        const [here, there] = [people(host), people(home)]
        for (let age = 0; age <= 100; age++) host.ages[age] += (0.05 * here * home.ages[age]) / there
        for (const list of [host.came, host.beyond]) list[0] += 0.05 / 1.05
      }
      if (when === 'end' && (year === 2037 || year === 2052)) years.push([100 * Math.log(host.gdp), 100 * host.safe])
    } })
    return years
  }
  const twins = Array.from({ length: 9 }, (_, seed) => { const [own, plain] = [kept(seed, true), kept(seed, false)]; return own.flatMap((row, k) => row.map((value, at) => value - plain[k][at])) }), [income5, safe5, income20, safe20] = [0, 1, 2, 3].map((at) => twins.map((row) => row[at]).sort((a, b) => a - b)[4])
  assert.ok(income5 < -1.5 && income5 > -4 && income20 > income5 / 2 && income20 < 1, `income a person is ${income5.toFixed(1)}% apart after 5 years and ${income20.toFixed(1)}% after 20`)
  assert.ok(safe5 < -0.05 && safe5 > -1.5 && safe20 < 0, `${safe5.toFixed(2)} and ${safe20.toFixed(2)} more people in 100 feel safe`)
})

test('What the Fund’s forecasts were worth fits the world as well as the middle country', () => {
  const { world, largest, slope } = JSON.parse(readFileSync('src/data/century/fund.json', 'utf8')) as { world: Record<string, { worth: number; alone: number; came: number; middle: number }>; largest: { count: number; slope: number }; slope: number }
  const rows = Object.values(world), mean = (value: (row: (typeof rows)[number]) => number): number => rows.reduce((sum, row) => sum + value(row), 0) / rows.length
  // One line for every country left the world 0.3 of a point a year short, in ten years of forecasts out of twelve.
  assert.ok(rows.length === 12 && mean((row) => row.came - row.alone) > 0.25 && rows.filter((row) => row.alone < row.came).length === 10)
  assert.ok(Math.abs(mean((row) => row.came - row.worth)) < 0.1 && Math.abs(mean((row) => row.middle)) < 0.1, `the world is short by ${mean((row) => row.came - row.worth).toFixed(2)}, the middle country by ${mean((row) => row.middle).toFixed(2)}`)
  // By hand: a point a year more expected of China, one of the largest economies, and of Kenya.
  const gained = (iso3: string): number => { const [plain, more] = [0, 0.01].map((extra) => century({ setup: { ...setup, start: { ...setup.start, countries: setup.start.countries.map((c) => (c.iso3 === iso3 ? { ...c, outlook: c.outlook! + extra } : c)) } }, seed: 8, to: 2031, quiet: true })); return Math.log(income({ run: more, place: iso3, year: 2031 }) / income({ run: plain, place: iso3, year: 2031 })) / 0.06 }
  assert.ok(largest.slope > slope && Math.abs(gained('CHN') - largest.slope) < 0.15 && Math.abs(gained('KEN') - slope) < 0.15, `China keeps ${gained('CHN').toFixed(2)} of it, Kenya ${gained('KEN').toFixed(2)}`)
})

test('To 2031 the ranges of countries are as wide as the misses of the Fund’s forecasts', () => {
  const runs = Array.from({ length: 80 }, (_, seed) => century({ setup: setup, seed: seed, to: 2031, quiet: true })).filter((run) => run.stopped === null), [low, high] = setup.fund.missed
  const strays = setup.start.countries.filter((c) => c.outlook != null).flatMap((c) => { const grown = runs.map((run) => (100 * Math.log(income({ run: run, place: c.iso3, year: 2031 }) / c.gdp)) / 6).sort((a, b) => a - b); return grown.map((value) => value - grown[Math.floor(grown.length / 2)]) }).sort((a, b) => a - b)
  const made = strays[Math.floor(0.9 * strays.length)] - strays[Math.floor(0.1 * strays.length)]
  assert.ok(Math.abs(made - (high - low)) < 0.45, `eight in ten lie within ${made.toFixed(2)} points a year, the forecasts missed by ${(high - low).toFixed(2)}`)
})

test('A civil war that goes on is charged where the Fund expects it to end', () => {
  // The Fund has Sudan grow by over 6% a year for each person. A war that lasts all six years leaves far less than that forecast was worth.
  const runs = Array.from({ length: 120 }, (_, seed) => century({ setup: setup, seed: seed, to: 2031, quiet: true })), at = runs[0].ids.indexOf('SDN'), { base, slope } = setup.fund, sudan = setup.start.countries.find((c) => c.iso3 === 'SDN')!
  const fought = runs.filter((run) => [1, 2, 3, 4, 5, 6].every((k) => run.series.civil[k * run.ids.length + at] === 2)).map((run) => Math.log(income({ run: run, place: 'SDN', year: 2031 }) / sudan.gdp) / 6).sort((a, b) => a - b)
  assert.ok(fought.length > 5 && fought[Math.floor(fought.length / 2)] < base / 100 + slope * sudan.outlook! - 0.01, `${fought.length} futures at war all along, growth ${(100 * fought[Math.floor(fought.length / 2)]).toFixed(1)}% a year`)
})

test('In a catastrophe energy falls with output, and what comes back is what was lost', () => {
  const runs = Array.from({ length: 160 }, (_, seed) => century({ setup: setup, seed: seed, to: 2100, quiet: true }))
  let struck = 0
  for (const run of runs) for (const [k, now] of run.world.entries()) {
    if (k === 0) continue
    const last = run.world[k - 1], fell = Math.log(now.gdp / now.pop / (last.gdp / last.pop)), used = Math.log(now.asked / now.pop / (last.asked / last.pop))
    if (fell > -0.2) continue
    struck += 1
    // On the record energy fell by half to three quarters of the fall of income, in logarithms, in Venezuela, Russia and Ukraine. It falls by less where the rich need little for each step.
    assert.ok(used < 0.25 * fell, `future ${run.seed} in ${now.year}: income by ${fell.toFixed(2)}, energy for each person by ${used.toFixed(2)}`)
  }
  assert.ok(struck > 0, 'a catastrophe happens somewhere, or this test checks nothing')
})

test('Oil stops at a strait or by an embargo about as often as on the record', () => {
  const runs = Array.from({ length: 120 }, (_, seed) => century({ setup: setup, seed: seed, to: 2060, quiet: true })), years = runs.reduce((sum, run) => sum + run.world.length - 3, 0)
  const cuts = runs.flatMap((run) => run.events.filter((event) => event.type === 'shortage' && event.about === 'oil'))
  // 1973, 1979, 1990 and 2026: four in 54 years.
  assert.ok(cuts.length / years > 0.035 && cuts.length / years < 0.11, `${cuts.length} in ${years} years`)
  assert.ok(cuts.every((event) => (event.size ?? 1) > 1.05 && (event.size ?? 1) < 4), 'the price rises, and not without end')
})

test('Countries end as far apart as on the record, and as many of them poorer', () => {
  // Until 2031 the Fund's forecasts hold countries together, so the spans begin there. The record is that of a world that warmed little, so it is held against the mildest assumption.
  const runs = Array.from({ length: 90 }, (_, seed) => century({ setup: setup, seed: seed, to: 2076, quiet: true, response: 'mild', work: 'drawn' })).filter((run) => run.stopped === null && ['stall', 'steady'].includes(run.path)), begun = 6
  const middle = (list: number[]): number => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]
  for (const [span, { spread, poorer }] of Object.entries(setup.rates.growth.apart)) {
    const made = runs.map((run) => { const moved = run.ids.map((_, i) => Math.log(run.series.gdp[(begun + Number(span)) * run.ids.length + i] / run.series.gdp[begun * run.ids.length + i])), mean = moved.reduce((a, b) => a + b, 0) / moved.length; return { spread: Math.sqrt(moved.reduce((sum, value) => sum + (value - mean) ** 2, 0) / moved.length), poorer: moved.filter((value) => value < 0).length / moved.length } })
    const [wide, poor] = [middle(made.map((run) => run.spread)), middle(made.map((run) => run.poorer))]
    // Over 25 years they part about a tenth further than on the record (research/century/next.md).
    assert.ok(Math.abs(wide / spread - 1) < 0.16, `after ${span} years countries differ by ${wide.toFixed(2)}, on the record ${spread}`)
    assert.ok(poor > 0.4 * poorer, `after ${span} years ${(100 * poor).toFixed(0)}% of countries are poorer, on the record ${(100 * poorer).toFixed(0)}%`)
  }
})

test('How hard poor countries catch up is drawn between two fits, and each start knows its own years', () => {
  const every = JSON.parse(readFileSync('src/data/century/rates.json', 'utf8')) as Record<string, Setup['rates']>
  for (const [start, { growth }] of Object.entries(every)) assert.ok(growth.gapLately <= growth.gap && growth.gapLately > -0.02, `${start}: ${growth.gap} on all years, ${growth.gapLately} on the last thirty`)
  assert.ok(Math.abs(every['1980'].growth.gapLately - every['1980'].growth.gap) < 1e-4, 'before 1980 both fits hold the same years')
  // By hand: two futures that differ in this draw alone. The poorest gain on the richest where it is high.
  const [weak, strong] = [0, 1].map((draw) => century({ setup: setup, seed: 5, to: 2060, held: { 'catch-up|0': draw }, quiet: true }))
  const slope = (run: Century): number => { const x = setup.start.countries.map((c) => Math.log(c.gdp)), mean = x.reduce((a, b) => a + b, 0) / x.length; return x.reduce((sum, value, i) => sum + (value - mean) * Math.log(run.series.gdp[35 * run.ids.length + i] / run.series.gdp[i]), 0) }
  assert.ok(slope(strong) < slope(weak))
})

test('Trade is weighed against output in dollars, country by country', () => {
  const { dollars, goods } = setup.goods, fuels = goods.filter(({ id }) => id === 'oil' || id === 'gas')
  const part = (iso3: string): number => { const c = setup.start.countries.find((entry) => entry.iso3 === iso3)!; return (-fuels.reduce((sum, good) => sum + (good.net[iso3] ?? 0), 0) * 1e6) / (c.ages.reduce((sum, group) => sum + group, 0) * 1000 * c.gdp * dollars[iso3]) }
  assert.equal(Object.keys(dollars).length, countries)
  // Oil and gas were 16% of Nigeria’s output in dollars and 21% of Norway’s in 2024. One ratio for all said 4% and 36%.
  assert.ok(part('NGA') > 0.11 && part('NGA') < 0.2 && part('NOR') > 0.17 && part('NOR') < 0.25, `Nigeria ${part('NGA').toFixed(2)}, Norway ${part('NOR').toFixed(2)}`)
})
