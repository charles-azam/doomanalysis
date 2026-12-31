import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { besideIpcc } from '../scripts/century/ipcc.ts'
import { agiOf } from '../src/model/century/agi.ts'
import { drawsOf } from '../src/model/century/draws.ts'
import { energyGrowth, mixOf } from '../src/model/century/energy.ts'
import { century, healthiest } from '../src/model/century/engine.ts'
import type { Work } from '../src/model/century/jobs.ts'
import { loadSetup, worldFile } from '../src/model/century/load.ts'
import type { EnergyRecord } from '../src/model/century/replay.ts'
import type { Energy } from '../src/model/century/setup.ts'
import { effectsRead, effectsTold, type Technology } from '../src/model/century/world-files.ts'

const setup = loadSetup({ from: 2025 })
const middle = (id: string): number => setup.numbers[id].value
const runs = Array.from({ length: 24 }, (_, k) => century({ setup: setup, seed: 100 + k, to: 2100, quiet: true }))

test('Fed with the carbon of the IPCC’s scenarios, the warming equation gives back the IPCC’s warming', () => {
  // The two scenarios that did not set the numbers of the engine have more room.
  for (const { name, engine, warming, set } of besideIpcc({ numbers: setup.numbers })) assert.ok(Math.abs(engine - warming) <= (set ? 0.05 : 0.12), `${name}: ${engine.toFixed(2)} °C, the IPCC says ${warming}`)
})

test('Fed with the demand and the power of the International Energy Agency’s two scenarios, the account of energy gives back their energy, oil and carbon', () => {
  // World Energy Outlook 2026, tables A.1 to A.4: energy supplied and burned or used in power stations (exajoules), power made and clean power (terawatt-hours), carbon dioxide (million tonnes).
  const now = { supply: 667, inPower: 271, made: 32402, clean: 13686, carbon: 38696 }, { power: account } = setup.energy
  for (const then of [{ name: 'current policies', supply: 847, inPower: 380, made: 58548, clean: 40218, carbon: 38047 }, { name: 'stated policies', supply: 756, inPower: 358, made: 57800, clean: 44358, carbon: 30463 }]) {
    const fuels = (then.supply - then.inPower) / (now.supply - now.inPower), power = then.made / now.made, demand = (1 - account.wired) * fuels + account.wired * power
    const mix = mixOf({ demand: demand, wired: (account.wired * power) / demand, clean: then.clean / then.made, cleanAtStart: now.clean / now.made, power: account })
    assert.ok(Math.abs(mix.supply / (then.supply / now.supply) - 1) < 0.04, `${then.name}: energy ${mix.supply.toFixed(3)}, the agency has ${(then.supply / now.supply).toFixed(3)}`)
    assert.ok(Math.abs(mix.carbon / (then.carbon / now.carbon) - 1) < 0.04, `${then.name}: carbon ${mix.carbon.toFixed(3)}, the agency has ${(then.carbon / now.carbon).toFixed(3)}`)
  }
})

test('One account of energy gives energy, oil and carbon in every year of every start, and output never runs ahead of it', () => {
  let held = 0, slowed = 0
  const past = [1980, 1995, 2010].flatMap((from) => { const then = loadSetup({ from: from }); return [1, 2, 3, 4].map((seed) => ({ run: century({ setup: then, seed: seed, to: 2025, quiet: true }), power: then.energy.power })) })
  for (const { run, power } of [...past, ...runs.map((run) => ({ run: run, power: setup.energy.power }))]) for (let k = 1; k < run.world.length && run.world[k].year < (run.stopped ?? 2101); k++) {
    const now = run.world[k], first = run.world[0], grown = Math.log(now.asked / run.world[k - 1].asked), said = `future ${run.seed} from ${run.from}, ${now.year}`
    assert.ok(grown < 0.06 + 1e-9, said)
    held += Number(grown > 0.06 - 1e-9)
    // Oil says how much of the demand met no power station, and with the clean share of power that settles the rest.
    const wired = 1 - ((1 - power.wired) * now.oil) / now.asked, mix = mixOf({ demand: now.asked, wired: wired, clean: now.cleanEnergy, cleanAtStart: first.cleanEnergy, power: power })
    assert.ok(wired > power.wired - 0.05 && wired < 1 && Math.abs(mix.supply - now.energy) < 1e-9, said)
    assert.ok(now.slowed ? now.co2 / first.co2 > mix.carbon - 1e-9 : Math.abs(now.co2 / first.co2 / mix.carbon - 1) < 1e-6, `${said}: carbon ${now.co2}`)
    assert.ok(Math.abs(now.ships / first.ships - now.oil) < 1e-9, said)
    slowed += Number(now.slowed)
    // Carbon for each unit of energy never falls more in the first years than those years allow: 5.6% a year, twice that where all power is clean.
    if (k <= 10) assert.ok(Math.log(now.co2 / now.asked / (first.co2 / first.asked)) >= -0.112 * k - 1e-9, said)
  }
  assert.ok(held > 0, 'the limit holds somewhere, or this test checks nothing')
  assert.ok(slowed >= 0)
})

test('Explosive AI draws power on top of what output needs, and no other path does', () => {
  // By hand: the same futures where its data centres take a set share of the world's power, and where they take none.
  const taking = (share: number, seed: number, work: Work = 'agi') => century({ work: work, setup: { ...setup, numbers: { ...setup.numbers, 'ai-power-share': { low: share, value: share, high: share } } }, seed: seed, to: 2060, quiet: true })
  const [none, tenth] = [1e-9, 10].map((share) => taking(share, runs.find((run) => run.path === 'explosive' && run.stopped === null)!.seed))
  // A tenth of all power is a ninth of the rest of it, and power stations meet 41% of demand at the start, more later.
  const more = tenth.world[35].asked / none.world[35].asked - 1
  assert.ok(Math.abs(tenth.world[1].asked / none.world[1].asked - 1) < 0.01 && more > 0.02 && more < 0.09, `in 2060 the world asks for ${(100 * more).toFixed(1)}% more energy`)
  const slower = Array.from({ length: 40 }, (_, seed) => seed).find((seed) => century({ setup: setup, seed: seed, to: 2026, quiet: true, work: 'drawn' }).path !== 'explosive')!
  const [calm, same] = [1e-9, 10].map((share) => taking(share, slower, 'drawn'))
  assert.deepEqual(same.world, calm.world)
})

test('A country’s energy answers its income less as it grows rich, and not beyond what the record holds', () => {
  const answer = (dollars: number): number => { const income = Math.log(dollars) - 9; return energyGrowth({ income: income, growth: 0.02, levels: 1, rule: setup.energy.income }) - energyGrowth({ income: income, growth: 0.01, levels: 1, rule: setup.energy.income }) }
  assert.ok(answer(2000) > answer(8100) && answer(8100) > answer(60000) && answer(60000) > 0)
  assert.equal(answer(100000), answer(1000000))
  assert.ok(energyGrowth({ income: 2, growth: 0, levels: 1, rule: setup.energy.income }) < 0, 'the rich save energy where nothing grows')
})

test('A start in the past knows the energy of its own years, and strays from their pace of clean power by one draw', () => {
  const file = JSON.parse(readFileSync('src/data/century/energy.json', 'utf8')) as { starts: Record<string, Energy>; record: EnergyRecord }
  const share = (year: number): number => file.record.clean[year - file.record.from]!, odds = (value: number): number => Math.log(value / (1 - value))
  for (const [start, { power }] of Object.entries(file.starts).filter(([year]) => Number(year) > 1980 && Number(year) < 2025)) {
    // Half of what the ten years before it did; the start of 1980 has the fossil share of 1973 for want of earlier ones.
    if (Number(start) >= 1995) assert.ok(Math.abs(power.cleanTrend - (0.5 * (odds(share(Number(start))) - odds(share(Number(start) - 10)))) / 10) < 0.002, `${start}: ${power.cleanTrend}`)
    const then = loadSetup({ from: Number(start) }), at = (held: number): number => century({ setup: then, seed: 5, to: 2025, quiet: true, held: { 'clean trend|0': held } }).world.at(-1)!.cleanEnergy
    const [low, middle, high] = [0.1, 0.5, 0.9].map(at), years = 2025 - Number(start)
    assert.ok(low < middle && middle < high, `${start}: ${low}, ${middle}, ${high}`)
    // Every country moves by the draw in log-odds; the share of the world, an average of them, by a little less.
    assert.ok(Math.abs(odds(high) - odds(middle) - 1.2816 * power.cleanSpread * years) < 0.4 * power.cleanSpread * years, `${start}: the draw moves the share by ${odds(high) - odds(middle)}`)
  }
})

test('The more a degree of warming costs, the poorer the same future, and warming never pays', () => {
  const nothing = { value: 0, low: 0, high: 0 }
  const end = ({ seed, place }: { seed: number; place: number | null }): { income: number; warming: number } => {
    const now = place === null
      ? century({ setup: { ...setup, numbers: { ...setup.numbers, 'damage-world': nothing } }, seed: seed, to: 2100, quiet: true }).world.at(-1)!
      : century({ setup: setup, seed: seed, to: 2100, quiet: true, held: { 'number|damage-world': place } }).world.at(-1)!
    return { income: now.gdp / now.pop, warming: now.warming }
  }
  const ends = Array.from({ length: 60 }, (_, k) => ({ seed: 1 + k, free: end({ seed: 1 + k, place: null }), cheap: end({ seed: 1 + k, place: 0.1 }), dear: end({ seed: 1 + k, place: 0.9 }) }))
  for (const { seed, free, cheap, dear } of ends) assert.ok(dear.income < cheap.income && cheap.income < free.income, `future ${seed}: $${Math.round(dear.income)} where a degree costs much, $${Math.round(cheap.income)} where it costs little, $${Math.round(free.income)} where it costs nothing`)
  const hot = ends.filter(({ dear }) => dear.warming > 3)
  assert.ok(hot.length > 0 && hot.every(({ dear, free }) => dear.income < free.income), 'past 3 °C every future is poorer than without the cost')
})

test('No country lives longer than any on the record did at its income, but by what AI finds, or loses fewer children', () => {
  for (const run of runs) {
    const n = run.ids.length, draws = drawsOf({ seed: run.seed }), { finds } = agiOf({ uniform: (name) => draws.uniform(name, 0, 0) })
    for (let year = 2036; year < (run.stopped ?? 2101); year++) for (let at = 0; at < n; at++) {
      const now = (year - 2025) * n + at, gdp = run.series.gdp[now], edge = healthiest({ gdp: gdp, year: year, edges: setup.edges }), said = `future ${run.seed}, ${run.ids[at]} ${year}`
      assert.ok(gdp >= 2000 || run.series.life[now] < 85, said)
      // A country whose income falls keeps part of its health for some years, so only those as rich as in any of the last ten years are held to the line.
      if (Array.from({ length: 10 }, (_, back) => run.series.gdp[now - (back + 1) * n]).some((before) => before > gdp)) continue
      // Medicine that nobody can name yet comes from five years after AI on, a little each year (research/century/agi.md).
      const line = edge.life + finds * Math.max(0, year - 2031)
      assert.ok(run.series.life[now] <= line + 0.5, `${said}: ${run.series.life[now].toFixed(1)} years at $${Math.round(gdp)}, the line is ${line.toFixed(1)}`)
      assert.ok(run.series.child[now] >= 0.95 * Math.exp(edge.child), `${said}: ${run.series.child[now].toFixed(1)} deaths at $${Math.round(gdp)}, the line is ${Math.exp(edge.child).toFixed(1)}`)
    }
  }
  const [poor, rich] = [2000, 60000].map((gdp) => healthiest({ gdp: gdp, year: 2023, edges: setup.edges }))
  assert.ok(Math.abs(poor.life - 72.7) < 0.2 && rich.life > poor.life + 10 && rich.child < poor.child - 2, `${poor.life.toFixed(1)} years at $2,000, ${rich.life.toFixed(1)} at $60,000`)
  // Where people stay poor the line rises ever slower: less in the 77 years to 2100 than the 5.5 years it rose in the 60 before 2023.
  const later = healthiest({ gdp: 2000, year: 2100, edges: setup.edges })
  assert.ok(later.life > poor.life + 2 && later.life < poor.life + 4, `${later.life.toFixed(1)} years at $2,000 in 2100`)
})

test('The page names every effect of a technology that the engine reads, and those it does not', () => {
  const source = readFileSync('src/model/century/engine.ts', 'utf8')
  for (const effect of effectsRead) assert.ok(source.includes(`effects.${effect}`), effect)
  for (const effect of effectsTold) assert.ok(!source.includes(`effects.${effect}`), effect)
  const known = new Set<string>([...effectsRead, ...effectsTold])
  assert.deepEqual(worldFile<Technology>({ kind: 'technology' }).flatMap((entry) => Object.keys(entry.effects)).filter((effect) => !known.has(effect)), [])
})

test('The largest emitters start on the pace of their last three years, for each person', () => {
  // Without the yearly luck of each country. What the world's account of energy changes is the same for all, so the four are told against each other.
  const { carbon } = setup.rates.health, still = { ...setup, rates: { ...setup.rates, health: { ...setup.rates.health, carbon: { ...carbon, yearly: 0 } } } }
  const paces = ['CHN', 'IND', 'USA', 'EU'].map((place) => setup.numbers[`carbon-pace-${place}`]?.value)
  assert.ok(paces.every((pace) => pace !== undefined))
  const first = Array.from({ length: 10 }, (_, seed) => century({ setup: still, seed: seed, to: 2026, quiet: true })), n = first[0].ids.length
  const moved = (iso3: string): number => first.reduce((sum, run) => { const at = run.ids.indexOf(iso3); return sum + 100 * Math.log(run.series.co2[n + at] / run.series.co2[at]) }, 0) / first.length
  const [china, india, america, france] = ['CHN', 'IND', 'USA', 'FRA'].map(moved)
  for (const [said, made, wanted] of [['India less China', india - china, paces[1] - paces[0]], ['the United States less China', america - china, paces[2] - paces[0]], ['France less China', france - china, paces[3] - paces[0]]] as const) assert.ok(Math.abs(made - wanted) < 0.1, `${said}: ${made.toFixed(2)} points a year, ${wanted.toFixed(2)} on the record`)
})

test('A poor country that uses less energy than others at its income comes up towards them, a rich one does not', () => {
  const rule = setup.energy.income, line = (income: number, years: number): number => rule.line[0] + rule.line[1] * income - rule.line[2] * years
  const at = ({ dollars, below, levels }: { dollars: number; below: number; levels: number }): number => { const income = Math.log(dollars) - 9; return energyGrowth({ income: income, growth: 0, levels: levels, rule: rule, energy: line(income, 10) - below, years: 10 }) }
  for (const levels of [0, 1]) {
    assert.ok(at({ dollars: 5000, below: 1, levels: levels }) - at({ dollars: 5000, below: 0, levels: levels }) > 0.03, 'three or four per cent of the distance a year')
    assert.equal(at({ dollars: 60000, below: 1, levels: levels }), at({ dollars: 60000, below: 0, levels: levels }))
    assert.equal(at({ dollars: 5000, below: -1, levels: levels }), at({ dollars: 5000, below: 0, levels: levels }))
  }
})

test('No country gives off more carbon than its energy would as coal', () => {
  // 0.341 tonnes for each 1,000 kilowatt-hours. A few stand over it today, for cement or for a gap in the count of their energy, and may stay there.
  const first = new Map<string, number>()
  let held = 0
  for (const seed of [1, 2, 3]) century({ setup: setup, seed: seed, to: 2070, quiet: true, watch: ({ when, countries }) => {
    if (when !== 'end') return
    for (const c of countries) {
      const coal = 0.000341 * c.energy * (1 - Math.min(0.9, c.plug * c.clean)), entry = setup.start.countries.find(({ iso3 }) => iso3 === c.iso3)!
      if (!first.has(c.iso3)) first.set(c.iso3, Math.max(1, (entry.co2 ?? 1) / (0.000341 * (entry.energy ?? c.energy) * (1 - Math.min(0.9, c.plug * (entry.cleanPower ?? 0.3))))))
      assert.ok(c.co2 <= 1.03 * first.get(c.iso3)! * coal, `${c.iso3}: ${c.co2.toFixed(2)} tonnes, ${coal.toFixed(2)} if all were coal`)
      held += Number(c.co2 > 0.99 * coal)
    }
  } })
  assert.ok(held > 0, 'the limit holds somewhere, or this test checks nothing')
})
