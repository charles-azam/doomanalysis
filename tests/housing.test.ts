import test from 'node:test'
import assert from 'node:assert/strict'
import { places } from '../src/data/atlas/energy.ts'
import { behindShares, everySeries, housingHistory } from '../src/data/atlas/housing-history.ts'
import {
  construction,
  counts,
  coverage,
  firstYear,
  isChange,
  measureKeys,
  measures,
  median,
  months,
  observation,
  offices,
  own,
  rentGaps,
  roomGaps,
  salePrice,
  sources,
  trends,
} from '../src/model/housing.ts'

const ids = new Set(places.map((p) => p.id))
const close = (a: number, b: number, gap: number) => assert.ok(Math.abs(a - b) <= gap, a + ' against ' + b)

test('Housing measures keep their year, unit and definition, and leave gaps empty', () => {
  const expected = {
    price: 57,
    income: 36,
    rents: 36,
    rent: 41,
    burden: 34,
    crowd: 34,
    slum: 173,
    built: 21,
    jobs: 175,
    output: 209,
  }
  for (const key of measureKeys) {
    assert.equal(coverage(key).length, expected[key], key)
    assert.ok(measures[key].line.length > 20 && measures[key].source[1])
    const total = observation({ id: 'WLD', key })!
    assert.ok(Number.isFinite(total.value) && total.year >= 2024, key)
    for (const id of coverage(key)) {
      const { value, year } = observation({ id, key })!
      assert.ok(ids.has(id), id)
      assert.ok(year >= (key === 'rent' ? 2017 : 2022) && year <= 2025, key + ' ' + id)
      assert.ok(isChange(key) ? value > -100 && value < 400 : value >= 0 && value <= 100, key + ' ' + id)
    }
  }
  assert.equal(observation({ id: 'FRA', key: 'built' }), undefined)
  assert.equal(observation({ id: 'JPN', key: 'crowd' }), undefined)
  assert.deepEqual(observation({ id: 'GRC', key: 'burden' }), { value: 26.4, year: 2025 })
  // A figure on a country's own definition of a slum never enters the comparison.
  for (const id of Object.keys(own)) assert.equal(observation({ id, key: 'slum' }), undefined, id)
  for (const url of Object.values(sources)) assert.equal(new URL(url).protocol, 'https:')
})

test('The latest figure is the last point of its series, and a change starts from 2015', () => {
  for (const key of measureKeys) {
    if (key === 'rent') continue
    const group: Record<string, (number | null)[]> = everySeries[key]
    for (const id of coverage(key)) {
      const { value, year }: { value: number; year: number } = observation({ id, key })!
      const last = group[id][year - firstYear]!
      close(last - (isChange(key) ? 100 : 0), value, 0.011)
      if (isChange(key)) assert.equal(group[id][2015 - firstYear], 100, key + ' ' + id)
      for (const later of group[id].slice(year - firstYear + 1)) assert.equal(later, null, key + ' ' + id)
    }
  }
  const [price, income] = trends({ key: 'price', history: housingHistory({ id: 'FRA' }) })
  assert.deepEqual([price.metric, income.metric], ['price', 'income'])
  assert.equal(price.years.length, price.vals.length)
  assert.equal(price.years.at(-1), 2025)
  assert.deepEqual(trends({ key: 'price', history: {} }), [])
  assert.ok(!('rent' in everySeries))
})

test('Homes completed name what each office counts and rest on one population year', () => {
  assert.deepEqual(Object.keys(counts).sort(), Object.keys(offices).sort())
  assert.deepEqual(Object.keys(counts).sort(), coverage('built').sort())
  for (const [id, [year, homes]] of Object.entries(counts)) {
    const rate = observation({ id, key: 'built' })!
    assert.equal(rate.year, year)
    const people = (1000 * homes) / rate.value
    assert.ok(people > 1e6 && people < 4e8, id)
    assert.equal(new URL(offices[id][1]).protocol, 'https:')
  }
  // Statistics Austria publishes 5.3 dwellings per 1,000 inhabitants for the same year.
  close(observation({ id: 'AUT', key: 'built' })!.value, 5.3, 0.05)
  assert.equal(median([3, 1, 2]), 2)
  assert.equal(median([4, 1, 2, 3]), 2.5)
})

test('A share of the people comes with their number, for the same country and year', () => {
  const behind = behindShares()
  assert.deepEqual(Object.keys(behind).sort(), ['built', 'burden', 'crowd', 'jobs', 'slum'])
  for (const [key, least] of [['burden', 30], ['crowd', 30], ['slum', 160], ['jobs', 165], ['built', 15]] as const) {
    const rows = Object.entries(behind[key]!)
    assert.ok(rows.length >= least, key + ' ' + rows.length)
    for (const [id, people] of rows) assert.ok(Number.isInteger(people) && people >= 0, key + ' ' + id)
  }
  // France: 6.4% of 69 million people; India has more building workers than France has people.
  close(behind.burden!.FRA / 68.9e6, observation({ id: 'FRA', key: 'burden' })!.value / 100, 0.001)
  assert.ok(behind.jobs!.IND > 69e6)
  assert.equal(behind.built!.USA, counts.USA[1])
})

test('Income groups and the US cost survey add up', () => {
  for (const rows of [rentGaps, roomGaps]) {
    assert.equal(new Set(rows.map((r) => r.id)).size, rows.length)
    for (const { id, low, high, year } of rows) {
      assert.ok(ids.has(id) || id === 'OECD' || id === 'EU', id)
      assert.ok(low >= 0 && low <= 100 && high >= 0 && high <= 100 && year >= 2016 && year <= 2024, id)
    }
  }
  assert.ok(!roomGaps.some((r) => r.id === 'NZL'))
  for (const shares of [salePrice, construction])
    close(
      shares.reduce((sum, [, v]) => sum + v, 0),
      100,
      0.15,
    )
  close((100 * 428215) / 665298, salePrice[0][1], 0.05)
  assert.ok(months.every(([, v]) => v > 0 && v < 36))
})
