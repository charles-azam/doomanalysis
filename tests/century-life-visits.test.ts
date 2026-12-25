import assert from 'node:assert/strict'
import test from 'node:test'
import { century } from '../src/model/century/engine.ts'
import { freshLife, lifeOf, sentencesIn, shapesOf, type Life } from '../src/model/century/life.ts'
import { loadOdds } from '../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import type { Century } from '../src/model/century/setup.ts'

/** What one visitor reads who asks for life after life in one country: no sentence twice in the first twelve, and how many come back over thirty. */
const setup = loadSetup({ from: 2025 }), words = loadWords()
/** FROM=1500 reads the lives of other futures than the first. */
const from = Number(process.env.FROM ?? 100)
const countries = ['FRA', 'USA', 'COL', 'IND', 'NGA', 'DEU', 'GBR', 'BRA'], visits = 30, first = 12
const runs = new Map<number, Century>()
const runOf = (seed: number): Century => { const known = runs.get(seed) ?? century({ setup: setup, seed: seed, to: 2100 }); runs.set(seed, known); return known }

test('a visitor who asks for one life after another reads no sentence twice', () => {
  const faults: string[] = [], again = new Map<string, number>()
  let read = 0, repeated = 0, plainRepeated = 0
  for (const [at, iso3] of countries.entries()) {
    const met = new Set<string>(), known = new Set<string>(), plainly = new Set<string>(), odds = loadOdds({ iso3: iso3 })
    let told = 0, twice = 0, alike = 0
    const bare = { early: 0, late: 0, all: 0 }
    for (let k = 0; k < visits; k++) {
      // Another future each time, and now and then somebody else's year of birth.
      const born = [1991, 1991, 1991, 1964, 1991, 2008][k % 6], asked = { person: { born: born, iso3: iso3 }, century: runOf(from + ((at * 7 + k * 37) % 260)), setup: setup, words: words, odds: odds }
      const life: Life = freshLife({ ...asked, seen: { lives: k, has: (sentence) => known.has(sentence) } })
      assert.deepEqual(lifeOf({ ...asked, telling: life.telling }), life, 'the link opens the same life')
      const sentences = sentencesIn({ life: life }), silent = life.moments.filter((moment) => `${moment.how}${moment.you}${moment.turn}` === '').length
      if (k < first) { bare.early += silent; bare.all += life.moments.length } else bare.late += silent
      for (const sentence of sentences) {
        told++
        if (!met.has(sentence)) continue
        twice++
        again.set(sentence, (again.get(sentence) ?? 0) + 1)
        // That somebody died, and how old they were, is a plain fact, and two futures can hold the same one.
        if (k < first && !/^Your .* died that year, at \d+\.$/.test(sentence)) faults.push(`${iso3}, life ${k + 1}: ${sentence}`)
      }
      if (k < first) alike += shapesOf({ life: life }).filter((shape) => known.has(shape)).length
      for (const sentence of sentences) { met.add(sentence); known.add(sentence) }
      for (const shape of shapesOf({ life: life })) known.add(shape)
      for (const sentence of sentencesIn({ life: lifeOf(asked) })) { if (plainly.has(sentence)) plainRepeated++; plainly.add(sentence) }
    }
    read += told
    repeated += twice
    console.log(`${iso3}: over ${visits} lives ${((100 * twice) / told).toFixed(1)}% of ${told} sentences had been read before; in the first ${first}, ${alike} differed only in their numbers, and ${bare.early} of ${bare.all} entries had nothing beside the news`)
  }
  console.log(`all: ${((100 * repeated) / read).toFixed(1)}% with the memory of the page, ${((100 * plainRepeated) / read).toFixed(1)}% without it`)
  if (process.env.LIVES === 'report') console.log(`${faults.length} in the first ${first} lives\n  ${faults.join('\n  ')}\nMost often:\n  ${[...again].sort((a, b) => b[1] - a[1]).slice(0, 60).map(([sentence, times]) => `${times} ${sentence}`).join('\n  ')}`)
  assert.deepEqual(faults, [])
})
