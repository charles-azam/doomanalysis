import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import file from '../src/data/century/hinges.json' with { type: 'json' }
import weightsFile from '../src/data/century/weights.json' with { type: 'json' }
import { drawsOf } from '../src/model/century/draws.ts'
import { century } from '../src/model/century/engine.ts'
import { differenceOf, hingesOf, outcomeOf, sideOf } from '../src/model/century/hinge.ts'
import type { Hinges } from '../src/model/century/hinges-file.ts'
import { canCut } from '../src/model/century/notes.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'
import { cases, opening } from '../src/components/century/hinges-open.ts'
import { costs, deadly, events } from '../src/data/century/hinges.ts'
import { comesOf, costsOf, deadlyOf, surpriseOf } from '../src/data/century/hinges-costs.ts'
import { between, endedBy, wayTo } from '../src/model/century/hinge-steps.ts'
import { chanceOf, lastOf, lifeIn, missingOf, openingOf, pairOf, preceded, shownOf, took, turned, visible, yearTwice, seldom, type Case, type Pair } from '../src/components/century/hinges-case.ts'
import { groups, idle, outcomes, type Weights } from '../src/model/century/weights-file.ts'

/** The century as text up to a year, without the numbering of its events, which shifts when one is taken out. */
const until = ({ run, year }: { run: Century; year: number }): string => {
  const cells = (year - run.from) * run.ids.length
  return JSON.stringify([
    Object.entries(run.series).map(([name, values]) => [name, ...values.subarray(0, cells)]),
    run.world.filter((now) => now.year < year), run.events.filter((event) => event.year < year).map((event) => [event.key, event.type, event.size]),
  ])
}

test('an event taken out changes only what follows, a held draw changes nothing else, and the hinges of a future are its largest changes', () => {
  const setup = loadSetup({ from: 2025 }), words = loadWords()
  const seed = 11, to = 2070
  const run = century({ setup: setup, seed: seed, to: to })
  const whole = until({ run: run, year: to + 1 })

  // Without the options the engine makes the very same century, and holding a draw where it already stood changes nothing either.
  const costs = 'damage-world'
  const own = drawsOf({ seed: seed }).uniform('number', costs, 0)
  assert.equal(until({ run: century({ setup: setup, seed: seed, to: to, held: {}, removed: new Set() }), year: to + 1 }), whole)
  assert.equal(until({ run: century({ setup: setup, seed: seed, to: to, held: { [`number|${costs}`]: own } }), year: to + 1 }), whole)

  // A held draw takes the place asked for: once for the path of AI where it is drawn, over the whole century for a yearly draw.
  const { stall } = setup.judgement!.paths
  assert.equal(century({ setup: setup, seed: seed, to: 2027, work: 'drawn', held: { 'ai path|0': stall / 2 } }).path, 'stall')
  assert.equal(century({ setup: setup, seed: seed, to: 2027, work: 'drawn', held: { 'ai path|0': 0.999 } }).path, 'explosive')
  const lucky = drawsOf({ seed: seed, held: { 'era fighting|0': 0.5 }, years: [2026, 2100] }), free = drawsOf({ seed: seed })
  const years = Array.from({ length: 75 }, (_, k) => 2026 + k)
  assert.ok(Math.abs(years.reduce((sum, year) => sum + lucky.normal('era fighting', 0, year), 0)) < 1e-6)
  assert.ok(Math.abs(lucky.normal('era fighting', 0, 2030) - lucky.normal('era fighting', 0, 2031) - free.normal('era fighting', 0, 2030) + free.normal('era fighting', 0, 2031)) < 1e-9)
  const [slow, fast] = [0.1, 0.9].map((place) => century({ setup: setup, seed: seed, to: to, held: { 'clean pace|0': place } }))
  assert.ok(fast.world.at(-1)!.cleanEnergy > slow.world.at(-1)!.cleanEnergy)

  // Taking out one event leaves everything before it alone, and it has consequences.
  const kinds: [string, (event: Happening) => boolean][] = [
    ['world slump', (event) => event.type === 'slump' && event.places.length === 0], ['slump', (event) => event.type === 'slump' && event.places.length === 1], ['shortage', (event) => event.type === 'shortage'],
    ['fall of democracy', (event) => event.type === 'democracy-falls'], ['fighting', (event) => event.type === 'conflict-start'], ['coup', (event) => event.type === 'coup'], ['technology', (event) => event.type === 'technology' && event.about === 'ageing-medicine'],
  ]
  let tried = 0
  for (const [name, is] of kinds) {
    const event = run.events.find((entry) => is(entry) && entry.year < to - 12)
    if (event === undefined) continue
    tried++
    const without = century({ setup: setup, seed: seed, to: to, removed: new Set([event.key]), scales: run.scales })
    assert.ok(!without.events.some((entry) => entry.key === event.key), name)
    assert.equal(until({ run: without, year: event.year }), until({ run: run, year: event.year }), `${name}: the years before`)
    assert.notDeepEqual(without.series.gdp, run.series.gdp, `${name}: the years after`)
    const difference = differenceOf({ run: run, without: without, places: event.places })
    assert.ok(difference.elsewhere >= 0 && difference.elsewhere <= 1 && Number.isFinite(difference.pull), name)
  }
  assert.ok(tried >= 5)

  // Other luck after a year leaves everything up to that year alone, with the event and without it.
  const root = run.events.find((entry) => entry.type === 'slump' && entry.year < to - 20)!
  const swap = { seed: 1_000_000, takes: (_process: string, _place: string | number, at: number): boolean => at % 100_003 > root.year }
  const other = century({ setup: setup, seed: seed, to: to, swap: swap }), spared = century({ setup: setup, seed: seed, to: to, swap: swap, removed: new Set([root.key]), scales: other.scales })
  assert.equal(until({ run: other, year: root.year + 1 }), until({ run: run, year: root.year + 1 }), 'other luck: the years before')
  assert.notEqual(until({ run: other, year: root.year + 2 }), until({ run: run, year: root.year + 2 }), 'other luck: the years after')
  assert.equal(until({ run: spared, year: root.year }), until({ run: run, year: root.year }), 'other luck and no event: the years before')
  assert.ok(other.events.some((entry) => entry.key === root.key) && !spared.events.some((entry) => entry.key === root.key))

  // The hinges of one future: ranked by size, each the end without the event less the end with it.
  const hinges = hingesOf({ setup: setup, words: words, seed: seed, to: to, most: 5, run: run })
  assert.ok(hinges.length > 0)
  assert.deepEqual(Object.keys(hinges[0]).sort(), ['alive', 'change', 'key', 'label', 'n', 'spared', 'year'])
  const pulls = hinges.map((hinge) => {
    assert.equal(run.events[hinge.n].key, hinge.key)
    const without = century({ setup: setup, seed: seed, to: to, removed: new Set([hinge.key]), scales: run.scales })
    assert.ok(Math.abs(hinge.change - 100 * (outcomeOf({ run: without }).living - outcomeOf({ run: run }).living)) < 1e-9)
    assert.ok(Math.abs(hinge.spared! - (outcomeOf({ run: run }).dead - outcomeOf({ run: without }).dead)) < 1 && Math.abs(hinge.alive! - (outcomeOf({ run: without }).people - outcomeOf({ run: run }).people)) < 1, 'lives are counted the same way round')
    return Math.abs(differenceOf({ run: run, without: without, places: [] }).pull)
  })
  assert.deepEqual(pulls, [...pulls].sort((a, b) => b - a))
  assert.ok(hinges.every((hinge) => canCut({ event: run.events[hinge.n] })))
  const side = sideOf({ run: run })
  assert.ok(side.grades.every((grades) => grades.length === run.ids.length && /^[0-4]+$/.test(grades)) && side.living.length === to - 2024)
})

test('every chance of a century belongs to one group of the weights, and the draws set aside move no number', () => {
  const setup = loadSetup({ from: 2025 })
  // The names written in the engine, and those it really draws, with the place that tells some of them apart.
  const drawn = new Map([...readFileSync('src/model/century/engine.ts', 'utf8').matchAll(/draws\.(?:uniform|normal|tails|pick)\('([^']+)'(?:, '([^']+)')?/g)].map(([, process, place]) => [`${process}|${place ?? 0}`, [process, place ?? 0] as [string, string | number]]))
  const spy = (process: string, place: string | number): boolean => { drawn.set(`${process}|${place}`, [process, place]); return idle.includes(process) }
  const seed = 5, plain = century({ setup: setup, seed: seed, to: 2070 }), swapped = century({ setup: setup, seed: seed, to: 2070, swap: { seed: 999, takes: spy } })
  assert.deepEqual(swapped.series, plain.series)
  assert.ok(drawn.size > 500)
  for (const [process, place] of drawn.values()) {
    if (process === 'number' && place === 0) continue
    const mine = groups.filter((group) => group.takes(process, place)).map((group) => group.id)
    assert.equal(mine.length, idle.includes(process) ? 0 : 1, `${process}|${place}: ${mine.join(', ') || 'no group'}`)
  }
  const weights = weightsFile as Weights
  assert.ok(weights.stopped > 0 && weights.stopped < 0.1, 'few futures stop before 2100')
  for (const part of [weights.outcomes, weights.lasting]) for (const outcome of outcomes) {
    assert.deepEqual(part[outcome].map((entry) => entry.id).sort(), groups.map((group) => group.id).sort())
    for (const entry of part[outcome]) assert.ok(entry.low <= entry.share && entry.share <= entry.high && entry.low >= 0, `${outcome} ${entry.id}`)
  }
})

test('the file of the hinges says for every question how many futures answered it', () => {
  const hinges = file as Hinges
  assert.equal(new Set(hinges.lines.map((line) => line.id)).size, hinges.lines.length)
  for (const line of hinges.lines) {
    assert.equal(line.change === null, line.often === 0 && line.each === 0, line.id)
    for (const change of [line.change, line.all]) if (change !== null) assert.ok(change.replays > 0 && change.living.error >= 0 && change.living.low <= change.living.high && change.elsewhere >= 0 && change.elsewhere <= 1, line.id)
  }
  assert.ok(hinges.far.futures > 0 && hinges.far.kept <= hinges.far.own)
  assert.ok(hinges.strongest.length > 0 && hinges.strongest.every((moment) => moment.removed.length === 1 && moment.label !== '' && moment.seed <= hinges.futures))
  for (const { label, average } of hinges.strongest) if (average !== undefined) {
    for (const figure of [average.people, average.dead, average.income, average.living, average.pull]) assert.ok(figure.low <= figure.mean && figure.mean <= figure.high, label)
    assert.ok(average.replays > 0 && average.fewer >= 0 && average.fewer <= 1, label)
  }
  for (const line of hinges.lines) if (line.levels !== undefined) assert.ok(line.family === 'slow' && line.levels.replays > 0, line.id)
  assert.deepEqual(hinges.strongest.map((moment) => Math.abs(moment.pull)), hinges.strongest.map((moment) => Math.abs(moment.pull)).sort((a, b) => b - a))
})

test('the page of the hinges opens on the event that cost most people, among those that no other great death comes before, and lists none that luck turned round', () => {
  const made = ({ here, there, mean, year = 2060, other, years = false }: { here: number; there: number; mean: number; year?: number; other?: number; years?: boolean }): Case => ({
    year: year, marks: [{ side: 'here', year: year, text: 'pandemic' }, ...(other === undefined ? [] : [{ side: 'both', year: other, text: 'nuclear war' }])], alive: { here: here, there: there },
    shown: years ? { measure: 'years', year: 2100, here: 87, there: 83 } : { measure: 'lives', year: year, here: here, there: there }, average: { people: { mean: mean, low: mean, high: mean } },
  }) as unknown as Case
  const stops = made({ here: 4500, there: 10500, mean: -8000 }), second = made({ here: 300, there: 9000, mean: -8000, other: 2034 }), later = made({ here: 5000, there: 9000, mean: -4100, other: 2090 }), small = made({ here: 8000, there: 9000, mean: -900 })
  const medicine = made({ here: 9470, there: 9170, mean: 260, years: true }), lucky = made({ here: 9100, there: 9000, mean: -2000 })
  assert.equal(openingOf({ cases: [medicine, second, later, stops, small] }), 3, 'a record that stops is compared in its last year like any other')
  assert.equal(openingOf({ cases: [medicine, second, later] }), 2, 'a great death after the event does not count against it')
  assert.equal(openingOf({ cases: [medicine, made({ here: 8900, there: 9100, mean: -200 })] }), 1, 'a smaller loss before a medicine that leaves more people alive')
  assert.equal(openingOf({ cases: [second, medicine] }), 1, 'a medicine only where every greater loss has another one before it')
  assert.equal(openingOf({ cases: [second] }), 0, 'with nothing else to show, the first one')
  assert.deepEqual([stops, small, later, lucky].map(turned), [false, false, false, true])
  // With the event out there are more people, as the average says; a medicine that is taken out leaves fewer.
  assert.equal(turned(made({ here: 8800, there: 8400, mean: 400 })), false)
})

test('a hinge opens on the year in which its two histories differ most, and is told in what differs', () => {
  const setup = loadSetup({ from: 2025 }), run = century({ setup: setup, seed: 11, to: 2030 }), flat = pairOf({ run: run, without: run }), first = run.from
  const of = (over: Partial<Pair>): Pair => ({ ...flat, ...over }), same = [8000, 8000, 8000, 8000, 8000, 8000], lived = [73, 74, 75, 76, 77, 78]
  assert.ok(flat.missing.every((year) => year.length === 0) && lifeIn(run).length === 6)
  assert.equal(visible(shownOf({ pair: flat, from: first })), false, 'two histories that are the same')

  // A medicine: as many people, and longer lives at the end.
  const medicine = shownOf({ pair: of({ alive: { here: same, there: [8000, 8000, 8000, 8000, 7990, 7980] }, life: { here: [73, 74, 75, 77, 80, 82], there: lived } }), from: first })
  assert.deepEqual(medicine, { measure: 'years', year: first + 5, here: 82, there: 78 })
  assert.ok(visible(medicine))

  // A war: of the years in which about as many are missing, the one with the most countries in another colour.
  const other = flat.here.grades.map((grades, year) => (year === 3 ? grades.replace(/./g, '4') : grades))
  const war = of({ alive: { here: [8000, 8000, 4100, 4050, 4020, 4000], there: same }, life: { here: lived, there: lived }, here: { ...flat.here, grades: other } })
  assert.deepEqual(shownOf({ pair: war, from: first }), { measure: 'lives', year: first + 3, here: 4050, there: 8000 })

  // A record that stops has no life expectancy to compare, no colours, and no year after it: the year it stops.
  const stopped = shownOf({ pair: { ...war, life: { here: [73, 74, 5, 5, 5, 5], there: lived }, stops: { here: first + 2, there: null } }, from: first })
  assert.deepEqual(stopped, { measure: 'lives', year: first + 2, here: 4100, there: 8000 })

  // A difference that nobody could see is told in lives, however long they last.
  assert.equal(shownOf({ pair: of({ alive: { here: same, there: [8000, 8000, 8000, 8001, 8001, 8000] }, life: { here: lived, there: [73, 74, 75, 76, 77, 78.4] } }), from: first }).measure, 'lives')
})

test('a hinge leads with what the event took, marks where people are missing, and lends one year to a small picture', () => {
  const lives = { measure: 'lives', year: 2073, here: 4830, there: 9290 } as const, near = { ...lives, here: 8810, there: 8890 }, years = { measure: 'years', year: 2100, here: 85.7, there: 82 } as const
  assert.deepEqual(took({ shown: lives, here: 4830, there: 9290 }), { figure: '4.5 billion', words: 'fewer people', side: 'because of it' })
  assert.deepEqual(took({ shown: near, here: 8810, there: 8890 }), { figure: '80 million', words: 'fewer people', side: 'because of it' })
  assert.deepEqual(took({ shown: lives, here: 9290, there: 4830 }), { figure: '4.5 billion', words: 'fewer people', side: 'without it' }, 'a bomb is never said to have added people')
  assert.deepEqual(took({ shown: years, here: 85.7, there: 82 }), { figure: '3.7 years', words: 'more in an average life', side: 'because of it' })
  assert.equal(took({ shown: lives, here: 9290, there: 9290 }), null, 'before the event there is nothing to take')
  assert.equal(took({ shown: { ...lives, here: 9470, there: 9472 }, here: 9470, there: 9472 }), null, 'no difference is named that the two figures do not show')

  const setup = loadSetup({ from: 2025 }), run = century({ setup: setup, seed: 11, to: 2030 }), flat = pairOf({ run: run, without: run })
  const pair: Pair = { ...flat, alive: { here: flat.alive.here.map((all) => all - 1000), there: flat.alive.there }, missing: flat.missing.map(() => [[0, 600], [1, 9], [2, 400], [3, -20]]) }
  // The country with nine million, under a hundredth of the gap, is left out.
  assert.deepEqual(missingOf({ pair: pair, at: 2 }), { here: [[0, 600], [2, 400]], there: [[3, 20]] })
  const spots = setup.start.countries.map((country, i) => ({ iso3: country.iso3, numeric: String(i), name: country.name, point: [i, 0] as [number, number] })), year = run.from + 2
  const twice = yearTwice({ pair: pair, from: run.from, year: year, spots: spots, places: [spots[7].iso3] })
  assert.deepEqual([twice.here, twice.alive.there - twice.alive.here, twice.missing.here.length, twice.ended.here], [flat.here.grades[2], 1000, 2, false])
  const upTo = (stop: number): ReturnType<typeof yearTwice> => yearTwice({ pair: { ...pair, stops: { here: stop, there: null } }, from: run.from, year: year, spots: spots, places: [] })
  assert.deepEqual([upTo(year + 1).ended.here, upTo(year + 1).missing.here.length], [false, 2])
  assert.deepEqual([upTo(year).ended.here, upTo(year).missing], [true, { here: [], there: [] }], 'civilisation has ended in the year in which a record stops, and every country is black')
  assert.deepEqual([upTo(year - 1).ended.here, upTo(year - 1).missing], [true, { here: [], there: [] }], 'nobody is counted after it')
})

test('the listed histories compare no year after a record stops, name every great loss, and hold one ordinary war that changes almost nothing', () => {
  const setup = loadSetup({ from: 2025 }), from = setup.start.year
  assert.ok(cases.length > 1)
  for (const entry of cases) {
    const run = century({ setup: setup, seed: entry.seed, to: 2100 }), pair = pairOf({ run: run, without: century({ setup: setup, seed: entry.seed, to: 2100, removed: new Set(entry.removed), scales: run.scales }) })
    assert.deepEqual(entry.shown, shownOf({ pair: pair, from: from }), entry.title)
    assert.ok(entry.shown.year <= lastOf({ pair: pair, from: from }), `${entry.title}: ${entry.shown.year} was not simulated twice`)
    // The last year of a record has colours of its own: those killed count as zero in it.
    const { here: stop } = pair.stops
    if (stop !== null) assert.ok([...pair.here.grades[stop - from]].filter((grade, i) => grade !== pair.there.grades[stop - from][i]).length > 0.5 * run.ids.length && /[1-4]/.test(pair.there.grades[stop - from]), `${entry.title}: two globes that look alike`)
    // A year in which one person in twenty is lost stands on the chart in words, and what both histories lose is told.
    for (const side of ['here', 'there'] as const) pair.alive[side].forEach((alive, at, all) => {
      if (at === 0 || alive > 0.95 * all[at - 1]) return
      const mark = entry.marks.find((one) => (one.side === side || one.side === 'both') && one.year === from + at)
      assert.ok(mark !== undefined, `${entry.title}: ${from + at} has no word on the chart`)
      if (mark.side === 'both') assert.match(entry.shared, new RegExp(String(from + at)))
    })
  }
  const lost = ({ shown, alive }: Case): number => (shown.measure === 'lives' ? Math.abs(shown.there - shown.here) : Math.abs(alive.there - alive.here)), first = cases[opening.at]
  const free = cases.filter((entry) => !preceded(entry) && entry.average !== undefined && entry.shown.measure === 'lives')
  if (free.length > 0) assert.ok(free.includes(first) && free.every((entry) => lost(entry) <= lost(first)), 'the page opens on the greatest loss that no other one comes before')
  // The ordinary war stands in an ordinary century: eight to ten billion people at its end, and nothing in it that kills a part of humanity.
  const ordinary = cases.at(-1)!
  assert.equal(ordinary.average, undefined, 'the list ends on an ordinary war')
  assert.ok(Math.abs(ordinary.living) < 0.1 && Math.abs(ordinary.dead) < 1 && ordinary.whole && ordinary.marks.length === 0 && ordinary.shared === '')
  assert.ok(ordinary.alive.here >= 8000 && ordinary.alive.here <= 10000, `${ordinary.alive.here} million people`)
  assert.equal(visible(ordinary.shown), false)
  assert.ok(ordinary.steps.here[0].text.includes('civil war') && took({ shown: ordinary.shown, here: ordinary.shown.here, there: ordinary.shown.there }) === null)
  for (const entry of cases) {
    // A history that other luck seldom repeats says so, and says what came later in it. No other card does.
    assert.equal(entry.luck !== '', seldom(entry), entry.title)
    if (entry.luck !== '') { assert.ok(entry.luck.includes(`Of ${entry.average!.replays} runs with other luck, ${entry.average!.again} ended like this.`), entry.luck); for (const mark of entry.marks) if (mark.side === 'here' && mark.year > entry.year) assert.ok(`${entry.why} ${entry.luck}`.includes(String(mark.year)), entry.luck) }
    if (entry.turns) assert.match(entry.why, /^It ended a war that would have killed /)
    // What both histories share is one sentence, with the dead of a year once.
    if (entry.shared !== '') { assert.doesNotMatch(entry.shared, /\. [a-z]/); const tolls = [...entry.shared.matchAll(/in (20\d\d) /g)].map(([, year]) => year); assert.equal(new Set(tolls).size, tolls.length, entry.shared) }
  }
})

test('the kinds of event are weighed by the life score and by the people they killed, and the heading holds on both', () => {
  const row = (title: string, total: number, dead: number, error = 0.1, deadError = 5) => ({ id: title, title: title, total: total, error: error, dead: dead, deadError: deadError })
  const war = row('Fighting inside countries', -2.6, 11), machine = row('An AI that kills almost everyone', -1.4, 165), bomb = row('Nuclear weapons used', -0.1, 135), slump = row('Slumps in large countries', -1.5, 0.3), peace = row('A peace treaty', 0.3, 0)
  assert.deepEqual(costsOf({ rows: [war, slump, machine, peace, bomb] }), {
    title: 'What weighs most on the living is not what kills most',
    text: 'An average century loses 2.6 points of life score to fighting inside countries, and 1.4 to an AI that kills almost everyone. The first kills 11 million people, the second 165 million.',
  })
  // One kind first on both counts, then one that shares the first place in lives.
  const worst = { ...machine, total: -4 }
  assert.deepEqual(costsOf({ rows: [worst, war, slump, bomb] }), { title: 'Most is lost to an AI that kills almost everyone, in how the living live and in lives', text: 'In an average century the living lose most to an AI that kills almost everyone: 4.0 points of life score. In people killed it is first as well: 165 million.' })
  assert.match(costsOf({ rows: [worst, war, { ...bomb, dead: 163 }] }).title, /^Both on the living and in lives, an AI that kills almost everyone is among the heaviest$/)
  // Nothing is said to come first where the errors do not allow it.
  assert.match(costsOf({ rows: [war, { ...machine, total: -2.5 }] }).text, /^An average century loses 2\.6 points of life score to fighting inside countries, and 2\.5 to an AI that kills almost everyone: too close to rank\. The first kills 11 million people, the second 165 million\.$/)
  assert.match(costsOf({ rows: [{ ...war, dead: 160 }, machine] }).text, /The first kills 160 million people, the second 165 million: too close to rank\.$/)
  // How often, as people say it.
  assert.deepEqual([{ each: 0.02, share: 0.02 }, { each: 0.05, share: 0.048 }, { each: 0.3, share: 0.26 }, { each: 0.37, share: 0.283 }, { each: 0.6, share: 0.45 }, { each: 1.1, share: 0.66 }, { each: 1.4, share: 0.75 }, { each: 1.49, share: 0.9 }, { each: 14.8, share: 1 }].map(comesOf),
    ['1 century in 50', '1 century in 20', '1 century in 4', '3 centuries in 10', '1 century in 2', '2 centuries in 3', '3 centuries in 4', 'almost every century', '15 a century'])
  const seen = [{ ...war, comes: '60 a century' }, { ...machine, comes: '1 century in 50' }, { ...bomb, comes: '1 century in 4' }]
  const ranking = deadlyOf({ rows: seen, rare: (entry) => entry.title === machine.title })
  assert.deepEqual([ranking.rows.map((entry) => entry.title), ranking.title, ranking.text], [[machine.title, bomb.title, war.title], 'What kills most people hardly ever comes', 'An AI that kills almost everyone comes in only 1 century in 50. Averaged over all of them it still kills 165 million people a century.'])
  assert.deepEqual([deadlyOf({ rows: seen, rare: () => false })].map(({ title, text }) => [title, text])[0], ['What kills most people', 'An AI that kills almost everyone: 165 million people killed in the average century.'])
  assert.match(deadlyOf({ rows: [...seen.slice(0, 2), { ...seen[2], dead: 160 }], rare: () => false }).text, /in the average century\. Too close to it to rank: nuclear weapons used \(160 million\)\.$/)

  // The page: its rows in the order of their bars, and the words that its own numbers give, checked against the largest of each count.
  assert.deepEqual(events.map((entry) => Math.abs(entry.total)), events.map((entry) => Math.abs(entry.total)).sort((a, b) => b - a))
  const heavy = events.reduce((low, entry) => (entry.total < low.total ? entry : low)), worse = events.reduce((high, entry) => (entry.dead > high.dead ? entry : high))
  assert.ok(deadly.rows[0].title === worse.title && deadly.rows.every((entry, k, all) => k === 0 || entry.dead <= all[k - 1].dead))
  for (const { title } of [heavy, worse]) assert.ok(costs.text.toLowerCase().includes(title.toLowerCase()), title)
  assert.ok(costs.text.includes(`${Math.abs(heavy.total).toFixed(1)} points`) && costs.text.includes(`${Math.round(worse.dead)} million`))
})

test('the way from an event to a great one is read from the causes, and a war that goes on without the event is named', () => {
  const event = (n: number, year: number, type: string, places: string, because: number[], more: Partial<Happening> = {}): Happening => ({ n: n, key: `${type}:${places}:${year}`, year: year, type: type, places: places.split('-'), because: because, ...more }) as unknown as Happening
  const run = (events: Happening[]): Century => ({ events: events }) as unknown as Century
  // A war of allies, a second war and a third one, each a cause of the next. The shots of 2045 stand in both histories.
  const long = run([
    event(0, 2030, 'coup', 'MLI', []), event(1, 2036, 'interstate-war', 'NOR-RUS', []), event(2, 2045, 'clash', 'FIN-RUS', [1]), event(3, 2055, 'interstate-war', 'NOR-RUS', [1, 0]), event(4, 2056, 'clash', 'POL-RUS', [3]),
    event(5, 2060, 'interstate-war', 'RUS-USA', [4, 2]), event(6, 2060, 'nuclear-use', 'RUS-USA', [5], { detail: 'few' }), event(7, 2061, 'clash', 'RUS-USA', [6, 5]), event(8, 2062, 'slump', 'RUS', [7]), event(9, 2063, 'nuclear-use', 'RUS-USA', [8, 5]),
  ])
  assert.deepEqual(wayTo({ run: long, from: long.events[3], to: long.events[9] })!.map(({ n }) => n), [3, 4, 5, 9])
  assert.equal(wayTo({ run: long, from: long.events[8], to: long.events[5] }), null, 'nothing leads backwards')
  assert.equal(wayTo({ run: long, from: long.events[0], to: long.events[2] }), null, 'no cause goes back to the coup')
  const way = wayTo({ run: long, from: long.events[1], to: long.events[9] })!
  assert.deepEqual(way.map(({ n }) => n), [1, 2, 5, 9], 'the shortest way')
  assert.deepEqual(between({ run: long, other: new Set([long.events[2].key]), way: way }).map(({ n }) => n), [5, 6], 'what the other history holds as well is no step, and a weapon used on the way is one')

  const ends = run([event(0, 2090, 'interstate-war', 'RUS-USA', []), event(1, 2090, 'nuclear-use', 'RUS-USA', [0], { detail: 'few' }), event(2, 2090, 'interstate-end', 'RUS-USA', [0, 1])])
  const goes = run([event(0, 2090, 'interstate-war', 'RUS-USA', []), event(1, 2091, 'nuclear-use', 'RUS-USA', [0], { detail: 'general' })])
  assert.equal(endedBy({ run: ends, without: goes, root: ends.events[1], result: goes.events[1] })?.n, 0)
  assert.equal(endedBy({ run: run(ends.events.slice(0, 2)), without: goes, root: ends.events[1], result: goes.events[1] }), null, 'a war that did not end is not one that the event ended')

  const average = (more: object): Case['average'] => ({ replays: 200, people: { mean: -88.4, low: -177, high: -0.2 }, ...more }) as unknown as Case['average']
  assert.equal(chanceOf({ year: 2036, average: average({ again: 3 }) }), 'Was it luck? We ran this century 200 times more, with other luck after 2036 each time. It ended this way in 3 of them. On average 88 million fewer people were alive at the end with the event than without it.')
  assert.match(chanceOf({ year: 2066, average: average({ again: 200 }) }), /in all of them/)
  assert.doesNotMatch(chanceOf({ year: 2066, average: average({}) }), /this way/)
  assert.equal(chanceOf({ year: 2066, average: undefined }), '')
  const kind = (id: string, title: string, dead: number, comes: string) => ({ id: id, title: title, total: -1, error: 0.1, dead: dead, deadError: 5, comes: comes })
  assert.match(surpriseOf({ rows: [kind('fighting', 'Fighting inside countries', 12, '177 a century'), kind('nuclear', 'The use of nuclear weapons', 312, '1 century in 3')] })!.text, /^Fighting breaks out inside a country about 177 times a century, and all of it together kills 12 million people\. Nuclear weapons are used in 1 century in 3\. Averaged over all centuries, with all those that never see one, they still kill 312 million\.$/)
  assert.equal(surpriseOf({ rows: [kind('fighting', 'Fighting inside countries', 400, '177 a century'), kind('nuclear', 'The use of nuclear weapons', 312, '1 century in 3')] }), null)
})

test('every case on the page says why: its steps are in order, name what tells the two histories apart, and never count the living of 2100 after a record has stopped', () => {
  const setup = loadSetup({ from: 2025 }), words = loadWords()
  for (const entry of cases) {
    const { here, there } = entry.steps
    for (const steps of [here, there]) {
      assert.deepEqual(steps.map(({ year }) => year), [...new Set(steps.map(({ year }) => year))].sort((a, b) => a - b), entry.title)
      for (const { text } of steps) assert.match(text, /^[A-Z0-9].*[.”]$/, `${entry.title}: ${text}`)
      assert.ok(steps[0].year === entry.year && steps.length <= 6, entry.title)
    }
    for (const mark of entry.marks) if (mark.side !== 'both') assert.ok(entry.steps[mark.side].some(({ year }) => year === mark.year), `${entry.title}: nothing is said of ${mark.year}`)
    // A great death far from its event has steps or a cause of its own between them, or the page says that it was luck.
    const far = entry.marks.find((mark) => mark.side !== 'both' && mark.year > entry.year)
    // What comes again comes after the first time.
    for (const [, year] of entry.luck.matchAll(/ comes again in (\d{4})/g)) assert.ok(!entry.why.includes(year), `${entry.title}: ${entry.why} ${entry.luck}`)
    // In the very next year no step can stand between them: then the same countries that fight use the weapons.
    const next = far?.year === entry.year + 1 && here.some(({ year, text }) => year === far.year && entry.places.every((iso3) => text.includes(words.names[iso3])))
    if (far?.side === 'here') assert.ok(entry.loose !== '' || next || here.some(({ year }) => year > entry.year && year < far.year), `${entry.title}: nothing stands between ${entry.year} and ${far.year}`)
    if (far?.side === 'there') assert.ok(entry.loose !== '' || (entry.turns && /goes on/.test(there[0].text)), entry.title)
    if (Math.abs(entry.shown.there - entry.shown.here) > 0.1 * Math.max(entry.shown.here, entry.shown.there)) assert.notEqual(entry.why, '', entry.title)
    const run = century({ setup: setup, seed: entry.seed, to: 2100 }), stopped = { here: run.stopped, there: century({ setup: setup, seed: entry.seed, to: 2100, removed: new Set(entry.removed), scales: run.scales }).stopped }
    for (const side of ['here', 'there'] as const) if ((stopped[side] ?? 2100) < 2100) assert.ok(entry.steps[side].every(({ year }) => year < 2100), `${entry.title}: a count of 2100 in a history that stopped`)
  }
})
