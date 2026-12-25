import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { alarms, century, unfought } from '../src/model/century/engine.ts'
import { crises } from '../src/model/century/crises.ts'
import { groundOf } from '../src/model/century/life-why.ts'
import { countryFiles, loadSetup, loadWords } from '../src/model/century/load.ts'
import { noteOf } from '../src/model/century/notes.ts'
import { castOf } from '../src/model/century/cast.ts'
import { afterwards } from '../scripts/century/panels.ts'
import type { Actor, Divide, Dossier } from '../src/model/century/dossier.ts'

const setup = loadSetup({ from: 2025 })
const divides = new Map(readdirSync('src/data/century/countries').flatMap((file) => {
  const dossier = JSON.parse(readFileSync(`src/data/century/countries/${file}`, 'utf8')) as Dossier
  const armed = new Set(dossier.actors.filter((actor) => actor.kind === 'armed group').map((actor) => actor.id))
  return dossier.divides.map((divide) => [divide.id, { kind: divide.kind as string, armed: divide.sides.some((side) => side.actors.some((actor) => armed.has(actor))) }] as const)
}))
const runs = Array.from({ length: 60 }, (_, k) => century({ setup: setup, seed: 300 + k, to: 2100, quiet: true }))
const events = runs.flatMap((run) => run.events)

test('New conflicts break out where a side is armed', () => {
  const begun = events.filter((event) => event.type === 'conflict-start' || event.type === 'war-start')
  const armed = begun.filter((event) => divides.get(event.about ?? '')?.armed).length / begun.length
  assert.ok(armed > 0.6, `${armed.toFixed(2)} of new conflicts are in a divide with an armed group`)
  assert.ok(!begun.some((event) => event.about === 'ISR:occupation'), 'fighting with Palestinian groups counts in Palestine')
})

test('A group that fights for a region wins the region, not the country', () => {
  const files = new Map(countryFiles().flatMap((dossier) => dossier.divides.map((divide) => [divide.id, divide] as const)))
  const won = events.filter((event) => event.type === 'conflict-end' && event.detail === 'rebel victory')
  assert.ok(won.length > 20)
  assert.deepEqual(won.filter((event) => { const divide = files.get(event.about ?? ''); return divide?.local || (!divide?.national && ['regional', 'ethnic', 'criminal'].includes(divide?.kind ?? '')) }).map((event) => event.key), [])
})

test('Rebels who take a country are armed, keep it, and hardly ever take a rich one', () => {
  const kinds = new Map(countryFiles().flatMap((dossier) => dossier.actors.map((actor) => [actor.id, actor.kind] as const)))
  let victories = 0, rich = 0
  for (const run of runs) for (const won of run.events.filter((event) => event.type === 'conflict-end' && event.detail === 'rebel victory')) {
    victories++
    const place = won.places[0], income = run.series.gdp[(won.year - run.from) * run.ids.length + run.ids.indexOf(place)]
    rich += Number(income > 30_000)
    const change = run.events.find((event) => event.type === 'power-changes' && event.places[0] === place && event.year > won.year && event.actors?.[1] !== undefined && kinds.get(event.actors[1]) === 'armed group')
    assert.ok(change === undefined || change.year - won.year >= 5, `${place} votes its rebels out in ${change?.year}, ${change ? change.year - won.year : 0} years after they won`)
  }
  assert.ok(victories > 100 && rich / victories < 0.03, `${rich} of ${victories} victories are in countries above $30,000`)
})

test('Replayed from 1990, conflicts come back as often after each kind of ending as the record allows', () => {
  // UCDP, countries at peace again from 1990 to 2014, and how many of them saw any conflict within ten years. Victories of the rebels are in the next test.
  const record: Record<string, [number, number]> = { 'low activity': [47, 39], ceasefire: [24, 14], agreement: [26, 14], 'government victory': [14, 7] }
  const setup1990 = loadSetup({ from: 1990 }), back: Record<string, [number, number]> = {}
  for (let seed = 1; seed <= 40; seed++) {
    const { events } = century({ setup: setup1990, seed: seed, to: 2024, quiet: true })
    for (const end of events.filter((event) => event.type === 'conflict-end' && event.year <= 2014)) {
      const next = events.find((event) => event.n > end.n && event.places[0] === end.places[0] && (event.type === 'conflict-start' || event.type === 'war-start'))
      const count = (back[end.detail ?? ''] ??= [0, 0])
      count[0]++
      count[1] += Number(next !== undefined && next.year - end.year <= 10)
    }
  }
  // Four kinds are checked at once, so each gets the range that holds the truth 99 times in 100 (Wilson).
  const z = 2.576
  for (const [how, [ended, came]] of Object.entries(record)) {
    const share = came / ended, whole = 1 + z ** 2 / ended, middle = (share + z ** 2 / 2 / ended) / whole, half = (z * Math.sqrt((share * (1 - share)) / ended + z ** 2 / 4 / ended ** 2)) / whole
    const made = back[how][1] / back[how][0]
    assert.ok(Math.abs(made - middle) < half, `${how}: ${made.toFixed(2)} against ${share.toFixed(2)}, between ${(middle - half).toFixed(2)} and ${(middle + half).toFixed(2)}`)
  }
  assert.ok(back['low activity'][1] / back['low activity'][0] > back['government victory'][1] / back['government victory'][0], 'a conflict that only fades comes back more often than one the government wins')
})

test('From a past start the rebels have no name, and take power about as often as on the record', () => {
  const winning = (run: (typeof runs)[number]): typeof events => run.events.filter((event) => event.type === 'conflict-end' && (event.detail === 'rebel victory' || event.detail === 'self-rule'))
  // First a made-up record: rebels win nearly every fight, and all of these are for the country, or all for a region. Above the income where governments stop falling the chance is lower, so only poorer countries are looked at.
  const past = loadSetup({ from: 1990 }), then = past.pairs.ends['1990']
  for (const [region, how] of [[0, 'rebel victory'], [1, 'self-rule']] as const) {
    const crafted = { ...past, pairs: { ...past.pairs, ends: { ...past.pairs.ends, '1990': { ...then, region: region, rebels: { ...then.rebels, base: 20 } } } } }
    const run = century({ setup: crafted, seed: 1, to: 2024, quiet: true }), n = run.ids.length
    const ended = run.events.filter((event) => event.type === 'conflict-end').map((event) => ({ ...event, at: (event.year - 1990) * n + run.ids.indexOf(event.places[0]) })).filter((event) => run.series.gdp[event.at] < then.richest.gdp)
    assert.ok(ended.length > 30 && ended.every((event) => event.detail === how), `${how}: ${[...new Set(ended.map((event) => event.detail))].join(', ')}`)
    // Those who take the country hold democracy down as they do from 2025. One gain in the same year may come on top.
    if (how === 'rebel victory') assert.ok(ended.filter((event) => run.series.libdem[event.at] <= 0.25).length > 0.9 * ended.length)
  }
  // Then the real one. For a count of rare events, twice the difference between the two square roots stays under 2.576 in 99 cases of 100.
  const { last, won } = setup.pairs.takeovers
  for (const from of [1980, 1990, 2000]) {
    const begun = loadSetup({ from: from }), wins = Array.from({ length: 40 }, (_, seed) => winning(century({ setup: begun, seed: seed, to: last, quiet: true })))
    const came = won.filter(([year]) => year > from).length, made = wins.flat().filter((event) => event.detail === 'rebel victory').length / wins.length
    assert.ok(2 * Math.abs(Math.sqrt(came) - Math.sqrt(made)) < 2.576, `from ${from}: ${made.toFixed(1)} takeovers against ${came}`)
    assert.ok(wins.flat().every((event) => event.about === undefined && event.actors === undefined), 'nobody is named')
  }
  // From 2025 the file names every winner.
  assert.ok(runs.flatMap(winning).every((event) => divides.has(event.about ?? '')))
})

test('Allies enter for the side that is attacked, and not in a fight they have already watched', () => {
  const joined = events.filter((event) => event.detail === 'ally')
  assert.ok(joined.length > 5)
  assert.ok(joined.every((event) => !(event.places.includes('UKR') && event.about === 'PRK')), 'nobody joins North Korea against Ukraine')
})

test('An alliance comes together or not at all, and with it the members beside the enemy', () => {
  // Neighbours fight three times as often here, so that enough of these wars are met.
  const restless = { ...setup, tuned: { ...setup.tuned, lean: { ...setup.tuned.lean, between: setup.tuned.lean.between + Math.log(3) } } }
  const called = Array.from({ length: 160 }, (_, k) => century({ setup: restless, seed: 5000 + k, to: 2100, quiet: true })).flatMap((run) => run.events.flatMap((event) => {
    if ((event.type !== 'interstate-war' && event.type !== 'interstate-rise') || event.detail || !event.places.includes('RUS')) return []
    const friend = event.places.find((iso3) => iso3 !== 'RUS')!
    return ['POL', 'EST', 'LVA', 'LTU', 'FIN', 'NOR', 'ROU'].includes(friend) ? [run.events.filter((other) => other.detail === 'ally' && other.about === friend && other.year === event.year && other.places.includes('RUS')).map((other) => other.places.find((iso3) => iso3 !== 'RUS')!)] : []
  }))
  const came = called.filter((names) => names.length > 0)
  assert.ok(called.length > 20 && came.length > 0, `${called.length} wars between Russia and a member of NATO beside it`)
  // Each time the five that reach the whole world and those next door, unless one was at war with Russia already.
  assert.ok(came.every((names) => names.length >= 3 && names.some((iso3) => ['USA', 'GBR', 'FRA'].includes(iso3)) && names.some((iso3) => !['USA', 'GBR', 'FRA'].includes(iso3))), came.map((names) => names.join(' ')).join(', '))
  // Russia attacks in about three of four of these wars, and the pact is honoured in two of five of those.
  assert.ok(came.length / called.length > 0.1 && came.length / called.length < 0.5, `${came.length} of ${called.length}`)
})

test('Fights between states come as often as in the last 25 years', () => {
  const history = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as { began: [number, ...unknown[]][] }
  const record = history.began.filter(([year]) => year > 2000 && year <= 2025).length / 25
  const made = events.filter((event) => (event.type === 'clash' || event.type === 'interstate-war') && event.detail !== 'known' && event.detail !== 'alarm' && event.year >= 2027 && event.year <= 2036).length / runs.length / 10
  assert.ok(Math.abs(Math.log(made / record)) < 0.25, `${made.toFixed(2)} a year against ${record.toFixed(2)}`)
  // What tune.ts reached from each start, on runs that it did not tune on. The walk that all pairs share moves such an average by some 4%.
  for (const start of Object.keys(setup.pairs.sets)) {
    const { aim, made: reached } = loadSetup({ from: Number(start) }).tuned.fights!
    assert.ok(Math.abs(reached / aim - 1) < 0.05, `from ${start}: ${reached} a year against ${aim}`)
  }
})

test('Pairs fight again as their own record and their files say', () => {
  const n = 90, files = countryFiles(), history = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as { began: [number, string][] }
  const before = Map.groupBy(history.began.filter(([year]) => year >= 1961 && year <= 2025), ([, id]) => id).entries().reduce((counts, [id, rows]) => counts.set(id, rows.length), new Map<string, number>())
  const expected = new Map<string, number>(), first = new Map<string, number>(), later3 = { years: 0, fights: 0 }, peace = { years: 0, chance: 0 }, won = { ISR: 0, IRN: 0 }
  for (let seed = 0; seed < n; seed++) {
    const since = new Map<string, number>(), fighting = new Map<string, number>()
    let ended = 0
    const run = century({ setup: setup, seed: 7000 + seed, to: 2050, quiet: true, watch: ({ year, when, pairs }) => {
      if (when !== 'end' || year < 2027) return
      const ukraine = pairs.find((pair) => pair.id === 'RUS-UKR')!
      if (ukraine.level > 0) ended = ended > 0 ? 9999 : 0
      else if (ended === 0) ended = year
      else if (year <= ended + 5) { peace.years++; peace.chance += ukraine.chance }
      for (const pair of pairs) {
        if (pair.level === 0) expected.set(pair.id, (expected.get(pair.id) ?? 0) + pair.chance / n)
        // Up to its first new fight. A second in the same future does not make a first one likelier.
        if (pair.level === 0 && !since.has(pair.id)) first.set(pair.id, (first.get(pair.id) ?? 0) + pair.chance / n)
        const count = (before.get(pair.id) ?? 0) + (since.get(pair.id) ?? 0)
        const begins = pair.level > 0 && pair.started === year && !pair.old && !pair.ally && (fighting.get(pair.id) ?? 0) === 0
        if (count >= 3 && pair.id !== 'IND-PAK') { later3.years += Number(pair.level === 0); later3.fights += Number(begins) }
        if (begins) since.set(pair.id, (since.get(pair.id) ?? 0) + 1)
        fighting.set(pair.id, pair.level)
      }
    } })
    const end = run.events.find((event) => event.type === 'interstate-end' && event.places.join('-') === 'IRN-ISR')
    if (end?.about === 'ISR' || end?.about === 'IRN') won[end.about]++
  }
  // Pairs with three fights or more since 1961 and one since 2000, against the rate of their own record, drawn towards the average pair that ever fought.
  const begun = history.began.filter(([year]) => year >= 1961 && year <= 2025), ids = [...new Set(begun.map(([, id]) => id))], usual = begun.length / ids.length
  const often = ids.filter((id) => begun.filter(([, pair]) => pair === id).length >= 3 && begun.some(([year, pair]) => pair === id && year > 2000))
  assert.deepEqual([...often].sort(), ['ARM-AZE', 'CHN-IND', 'IND-PAK', 'ISR-SYR', 'KHM-THA'])
  const own = (id: string): number => 1 - Math.exp((-25 * (begun.filter(([, pair]) => pair === id).length + usual)) / 130)
  // India and Pakistan stay within 1.5 times of it. The others but Armenia and Azerbaijan, whose files say that the quarrel is easing, began one fight in 144 years after their third since 1961: one event leaves that rate open within a factor of two and more. So all lie between half of it and their own.
  const later = 1 - Math.exp(-25 / 144), share = (id: string): number => first.get(id) ?? 0
  assert.ok(share('IND-PAK') > own('IND-PAK') / 1.5 && share('IND-PAK') === Math.max(...often.map(share)), `IND-PAK ${share('IND-PAK').toFixed(2)} against ${own('IND-PAK').toFixed(2)}`)
  for (const id of often.filter((id) => id !== 'IND-PAK')) assert.ok(share(id) > 0.5 * later && share(id) < 1.2 * own(id), `${id} ${share(id).toFixed(2)}, between ${later.toFixed(2)} and ${own(id).toFixed(2)}`)
  // A few fights do not make the next near certain: after a third fight the pairs but India and Pakistan began another in 6 of 213 quiet years since 1946. Thirteen in those years is the most that such a rate gives in 39 cases of 40.
  assert.ok(later3.years > 200 && later3.fights / later3.years < 13.1 / 213, `${(100 * later3.fights / later3.years).toFixed(1)}% a year after a third fight`)
  // Two rivals at rung 3 and rising in both files, against any pair that only one file names, at rung 1.
  const said = new Map<string, { rung: number; trend: string }[]>()
  for (const file of files) for (const rival of file.rivals) { const id = [file.iso3, rival.iso3].sort().join('-'); said.set(id, [...(said.get(id) ?? []), { rung: rival.rung, trend: rival.trend }]) }
  const tense = [...said].filter(([, both]) => both.length === 2 && both.every(({ rung, trend }) => rung >= 3 && trend === 'rising')).map(([id]) => id)
  const faint = [...said].filter(([, both]) => both.length === 1 && both[0].rung === 1).map(([id]) => id)
  const byChance = (ids: string[]): string[] => [...ids].sort((a, b) => (expected.get(b) ?? 0) - (expected.get(a) ?? 0)), told = (id: string): string => `${id} ${(100 * (expected.get(id) ?? 0)).toFixed(1)}%`
  assert.ok(tense.length > 5 && faint.length > 20)
  assert.ok(Math.min(...tense.map((id) => expected.get(id) ?? 0)) > (expected.get(byChance(faint)[0]) ?? 0), `${byChance(tense).slice(-3).map(told).join(', ')} against ${byChance(faint).slice(0, 3).map(told).join(', ')}`)
  assert.ok((expected.get('KOR-PRK') ?? 0) > 1.5 * (expected.get(byChance(faint)[0]) ?? 0), `${told('KOR-PRK')} against ${told(byChance(faint)[0])}`)
  // Israel struck Iran together with the United States: neither pair stands far below the other, and both above China and India.
  const [israel, america] = ['IRN-ISR', 'IRN-USA'].map((id) => expected.get(id) ?? 0)
  assert.ok(Math.abs(Math.log(israel / america)) < Math.log(2) && Math.min(israel, america) > (expected.get('CHN-IND') ?? 0), ['IRN-ISR', 'IRN-USA', 'CHN-IND'].map(told).join(', '))
  // Israel has the United States beside it against Iran, though no pact called them.
  assert.ok(won.ISR > won.IRN, `Israel wins ${won.ISR}, Iran ${won.IRN}`)
  // Both files put Russia and Ukraine at the top rung. What they say counts in full after the peace, and is no echo of old fights.
  assert.ok(peace.years > 200 && peace.chance / peace.years > 0.025, `${(100 * peace.chance / peace.years).toFixed(1)}% a year in the five years after the peace in Ukraine`)
})

test('Wars between states are won, lost or left undecided as often as on the record, and governments fall to the strongest only', () => {
  const ends = events.filter((event) => event.type === 'interstate-end'), of = (how: string): typeof ends => ends.filter((event) => event.detail === how)
  const record = setup.pairs.ends['2025'].between.war
  const decided = (of('won').length + of('ousted').length + of('taken').length) / ends.length
  // A clash that dies down is told only when a government falls with it, so the ends told are those of wars.
  assert.ok(ends.length > 500 && Math.abs(decided - record) < 0.15, `${decided.toFixed(2)} of ${ends.length} ends have a winner, ${record.toFixed(2)} on the record`)
  assert.ok(of('ousted').length / ends.length < 0.15, `${of('ousted').length} of ${ends.length} governments fall to another state`)
  for (const run of runs) for (const event of run.events.filter((event) => event.type === 'interstate-end' && (event.detail === 'ousted' || event.detail === 'won'))) {
    assert.ok(event.places.includes(event.about ?? ''), `${event.key} names no winner`)
    if (event.detail !== 'ousted') continue
    const loser = event.places.find((iso3) => iso3 !== event.about)!
    assert.ok(!['USA', 'CHN', 'RUS', 'GBR', 'FRA', 'IND', 'PAK', 'ISR', 'PRK', 'UKR', 'TWN'].includes(loser), `${loser} is taken by ${event.about}`)
    const votes = run.events.filter((later) => later.type === 'election' && later.places[0] === loser && later.year > event.year && later.year < event.year + 2)
    assert.deepEqual(votes, [], `${loser} votes in the year after its capital fell`)
  }
})

/** States fight three times as often here, every fight has a winner, and the larger side is nearly sure to be it, so that the rules on what a winner can do are met often. */
const decided = (() => {
  const { pairs, tuned } = setup, between = { ...pairs.ends['2025'].between, war: 1, clash: 1, power: 5 }, often = { ...tuned.lean, between: tuned.lean.between + Math.log(3), afar: (tuned.lean.afar ?? 0) + Math.log(3) }
  const crafted = { ...setup, tuned: { ...tuned, lean: often }, pairs: { ...pairs, ends: { ...pairs.ends, '2025': { ...pairs.ends['2025'], between: between } } } }
  return Array.from({ length: 60 }, (_, k) => century({ setup: crafted, seed: 900 + k, to: 2100, quiet: true }))
})()

test('A state that fights an organisation breaks the organisation, not the government it backs', () => {
  const files = countryFiles(), fighters = new Map(files.flatMap((dossier) => dossier.rivals.flatMap((rival) => (rival.fighter ? [[`${[dossier.iso3, rival.iso3].sort().join('-')} ${rival.fighter.slice(0, 3)}`, rival.fighter] as const] : []))))
  // Two files that speak of the same rivalry name the same organisation, and it is in the file of its country.
  const actors = new Set(files.flatMap((dossier) => dossier.actors.map((actor) => actor.id)))
  for (const dossier of files) for (const rival of dossier.rivals) if (rival.fighter) {
    assert.ok(actors.has(rival.fighter), rival.fighter)
    const other = files.find((file) => file.iso3 === rival.iso3)?.rivals.find((entry) => entry.iso3 === dossier.iso3)?.fighter
    assert.ok(other === undefined || other === rival.fighter, `${dossier.iso3} names ${rival.fighter}, ${rival.iso3} names ${other}`)
  }
  let broken = 0
  for (const run of decided) for (const event of run.events.filter((event) => event.type === 'interstate-end' && (event.detail === 'ousted' || event.detail === 'won'))) {
    const loser = event.places.find((iso3) => iso3 !== event.about)!, fighter = fighters.get(`${event.places.join('-')} ${loser}`), earlier = run.events.slice(0, event.n)
    const tookOver = earlier.some((other) => other.type === 'conflict-end' && other.detail === 'rebel victory' && other.places[0] === loser && (fighter === undefined || other.actors?.includes(fighter))) || earlier.some((other) => ['uprising', 'coup', 'power-changes'].includes(other.type) && other.places[0] === loser && fighter !== undefined && other.actors?.includes(fighter))
    const turned = earlier.some((other) => other.places[0] === loser && ['coup', 'power-changes', 'takeover'].includes(other.type)) || earlier.some((other) => other.detail === 'ousted' && other.places.includes(loser) && other.about !== loser)
    const file = files.find(({ iso3 }) => iso3 === loser)!, rules = file.government.rules
    const friends = file.divides.flatMap((divide) => divide.backers.filter((backer) => rules !== null && divide.sides[backer.side].actors.includes(rules)).map((backer) => backer.iso3))
    if (event.detail === 'ousted') {
      assert.ok(fighter === undefined || tookOver, `${event.about} brings down the government of ${loser}, though it fights ${fighter}`)
      assert.ok(!friends.includes(event.about!) || tookOver || turned, `${event.about} brings down the government of ${loser}, which it backs`)
    }
    const end = run.events.find((other) => other.type === 'conflict-end' && other.year === event.year && other.places[0] === loser && other.because.includes(event.n))
    if (!end) continue
    broken++
    assert.ok(fighter !== undefined && ['government victory', 'ceasefire'].includes(end.detail!), end.key)
    assert.deepEqual(event.actors, [fighter], `${event.key} names the organisation it broke`)
    const own = new Set(setup.casts[loser].divides.filter((divide) => divide.rebel === fighter).map((divide) => divide.id))
    const back = run.events.filter((later) => later.n > end.n && (later.type === 'conflict-start' || later.type === 'war-start') && own.has(later.about ?? ''))
    assert.deepEqual(back.map((later) => later.key), [], `${fighter} is broken and fights again`)
  }
  assert.ok(broken > 2, `${broken} organisations broken by another state`)
})

test('A smaller winner that is no great power leaves the loser its government', () => {
  let checked = 0
  for (const run of decided) {
    const output = (iso3: string, year: number): number => run.series.gdp[(year - 1 - run.from) * run.ids.length + run.ids.indexOf(iso3)] * run.series.pop[(year - 1 - run.from) * run.ids.length + run.ids.indexOf(iso3)]
    for (const event of run.events.filter((event) => event.detail === 'ousted' && !['USA', 'CHN', 'RUS', 'GBR', 'FRA'].includes(event.about!))) {
      const loser = event.places.find((iso3) => iso3 !== event.about)!
      // Whoever is at war with the same loser adds its output to the side of the winner.
      if (run.events.some((other) => ['interstate-war', 'interstate-rise'].includes(other.type) && other.n < event.n && event.year - other.year < 15 && !other.places.includes(event.about!) && other.places.includes(loser))) continue
      checked++
      assert.ok(output(event.about!, event.year) > 0.45 * output(loser, event.year), `${event.key}: ${event.about} against ${loser}`)
    }
  }
  assert.ok(checked > 20, `${checked} governments brought down`)
})

test('Hong Kong and Puerto Rico are no states: nobody fights there and no army takes power', () => {
  const kinds = new Set(['conflict-start', 'war-start', 'conflict-rise', 'clash', 'interstate-war', 'interstate-rise', 'coup', 'coup-failed'])
  const theirs = [...events, ...decided.flatMap((run) => run.events)].filter((event) => kinds.has(event.type) && event.places.some((iso3) => iso3 === 'HKG' || iso3 === 'PRI'))
  assert.deepEqual(theirs.map((event) => event.key), [])
  assert.ok(['HKG', 'PRI'].every((iso3) => runs[0].ids.includes(iso3)), 'they stay among the places')
})

test('Rebels win as often as others of their strength did', () => {
  const { met, metWon } = setup.pairs.ends['2025'], z = 2.576
  // Every ending on record had an armed side that could win. Here some quarrels have none.
  const armed = new Set(Object.values(setup.casts).flatMap((cast) => cast.divides.filter((divide) => divide.rebel !== null && !divide.unarmed).map((divide) => divide.id)))
  const shares = met.map((count, at) => {
    // Every quarrel has rebels of one strength here, today and later.
    const strength = at - 1, casts = Object.fromEntries(Object.entries(setup.casts).map(([iso3, cast]) => [iso3, { ...cast, divides: cast.divides.map((divide) => ({ ...divide, strength: strength })) }]))
    const crafted = { ...setup, casts: casts, pairs: { ...setup.pairs, ends: { ...setup.pairs.ends, '2025': { ...setup.pairs.ends['2025'], met: met.map((_, k) => Number(k === at)) as typeof met } } } }
    const ends = Array.from({ length: 24 }, (_, seed) => century({ setup: crafted, seed: 800 + seed, to: 2050, quiet: true })).flatMap((run) => run.events.filter((event) => event.type === 'conflict-end' && armed.has(event.about ?? '')))
    const made = ends.filter((event) => event.detail === 'rebel victory' || event.detail === 'self-rule').length / ends.length
    const share = metWon[at] / count, whole = 1 + z ** 2 / count, middle = (share + z ** 2 / 2 / count) / whole, half = (z * Math.sqrt((share * (1 - share)) / count + z ** 2 / 4 / count ** 2)) / whole
    assert.ok(Math.abs(made - middle) < half, `strength ${strength}: ${made.toFixed(3)} of ${ends.length} against ${metWon[at]} of ${count}`)
    return made
  })
  assert.ok(shares.every((share, at) => at === 0 || share > shares[at - 1]), shares.map((share) => share.toFixed(2)).join(' '))
})

test('A side without arms never takes the capital by force: its crowds do, or nobody', () => {
  const bare = new Set(Object.values(setup.casts).flatMap((cast) => cast.divides.filter((divide) => divide.unarmed).map((divide) => divide.rebel)))
  assert.ok(bare.has('TZA:chadema') && bare.size > 20, `${bare.size} movements and parties without arms`)
  assert.deepEqual(events.filter((event) => event.type === 'conflict-end' && event.detail === 'rebel victory' && event.actors?.some((actor) => bare.has(actor)) && setup.casts[event.places[0]].divides.find((divide) => divide.id === event.about)?.unarmed).map((event) => event.key), [])
  const risen = runs.flatMap((run) => run.events.filter((event) => event.type === 'conflict-end' && event.because.some((n) => run.events[n].type === 'uprising' && run.events[n].year === event.year)))
  assert.ok(risen.length > 5 && risen.every((event) => event.detail === 'low activity'), `${risen.length} governments brought down by crowds after fighting`)
})

test('A quarrel whose rebels rule does not break out again', () => {
  let won = 0
  for (const run of runs) for (const end of run.events.filter((event) => event.type === 'conflict-end' && event.detail === 'rebel victory')) {
    won++
    const again = run.events.filter((event) => event.n > end.n && (event.type === 'conflict-start' || event.type === 'war-start') && event.about === end.about)
    assert.deepEqual(again.map((event) => event.key), [])
  }
  assert.ok(won > 100)
})

test('Rebels are measured against whoever they face, and a movement with arms is an armed group', () => {
  const actor = (id: string, kind: Actor['kind'], arms: number): Actor => ({ id: `XXX:${id}`, name: id, short: id, kind: kind, base: '', aim: '', status: '', since: null, weight: 5, arms: arms, size: null, sources: [0] })
  const divide = (id: string, kind: Divide['kind'], sides: string[][], backers: Divide['backers'] = []): Divide => ({ id: `XXX:${id}`, title: id, kind: kind, sides: sides.map((actors) => ({ name: '', actors: actors.map((name) => `XXX:${name}`) })), about: '', regions: [], since: null, rung: 4, trend: 'steady', backers: backers, precedents: [], triggers: [], restraints: [], settlement: '', rupture: '', share: 0.25, playbook: [], sources: [0] })
  const dossier = {
    iso3: 'XXX', actors: [actor('army', 'army', 2), actor('occupier', 'foreign force', 5), actor('rebels', 'armed group', 3), actor('column', 'movement', 3), actor('crowd', 'movement', 1), actor('office', 'institution', 0), actor('gang', 'criminal group', 2)],
    government: { system: '', since: null, lastElection: null, nextElection: null, everyYears: null, rules: 'XXX:office' }, blocs: [], threads: [], tilt: { civilWar: 1, coup: 1, autocracy: 1, growth: 1, because: '' },
    divides: [
      divide('home', 'political', [['army', 'office'], ['rebels']], [{ who: '', iso3: 'YYY', side: 0, how: '', source: 0 }, { who: '', iso3: null, side: 1, how: '', source: 0 }]), divide('occupied', 'political', [['occupier'], ['rebels']]),
      divide('column', 'military', [['army'], ['column']]), divide('crowd', 'military', [['army'], ['crowd']]), divide('alone', 'political', [['office'], ['rebels']]),
      // Soldiers and the militia beside them against an office: a quarrel inside the forces. Against a gang it is a fight like any other.
      divide('barracks', 'military', [['office'], ['army', 'rebels']]), divide('gang', 'criminal', [['army', 'rebels'], ['gang']]),
    ],
    rivals: [{ iso3: 'YYY', fighter: 'XXX:rebels', about: '', rung: 3, trend: 'steady', source: 0 }],
  } as unknown as Dossier
  const cast = castOf({ dossier: dossier })
  assert.deepEqual(cast.divides.map(({ rebel, strength, arms }) => [rebel, strength, arms]), [['XXX:rebels', 2, 1], ['XXX:rebels', 0, 1], ['XXX:column', 2, 1], [null, 0, 0.12], ['XXX:rebels', 2, 1], [null, 0, 0.12], [null, 0, 1]])
  // Equal arms make an equal, one or two levels less a weaker side, three or more a much weaker one.
  const against = (arms: number): number => castOf({ dossier: { ...dossier, actors: dossier.actors.map((entry) => (entry.id === 'XXX:occupier' ? { ...entry, arms: arms } : entry)) } }).divides[1].strength
  assert.deepEqual([2, 3, 4, 5, 6].map(against), [2, 1, 0, 0, -1])
  // A band under level 2 is much weaker two levels below. One without arms is no armed side at all, unless it is an armed group.
  const armedWith = (arms: number, kind: Actor['kind']): (typeof cast.divides)[number] => castOf({ dossier: { ...dossier, actors: dossier.actors.map((entry) => (entry.id === 'XXX:rebels' ? { ...entry, arms: arms, kind: kind } : entry)) } }).divides[0]
  assert.deepEqual([1, 1.9, 2].map((arms) => castOf({ dossier: { ...dossier, actors: dossier.actors.map((entry) => (entry.id === 'XXX:rebels' ? { ...entry, arms: arms } : entry.id === 'XXX:army' ? { ...entry, arms: 3 } : entry)) } }).divides[0].strength), [-1, 0, 0])
  assert.deepEqual([armedWith(0, 'party').unarmed, armedWith(1, 'party').unarmed, armedWith(0, 'armed group').unarmed], [true, undefined, undefined])
  assert.deepEqual([cast.divides[0].sides.map((side) => side.friends), cast.rivals[0].fighter, cast.kinds['XXX:column']], [[['YYY'], undefined], 'XXX:rebels', 'movement'])
})

test('Endings are known up to the start and no later, and every typed one has its source', () => {
  const typed = JSON.parse(readFileSync('src/data/century/endings.json', 'utf8')) as { sources: Record<string, { url: string }>; ended: { rows: Row[] }; taken: { rows: Row[] }; corrected: { rows: Row[] } }
  type Row = { conflict: number; year: number; iso3?: string; between?: [string, string]; side?: string; outcome: number; source: string }
  const rows = [...typed.ended.rows, ...typed.taken.rows, ...typed.corrected.rows]
  assert.equal(new Set(rows.map((row) => `${row.conflict} ${row.year}`)).size, rows.length)
  for (const row of rows) assert.ok(row.outcome >= 1 && row.outcome <= 6 && typed.sources[row.source]?.url.startsWith('https://') && (row.iso3 !== undefined && row.side !== undefined) !== (row.between !== undefined) && row.year < 2025, `${row.conflict} ${row.year}`)
  const { ends } = setup.pairs
  for (const [start, { last, met, between }] of Object.entries(ends)) {
    for (const [iso3, [year]] of Object.entries(last)) assert.ok(year <= Number(start) && year > Number(start) - 10, `${iso3} at ${start}: ${year}`)
    assert.ok(met[3] / met.reduce((sum, count) => sum + count, 0) < 0.05 && between.war > between.clash, start)
  }
  assert.ok(['TCD', 'BDI', 'UGA', 'EGY', 'LBY'].every((iso3) => ends['2025'].last[iso3]), 'what ended since 2019 is known in 2025')
  // The strength of every rebel side is known, and what Claude typed has a source.
  const { read, apart } = JSON.parse(readFileSync('src/data/century/rebels.json', 'utf8')) as Record<'read' | 'apart', { source: string; why: string }[]>
  const claims = (JSON.parse(readFileSync('src/data/century/claims.json', 'utf8')) as { rows: { pair: string; since: number; until: number | null; source: string }[] }).rows
  // Fights of two armies that UCDP files inside one of them: each has its source, and those counted between the two have left the record of the country.
  const armies = (JSON.parse(readFileSync('src/data/century/between.json', 'utf8')) as { rows: { inside: string; army: string; counted: string; filed: Record<string, number[]>; sources: string[] }[] }).rows
  assert.ok(armies.length > 10 && armies.every(({ counted, filed, sources }) => ['between', 'inside'].includes(counted) && Object.values(filed).flat().length > 0 && sources.length > 0 && sources.every((source) => source.startsWith('https://'))))
  const { began } = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as { began: [number, string][] }
  for (const { inside, army, filed } of armies.filter(({ counted }) => counted === 'between')) assert.ok(began.some(([year, id]) => id === [inside, army].sort().join('-') && Object.values(filed).flat().includes(year)), `${army} in ${inside} is no fight between states`)
  // The Soviet Union bordered Hungary and Afghanistan, and Russia does not.
  const besideIn = (from: number): boolean[] => { let found: boolean[] = []; century({ setup: loadSetup({ from: from }), seed: 1, to: from + 1, quiet: true, watch: ({ pairs }) => { found = ['AFG-RUS', 'HUN-RUS'].map((id) => pairs.find((pair) => pair.id === id)?.beside ?? false) } }); return found }
  assert.deepEqual([besideIn(1980), besideIn(2025)], [[true, true], [false, false]])
  assert.ok([...read, ...apart, ...claims].every(({ source }) => source.startsWith('https://')) && claims.every(({ pair, since, until }) => pair.split('-').length === 2 && pair === pair.split('-').sort().join('-') && since < (until ?? 2027)))
  // The richest country that rebels had taken is read from the record of each start, and the only victory among more than 50 million people is that of 1949.
  for (const [start, { richest }] of Object.entries(ends)) assert.ok(richest.year < Number(start) && richest.gdp > 5_000, `${start}: ${richest.iso3} in ${richest.year}`)
  assert.deepEqual([ends['2025'].richest.iso3, ends['2025'].richest.year, ends['2025'].large.won], ['LBY', 2010, ['CHN 1949']])
  assert.ok(ends['2025'].large.endings === 25 && ends['2025'].large.expected > 1.5 && ends['2025'].large.expected < 4)
  const { counted, won, met, metWon } = ends['2025'] as (typeof ends)[string] & { counted: number; won: number }
  assert.deepEqual([met, metWon].map((levels) => levels.reduce((sum, count) => sum + count, 0)), [counted, won])
})

test('Beijing’s Taiwan holds no votes, fights no war with China and sells few chips', () => {
  const taken = runs.flatMap((run) => run.events.filter((event) => event.type === 'interstate-end' && event.detail === 'taken').map((event) => ({ run: run, event: event })))
  assert.ok(taken.length >= 3 && taken.length / runs.length < 0.35, `taken in ${taken.length} of ${runs.length} futures`)
  for (const { run, event } of taken) {
    const later = run.events.filter((after) => after.year > event.year && after.places[0] === 'TWN')
    assert.deepEqual(later.filter((after) => ['election', 'coup', 'power-changes'].includes(after.type)).map((after) => after.key), [])
    const again = run.events.filter((after) => after.year > event.year && (after.type === 'clash' || after.type === 'interstate-war') && after.places.includes('TWN') && after.places.includes('CHN'))
    assert.deepEqual(again.map((after) => after.key), [])
    const at = (iso3: string): number => run.series.libdem[(Math.min(2100, event.year + 3) - run.from) * run.ids.length + run.ids.indexOf(iso3)]
    // The island has no civil conflict of its own while Beijing holds it.
    for (let year = event.year; year <= run.world[run.world.length - 1].year; year++) assert.equal(run.series.civil[(year - run.from) * run.ids.length + run.ids.indexOf('TWN')], 0, `a conflict inside Taiwan in ${year}`)
    if (event.year + 3 < run.world[run.world.length - 1].year) assert.ok(Math.abs(at('TWN') - at('CHN')) < 0.05, `${at('TWN')} against ${at('CHN')}`)
  }
})

test('A fight that has just begun ends within the year as often as on the record, and an old one seldom does', () => {
  const lengths = runs.flatMap((run) => {
    const last = run.world[run.world.length - 1].year
    return run.events.filter((event) => (event.type === 'conflict-start' || event.type === 'war-start') && event.year < last - 5).map((start) => {
      const end = run.events.find((event) => event.type === 'conflict-end' && event.places[0] === start.places[0] && event.year >= start.year && event.n > start.n)
      return (end?.year ?? last + 50) - start.year
    })
  })
  const within = lengths.filter((years) => years <= 1).length / lengths.length, still = lengths.filter((years) => years > 1), soon = still.filter((years) => years <= 2).length / still.length
  // The record from 1990: 37 in 100 are over the year after they began, first years of those left end less often.
  assert.ok(within > 0.27 && within < 0.47, `${within.toFixed(2)} of ${lengths.length} are over within a year`)
  assert.ok(soon < within, `${soon.toFixed(2)} of the rest end in the second year`)
})

test('A catastrophe cuts the score, incomes and lives of the living, and they come back', () => {
  let seen = 0
  for (let seed = 1; seed <= 60 && seen < 3; seed++) {
    const run = century({ setup: setup, seed: seed, to: 2100, quiet: true })
    const bomb = run.events.find((event) => event.type === 'nuclear-use' && (event.size ?? 0) > 3e8 && event.year < 2085)
    if (!bomb || run.stopped) continue
    seen++
    const at = (year: number): { score: number; income: number } => ({ score: run.world[year - 2025].living, income: run.world[year - 2025].gdp / run.world[year - 2025].pop })
    const before = at(bomb.year - 1), then = at(bomb.year), later = at(bomb.year + 15)
    assert.ok(then.score < before.score - 0.03, `future ${seed}: the score falls in the year of the war`)
    assert.ok(then.income < 0.9 * before.income && later.income > then.income, `future ${seed}: incomes fall and come back`)
  }
  assert.ok(seen >= 2, `${seen} wars with the bomb`)
})

test('A fault breaks once a century', () => {
  const faults = new Set(setup.hazards.filter((hazard) => hazard.kind === 'earthquake' && !hazard.general).map((hazard) => hazard.id))
  for (const run of runs) {
    const broken = run.events.filter((event) => event.type === 'hazard' && faults.has(event.about ?? '')).map((event) => event.about)
    assert.equal(new Set(broken).size, broken.length)
  }
})

test('A state changes hands for reasons that could change it, and by those who could', () => {
  const full = Array.from({ length: 12 }, (_, k) => century({ setup: setup, seed: 700 + k, to: 2100 }))
  // A party or an armed group arrests people only where it governs.
  const force: Record<string, string[]> = { repress: ['army', 'institution', 'regional government', 'foreign force', 'party', 'armed group'], fight: ['army', 'foreign force', 'armed group', 'criminal group'] }
  const turns = new Set(['takeover', 'coup', 'coup-failed', 'democracy-falls', 'democracy-rises', 'uprising', 'power-changes'])
  let free = 0, tried = 0
  for (const run of full) {
    const seized = new Set<string>(), at = (event: { year: number; places: string[] }): number => (event.year - 1 - run.from) * run.ids.length + run.ids.indexOf(event.places[0])
    for (const event of run.events) {
      const place = event.places[0]
      if (event.type === 'move' && event.detail! in force) assert.ok(force[event.detail!].includes(setup.casts[place].kinds[event.actors![0]]), `${event.actors![0]} cannot ${event.detail}`)
      if (turns.has(event.type)) for (const cause of event.because.map((n) => run.events[n])) assert.ok(cause.type !== 'move' || ['protest', 'repress', 'settle'].includes(cause.detail!), `${event.key} because of ${cause.key}`)
      // Nobody votes in a country taken over with AI until it is freer.
      if (event.type === 'takeover') seized.add(place)
      if (event.type === 'coup' || event.type === 'uprising' || event.type === 'democracy-rises' || event.detail === 'rebel victory') seized.delete(place)
      assert.ok(!seized.has(place) || (event.type !== 'election' && event.type !== 'power-changes'), `${place} votes in ${event.year}, after its takeover`)
      if ((event.type === 'coup' || event.type === 'coup-failed') && event.year > run.from) { tried++; free += Number(run.series.libdem[at(event)] > 0.6 && run.series.gdp[at(event)] > 40_000) }
    }
  }
  // None in the record in 1,400 country-years above $30,000.
  assert.ok(tried > 300 && free / tried < 0.02, `${free} of ${tried} coups are tried in rich democracies`)
})

test('No nuclear power uses the bomb on a country that stands alone and that it outweighs thirty times', () => {
  // The chance is raised so that a few centuries show many cases.
  const eager = { ...setup, tuned: { ...setup.tuned, nuclear: Object.fromEntries(Object.entries(setup.tuned.nuclear).map(([quarrel, scale]) => [quarrel, scale * 60])) } }, armed = new Set(['RUS', 'USA', 'CHN', 'FRA', 'GBR', 'IND', 'PAK', 'ISR', 'PRK'])
  // Who has a nuclear power behind it against whom, as `RUS on LVA`: such a country does not stand alone.
  const backed = new Set<string>()
  const watch: Parameters<typeof century>[0]['watch'] = ({ pairs }) => { if (backed.size === 0) for (const { a, b, shields } of pairs) { if (shields[0].length > 0) backed.add(`${b.iso3} on ${a.iso3}`); if (shields[1].length > 0) backed.add(`${a.iso3} on ${b.iso3}`) } }
  const used = Array.from({ length: 24 }, (_, seed) => century({ setup: eager, seed: 900 + seed, to: 2100, quiet: true, watch: watch })).flatMap((run) => run.events.filter((event) => event.type === 'nuclear-use' && event.places.slice(0, 2).filter((place) => armed.has(place)).length === 1).map((event) => {
    const [holder, alone] = armed.has(event.places[0]) ? event.places : [event.places[1], event.places[0]]
    const output = (iso3: string): number => { const at = (event.year - 1 - 2025) * run.ids.length + run.ids.indexOf(iso3); return run.series.gdp[at] * run.series.pop[at] }
    return { pair: `${holder} on ${alone}`, alone: alone, times: output(holder) / output(alone) }
  }))
  assert.ok(used.length > 5 && used.every(({ times }) => times > 0), `${used.length} uses by the one side that has the bomb`)
  assert.ok(used.some(({ times }) => times > 1 && times < 30), 'some fall on a country that is weaker, though not by so much')
  assert.deepEqual(used.filter(({ pair, times, alone }) => times > 45 && !backed.has(pair) && !['UKR', 'TWN'].includes(alone)).map(({ pair }) => pair), [])
})

test('Each nuclear use kills its own number, and ends the war it was made in', () => {
  const eager = { ...setup, tuned: { ...setup.tuned, nuclear: Object.fromEntries(Object.entries(setup.tuned.nuclear).map(([quarrel, scale]) => [quarrel, scale * 60])) } }
  const burnt = Array.from({ length: 24 }, (_, seed) => century({ setup: eager, seed: 950 + seed, to: 2100, quiet: true }))
  const open = burnt.flatMap((run) => run.events.filter((event) => event.type === 'nuclear-use' && event.year !== run.stopped && !run.events.some((end) => end.type === 'interstate-end' && end.year === event.year && end.n > event.n && event.places.slice(0, 2).every((place) => end.places.includes(place)))))
  assert.deepEqual(open.map(({ key }) => key), [], 'a war in which the bomb fell has an end')
  const few = burnt.flatMap((run) => run.events.filter((event) => event.type === 'nuclear-use' && event.detail === 'few').map((event) => event.size!)).sort((a, b) => a - b)
  const { low, high } = setup.numbers['nuclear-deaths-per-weapon'] as { low: number; high: number }
  // One to three weapons, each use with its own dead for each, around the published middle.
  assert.ok(few.length > 40 && new Set(few.map(Math.round)).size > 0.9 * few.length, `${new Set(few.map(Math.round)).size} different tolls in ${few.length} uses`)
  assert.ok(few[0] >= 0.35 * low && few[few.length - 1] <= 3 * 1.4 * high && few[Math.floor(few.length / 2)] > 330_000 && few[Math.floor(few.length / 2)] < 990_000, `from ${few[0].toFixed(0)} to ${few[few.length - 1].toFixed(0)}, the middle ${few[Math.floor(few.length / 2)].toFixed(0)}`)
})

test('The dead of 2026 are those that were counted, and fall on the side that bore them', () => {
  const inYear = (dead: number): number => (dead * 12) / 11, seen = setup.seen!
  century({ setup: setup, seed: 3, to: 2027, quiet: true, watch: ({ year, when, countries, pairs }) => {
    if (year !== 2026 || when !== 'end') return
    for (const c of countries) assert.ok(Math.abs(c.fallen - inYear(seen.inside[c.iso3]?.dead ?? 0)) < 1, `${c.iso3} ${c.fallen}`)
    // The deadliest conflict of a country says how hard it fights, by the rule of the record, whatever its file holds.
    const level = (dead: number): number => (dead >= 1000 ? 2 : dead >= 25 ? 1 : 0)
    assert.deepEqual(countries.filter((c) => c.civil !== level(inYear(seen.inside[c.iso3]?.worst ?? 0))).map((c) => c.iso3), [], 'the level of 2026 is that of the count')
    assert.deepEqual(['LBN', 'HTI', 'TUR'].map((iso3) => countries.find((c) => c.iso3 === iso3)!.civil), [2, 1, 0])
    const wars = pairs.filter((pair) => pair.level === 2)
    assert.deepEqual(wars.map(({ id }) => id).sort(), ['IRN-ISR', 'IRN-USA', 'RUS-UKR'])
    // A war under way has cost what it has cost since it began, not since the engine took over.
    const spent = setup.pairs.spent['2025']
    assert.ok(spent['RUS-UKR'] > 350_000 && spent['IRN-ISR'] > 1000 && setup.pairs.spent['2000']['ERI-ETH'] > 50_000)
    for (const pair of wars) assert.ok(Math.abs(pair.lost - (spent[pair.id] ?? 0) - inYear(seen.between[pair.id].dead)) < 1, `${pair.id} ${pair.lost}`)
    // Two witnesses for fights between states too: the files alone start none that the count does not see, and one that the count saw is on the record though it is over.
    const pair = (id: string): (typeof pairs)[number] => pairs.find((entry) => entry.id === id)!
    assert.deepEqual(['ERI-ETH', 'COD-RWA', 'SAU-YEM', 'USA-VEN', 'IRQ-USA'].map((id) => pair(id).level), [0, 0, 1, 0, 0])
    assert.ok(pair('USA-VEN').record >= 1 && pair('IRQ-USA').record >= 1 && pair('BGD-MMR').record < 0.5)
    const slain = (iso3: string): number => countries.find((c) => c.iso3 === iso3)!.slain, both = slain('RUS') + slain('UKR')
    assert.ok(slain('UKR') / both > 0.2 && slain('UKR') / both < 0.35, `Ukraine bears ${(slain('UKR') / both).toFixed(2)}`)
    assert.ok(slain('USA') < 0.01 * slain('IRN'), `${slain('USA')} Americans against ${slain('IRN')} Iranians`)
  } })
})

test('One of the five that fights far from home loses few, and near home neither side is favoured', () => {
  const { slope, far, wars, distant } = setup.pairs.sets['2025'].borne
  assert.ok(Math.abs(slope) < 0.25 && far < -2 && wars > 20 && distant >= 8)
  const borne: number[] = []
  for (let seed = 0; seed < 40; seed++) century({ setup: setup, seed: 400 + seed, to: 2060, quiet: true, watch: ({ year, when, pairs }) => {
    if (when !== 'end' || year < 2028) return
    const wars = pairs.filter((pair) => pair.level === 2), alone = (iso3: string): boolean => wars.filter(({ a, b }) => a.iso3 === iso3 || b.iso3 === iso3).length === 1
    for (const { a, b, borne: counted } of wars) if (counted === null && a.iso3 !== 'CHN' && a.iso3 !== 'RUS' && b.iso3 === 'USA' && a.iso3 !== 'CUB' && a.iso3 !== 'MEX' && alone(a.iso3) && alone('USA')) borne.push(b.slain / (a.slain + b.slain))
  } })
  assert.ok(borne.length > 5 && borne.sort((x, y) => x - y)[Math.floor(borne.length / 2)] < 0.08, `${borne.length} years, ${borne.map((value) => value.toFixed(2)).join(' ')}`)
})

test('The chance of nuclear use lies where the forecasters put it, and general wars among those who can fight one', () => {
  const quarrels = ['RUS-USA', 'IND-PAK', 'KOR-PRK', 'CHN-USA', 'IRN-ISR', 'other']
  // A year to 2050 holds the chance that the voices give, and a year after 2050 as much less as the two panels of 2022 say, whatever becomes of today's quarrels.
  assert.ok(Math.abs(afterwards - (0.678 + 0.79) / 2) < 0.001 && setup.tuned.used!.aim[0] === 1 && Math.abs(setup.tuned.used!.aim[1] - afterwards) < 0.001)
  const whole = Array.from({ length: 90 }, (_, seed) => century({ setup: setup, seed: 9500 + seed, to: 2100, quiet: true })).filter((run) => run.stopped === null)
  const each = (names: string[], from: number, to: number): number[] => whole.map((run) => names.reduce((part, name) => part + run.nuclearShares[name].slice(from - 2025, to - 2024).reduce((a, b) => a + b, 0), 0) / (to - from + 1))
  const average = (values: number[]): number => values.reduce((a, b) => a + b, 0) / values.length, inYear = (names: string[], from: number, to: number): number => average(each(names, from, to))
  /** How far the average of these futures lies from that of all of them, by chance: two standard errors. A few futures with a long war between two armed states hold much of the sum. */
  const luck = (values: number[]): number => 2 * Math.sqrt(average(values.map((value) => (value - average(values)) ** 2)) / values.length)
  // To 2030 it stands higher, while the wars of 2026 go on.
  for (const [from, to, wanted, off] of [[2027, 2030, 1.2, 0.2], [2027, 2050, 1, 0.1], [2051, 2100, afterwards, 0.1]]) { const values = each([...quarrels, 'RUS-UKR'], from, to), made = average(values); assert.ok(Math.abs(made - wanted) < off * wanted + luck(values), `${from} to ${to}: ${made.toFixed(2)} of the voices' chance, wanted ${wanted.toFixed(2)}`) }
  // Each quarrel keeps its share of it. Korea reaches the bound of a pair's chance.
  for (const [name, wanted] of [['RUS-USA', 0.37], ['IND-PAK', 0.19], ['CHN-USA', 0.13], ['IRN-ISR', 0.09]] as const) { const made = inYear([name], 2027, 2050) / inYear(quarrels, 2027, 2050); assert.ok(made > wanted / 1.4 && made < wanted * 1.4, `${name} holds ${made.toFixed(2)} of the chance, wanted ${wanted}`) }
  // The chance is raised so that a few centuries show many cases.
  const eager = { ...setup, readings: setup.readings!.map((reading) => ({ ...reading, nuclearUse: 8 * reading.nuclearUse })) }
  const all = Array.from({ length: 60 }, (_, seed) => century({ setup: eager, seed: 9600 + seed, to: 2060, quiet: true })), uses = all.flatMap((run) => run.events.filter((event) => event.type === 'nuclear-use').map((event) => ({ pair: [...event.places.slice(0, 2)].sort().join('-'), size: event.detail, fought: run.events[event.because[0]]?.detail !== 'alarm' })))
  const part = (keep: (use: (typeof uses)[number]) => boolean): number => uses.filter(keep).length / uses.length
  assert.ok(uses.length > 60, `${uses.length} uses`)
  assert.ok(part(({ pair }) => pair === 'IND-PAK') < part(({ pair }) => pair.includes('RUS')) && part(({ pair }) => pair === 'KOR-PRK') > 0.05, quarrels.map((id) => `${id} ${part(({ pair }) => pair === id).toFixed(2)}`).join(', '))
  assert.ok(inYear(['RUS-UKR'], 2027, 2028) > 0.1 && inYear(['RUS-UKR'], 2041, 2050) < 0.05, 'the war in Ukraine holds a share of its own, and ends with it')
  // As many crises between two states with the bomb passed without a fight as `crises.ts` lists, and the false alarms come on top.
  assert.ok(Math.abs(unfought - alarms - (1 - alarms) * (7 / crises.length)) < 1e-9 && crises.length === 15)
  assert.ok(Math.abs(part(({ fought }) => fought) - (1 - unfought)) < 0.17, `${part(({ fought }) => fought).toFixed(2)} of the uses come out of a fight between the two, wanted ${(1 - unfought).toFixed(2)}`)
  const general = uses.filter(({ size }) => size === 'general')
  assert.ok(general.every(({ pair }) => pair.includes('RUS') || pair.includes('CHN')))
  assert.ok(general.length / uses.length > 0.04 && general.length / uses.length < 0.25, `${general.length} of ${uses.length} uses are general wars`)
})

test('Two states that laid each other waste do not march again the year after, and no war of two nuclear powers outgrows the bomb', () => {
  const eager = { ...setup, readings: setup.readings!.map((reading) => ({ ...reading, nuclearUse: 12 * reading.nuclearUse, nuclearScale: { few: 0.05, regional: 0.9, general: 0.05 } })) }
  let before = 0, after = 0, seen = 0, most = 0
  for (let seed = 0; seed < 24; seed++) {
    const last = new Map<string, number>()
    century({ setup: eager, seed: 9800 + seed, to: 2060, quiet: true, watch: ({ year, when, pairs }) => {
      if (when !== 'end' || year < 2027) return
      const pair = pairs.find(({ id }) => id === 'IND-PAK')!
      for (const { armed, lost } of pairs) if (armed) most = Math.max(most, lost)
      if (pair.burnt && last.has('chance')) { before += last.get('chance')!; last.delete('chance'); last.set('burnt', year) }
      else if (!pair.burnt && pair.level === 0) last.set('chance', pair.chance)
      if (pair.burnt && year === last.get('burnt')! + 1) { after += pair.chance; seen++ }
    } })
  }
  assert.ok(seen > 5 && after < 0.35 * before, `${seen} exchanges, the chance of a new fight goes from ${(before / seen).toFixed(3)} to ${(after / seen).toFixed(3)}`)
  assert.ok(most < 1_300_000, `${most.toFixed(0)} killed in battle`)
})

test('No war outside the great powers kills more than any did since 1823, nor more of a people than any lost since 1948', () => {
  const great = new Set(['USA', 'RUS', 'CHN', 'GBR', 'FRA', 'DEU', 'JPN']), ended = events.filter(({ type, places, size }) => type === 'interstate-end' && !places.slice(0, 2).every((iso3) => great.has(iso3)) && (size ?? 0) > 0)
  const large = ended.filter(({ size }) => size! > 500_000).length
  assert.ok(ended.length > 300 && Math.max(...ended.map(({ size }) => size!)) < 1_300_000, `${Math.max(...ended.map(({ size }) => size!))} killed`)
  assert.ok(large / ended.length < 0.08, `${large} of ${ended.length} wars kill over 500,000`)
  let most = 0
  for (let seed = 0; seed < 12; seed++) century({ setup: setup, seed: 9300 + seed, to: 2100, quiet: true, watch: ({ year, when, countries }) => { if (when === 'end' && year > 2026) for (const { slain, pop, held } of countries) if (!held) most = Math.max(most, slain / pop) } })
  assert.ok(most > 0 && most < 0.02, `${(100 * most).toFixed(1)}% of a people killed in battle in a year`)
})

test('Where the fighting is counted elsewhere, or nobody has arms, a new conflict is unlikely, and no unarmed body is told as a side of it', () => {
  // A party that has come to govern speaks for the state, so only the years before the first change of government count.
  const turns = new Set(['power-changes', 'uprising', 'coup', 'takeover', 'thread'])
  const fights = runs.flatMap((run) => run.events.filter((event) => ['conflict-start', 'war-start', 'conflict-rise', 'conflict-cool', 'conflict-end'].includes(event.type) && event.actors !== undefined && !run.events.some((other) => other.n < event.n && other.places.includes(event.places[0]) && (turns.has(other.type) || other.detail === 'rebel victory' || other.detail === 'ousted'))))
  const arms = new Map(countryFiles().flatMap((dossier) => dossier.actors.map((actor) => [actor.id, actor.arms > 0 || ['army', 'armed group', 'criminal group', 'foreign force'].includes(actor.kind) || dossier.government.rules === actor.id] as const)))
  assert.ok(fights.length > 200, `${fights.length} fights`)
  assert.deepEqual([...new Set(fights.flatMap((event) => event.actors!.filter((actor) => arms.get(actor) === false)))], [])
  for (const actor of ['UKR:ombudsman', 'LBR:green-advocates', 'AGO:taxis', 'UKR:warning-chats']) assert.ok(!fights.some((event) => event.actors!.includes(actor)), actor)
  const began = (iso3: string): number => runs.filter((run) => run.events.some((event) => (event.type === 'conflict-start' || event.type === 'war-start') && event.places[0] === iso3 && event.year <= 2050)).length / runs.length
  assert.ok(began('UKR') < 0.12, `a new conflict inside Ukraine by 2050 in ${began('UKR').toFixed(2)} of the futures`)
})

test('A small conflict that kills many becomes a war more often than one that kills few', () => {
  assert.ok(setup.rates.rates.rise.weights.toll > 0.3)
  const came = { few: [0, 0], many: [0, 0] }
  for (let seed = 0; seed < 40; seed++) {
    const last = new Map<string, { civil: number; fallen: number }>()
    century({ setup: setup, seed: 300 + seed, to: 2060, quiet: true, watch: ({ when, year, countries }) => {
      if (when !== 'end') return
      for (const c of countries) {
        const before = last.get(c.iso3)
        if (year > 2027 && before?.civil === 1) { const count = before.fallen < 50 ? came.few : before.fallen > 700 ? came.many : null; if (count) { count[0]++; count[1] += Number(c.civil === 2) } }
        last.set(c.iso3, { civil: c.civil, fallen: c.fallen })
      }
    } })
  }
  // UCDP since 1989: 4 of 185 years under 50 dead, 30 of 92 over 700.
  const [few, many] = [came.few, came.many].map(([years, wars]) => wars / years)
  assert.ok(came.few[0] > 500 && came.many[0] > 300 && many > 3 * few, `${few.toFixed(3)} after a year under 50 dead, ${many.toFixed(3)} after one over 700`)
})

test('Distant states fight about as often as on record, and the United States with them', () => {
  const { aim, made } = setup.tuned.far!
  assert.ok(aim === 5 / 25 && Math.abs(made / aim - 1) < 0.05, `${made} distant fights a year, wanted ${aim}`)
  const distant = runs.reduce((sum, run) => sum + run.newAfar.reduce((a, b) => a + b, 0), 0) / runs.length, near = runs.reduce((sum, run) => sum + run.newFights.reduce((a, b) => a + b, 0), 0) / runs.length
  assert.ok(distant / (distant + near) > 0.15, `${(distant / (distant + near)).toFixed(2)} of the new fights of a century are between distant states`)
})

test('A quarrel with another state’s army alone is no conflict inside the country', () => {
  const away = new Set(countryFiles().flatMap((dossier) => castOf({ dossier: dossier }).divides.filter((divide) => divide.away).map(({ id }) => id)))
  for (const id of ['UKR:occupied-lands', 'MDA:dniester', 'GEO:abkhazia', 'ISR:occupation']) assert.ok(away.has(id), id)
  for (const id of ['PSE:gaza', 'PSE:west-bank', 'COD:kinshasa-frn', 'YEM:two-states', 'MLI:barracks', 'LBN:south']) assert.ok(!away.has(id), id)
  assert.deepEqual(events.filter((event) => (event.type === 'conflict-start' || event.type === 'war-start') && away.has(event.about ?? '')).map(({ key }) => key), [])
})

test('A pact covers the soil of its members, and the pacts of a past start are those of its year', () => {
  const joined = events.filter((event) => event.detail === 'ally')
  assert.deepEqual(joined.filter((event) => event.about === 'USA' && event.places.includes('IRN')).map(({ key }) => key), [], 'nobody is called for the United States in the Gulf')
  assert.deepEqual(joined.filter((event) => event.places.includes('OMN') && event.places.includes('YEM')).map(({ key }) => key), [], 'Oman stays out of the war in Yemen')
  const bound = (start: number, pair: string): boolean => setup.pairs.pacts[String(start)].includes(pair)
  assert.deepEqual([1980, 1990, 1995, 2005].map((start) => bound(start, 'POL-RUS')), [true, true, false, false])
  assert.deepEqual([1990, 2000, 2005].map((start) => bound(start, 'EST-USA')), [false, false, true])
  assert.ok([1980, 1985, 1990, 1995, 2000, 2005, 2010].every((start) => bound(start, 'FRA-USA') && bound(start, 'JPN-USA')))
})

test('A conflict that the sides agreed to stop in 2026 counts as settled', () => {
  century({ setup: setup, seed: 5, to: 2027, quiet: true, watch: ({ year, when, countries }) => {
    if (year !== 2026 || when !== 'end') return
    const turkey = countries.find((c) => c.iso3 === 'TUR')!
    assert.equal(turkey.civil, 0)
    assert.equal(turkey.again, setup.pairs.ends['2025'].returns.agreement.times)
  } })
})

test('Peace breaks in its first year as often as on the record, and calm countries see a first conflict', () => {
  // Wilson's interval, 95%.
  const range = ([came, all]: readonly [number, number]): [number, number] => { const z = 1.96, share = came / all, whole = 1 + z ** 2 / all, half = (z * Math.sqrt((share * (1 - share)) / all + z ** 2 / 4 / all ** 2)) / whole; return [(share + z ** 2 / 2 / all) / whole - half, (share + z ** 2 / 2 / all) / whole + half] }
  let ended = 0, broke = 0, first = 0, rich = 0
  for (const run of runs) run.ids.forEach((iso3, at) => {
    const n = run.ids.length, civil = (year: number): number => run.series.civil[(year - run.from) * n + at], start = setup.start.countries[at]
    for (let year = 2027; year < 2050; year++) if (civil(year) === 0 && civil(year - 1) > 0) { ended++; broke += Number(civil(year + 1) > 0) }
    if (start.past > 0 || civil(2026) > 0 || !run.events.some((event) => (event.type === 'conflict-start' || event.type === 'war-start') && event.places[0] === iso3 && event.year >= 2027 && event.year <= 2051)) return
    first++
    rich += Number(start.gdp > 40_000 && start.libdem > 0.6)
  })
  const [low] = range(setup.pairs.broken['1990'][0]), [, high] = range(setup.pairs.broken['2010'][0])
  assert.ok(broke / ended > low && broke / ended < high, `${(broke / ended).toFixed(2)} of ${ended} peaces broke the year after, ${low.toFixed(2)} to ${high.toFixed(2)} on the record`)
  assert.ok(first / runs.length > 3.5 && first / runs.length < 10, `${(first / runs.length).toFixed(1)} countries see their first conflict in 25 years`)
  assert.ok(rich / runs.length < 0.5, `${(rich / runs.length).toFixed(2)} of them rich and free`)
})

test('The five fight far from home where a reader sees why, a giant’s wars are short, and a side much stronger than its enemy calls nobody', () => {
  const five = new Set(['USA', 'RUS', 'CHN', 'GBR', 'FRA']), named = new Set(Object.entries(setup.casts).flatMap(([iso3, cast]) => cast.rivals.filter((rival) => rival.rung >= 1).map((rival) => [iso3, rival.iso3].sort().join('-'))))
  const past = setup.pairs.past['2025'], count = { far: 0, free: 0, bare: 0, wars: 0, years: 0, long: 0, called: 0, came: 0, met: 0, lost: 0, theirs: 0, strange: 0 }
  // Two hundred futures: France and the United Kingdom fight a state new to them once in five, too seldom to count on fewer.
  for (let seed = 0; seed < 200; seed++) {
    const free = new Map<string, number>(), giants = new Set<string>(), fought = new Set<string>(), strength = new Map<string, number>()
    const run = century({ setup: setup, seed: 7000 + seed, to: 2090, quiet: true, watch: ({ year, when, countries, pairs }) => {
      if (when !== 'end' || year < 2026) return
      for (const c of countries) free.set(`${c.iso3} ${year}`, c.libdem)
      for (const pair of pairs) {
        // As both stood when the war began: a year of nuclear war can make a giant of a small enemy.
        const force = [pair.a, pair.b].map((side) => strength.get(side.iso3) ?? side.pop * side.gdp ** 2), weak = force[0] < force[1] ? 0 : 1, times = force[1 - weak] / force[weak]
        if (pair.level !== 2) { giants.delete(pair.id); continue }
        if (pair.started === year && !pair.ally && !pair.old && year >= 2027 && pair.beside) {
          const side = 1 - pair.attacker
          if (pair.bonds[side].length > 0 && force[side] > 8 * force[1 - side]) { count.called++; count.came += Number(pair.helpers[side].length > 0) }
          if (times > 30 && pair.shields[weak].length === 0 && ![pair.a, pair.b][weak].nuclear && [pair.a, pair.b][weak].iso3 !== 'UKR') { giants.add(pair.id); count.wars++ }
        }
        if (giants.has(pair.id)) { count.years++; count.long += Number(year - pair.started >= 4) }
      }
      for (const c of countries) strength.set(c.iso3, c.pop * c.gdp ** 2)
    } })
    for (const event of run.events) {
      const id = [...event.places.slice(0, 2)].sort().join('-'), powers = event.places.slice(0, 2).filter((place) => five.has(place)), target = event.places.find((place) => !five.has(place))
      if (powers.length !== 1 || target === undefined || setup.pairs.land.includes(id) || setup.pairs.claims.some(([claim]) => claim === id)) continue
      if (event.type === 'interstate-end') { count.met++; count.lost += Number(event.about === target && !['IND', 'PAK', 'ISR', 'PRK'].includes(target)) }
      if ((event.type !== 'clash' && event.type !== 'interstate-war') || event.year < 2027 || ['known', 'ally', 'alarm'].includes(event.detail ?? '')) continue
      count.far++
      count.free += Number(free.get(`${target} ${event.year - 1}`)! > 0.5)
      count.bare += Number(event.because.length === 0 && !named.has(id) && !fought.has(id) && (past[id] ?? 0) < 0.05 && run.series.civil[(event.year - 1 - run.from) * run.ids.length + run.ids.indexOf(target)] === 0)
      // France and the United Kingdom, against a state that no file sets against them and that they have not fought.
      if (['FRA', 'GBR'].includes(powers[0]) && !named.has(id) && !fought.has(id) && !((past[id] ?? 0) > 0)) count[setup.pairs.ruled.includes(id) ? 'theirs' : 'strange']++
      fought.add(id)
    }
  }
  const said = JSON.stringify(count)
  assert.ok(count.far > 200 && count.free / count.far < 0.1 && count.bare / count.far < 0.05, said)
  assert.ok(count.wars > 20 && count.years / count.wars < 1.5 && count.long / count.wars < 0.03, said)
  assert.ok(count.called > 5 && count.came === 0, said)
  assert.ok(count.lost / count.met < 0.15, said)
  assert.ok(count.theirs > 20 && count.strange < 0.5 * count.theirs, `four of the five on record were with a state they had ruled: ${said}`)
})

test('Every fight between two states says why, and what it names happened before it', () => {
  const grounds: Record<string, string[]> = {
    again: ['clash', 'interstate-war', 'interstate-rise', 'interstate-end', 'nuclear-use'], ally: ['interstate-war', 'interstate-rise'], coup: ['coup', 'coup-failed'], uprising: ['uprising'],
    'civil war': ['conflict-start', 'war-start', 'conflict-rise'], 'its own war': ['clash', 'interstate-war', 'interstate-rise'],
  }
  const idOf = (places: string[]): string => [...places.slice(0, 2)].sort().join('-'), claims = new Set(setup.pairs.claims.map(([id]) => id)), land = new Set(setup.pairs.land)
  const named = new Set(Object.entries(setup.casts).flatMap(([iso3, cast]) => cast.rivals.filter((rival) => rival.rung >= 1).map((rival) => idOf([iso3, rival.iso3]))))
  const told = new Map<string, number>()
  for (const run of [...runs, ...Array.from({ length: 40 }, (_, k) => century({ setup: setup, seed: 9100 + k, to: 2100, quiet: true }))]) for (const event of run.events) {
    if (!['clash', 'interstate-war', 'interstate-rise'].includes(event.type)) continue
    const { reason, places, key } = event, id = idOf(places)
    assert.ok(reason, `${run.seed} ${key} has no reason`)
    told.set(reason.kind, (told.get(reason.kind) ?? 0) + 1)
    if (reason.kind === 'quarrel') assert.ok(named.has(id) || claims.has(id), `${run.seed} ${key}: no file names a quarrel`)
    if (reason.kind === 'border') assert.ok(land.has(id), `${run.seed} ${key}: no border`)
    if (reason.of === undefined) continue
    const ground = run.events[reason.of]
    assert.ok(ground.n < event.n && grounds[reason.kind]?.includes(ground.type), `${run.seed} ${key} rests on ${ground.key} as ${reason.kind}`)
    assert.ok(reason.kind === 'again' ? idOf(ground.places) === id : ground.places.some((place) => places.includes(place)), `${run.seed} ${key} rests on ${ground.key}, which is elsewhere`)
  }
  for (const kind of ['quarrel', 'again', 'ally', 'coup', 'civil war', 'its own war', 'alarm', 'crisis', 'border']) assert.ok((told.get(kind) ?? 0) > 0, `no fight is told by ${kind}: ${JSON.stringify([...told])}`)
})

test('A crisis is told only where a nuclear weapon was used, and two that name a quarrel fight no more often than their record and files say', () => {
  const eager = { ...setup, readings: setup.readings!.map((reading) => ({ ...reading, nuclearUse: 12 * reading.nuclearUse })) }, never = { ...setup, readings: setup.readings!.map((reading) => ({ ...reading, nuclearUse: 0 })) }
  const [many, none] = [eager, never].map((set) => Array.from({ length: 30 }, (_, seed) => century({ setup: set, seed: 5200 + seed, to: 2045, quiet: true })))
  const tense = many.flatMap((run) => run.events.filter((event) => event.detail === 'alarm').map((event) => ({ event: event, used: run.events.some((use) => use.type === 'nuclear-use' && use.year === event.year && use.because.includes(event.n)) })))
  assert.ok(tense.length > 20 && tense.every(({ used }) => used), `${tense.length} crises and alarms, each with its use`)
  assert.ok(new Set(tense.map(({ event }) => event.reason?.kind)).size === 2, 'some by a false alarm, some out of a crisis')
  assert.ok(none.every((run) => run.events.every((event) => event.detail !== 'alarm' && event.type !== 'nuclear-use')))
  // Without any chance of a use Russia and the United States begin no fight of their own that a use would ask for.
  const fights = (runs: typeof many): number => runs.filter((run) => run.events.some((event) => (event.type === 'clash' || event.type === 'interstate-war') && event.detail !== 'ally' && event.detail !== 'alarm' && [...event.places].sort().join('-') === 'RUS-USA')).length
  assert.ok(fights(none) <= 3 && fights(many) <= 3, `${fights(none)} and ${fights(many)} of 30`)
})

test('A country can hold several conflicts, and falls quiet less often the more it has', () => {
  const quiet = [0, 0], years = [0, 0], held = new Map<string, number>()
  for (let seed = 0; seed < 16; seed++) {
    held.clear()
    century({ setup: setup, seed: 5300 + seed, to: 2075, quiet: true, watch: ({ year, when, countries }) => {
      if (when !== 'end') return
      for (const c of countries) {
        assert.ok(c.fronts >= 0 && (c.civil > 0) === (c.fronts > 0), `${c.iso3} in ${year}: level ${c.civil} and ${c.fronts} conflicts`)
        const before = held.get(c.iso3) ?? 0
        if (before > 0) { years[Number(before > 1)]++; quiet[Number(before > 1)] += Number(c.fronts === 0) }
        held.set(c.iso3, c.fronts)
      }
    } })
  }
  const [one, more] = quiet.map((count, k) => count / years[k])
  // On the record since 2010 the next year was quiet after 16% of the years with one conflict and 2% of those with more.
  assert.ok(years[1] > 1000 && one > 0.08 && one < 0.22 && more < 0.5 * one, `${(100 * one).toFixed(0)}% of ${years[0]} years with one, ${(100 * more).toFixed(0)}% of ${years[1]} with more`)
})

test('No party of before governs again after a takeover', () => {
  const eager = { ...setup, readings: setup.readings!.map((reading) => ({ ...reading, misuse: { steady: 0.95, fast: 0.95, explosive: 0.95 } })) }
  let seized = 0
  for (const run of Array.from({ length: 12 }, (_, seed) => century({ setup: eager, seed: 8800 + seed, to: 2100, quiet: true }))) for (const event of run.events.filter(({ type }) => type === 'takeover')) {
    const place = event.places[0], back = run.events.filter((later) => later.n > event.n && (later.type === 'election' || later.type === 'power-changes') && later.places[0] === place && later.actors?.some((actor) => actor.startsWith(`${place}:`)))
    seized++
    assert.deepEqual(back.map(({ key }) => key), [], `${place} was seized in ${event.year}`)
  }
  assert.ok(seized > 3, `${seized} takeovers`)
})

test('A fight between two states names the fighting inside them, and says so where nothing explains it', () => {
  const words = loadWords(), quarrels = new Set(Object.entries(setup.casts).flatMap(([iso3, cast]) => cast.rivals.filter((rival) => rival.rung >= 1).map((rival) => [iso3, rival.iso3].sort().join('-'))))
  let inside = 0, bare = 0
  for (const run of runs) for (const event of run.events.filter(({ type, detail, because, year }) => (type === 'clash' || type === 'interstate-war') && detail === undefined && because.length === 0 && year > 2026)) {
    const lit = event.places.some((iso3) => run.series.civil[(event.year - 1 - run.from) * run.ids.length + run.ids.indexOf(iso3)] > 0), named = noteOf({ event: event, century: run, words: words }).because.length > 0
    if (lit) { inside++; assert.ok(named, `${event.key} keeps quiet about the fighting inside`) }
    // Fighting that ended within the last five years counts as a reason too, though no event of those years stands behind it.
    const lately = event.reason?.kind === 'civil war' || event.reason?.kind === 'coup'
    if (lately && event.reason!.kind === 'civil war') assert.match(groundOf({ event: event, century: run, words: words, setup: setup, led: false }), /inside/, event.key)
    if (lit || lately || quarrels.has([...event.places].sort().join('-'))) continue
    bare++
    // A difference that a file puts at rung 0 is named too, and so are islands and waters that both claim.
    const slept = event.places.some((iso3, k) => setup.casts[iso3]?.rivals.some((rival) => rival.iso3 === event.places[1 - k])) || setup.pairs.claims.some(([id]) => id === [...event.places].sort().join('-'))
    assert.match(groundOf({ event: event, century: run, words: words, setup: setup, led: false }), slept ? /it had slept for years|old quarrel|before 2026/ : /no quarrel that we know of|old quarrel/, event.key)
  }
  assert.ok(inside > 5 && bare > 5, `${inside} with fighting inside, ${bare} with nothing`)
})
