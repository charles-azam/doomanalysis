import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  calendarScale,
  monthCode,
  monthColour,
  monthMove,
  markets,
  partnerList,
  peruSalesLink,
  readMonth,
  series,
  type Exports,
} from '../src/model/resources/peru.ts'
import { resourceLink } from '../src/model/resources/format.ts'
import type { SeaProfile } from '../src/model/resources/oceans.ts'

test('area ↔ fleet ↔ calendar deep links replace only selected parameters, keeping the country and time context', () => {
  const from = new URL('https://doomanalysis.com/planet/oceans/?country=PER&area=87&year=2023#grounds')
  const fleet = resourceLink({ from, section: 'fleet', values: { fish: 'catch', sample: 2023 } })
  const sea = resourceLink({ from: fleet, section: 'anchoveta', values: { anchovy: '2023-08', peru: 'temperature' } })
  assert.equal(from.hash, '#grounds')
  assert.equal(fleet.hash, '#fleet')
  assert.equal(sea.hash, '#anchoveta')
  assert.equal(sea.searchParams.get('area'), '87')
  assert.equal(sea.searchParams.get('country'), 'PER')
  const back = resourceLink({ from: sea, section: 'grounds', values: { year: 2024, area: '27', sample: null } })
  assert.equal(back.searchParams.get('area'), '27')
  assert.equal(back.searchParams.has('sample'), false)
  assert.equal(back.searchParams.get('anchovy'), '2023-08')
  assert.equal(resourceLink({ from: back, values: {} }).href, back.href)
})
test('every monthly selection round-trips, with keyboard stops and safe malformed dates', () => {
  for (let at = 0; at < 252; at++) assert.equal(readMonth(monthCode(at)), at)
  for (const invalid of ['2005-00', '2006-99', '2025-13', '2023-4', '2012-01x', '1992-03', '2e03-11', '', null])
    assert.equal(monthCode(readMonth(invalid)), '2023-08')
  assert.equal(monthMove({ index: 0, key: 'ArrowUp' }), 0)
  assert.equal(monthMove({ index: 251, key: 'ArrowDown' }), 251)
  assert.equal(monthMove({ index: 13, key: 'End' }), 23)
  assert.equal(monthMove({ index: 13, key: 'Home' }), 12)
  assert.equal(monthMove({ index: 13, key: 'ArrowRight' }), 14)
  assert.equal(monthMove({ index: 13, key: 'ArrowUp' }), 1)
  assert.equal(monthMove({ index: 13, key: 'Tab' }), undefined)
})
test('NOAA anomaly and BCRP volume colours retain exact zero and do not saturate below their legend edges', () => {
  assert.notEqual(
    monthColour({ mode: 'catch', reading: [0, 20, 0] }),
    monthColour({ mode: 'catch', reading: [1, 20, 0] }),
  )
  assert.equal(monthColour({ mode: 'catch', reading: [1_000_000, 20, 0] }), calendarScale('catch')[5][1])
  assert.equal(monthColour({ mode: 'temperature', reading: [0, 20, -1.05] }), calendarScale('temperature')[0][1])
  assert.equal(monthColour({ mode: 'temperature', reading: [0, 20, 2] }), calendarScale('temperature')[6][1])
  const values = series.flatMap((y) => y.months)
  assert.equal(values.length, 252)
  assert.deepEqual(values[readMonth(null)], [182636.271, 24.16, 3.3])
  assert.equal(Math.max(...values.map((s) => s[2])), 3.3)
  assert.equal(Math.min(...values.map((s) => s[2])), -1.9)
  assert.ok(
    values.every((x) => monthColour({ mode: 'catch', reading: x }) && monthColour({ mode: 'temperature', reading: x })),
  )
  for (let i = 0; i < 12; i++) {
    const baseline = series.map((y) => y.months[i][1] - y.months[i][2])
    assert.ok(Math.max(...baseline) - Math.min(...baseline) < 0.021)
  }
})
test('Peru annual industrial catch reconciles to 252 monthly observations, independently of FAO all uses', () => {
  const data = JSON.parse(
    gunzipSync(readFileSync('src/data/atlas/resources/ocean-details.json.gz')).toString(),
  ) as Record<string, SeaProfile>
  const peru = data.PER
  assert.deepEqual(
    Object.keys(peru.modes.catch!).filter((k) => k.startsWith('p')),
    ['p87'],
  )
  assert.equal(series.length, 21)
  for (const [i, y] of series.entries()) {
    assert.equal(y.year, 2005 + i)
    assert.equal(y.months.length, 12)
    assert.ok(Math.abs(y.months.reduce((sum, m) => sum + m[0], 0) - y.tonnes) < 0.007)
    assert.equal(y.fao, peru.modes.catch!.sVET[y.year - 1950])
  }
  assert.equal(series.at(-1)?.fao, undefined)
  assert.equal(series.at(-2)?.fao, 4731954.939)
  assert.equal(series.at(-2)?.tonnes, 4627197.549)
  assert.equal(series.at(-1)?.tonnes, 4613701.892)
})
test('seasonal limits, stock estimates, catch and percentages preserve independent rounding', () => {
  const seasons = series.flatMap((y) => y.seasons ?? [])
  assert.equal(seasons.length, 22)
  assert.deepEqual(series.find((r) => r.year === 2023)?.seasons?.[0], [6.2, 1.1, 21, 0.2])
  assert.deepEqual(series.at(-1)?.seasons, [
    [10.9, 3, 83, 2.5],
    [5.4, 1.6, 98, 1.6],
  ])
  for (const [biomass, quota, percent, fish] of seasons) {
    assert.ok(biomass > quota && fish <= quota)
    assert.ok((quota - 0.05) * (percent - 0.5) <= 100 * (fish + 0.05))
    assert.ok((quota + 0.05) * (percent + 0.5) >= 100 * (fish - 0.05))
  }
})
test('separate fishmeal and oil FOB accounts reconcile values, volumes and implied prices, 2012–25', () => {
  function check(rows: Exports) {
    for (const [value, tonnes, price] of rows) {
      assert.ok(value > 0 && tonnes > 0 && price > 0)
      assert.ok(Math.abs(value - tonnes * price) < 0.51 + tonnes * 0.0051 + price * 0.00051)
    }
  }
  for (const y of series) {
    if (y.year < 2012) {
      assert.equal(y.sales, undefined)
      continue
    }
    assert.ok(y.sales && y.monthlySales)
    check(y.sales)
    assert.equal(y.monthlySales.length, 12)
    y.monthlySales.forEach(check)
    for (const product of [0, 1])
      for (const field of [0, 1]) {
        const sum = y.monthlySales.reduce((a, m) => a + m[product][field], 0)
        assert.ok(Math.abs(y.sales[product][field] - sum) < (field === 0 ? 7 : 0.007))
      }
  }
  assert.deepEqual(series.at(-1)?.sales?.[0], [1857298430, 1272110.083, 1460.01])
})
test('BACI reconciles 201 named Peruvian export flows inside 9,024 bilateral records, preserving missing mass', () => {
  let totals = 0,
    world = 0
  for (const product of ['230120', '150420'] as const) {
    const years = markets[product]
    assert.deepEqual(
      years.map((r) => r.year),
      [2022, 2023, 2024],
    )
    for (const row of years) {
      const buyers = Object.values(row.buyers)
      assert.equal(
        buyers.reduce((sum, b) => sum + b[0], 0),
        row.peru,
      )
      assert.ok(
        buyers.every(
          ([value, tonnes, all]) => value <= all && all <= row.world && value > 0 && (tonnes === null || tonnes > 0),
        ),
      )
      world += row.flows
      totals += buyers.length
    }
  }
  assert.equal(totals, 201)
  assert.equal(world, 9024)
  assert.deepEqual(markets['150420'][0].buyers.EGY.slice(0, 2), [12, null])
  assert.equal(markets['230120'][1].world, 6274223576)
  assert.equal(markets['230120'][2].peru, 1623553877)
  assert.equal(markets['150420'][2].peru, 698489358)
})
test('partner exposure uses the buyer’s total imports and four-digit links preserve the exporter', () => {
  const buyers = partnerList({ product: '230120', place: (id) => id })
  const china = buyers.find((r) => r.id === 'CHN')!
  assert.equal((100 * china.values[2]!.share).toFixed(1), '46.4')
  assert.notEqual(china.values[2]!.total, markets['230120'][2].peru)
  const oil = partnerList({ product: '150420', place: (id) => id })
  assert.equal((100 * oil.find((r) => r.id === 'NOR')!.values[2]!.share).toFixed(1), '8.7')
  assert.ok(oil.some((r) => r.values[0] && !r.values[1]))
  assert.equal(
    peruSalesLink({ product: '230120', partner: 'CHN' }),
    '/economy/?country=PER&flow=exports&product=2301&partner=CHN',
  )
  assert.equal(peruSalesLink({ product: '150420', partner: 'S19' }), '/economy/?country=PER&flow=exports&product=1504')
})
