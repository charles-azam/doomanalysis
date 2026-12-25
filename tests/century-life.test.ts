import assert from 'node:assert/strict'
import test from 'node:test'
import { century } from '../src/model/century/engine.ts'
import type { Local } from '../src/model/century/life-words.ts'
import { bornTo, lifeOf, type Cause, type Life, type Person } from '../src/model/century/life.ts'
import { loadOdds, loadWorldOdds, oddsFiles } from '../src/model/century/load-odds.ts'
import { loadFacts, loadSetup, loadWords } from '../src/model/century/load.ts'
import { agesAhead, countedIn, readAt } from '../src/model/century/odds.ts'
import type { Century } from '../src/model/century/setup.ts'
import type { Words } from '../src/model/century/words.ts'

const setup = loadSetup({ from: 2025 }), words = loadWords()
const told = Object.keys(setup.casts)
/** Five very different readers, one from a country with no file yet, one of the oldest and one not born yet. */
const without = setup.start.countries.find((country) => setup.casts[country.iso3] === undefined)
const people: Person[] = [{ born: 1991, iso3: 'COL' }, { born: 2010, iso3: 'NGA' }, { born: 1950, iso3: 'JPN' }, { born: 1985, iso3: 'UKR' }, { born: 2024, iso3: 'FRA' }, { born: 1930, iso3: 'JPN' }, { born: bornTo, iso3: 'COL' }, ...(without ? [{ born: 1978, iso3: without.iso3 }] : [])]
const runs = [48, 7, 112].map((seed) => century({ setup: setup, seed: seed, to: 2100 }))
const live = ({ person, run }: { person: Person; run: Century }): Life => lifeOf({ person: person, century: run, setup: setup, words: words, odds: loadOdds({ iso3: person.iso3 }) })

test('a life belongs to its person and its number, and every moment to the record', () => {
  for (const run of runs) {
    for (const person of people) {
      const life = live({ person: person, run: run }), who = `${person.iso3} ${person.born} in ${run.seed}`
      assert.deepEqual(live({ person: person, run: run }), life, `${who} is the same twice`)
      assert.equal(life.first.age, life.first.year - person.born)
      assert.equal(life.last.age, life.last.year - person.born)
      assert.ok(life.last.year <= 2100 && life.last.year > life.first.year, `${who} ends after it begins`)
      assert.equal(life.course.income.length, life.last.year - life.first.year + 1)
      const long = life.last.year - Math.max(2027, person.born)
      // Nothing light is told in the years around a great catastrophe, so a short life through one holds less. No life holds much that is light.
      const calm = run.world.every((entry, k) => k === 0 || entry.year < life.first.year || entry.year > life.last.year || entry.dead - run.world[k - 1].dead < 1e7)
      assert.ok(life.moments.length <= 24 && life.moments.length >= (calm ? Math.min(8, long - 1) : 1), `${who} has ${life.moments.length} moments in ${long} years`)

      let before = { year: life.first.year, n: -1 }
      const lines = new Set<string>()
      for (const moment of life.moments) {
        const event = run.events[moment.n]
        assert.equal(event.n, moment.n)
        assert.equal(event.year, moment.year, `${who}: ${moment.text}`)
        assert.equal(moment.age, moment.year - person.born)
        assert.ok(moment.year >= before.year && moment.n > before.n && moment.year <= life.last.year, `${who}: ${moment.year} is in order`)
        assert.ok(moment.text.length > 8 && !/undefined|NaN|\{|\bnull\b/.test(`${moment.text} ${moment.how} ${moment.you} ${moment.turn}`), `${who}: ${moment.text} ${moment.how} ${moment.you} ${moment.turn}`)
        if (moment.you) assert.ok(!lines.has(moment.you), `${who} says twice: ${moment.you}`)
        lines.add(moment.you)
        const follow = (causes: Cause[], effect: number): void => causes.forEach((cause) => { assert.equal(run.events[cause.n].year, cause.year); assert.ok(run.events[effect].because.includes(cause.n)); follow(cause.because, cause.n) })
        follow(moment.because, moment.n)
        // Every fact it opens to exists: in the facts of a country or of the world, or in the odds.
        for (const ref of moment.facts.filter((ref) => ref.kept === 'facts')) assert.ok(loadFacts({ file: ref.file })[ref.id]?.today, `${ref.file} ${ref.id}`)
        before = { year: moment.year, n: moment.n }
      }
      assert.equal(life.three.length, Math.min(3, life.moments.length))
      assert.ok(life.three.every((n) => life.moments.some((moment) => moment.n === n)))
      assert.ok(life.gist.length > 0 && life.last.text.length > 0)
    }
  }
  assert.notDeepEqual(live({ person: people[0], run: runs[0] }).moments, live({ person: people[0], run: runs[1] }).moments)
})

test('sentences written for a country come before the general ones', () => {
  const both = ['{year}: first sentence. The rest of it.', '{year}: first sentence. The rest of it.']
  const local = Object.fromEntries(told.map((iso3): [string, Local] => [iso3, { coup: both, uprising: both, falls: both, rises: both, slump: both, rivals: {}, threads: Object.fromEntries(Object.keys(words.threads).filter((id) => id.startsWith(iso3)).map((id) => [id, 'A written story. It ended.'])), divides: Object.fromEntries(Object.keys(words.divides).filter((id) => id.startsWith(iso3)).map((id) => [id, { title: 'The Written War', over: `the written matter of ${id}`, war: both, fight: 'A written fight.', peace: 'A written peace.', fades: 'A written end.' }])) }]))
  // Any future will do that holds both a civil war and a story in one country of the files, within one life.
  const holds = ({ run, iso3 }: { run: Century; iso3: string }): boolean => { const types = live({ person: { born: 2015, iso3: iso3 }, run: run }).moments.map((moment) => run.events[moment.n]).filter((event) => event.places[0] === iso3).map(({ type }) => type); return types.includes('thread') && types.some((type) => type === 'war-start' || type === 'conflict-rise') }
  const fits = (run: Century): string | undefined => told.find((iso3) => run.events.some((event) => event.type === 'war-start' && event.places[0] === iso3 && event.about !== undefined && event.year > 2030 && event.year < 2060) && run.events.some((event) => event.type === 'thread' && event.places[0] === iso3 && event.year > 2060) && holds({ run: run, iso3: iso3 }))
  const [run, iso3] = runs.concat([1, 2, 3, 4, 5, 6].map((seed) => century({ setup: setup, seed: seed, to: 2100 }))).flatMap((run): [Century, string][] => { const iso3 = fits(run); return iso3 ? [[run, iso3]] : [] })[0]
  const person: Person = { born: 2015, iso3: iso3 }
  const changed = lifeOf({ person: person, century: run, setup: setup, words: { ...words, local: local } as Words })
  const war = changed.moments.find((moment) => ['war-start', 'conflict-rise'].includes(run.events[moment.n].type) && run.events[moment.n].places[0] === iso3)
  assert.ok(war, `future ${run.seed} holds a war in ${iso3}`)
  assert.match(war.text, /over the written matter/)
  assert.equal(war.how, `${war.year}: first sentence. The rest of it.`)
  const story = changed.moments.find((moment) => run.events[moment.n].type === 'thread' && run.events[moment.n].places[0] === iso3)
  assert.ok(story, `future ${run.seed} holds a story of ${iso3}`)
  assert.deepEqual([story.text, story.how], ['A written story.', 'It ended.'])
  // The words change what is said of a life and never what is in it.
  assert.deepEqual(changed.moments.map((moment) => moment.n), live({ person: person, run: run }).moments.map((moment) => moment.n))
})

test('every country has its odds, with or without a file of its own', () => {
  assert.ok(oddsFiles().length > 150 && Object.keys(loadWorldOdds()).every((id) => id.startsWith('shortage:') || ['warming', 'pace', 'escape', 'engineered'].includes(id)))
  for (const { iso3 } of people) {
    const odds = loadOdds({ iso3: iso3 })
    assert.equal(odds.income.length, odds.years.length)
    for (const range of [...odds.income, ...odds.life, ...odds.well]) assert.ok(range[0] <= range[1] && range[1] <= range[2])
    for (const { kind, name } of countedIn({ odds: odds })) {
      const shares = odds.ever[kind]
      assert.ok(name.length > 0 && shares.length === odds.years.length)
      assert.ok(shares.every((share, k) => share >= 0 && share <= 1 && (k === 0 || share >= shares[k - 1])), `${iso3} ${kind} only grows`)
    }
    assert.equal(readAt({ years: odds.years, values: odds.years, year: 2047 }), 2047)
  }
  assert.deepEqual(agesAhead({ born: 1991, years: [2025, 2100] }), [60, 80])
  assert.deepEqual(agesAhead({ born: 1950, years: [2025, 2100] }), [80, 90])
})
