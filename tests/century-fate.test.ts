import assert from 'node:assert/strict'
import test from 'node:test'
import { century } from '../src/model/century/engine.ts'
import { fateFor, fateOf, sinceFor, tableOf, tooYoung, type Cause, type Fate } from '../src/model/century/fate.ts'
import { circleOf, lifeOf, type Life } from '../src/model/century/life.ts'
import { loadOdds } from '../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import type { Century } from '../src/model/century/setup.ts'
import { centuryWithout, setupWithout } from '../src/model/century/without.ts'

/** Deaths are drawn from the risks of the run. These tests draw a great many and hold them against the run itself, then read how the lives that end early are told. */
const setup = loadSetup({ from: 2025 }), words = loadWords()
const runs = new Map<number, Century>()
const run = (seed: number): Century => { const made = runs.get(seed) ?? century({ setup: setup, seed: seed, to: 2100 }); runs.set(seed, made); return made }
const drawn = ({ born, iso3, seed, count }: { born: number; iso3: string; seed: number; count: number }): Fate[] => {
  const all = run(seed), since = sinceFor({ born: born, century: all })
  return Array.from({ length: count }, (_, k) => fateOf({ name: `test ${k}`, who: { born: born, iso3: iso3 }, century: all, setup: setup, since: since }))
}
const tell = ({ born, iso3, seed }: { born: number; iso3: string; seed: number }): Life => lifeOf({ person: { born: born, iso3: iso3 }, century: run(seed), setup: setup, words: words, odds: loadOdds({ iso3: iso3 }), telling: '0' })
const births: [string, number, number][] = [['FRA', 1994, 366], ['NGA', 1981, 366], ['UKR', 1980, 7], ['SDN', 1998, 9], ['YEM', 2019, 1234], ['IND', 2031, 48], ['USA', 1950, 1111], ['MMR', 1998, 77]]

test('five thousand drawn deaths give back the average age of the life table, and the share killed that the record gives', () => {
  const count = 5000
  for (const [iso3, born, seed] of births) {
    const all = run(seed), since = sinceFor({ born: born, century: all }), table = tableOf({ who: { born: born, iso3: iso3 }, century: all, setup: setup, since: since }), fates = drawn({ born: born, iso3: iso3, seed: seed, count: count }), at = `${iso3} ${born} in ${seed}`
    // Whoever dies in a year has lived half of it on average, on both sides.
    const mean = fates.reduce((sum, { age }) => sum + age, 0) / count
    assert.ok(Math.abs(mean - table.mean) < 0.5, `${at}: ${mean.toFixed(2)} drawn, ${table.mean.toFixed(2)} in the table`)
    // The share killed, from the yearly record alone: those still alive, times the part of the country killed that year.
    const n = all.ids.length, i = all.ids.indexOf(iso3)
    let killed = 0
    for (let year = since; year <= all.to; year++) { const k = (year - all.from) * n + i, dead = all.series.killed[k]; killed += (1 - table.younger(year - born)) * (dead / (all.series.pop[k] + dead)) }
    const share = fates.filter(({ cause }) => cause !== 'illness').length / count
    assert.ok(Math.abs(share - killed) <= 3 * Math.sqrt((killed * (1 - killed)) / count) + 1e-3, `${at}: ${(100 * share).toFixed(2)} in a hundred killed, ${(100 * killed).toFixed(2)} in the record`)
  }
})

test('the table by age is the one that gives the life expectancy and the child deaths of the run', () => {
  /** Life expectancy in years, from the risks of one year, worked out here on its own from the table of the engine. */
  const survivors = ({ life, child }: { life: number; child: number }): number[] => {
    const risksAt = (level: number): number[] => setup.people.mortality.map(([q, l, k], group) => Math.min(1.2, group === 0 ? -Math.log(1 - child / 1000) / 5 : Math.exp(q * level * level + l * level + k)))
    const lasts = (risks: number[]): number => { let alive = 1, years = 0; for (let age = 0; age < 200; age++) { const next = alive * Math.exp(-risks[Math.min(20, Math.floor(age / 5))]); years += age < 5 ? next + 0.24 * (alive - next) : (alive + next) / 2; alive = next } return years }
    let low = -4.5, high = 5
    for (let round = 0; round < 50; round++) { const middle = (low + high) / 2; if (lasts(risksAt(middle)) < life) low = middle; else high = middle }
    return risksAt(low)
  }
  for (const [iso3, born, seed] of [['NOR', 1990, 9694], ['JPN', 1970, 48], ['ZMB', 2005, 1051], ['BRA', 2030, 48]] as const) {
    const all = run(seed), n = all.ids.length, i = all.ids.indexOf(iso3), since = sinceFor({ born: born, century: all })
    let alive = 1, mean = since - born, struck = 0
    for (let year = since; year - born < 130; year++) {
      const k = (Math.min(all.to, year) - all.from) * n + i, risks = survivors({ life: all.series.life[k], child: all.series.child[k] }), dead = year > all.to ? 0 : all.series.killed[k] / all.series.pop[k]
      struck += dead
      alive *= Math.exp(-risks[Math.min(20, Math.floor((year - born) / 5))])
      mean += alive
    }
    const table = tableOf({ who: { born: born, iso3: iso3 }, century: all, setup: setup, since: since })
    assert.ok(Math.abs(table.mean - mean) < 0.3 + 60 * struck, `${iso3} ${born} in ${seed}: ${table.mean.toFixed(2)} and ${mean.toFixed(2)}`)
  }
})

test('one birth in one future has one death, on every page, and without the event that brought it another', () => {
  let longer = 0, moved = 0
  for (const [iso3, born, seed] of births) {
    const who = { born: born, iso3: iso3 }, all = run(seed), fate = fateFor({ who: who, century: all, setup: setup }), again = fateFor({ who: who, century: century({ setup: setup, seed: seed, to: 2100 }), setup: setup }), life = tell({ born: born, iso3: iso3, seed: seed })
    assert.deepEqual([again.year, again.cause], [fate.year, fate.cause])
    if (fate.within && fate.age >= tooYoung) assert.deepEqual([life.last.year, life.last.age, life.last.why], [fate.year, fate.age, 'dies'])
    assert.ok(fate.year >= 2027, 'whoever types a year of birth is alive today')
    // Whoever is killed by an event is not killed by it where it does not happen.
    if (fate.event === null) continue
    const key = fate.event.key, without = century({ setup: setup, seed: seed, to: 2100, removed: new Set([key]), scales: all.scales }), then = fateFor({ who: who, century: without, setup: setupWithout({ setup: setup, removed: [key] }) })
    moved++
    if (then.year > fate.year) longer++
    assert.ok(!(then.year === fate.year && then.event?.key === key), `${iso3} ${born} in ${seed} dies of what did not happen`)
  }
  assert.ok(moved === 0 || longer > 0)
})

const light = /\b(jokes?|laughed|socks|cake|bicycles?|recipe|shoes|hat)\b/i
test('nobody dies sooner of an ordinary illness because a war ended', () => {
  let sooner = 0, all = 0
  for (const [iso3, key] of [['UKR', 'open:RUS-UKR'], ['RUS', 'open:RUS-UKR'], ['SDN', 'open:SDN']] as const) for (const seed of [7, 48, 1111]) {
    const before = run(seed), after = centuryWithout({ setup: setup, seed: seed, removed: [key], scales: before.scales })
    // The luck of a birth stays the same. Only what the rest of the century does otherwise can still cost it a year.
    for (let born = 1940; born <= 2020; born += 2) { const who = { born: born, iso3: iso3 }; all++; sooner += Number(fateFor({ who: who, century: after, setup: setup }).year < fateFor({ who: who, century: before, setup: setup }).year) }
  }
  assert.ok(sooner <= 0.02 * all, `${sooner} of ${all} die sooner`)
})

test('an early death is told in few words with the cause that the record has, nobody dies as a child on the page, and somebody lives on to tell the rest', () => {
  const seen: Partial<Record<Cause, number>> = {}
  let early = 0, children = 0, told = 0
  for (const seed of [7, 9, 77, 366]) for (const iso3 of ['UKR', 'SDN', 'YEM', 'MMR', 'PAK', 'NGA', 'COD', 'FRA', 'HTI']) for (let born = 1972; born <= 2034; born += 3) {
    const life = tell({ born: born, iso3: iso3, seed: seed }), { last, fate, after } = life, all = run(seed), at = `${iso3} ${born} in ${seed}`
    if (last.why === 'dies a child') {
      children++
      assert.deepEqual([life.moments.length, life.own.length, after, life.first.text === last.text], [0, 0, null, true], at)
      assert.match(last.text, /^In this future you do not live to be sixteen\. /, at)
      continue
    }
    for (const { text } of life.own) { const age = /\b(?:died that year, at|(?:He|She) was|They were) (\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/.exec(text); if (age && /died|killed/.test(text)) assert.ok(Number(age[1]) >= tooYoung, `${at}: ${text}`) }
    if (last.why !== 'dies' || fate === null) continue
    told++
    assert.ok(last.age === last.year - born && last.age >= tooYoung, at)
    const { cause } = fate, table = tableOf({ who: { born: born, iso3: iso3 }, century: all, setup: setup, since: sinceFor({ born: born, century: all }) })
    assert.ok(last.others.includes(`half live past ${table.half} `), `${at}: ${last.others}`)
    if (cause !== 'illness') {
      seen[cause] = (seen[cause] ?? 0) + 1
      early++
      assert.match(last.text, { war: /\b(war|fighting)\b/, epidemic: /\bepidemic\b/, famine: /\bfamine\b/, winter: /\bhunger\b/, bomb: /\bbombs\b/, disaster: /\b(earthquake|flood|eruption|storm|tsunami|disaster)\b/, machines: /\bescaped\b/ }[cause], `${at}: ${last.text}`)
      assert.ok(last.text.length < 130 && !light.test(last.text), `${at}: ${last.text}`)
      for (const moment of life.moments.filter(({ year }) => year === last.year)) assert.equal(moment.you + moment.turn, '', `${at}: ${moment.you} ${moment.turn}`)
    }
    if (after === null) { assert.ok(all.to - last.year < 8 || all.stopped !== null, `${at} leaves the rest untold`); continue }
    assert.ok(after.lines.every(({ n, year }) => year > last.year && all.events[n].year === year), at)
    const witness = after.who === null ? undefined : circleOf({ person: { born: born, iso3: iso3 }, century: all, setup: setup }).find(({ role }) => role === after.who)
    if (witness) assert.ok((!witness.fate.within || witness.fate.year >= after.close.year) && after.close.year - witness.born === after.close.age, `${at}: ${after.close.text}`)
  }
  assert.ok(told > 200 && early >= 5 && children >= 5, JSON.stringify({ told: told, early: early, children: children, seen: seen }))
})

test('the sister or brother and the friend named at the start come back in every long life, and twice in most', () => {
  let lives = 0, once = 0, twice = 0
  for (const seed of [7, 48, 366, 1111]) for (const iso3 of ['FRA', 'KOR', 'BRA', 'IND', 'KEN']) for (const born of [1968, 1985, 1999]) {
    const life = tell({ born: born, iso3: iso3, seed: seed }), { sibling, friend } = life.cast ?? {}
    if (life.last.age < 70 || !sibling || !friend) continue
    lives++
    const lines = [...life.own.map(({ text }) => text), ...life.moments.flatMap(({ you, turn }) => [you, turn]), life.last.text], named = (word: string): number => lines.filter((text) => new RegExp(`\\b${word}\\b`).test(text)).length
    const least = Math.min(named(sibling.word), named(friend.called))
    once += Number(least >= 1)
    twice += Number(least >= 2)
  }
  assert.ok(lives > 20 && once / lives >= 0.95 && twice / lives >= 0.7, `${once} once and ${twice} twice of ${lives}`)
})
