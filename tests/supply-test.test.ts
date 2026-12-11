import assert from 'node:assert/strict'
import test from 'node:test'
import { balances, load } from '../src/atlas/data.ts'
import { annualSupply, changeAt, supplyErrors, supplyReplay, type SupplyHistory, type SupplySeries } from '../src/atlas/supply-test.ts'

test('the 5% threshold is inclusive at source precision and gaps break comparisons', () => {
  const series: SupplySeries = { 2019: [3000.2, 'E'], 2020: [2850.19, 'E'], 2022: [2200, 'E'] }
  assert.equal(changeAt({ series, year: 2020 })?.event, true)
  assert.equal(changeAt({ series, year: 2022 }), undefined)
  series[2020][0] = 2850.20
  assert.equal(changeAt({ series, year: 2020 })?.event, false)
  series[2019][0] = 0
  assert.throws(() => changeAt({ series, year: 2020 }))
  assert.throws(() => annualSupply({ countries: { WLD: { name: 'World', series: {} } } }))
})

test('the replay fits before checking outcomes and ignores changes after the cutoff', () => {
  const area = (name: string) => {
    const series: SupplySeries = {}
    for (let year = 2010; year <= 2024; year++) series[year] = [3000, 'E']
    return { name, series }
  }
  const countries = { A: area('A'), B: area('B'), C: area('C') }
  countries.A.series[2015] = [2800, 'E']
  countries.A.series[2017] = [4000, 'E']
  delete countries.B.series[2018]
  delete countries.C.series[2011]
  const get = () => supplyReplay({ sample: annualSupply({ countries }) })[0]
  const first = get()
  assert.equal(first.eligible, 2)
  assert.equal(first.n, 10)
  assert.equal(first.events, 1)
  assert.deepEqual(first.cases, [{ iso: 'A', year: 2018, pooled: 0.1, local: 0.2, persistence: 1, outcome: 1 }])
  assert.equal(supplyErrors({ cases: first.cases }).pooled, 0.81)
  countries.A.series[2017] = [3000, 'E']
  countries.B.series[2018] = [3000, 'E']
  const revised = get()
  assert.equal(revised.pooled, first.pooled)
  assert.deepEqual(revised.cases[0], { ...first.cases[0], outcome: 0 })
  assert.equal(revised.cases.length, 2)
  assert.throws(() => supplyErrors({ cases: [] }))
})

test('FAO history matches the physical balance snapshot, including gaps and estimates', () => {
  const data = load<SupplyHistory>('supply-history')
  assert.equal(data.source.release, '2026-11-23')
  assert.deepEqual(data.status, { E: 'estimated' })
  const sample = annualSupply(data)
  assert.equal(sample.length, 184)
  for (const { iso, series } of sample) {
    assert.equal(series[2024]?.[0], balances.countries[iso]?.diet?.values.kcal)
    assert.ok(Object.values(series).every(([value, flag]) => value > 0 && flag === 'E'))
  }
  assert.equal(data.countries.EGY.series[2010][0], 3295.64)
  assert.equal(data.countries.EGY.series[2024][0], 3193.72)
  assert.equal(data.countries.CUB.series[2024], undefined)
  assert.equal(sample.flatMap((p) => p.changes).length, 2489)
  const events = sample.flatMap((p) => p.events)
  assert.equal(events.length, 31)
  assert.equal(sample.filter((p) => p.events.length).length, 19)
  assert.deepEqual(events.toSorted((a, b) => a.change - b.change)[0], changeAt({ series: data.countries.SDN.series, year: 2023 }))
  assert.equal(data.countries.SDN.series[2023][0], 2246.13)
})

test('the revised release replay uses the same observed cases for all scores', () => {
  const years = supplyReplay({ sample: annualSupply(load<SupplyHistory>('supply-history')) })
  assert.deepEqual(years.map((year) => year.through), [2015, 2016, 2017, 2018, 2019, 2020, 2021])
  assert.equal(years.reduce((n, row) => n + row.eligible, 0), 1225)
  const cases = years.flatMap((y) => y.cases)
  const scores = supplyErrors({ cases })
  assert.equal(scores.count, 1217)
  assert.equal(scores.hits, 15)
  assert.equal(scores.pooled.toFixed(5), '0.01218')
  assert.equal(scores.local.toFixed(5), '0.01420')
  assert.equal(scores.persistence.toFixed(5), '0.02383')
  assert.equal(supplyErrors({ cases: cases.filter((row) => row.local === 0) }).hits, 10)
})
