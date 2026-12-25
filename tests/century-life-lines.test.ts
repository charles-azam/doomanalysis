import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { century } from '../src/model/century/engine.ts'
import { presidents } from '../src/model/century/life-heads.ts'
import { leaving, rewrites } from '../src/model/century/life-leaving.ts'
import { dark, lifeOf, unasked, type Life } from '../src/model/century/life.ts'
import { loadOdds } from '../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'

const setup = loadSetup({ from: 2025 }), words = loadWords()
const leavingFile = JSON.parse(readFileSync(new URL('../src/data/century/leaving.json', import.meta.url), 'utf8')) as { countries: { iso3: string; law: string; life: { text: string; source: string }[] }[] }
const countries = ['FRA', 'SDN', 'NGA', 'IND', 'USA', 'UKR', 'GBR', 'PAK'], births = [1961, 1964, 1968, 1973, 1979, 1986, 1994, 2003, 2009], seeds = [366, 1111, 48]
const lives = seeds.flatMap((seed) => {
  const run = century({ setup: setup, seed: seed, to: 2100 })
  return countries.map((iso3) => ({ iso3: iso3, run: run, lives: births.map((born) => lifeOf({ person: { born: born, iso3: iso3 }, century: run, setup: setup, words: words, odds: loadOdds({ iso3: iso3 }) })) }))
})
/** What a life says of the reader and of nobody else: not the news, and not the bare fact that somebody died. */
const privately = (life: Life): string[] =>
  [...life.moments.map(({ you }) => you), ...life.own.map(({ text }) => text), life.quiet?.text ?? ''].flatMap((text) => text.split(/(?<=[.!?”])\s+(?=[A-Z“])/)).filter((text) => text.split(' ').length > 3 && !/^Your [^.]* (died|was killed) [^.]*\.$|^(He|She) was \d+\.$/.test(text))

test('two births in one country share no line of their own, and nobody reads one twice', () => {
  let pairs = 0, shared = 0, lines = 0
  const twice: string[] = []
  for (const { iso3, run, lives: here } of lives) {
    const said = here.map(privately)
    for (const [k, own] of said.entries()) {
      lines += own.length
      twice.push(...own.filter((line, at) => own.indexOf(line) !== at).map((line) => `${iso3} ${births[k]} in ${run.seed}: ${line}`))
      for (const other of said.slice(k + 1).filter((_, at) => births[k + 1 + at] - births[k] < 11)) { pairs++; shared += own.filter((line) => other.includes(line)).length }
    }
  }
  console.log(`${lines} private lines, ${shared} shared over ${pairs} pairs of births less than eleven years apart`)
  assert.deepEqual(twice, [])
  assert.ok(shared / pairs < 0.5, `${(shared / pairs).toFixed(2)} lines shared by two births`)
})

test('nothing of the reader’s own stands beside grave news', () => {
  const light = /raced|glasses|accordion|draughts|recipe|toothbrush|goat|haircut|scratch/
  let grave = 0
  const faults: string[] = []
  for (const { iso3, run, lives: here } of lives) for (const life of here) for (const moment of life.moments) {
    const type = run.events[moment.n].type
    if (!dark.test(`${moment.text} ${moment.how}`) && !['famine', 'nuclear-use'].includes(type)) continue
    grave++
    const own = life.own.filter(({ year, kind }) => year === moment.year && (kind === 'withSibling' || kind === 'withFriend')).map(({ text }) => text)
    for (const line of [unasked.has(type) ? moment.you : '', ...[moment.you, ...own].filter((text) => light.test(text))]) if (line !== '') faults.push(`${iso3} ${life.born} in ${life.seed}, ${moment.year}: ${moment.text} | ${line}`)
  }
  assert.ok(grave > 100)
  assert.deepEqual(faults, [])
})

test('a country that a prime minister governs has no president with another term', () => {
  const faults = lives.flatMap(({ iso3, lives: here }) => (presidents.has(iso3) ? [] : here.flatMap((life) => life.moments.filter(({ text, how }) => new RegExp(`president of ${words.names[iso3]}|limit on terms|another term`).test(`${text} ${how}`)).map(({ text }) => `${iso3} ${life.born}: ${text}`))))
  assert.deepEqual(faults, [])
})

test('what happens to somebody who leaves a religion is said once in a life, of somebody else, with its source, and only while the law of today can stand', () => {
  const laws = new Map(leavingFile.countries.map((country) => [country.iso3, country]))
  for (const [iso3, { text, source }] of Object.entries(leaving)) {
    const country = laws.get(iso3)
    assert.ok(country && country.law !== 'none' && country.life.some((line) => line.source === source), iso3)
    assert.match(text, /^(Somebody|A woman) you knew/)
  }
  let told = 0, asked = 0
  for (const seed of seeds) {
    const run = century({ setup: setup, seed: seed, to: 2100 })
    for (const iso3 of [...Object.keys(leaving), 'FRA', 'TUN']) for (const born of births) {
      const life = lifeOf({ person: { born: born, iso3: iso3 }, century: run, setup: setup, words: words, odds: loadOdds({ iso3: iso3 }) }), known = life.own.filter(({ kind }) => kind === 'known')
      asked++
      if (known.length === 0) continue
      told++
      const [{ year, age, text, source }] = known, about = `${iso3} ${born} in ${seed}, ${year}`
      assert.equal(known.length, 1, about)
      assert.deepEqual([text, source], [leaving[iso3].text, leaving[iso3].source], about)
      assert.ok(year >= 2027 && year <= 2030 && age >= 18, about)
      assert.ok(!life.moments.some((moment) => moment.year === year) && life.own.filter((own) => own.year === year).length === 1, `${about}: it stands alone`)
      assert.ok(!run.events.some((event) => event.year <= year && event.places.includes(iso3) && rewrites.has(event.type)), `${about}: the law may have changed`)
    }
  }
  console.log(`${told} of ${asked} lives hold a line on leaving a religion`)
  assert.ok(told > 20)
})
