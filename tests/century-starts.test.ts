import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { century } from '../src/model/century/engine.ts'
import { incomesOf } from '../src/model/century/incomes.ts'
import { loadSetup } from '../src/model/century/load.ts'
import { middleIncome } from '../src/model/century/life.ts'
import type { History } from '../src/model/century/replay.ts'
import type { Start, StartCountry } from '../src/model/century/setup.ts'

const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as T
const starts = [1980, 1985, 1990, 1995, 2000, 2005, 2010, 2025].map((year) => read<Start>(`starts/${year}`))
const history = read<History>('history')
/** The average income of households, on the curve that goes with the middle one, as a share of output per person. */
const part = (entry: StartCountry): number => {
  const { mu, spread } = incomesOf({ entry: entry })
  return (365 * Math.exp(mu + spread ** 2 / 2)) / entry.gdp
}

test('The starts: nothing is filled in silence, and what is filled is believable', () => {
  // A made-up country first: with a Gini index of 38 the average is 1.28 times the middle, so $20 a day is $9,337 a year.
  const made = { gini: 38, median: 20, gdp: 18_674 } as StartCountry
  assert.ok(Math.abs(part(made) - 0.5) < 0.005, String(part(made)))
  assert.ok(Math.abs(part({ ...made, median: null }) - 0.55) < 1e-9, 'before the first surveys, 55% of output')

  for (const start of starts) {
    const at = new Map(start.countries.map((country) => [country.iso3, country]))
    const of = (iso3: string): StartCountry => at.get(iso3)!
    const filled = (what: string): string[] => start.filled.filter((entry) => entry.what === what).flatMap((entry) => entry.places)
    assert.equal(start.countries.length, 177)

    // No country stands at the income of the middle one because it had none of its own. One country is the middle itself.
    const incomes = start.countries.map((country) => country.gdp).sort((a, b) => a - b)
    const middle = incomes.filter((income) => income === incomes[88]).length
    for (const iso3 of filled('gdp')) assert.ok(of(iso3).gdp !== incomes[88] || middle === 1, `${start.year}: ${iso3} at the median income`)
    assert.ok(middle <= 2, `${start.year}: several countries at the median income`)
    for (const [iso3, low, high] of [['SSD', 800, 4000], ['ERI', 1200, 3000]] as const) assert.ok(of(iso3).gdp > low && of(iso3).gdp < high, `${start.year}: ${iso3} at ${of(iso3).gdp}`)

    // Democracy: no typed default, and every place V-Dem does not score is named.
    for (const country of start.countries) assert.ok(country.libdem !== 0.3 || history.countries[country.iso3].libdem[start.year - history.from] === 0.3, `${start.year}: ${country.name}`)
    for (const iso3 of ['BHS', 'BLZ', 'BRN', 'PRI']) assert.ok(filled('libdem').includes(iso3), `${start.year}: ${iso3} is judged and says so`)
    assert.ok(of('BRN').libdem < 0.15 && of('BHS').libdem > 0.4, `${start.year}: a monarchy without elections and a democracy`)

    // Whatever the engine would replace by a number of its own is on the list, once and with its reason.
    for (const what of ['gini', 'median', 'debt', 'co2', 'cleanPower', 'change'] as const) {
      for (const country of start.countries) if (country[what] === null) assert.ok(filled(what).includes(country.iso3), `${start.year}: ${what} of ${country.name}`)
    }
    for (const entry of start.filled) {
      assert.ok(entry.how.length > 10 && entry.places.length > 0 && entry.places.every((iso3) => at.has(iso3)), `${start.year}: ${entry.what}`)
    }
    for (const what of new Set(start.filled.map((entry) => entry.what))) assert.equal(new Set(filled(what)).size, filled(what).length, `${start.year}: ${what} is explained once for each place`)

    // The lowest are surveys: Eswatini in 1995 and Uzbekistan in 2010 stand at 0.12.
    for (const country of start.countries) assert.ok(part(country) >= 0.12 && part(country) <= 1, `${start.year}: households of ${country.name} have ${part(country).toFixed(2)} of output`)
  }

  // The start of today.
  const now = new Map(starts.at(-1)!.countries.map((country) => [country.iso3, country]))
  const today = (iso3: string): StartCountry => now.get(iso3)!
  const middle = (iso3: string): number => middleIncome({ entry: today(iso3), gdp: today(iso3).gdp })
  assert.ok(middle('COL') > middle('VEN'), 'Colombia is already richer than Venezuela')
  assert.ok(middle('SSD') < middle('KEN') && middle('KEN') < middle('ZAF'), 'South Sudan, Kenya, South Africa')

  // The war in Gaza is Palestine’s, the fighting with Hezbollah Lebanon’s, and Israel is not charged with either.
  const fought = (iso3: string, year: number): number => history.countries[iso3].civil[year - history.from]!
  assert.deepEqual([today('PSE').civil, today('LBN').civil, today('ISR').civil], [2, 1, 0])
  assert.ok(today('PSE').battle! > 10_000 && today('ISR').battle === 0)
  assert.ok(today('PSE').past > 0.5 && today('ISR').past < 0.15 && today('PSE').quiet === 1)
  assert.deepEqual([2002, 2014, 2023].map((year) => fought('PSE', year)), [1, 2, 2])
  assert.deepEqual([2002, 2006, 2014, 2023].map((year) => fought('ISR', year)), [0, 0, 0, 0])
  assert.equal(fought('LBN', 2006), 2)
  assert.deepEqual(starts.map((start) => start.countries.find((country) => country.iso3 === 'PSE')!.since), [2012, 2012, 2012, 2012, 2012, 2012, 2012, undefined])
})

test('2026: the count of UCDP says how hard each country fights, and its file which quarrel it is', () => {
  const setup = loadSetup({ from: 2025 }), run = century({ setup: setup, seed: 1, to: 2027, quiet: true }), count = run.ids.length
  const at = ({ iso3, year }: { iso3: string; year: number }): number => run.series.civil[(year - 2025) * count + run.ids.indexOf(iso3)]
  const level = (iso3: string): number => { const worst = ((setup.seen!.inside[iso3]?.worst ?? 0) * 12) / 11; return worst >= 1000 ? 2 : worst >= 25 ? 1 : 0 }
  for (const iso3 of run.ids) {
    const [now, seen] = [at({ iso3: iso3, year: 2026 }), level(iso3)]
    assert.equal(now, seen, `${iso3}: ${seen} by the count, ${now} in the engine`)
    // At rung 3 there is violence without a front: the Islamic State in Russia, 29 dead.
    if (now > 0) assert.ok(setup.casts[iso3].divides.some((divide) => divide.rung >= 3 && !divide.away), `${iso3} is at war and its file shows no violence`)
  }
  // The war in the south of Lebanon and the Islamic State in Iraq go on. The PKK has laid down its arms, and in Haiti 317 deaths were counted.
  assert.deepEqual(['LBN', 'IRQ', 'TUR', 'YEM', 'HTI'].map((iso3) => at({ iso3: iso3, year: 2026 })), [2, 1, 0, 2, 1])
})
