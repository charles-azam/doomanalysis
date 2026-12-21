import assert from 'node:assert/strict'
import test from 'node:test'
import { book, profiles } from '../src/data/atlas/society/books.ts'
import {
  annualCell,
  lebanonIdps,
  disasterScale,
  displacementFilter,
  hazardMatches,
  hazards,
  hazardTotals,
  type HazardBook,
  type HazardProfile,
  type InternalIndex,
  type Hazard,
} from '../src/model/society/displacement.ts'
import { GET as lebanonBook } from '../src/pages/atlas/relations/lebanon.json.ts'
import { GET as symbols } from '../src/pages/atlas/society/displacement.json.ts'
import { GET as events, getStaticPaths } from '../src/pages/atlas/society/hazards/[id].json.ts'

const filters = (values: string) => displacementFilter(new URLSearchParams(values))
const raw = book<HazardBook>({ name: 'hazards' })

test('hazards force the correct source years, with missing reports and rates independent', () => {
  const data: InternalIndex = {
    names: {},
    rows: { X: [[2024, null, 0, null, 1300]] },
    populations: { X: [1000] },
    years: [2024],
    archived: {},
  }
  const sample = (values: string) => annualCell({ data, id: 'X', filter: filters('displacedYear=2024&' + values) })
  assert.equal(sample('measure=moves&displacedUnit=rate').value, 1300)
  assert.equal(sample('measure=people').count, 0)
  assert.equal(sample('measure=people&cause=conflict').count, undefined)
  assert.equal(sample('hazard=storm').count, undefined)
  assert.equal(annualCell({ data, id: 'Y', filter: filters('') }).value, undefined)
  assert.deepEqual(filters('hazard=flood&measure=people&cause=conflict&displacedYear=2025'), {
    cause: 'disaster',
    measure: 'moves',
    year: 2024,
    hazard: 'flood',
    rate: false,
  })
  assert.equal(filters('hazard=constructor&displacedYear=-10').year, 2025)
  assert.equal(filters('hazard=constructor').hazard, undefined)
  assert.throws(() => hazardTotals({ X: { 2024: [[1, 'Test', '2024-01-01', 'Weather', 'Invented', '', 1]] } }))
})

test('all 2,503 IDMC annual rows use separate causes, stocks and movements', async () => {
  const data = (await symbols().json()) as InternalIndex
  assert.equal(Object.keys(data.rows).length, 214)
  assert.equal(Object.values(data.rows).flat().length, 2503)
  assert.deepEqual(
    data.years,
    Array.from({ length: 18 }, (_, i) => 2008 + i),
  )
  const totals = [0, 0, 0, 0]
  for (const [id, rows] of Object.entries(data.rows)) {
    assert.equal(new Set(rows.map((r) => r[0])).size, rows.length)
    assert.equal(data.populations[id].length, data.years.length)
    for (const [year, ...items] of rows) {
      for (const [i, n] of items.entries()) {
        if (n == null) continue
        assert.ok(n >= 0 && Number.isInteger(n))
        if (year === 2025) totals[i] += n
      }
    }
  }
  assert.deepEqual(totals, [68848455, 13627090, 32436936, 29911543])
  const local = (id: string, q: string) => annualCell({ data, id, filter: filters(q) })
  assert.equal(local('LBN', 'cause=conflict&measure=people&displacedYear=2024').count, 984514)
  assert.equal(local('LBN', 'cause=conflict&measure=moves&displacedYear=2024').count, 1055662)
  assert.equal(local('SDN', 'cause=conflict&measure=people').count, 9116896)
  assert.equal(local('SDN', 'cause=disaster&measure=people').count, 0)
  assert.equal(local('FRA', 'cause=conflict&measure=people').count, undefined)
  assert.equal(local('VUT', 'displacedYear=2015').count, 600250)
  assert.ok(local('VUT', 'displacedYear=2015&displacedUnit=rate').value! > 1000)
  assert.equal(disasterScale(true).ticks.at(-1)?.value, 2500)
})

test('the 22,119 archived rows remain separate from the later series and retain reporting years', async () => {
  const data = (await symbols().json()) as InternalIndex
  assert.equal(Object.keys(raw).length, 211)
  assert.equal(getStaticPaths().length, profiles().length)
  let rows = 0,
    moved = 0,
    differentYear = 0,
    revised = 0
  const ids = new Set<number>()
  for (const [country, profile] of Object.entries(raw)) {
    for (const [year, events] of Object.entries(profile)) {
      const sums = data.archived[country][Number(year)]
      assert.equal(
        sums.all,
        events.reduce((s, row) => s + row[0], 0),
      )
      assert.equal(
        Object.entries(sums)
          .filter(([k]) => k !== 'all')
          .reduce((s, [, v]) => s + v!, 0),
        sums.all,
      )
      if (sums.all !== data.rows[country]?.find((r) => r[0] === Number(year))?.[4]) revised++
      for (const [count, title, date, group, kind, , line] of events) {
        assert.ok(count > 0 && title && group && kind)
        assert.ok(!ids.has(line))
        ids.add(line)
        rows++
        moved += count
        if (!date.startsWith(year)) differentYear++
      }
    }
  }
  assert.equal(rows, 22119)
  assert.equal(moved, 448583621)
  assert.equal(differentYear, 17)
  assert.equal(revised, 661)
  assert.equal(data.archived.USA[2024].all, 11000527)
  assert.equal(annualCell({ data, id: 'USA', filter: filters('displacedYear=2024') }).count, 11003215)
})

test('a map selection reconciles with the local event list and the matching population base', async () => {
  const data = (await symbols().json()) as InternalIndex
  const profile = (await events({ params: { id: 'PAK' } }).json()) as HazardProfile
  const filter = filters('hazard=flood&displacedYear=2022&displacedUnit=rate')
  const cell = annualCell({ data, id: 'PAK', filter })
  assert.equal(cell.count, 8163898)
  assert.equal(cell.current, 8168491)
  assert.equal(cell.population, 243700667)
  assert.ok(Math.abs(cell.value! - (1000 * 8163898) / 243700667) < 1e-8)
  assert.equal(profile[2022].length, 17)
  for (const hazard of Object.keys(hazards) as Hazard[]) {
    const matches = hazardMatches({ year: 2022, events: profile, hazard })
    assert.equal(matches.reduce((n, r) => n + r[0], 0) || undefined, data.archived.PAK[2022][hazard])
  }
})

test('Lebanon keeps each published year-end estimate and treats returns as a separate movement series', async () => {
  const data = (await symbols().json()) as InternalIndex
  const nation = (await lebanonBook().json()) as { internal: Record<number, number> }
  for (const obs of lebanonIdps) {
    const filter = filters('cause=conflict&measure=people&displacedYear=' + obs.year)
    assert.equal(annualCell({ data, id: 'LBN', filter }).count, obs.idmc)
    assert.equal(nation.internal[obs.year], obs.unhcr)
  }
  const [a, b] = lebanonIdps
  assert.equal(a.idmc - a.unhcr, a.returned)
  assert.equal(b.idmc - b.unhcr, 0)
  assert.ok(b.returned > 0)
})
