import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chanceOf, expectedMiss, hundredths, missOf, questions, readCame, scoreBets, simpleWorld, worldIds, worldTests, type Bets, type WorldId } from '../src/model/century/bets.ts'
import type { Famines, History, Replay, Soon } from '../src/model/century/replay.ts'
import { kindOf, moveOut, stretchOf } from '../src/model/century/soon.ts'

const near = (a: number | null | undefined, b: number, what: string): void => assert.ok(a !== null && a !== undefined && Math.abs(a - b) < 5e-7, `${what}: ${a} against ${b}`)

test('The next test: made-up outcomes give the scores worked out by hand, and the committed forecast can be scored', () => {
  const real = JSON.parse(readFileSync('src/data/century/bets.json', 'utf8')) as Bets

  // Four countries and eleven world numbers. DDD's chance is left out of the file, so it counts as 0.001. CCC fights in 2026, and VIEWS has no DDD.
  const ranges: Record<WorldId, [number, number]> = { 'active 2027': [2, 3], 'active 2028': [1, 1], 'active 2029': [0, 0], start: [1, 2], coup: [0, 1], famine: [0, 0], fights: [0, 2], wars: [0, 0], growth: [2, 4], carbon: [-5, 5], warming: [1.4, 1.5] }
  const mock: Bets = {
    ...real, least: 0.002, floor: 0.001, fighting: ['CCC'], views: { ...real.views, left: ['DDD'] },
    // Two values stand for the hundredths: one beyond each end of the range for the simulation, two beyond for the simple rule. Growth has only the ends of its range.
    world: worldIds.map((id) => { const [low, high] = ranges[id], beyond = id === 'growth' ? 0 : 1; return { id: id, name: id, unit: '', decides: '', low: low, middle: low, high: high, values: [low - beyond, high + beyond], plain: { low: low, middle: low, high: high }, simple: { how: '', low: low, middle: low, high: high, values: [low - 2, high + 2] } } }),
    most: 1.5,
    countries: {
      AAA: { sim: { start: 0.5, coup: 0.1, active: 0.4 }, bare: { start: 0.4 }, rule: { start: 0.25, coup: 0.1, active: 0.4 }, views: [30, 0, 10] },
      BBB: { sim: { start: 0.2, coup: 0.2, active: 0.2 }, bare: { start: 0.2 }, rule: { start: 0.5, coup: 0.6, active: 0.3 }, views: [0, 40, 0] },
      CCC: { sim: { start: 0.1, coup: 0.1, active: 0.9 }, bare: { start: 0.1 }, rule: { start: 0.2, coup: 0.1, active: 0.8 }, views: [900, 900, 900] },
      DDD: { sim: {}, bare: {}, rule: { start: 0.05 } },
    },
  }
  const text = [
    'country,year,question,value', 'AAA,2027,start,', 'AAA,2027,active,', 'AAA,2028,active,', 'AAA,2029,active,', 'CCC,2027,active,',
    // Two attempts in one year are one row of the world, and one country in three years is one country.
    'BBB,2028,coup,', 'BBB,2028,coup,', 'BBB,2029,coup,',
    'WORLD,2027,fights,1', 'WORLD,2029,fights,2', 'WORLD,2029,wars,0', 'WORLD,2029,growth,4.5', 'WORLD,2029,carbon,-6', 'WORLD,2029,warming,1.47',
  ].join('\n')
  const score = scoreBets({ bets: mock, came: readCame({ text: text, bets: mock }) })
  const of = (id: string): (typeof score.questions)[number] => score.questions.find((entry) => entry.id === id)!

  const start = of('start')
  assert.equal(start.happened, 1)
  near(start.sim.expected, 0.801, 'expected')
  // (0.5² + 0.2² + 0.1² + 0.001²) / 4, and (0.75² + 0.5² + 0.2² + 0.05²) / 4.
  near(start.sim.brier, 0.07500025, 'Brier of the simulation')
  near(start.rule.brier, 0.21375, 'Brier of the formula')
  // (0.6² + 0.2² + 0.1² + 0.001²) / 4.
  near(start.bare.brier, 0.10250025, 'Brier of the simulation without the country files')
  // (0.6931472 + 0.2231436 + 0.1053605 + 0.0010005) / 4, and (1.3862944 + 0.6931472 + 0.2231436 + 0.0512933) / 4.
  near(start.sim.log, 0.25566295, 'log score of the simulation')
  near(start.rule.log, 0.588469625, 'log score of the formula')
  near(start.sim.order, 1, 'order of the simulation')
  near(start.rule.order, 2 / 3, 'order of the formula: BBB stood above AAA')
  assert.deepEqual(start.views, { countries: 2, sim: 1, rule: 0, views: 0 }, 'VIEWS is asked about AAA and BBB only, by their worst years, 30 and 40')

  const coup = of('coup')
  assert.equal(coup.happened, 1)
  // (0.1² + 0.8² + 0.1² + 0.001²) / 4 against (0.1² + 0.4² + 0.1² + 0.001²) / 4.
  near(coup.sim.brier, 0.16500025, 'coups: Brier of the simulation')
  near(coup.rule.brier, 0.04500025, 'coups: Brier of the formula')
  assert.equal(coup.views, null)
  // CCC fought in 2027 only, so it does not count for 2029: (0.6² + 0.2² + 0.9² + 0.001²) / 4.
  near(of('active').sim.brier, 0.30250025, 'conflict in 2029')
  assert.equal(of('famine').happened, 0)
  assert.equal(of('famine').sim.order, null, 'nothing to put in order')

  assert.deepEqual(score.world.map(({ id, truth, inside }) => [id, truth, inside]), [
    ['active 2027', 2, true], ['active 2028', 1, true], ['active 2029', 1, false], ['start', 1, true], ['coup', 2, false], ['famine', 0, true], ['fights', 3, false], ['wars', 0, true], ['growth', 4.5, false], ['carbon', -6, false], ['warming', 1.47, true],
  ])
  assert.deepEqual(score.failed, ['coup', 'world'], 'coups lose to the formula, and six of eleven ranges are too few')
  // A forecast of two values a and b, with the truth between them, misses by (b - a) / 4, which is also what it expects. Growth of 4.5 is 0.5 beyond the 2 to 4 of the simulation: a miss of 0.5 + 0.5, where 0.5 was promised.
  const world = (id: WorldId): (typeof score.world)[number] => score.world.find((entry) => entry.id === id)!
  near(world('fights').sim, 4 / 6, 'fights: miss of the simulation, in units of the simple rule')
  near(world('fights').promise, 1, 'fights: as much as promised')
  near(world('growth').sim, 1 / 1.5, 'growth: miss of the simulation')
  near(world('growth').promise, 2, 'growth: twice what was promised')
  // 3/5, 1/2, 1/2, 3/5, 3/5, 1/2, 4/6, 1/2, 1/1.5, 12/14 and 2.1/4.1.
  near(score.misses.sim, (1.8 + 2 + 4 / 3 + 6 / 7 + 21 / 41) / 11, 'average miss of the simulation')
  near(score.misses.rule, 1, 'average miss of the simple rules')
  near(score.misses.promise, 12 / 11, 'average miss against the promise')
  assert.deepEqual(scoreBets({ bets: { ...mock, most: 1.05 }, came: readCame({ text: text, bets: mock }) }).failed, ['coup', 'world', 'promise'], 'a miss of 1.09 times the promise')
  const swapped = mock.world.map((entry) => ({ ...entry, values: entry.simple.values, simple: { ...entry.simple, values: entry.values } }))
  assert.deepEqual(scoreBets({ bets: { ...mock, world: swapped }, came: readCame({ text: text, bets: mock }) }).failed, ['coup', 'world', 'simple rules'], 'the wider side loses')
  assert.deepEqual(scoreBets({ bets: { ...mock, world: swapped }, came: readCame({ text: text.split('\n').slice(0, -1).join('\n'), bets: mock }) }).failed, ['coup'], 'without the warming of 2029 the world is not judged yet')
  for (const line of ['AAA,2026,start,', 'ZZZ,2027,start,', 'AAA,2027,riot,', 'WORLD,2029,growth,']) assert.throws(() => readCame({ text: `country,year,question,value\n${line}`, bets: mock }), /Line 2/)

  // The command prints the same numbers.
  const folder = mkdtempSync(join(tmpdir(), 'bets-'))
  writeFileSync(join(folder, 'bets.json'), JSON.stringify(mock))
  writeFileSync(join(folder, 'happened.csv'), text)
  const printed = execFileSync('node', ['--experimental-strip-types', '--no-warnings', 'scripts/century/bets.ts', '--score', join(folder, 'happened.csv'), '--file', join(folder, 'bets.json')], { encoding: 'utf8' })
  for (const line of ['start: 1 happened', 'simulation expected 0.8, Brier 0.0750, log 0.2557, order 1.000', 'formula    expected 1.0, Brier 0.213', 'log 0.5885, order 0.667', 'World numbers inside their range: 6 of 11 given', 'growth: 4.5, outside 2 to 4, miss 0.67, simple rule 1.00, against its promise 2.00', 'Average miss: simulation 0.591, simple rules 1.000. Against what its ranges promise: 1.091, at most 1.5', 'Failed: coup, world.']) assert.ok(printed.includes(line), `${line}\n${printed}`)

  // The simple rules of the world, on a made-up record from 2000: AAA fights in 2010 and 2011, tries a coup in 2005, grows 3% a year and burns a tenth more in 2025. BBB has no figures.
  const span = Array.from({ length: 26 }, (_, k) => 2000 + k), empty = span.map(() => null)
  const record: History = {
    from: 2000, began: [[2000, 'AAA-BBB'], [2001, 'AAA-BBB']], wars: [],
    countries: { AAA: { civil: span.map((year) => Number(year === 2010 || year === 2011)), coups: span.map((year) => Number(year === 2005)), pop: span.map(() => 10), gdp: span.map((year) => Math.exp(0.03 * (year - 2000))), co2: span.map((year) => (year === 2025 ? 110 : 100)) }, BBB: { civil: empty, coups: empty, pop: empty, gdp: empty, co2: empty } },
  }
  const simple = simpleWorld({ history: record, famines: { last: 2023, began: [['AAA', 1998, 1998, 1e5], ['AAA', 2023, 2023, 1e5]] }, fighting: 5, warming: 1.37, to: 2029 })
  const times = (count: number, value: number): number[] => Array.from({ length: count }, () => value)
  assert.deepEqual(simple['active 2027'], [4, ...times(23, 5), 6], 'one year up, one year down')
  assert.deepEqual(simple['active 2028'], [4, 4, ...times(20, 5), 6, 6])
  assert.deepEqual(simple['active 2029'], [4, 4, ...times(19, 5), 6, 6])
  assert.deepEqual([simple.start, simple.coup, simple.famine, simple.fights, simple.wars], [[...times(20, 0), 1, 1, 1], [...times(20, 0), 1, 1, 1], [...times(20, 0), 1], [...times(22, 0), 1], times(23, 0)], 'three windows see 2010, one sees the first year or the last. The list of famines ends in 2023, so it has two windows less')
  for (const value of simple.growth) near(value, 3, 'growth')
  assert.equal(simple.carbon.length, 22)
  near(simple.carbon.at(-1), 10, 'carbon of 2025 against 2021')
  near(simple.carbon.at(-2), 0, 'carbon before')
  for (const [share, warm] of [[1 / 6, 1.45], [1 / 2, 1.478], [5 / 6, 1.53]] as const) assert.ok(Math.abs(simple.warming[Math.round(1000 * share)] - warm) < 5e-4, `warming at ${share}: ${simple.warming[Math.round(1000 * share)]}`)

  // Fifty hundredths stand for a whole cloud: between 0 and 1 the miss at its middle is 1/12, at its end 1/3, and it expects 1/6.
  const even = hundredths({ sorted: Array.from({ length: 1000 }, (_, k) => (k + 0.5) / 1000) })
  assert.equal(even.length, 50)
  for (const [value, wanted] of [[missOf({ values: even, truth: 0.5 }), 1 / 12], [missOf({ values: even, truth: 1 }), 1 / 3], [expectedMiss({ values: even }), 1 / 6]]) assert.ok(Math.abs(value - wanted) < 1e-3, `${value} against ${wanted}`)

  // The committed forecast: every country once, chances between 0 and 1, a rule for each question, ranges in order.
  const history = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as History
  assert.deepEqual(Object.keys(real.countries).sort(), Object.keys(history.countries).sort())
  assert.equal(Object.keys(real.countries).length, 177)
  assert.ok(real.made < `${real.from}-01-01`, 'written before the years it is about')
  assert.equal(real.futures, 10000)
  for (const [iso3, place] of Object.entries(real.countries)) for (const by of ['sim', 'rule'] as const) {
    for (const [question, chance] of Object.entries(place[by])) assert.ok(questions.some((id) => id === question) && chance >= real.least && chance <= 1, `${iso3} ${by} ${question}: ${chance}`)
    const chance = (question: (typeof questions)[number]): number => chanceOf({ bets: real, iso3: iso3, by: by, question: question })
    assert.ok(chance('war') <= chance('active') + 0.001, `${iso3} ${by}: a war is a conflict`)
  }
  assert.deepEqual(real.questions.map((question) => question.id), [...questions])
  for (const question of real.questions) assert.ok(question.asks && question.decides && question.out && question.url.startsWith('https://'), question.id)
  assert.deepEqual(real.world.map((entry) => entry.id), [...worldIds])
  const again = simpleWorld({ history: history, famines: JSON.parse(readFileSync('src/data/century/famines.json', 'utf8')) as Famines, fighting: real.fighting.length, warming: 1.37, to: real.to })
  // The range is as many times wider as the first three years after the past starts ask. On a made-up case first: the truth lies 1.5 times as far as the end of the range in one row of four.
  const row = (truth: number): Soon => ({ id: 'growth', truth: truth, low: -2, middle: 0, high: 2, miss: 0, own: 0.8, simple: { low: 0, middle: 0, high: 0, miss: 0 } })
  assert.deepEqual(stretchOf({ past: [{ from: 1990, soon: [row(1), row(3)] }, { from: 2000, soon: [row(0), row(-2)] }] }), { violence: { factor: 1, of: 0, held: 0, after: 0 }, rest: { factor: 1.5, of: 4, held: 3, after: 4 }, starts: [1990, 2000], own: 0.8 })
  assert.equal(stretchOf({ past: [{ from: 1990, soon: [row(1), row(2), row(0), row(-1), row(9)] }] }).rest.factor, 1, 'eight in ten are enough')
  const apart = stretchOf({ past: [{ from: 1990, soon: [...[0, 1, 0, 1].map((truth) => ({ ...row(truth), id: 'coup' as const })), row(3)] }] })
  assert.deepEqual([apart.violence.factor, apart.rest.factor], [1, 1.5], 'violence held whole does not hide what growth missed')
  assert.deepEqual([moveOut({ id: 'coup', value: 1, middle: 4, factor: 2 }), moveOut({ id: 'coup', value: 6, middle: 4, factor: 1.3 }), moveOut({ id: 'growth', value: 1, middle: 4, factor: 2 })], [0, 7, -2], 'a count stays whole and above zero')
  const past = ['replay', 'fresh'].flatMap((name) => Object.values((JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as Replay).starts)).sort((a, b) => a.from - b.from)
  assert.deepEqual(real.stretch, stretchOf({ past: past }), 'bets.json is older than replay.json or fresh.json: run scripts/century/bets.ts again')
  for (const { id, low, high, plain } of real.world) for (const [side, end] of [[low, plain.low], [high, plain.high]]) {
    const { factor } = real.stretch[kindOf({ id: id })]
    assert.ok(Math.abs(side - (id === 'warming' ? end : moveOut({ id: id, value: end, middle: plain.middle, factor: factor }))) <= 0.011 * factor, `${id}: ${end} became ${side}`)
  }
  for (const { id, plain: _, simple: theirs, ...ours } of real.world) {
    for (const { low, middle, high, values } of [ours, theirs]) {
      assert.ok(low <= middle && middle <= high && values.length === 50 && values[0] < values[49], id)
      // The 9th hundredth stands below the 10th, the 11th above it. The ends are rounded to 0.01.
      assert.ok(values[4] <= low + 0.006 && values[5] >= low - 0.006 && values[44] <= high + 0.006 && values[45] >= high - 0.006, `${id}: the hundredths fit the range`)
      assert.ok(values.every((value, at) => at === 0 || value >= values[at - 1]), `${id}: in order`)
    }
    hundredths({ sorted: again[id] }).forEach((value, at) => assert.ok(Math.abs(value - theirs.values[at]) <= 6e-4 * Math.max(1, Math.abs(value)), `${id}: the simple rule, worked out again from the record`))
  }
  // A rule that a simulation that is right often fails, or that seldom fails one that is wrong, would be no test.
  const { tests, held } = real.luck
  assert.ok(real.most > 1 && held >= 0.8)
  assert.ok(tests.promise.right <= 0.05 && tests.promise.narrow > tests.world.narrow, 'the promise finds narrow ranges more often than the count of eleven')
  assert.ok(tests['simple rules'].beaten > 0.8 && tests['simple rules'].right < 0.3, 'the simple rules win when they are right')
  for (const when of ['right', 'narrow', 'beaten'] as const) for (const test of worldTests) assert.ok(tests.any[when] >= tests[test][when])
  assert.equal(real.scoring.fails.length, 5)

  // The formula for coups, worked out again from its weights and the record up to 2025.
  const { formulas } = JSON.parse(readFileSync('src/data/century/bets-rivals.json', 'utf8')) as { formulas: Record<string, { base: number; weights: Record<string, number> }> }
  const { base, weights } = formulas.coup
  for (const [iso3, own] of Object.entries(history.countries)) {
    const last = (name: string, back = 0): number => own[name][2025 - history.from - back] ?? 0
    const tried = Array.from({ length: 20 }, (_, back) => Number(last('coups', back) > 0)).reduce((sum, value) => sum + value, 0) / 20
    const chance = 1 / (1 + Math.exp(-(base + weights.income * (Math.log(last('gdp')) - 9) + weights.size * (Math.log(Math.min(1e8, last('pop'))) - 16) + weights.open * (last('libdem') - 0.4) + weights.tried * tried)))
    assert.ok(Math.abs(Math.max(real.floor, chance) - chanceOf({ bets: real, iso3: iso3, by: 'rule', question: 'coup' })) <= 0.0011, iso3)
  }
})
