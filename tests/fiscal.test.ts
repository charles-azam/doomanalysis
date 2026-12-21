import test from 'node:test'
import assert from 'node:assert/strict'
import {
  actualCutoff,
  bankIndicators,
  fiscalValue,
  fiscalYears,
  nominalGDP,
  serviceExports,
  serviceImports,
  type FiscalData,
} from '../src/model/fiscal.ts'
import { countries, releases } from '../src/data/atlas/fiscal.ts'
import { GET, getStaticPaths } from '../src/pages/atlas/fiscal/[id].json.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }

test('Budget cutoffs exclude later IMF estimates, including uncertain split fiscal years', () => {
  assert.equal(actualCutoff('2024'), 2024)
  assert.equal(actualCutoff('FY2024/25'), 2024)
  assert.equal(actualCutoff('2026'), 2025)
  assert.equal(actualCutoff('0'), undefined)
  assert.equal(actualCutoff(), undefined)
})
test('Services are net exports, with both sides and same-year GDP required for a share', () => {
  const data: FiscalData = {
    id: 'AAA',
    iso2: 'AA',
    latestActual: {},
    series: {
      [serviceExports]: [2, 0, null, 5],
      [serviceImports]: [5, 0, 9, 1],
      [nominalGDP]: [100, 80, 70, null],
    },
  }
  const point = (index: number) => fiscalValue({ data, index, code: 'services' })
  assert.deepEqual(point(0), { value: -3, share: -3 })
  assert.deepEqual(point(1), { value: 0, share: 0 })
  assert.deepEqual(point(2), { value: null, share: null })
  assert.deepEqual(point(3), { value: 4, share: null })
})
test('All atlas economies have a profile endpoint and no series extends beyond its IMF cutoff', () => {
  assert.deepEqual(
    getStaticPaths()
      .map(({ params }) => params.id)
      .sort(),
    observations.rows.map((r) => r.id).sort(),
  )
  for (const code of bankIndicators) assert.ok(releases[code])
  assert.ok(Object.values(countries).filter((d) => d.series.GGXCNL_NGDP).length >= 190)
  assert.ok(Object.values(countries).filter((d) => d.series['BN.CAB.XOKA.CD']).length >= 190)
  for (const data of Object.values(countries)) {
    for (const [code, values] of Object.entries(data.series)) {
      assert.equal(values.length, fiscalYears.length)
      if (bankIndicators.includes(code)) continue
      const through = actualCutoff(data.latestActual[code])
      assert.ok(through)
      assert.ok(data.currency)
      for (const [index, value] of values.entries())
        if (value != null) assert.ok(fiscalYears[index] <= through, data.id + ' ' + code)
    }
  }
  assert.equal(countries.CHN.series.GGXWDN, undefined)
  assert.ok(countries.XKX.series.GGXCNL)
  assert.ok(countries.PSE.series.GGXCNL)
})
test('Priority profiles retain the published gross debt ratio, the latest budget and BOP identities', async () => {
  const expected: [string, number, number, number][] = [
    ['FRA', 2025, 115.534, -11152],
    ['DEU', 2025, 62.658, 224633],
    ['CHN', 2025, 98.609, 735022],
    ['USA', 2025, 124.377, -1177068],
    ['JPN', 2024, 213.589, 215769],
    ['KOR', 2024, 49.558, 123054],
  ]
  for (const [id, year, debt, current] of expected) {
    const data = (await GET({ params: { id } }).json()) as FiscalData
    assert.equal(data.id, id)
    const i = fiscalYears.indexOf(year)
    assert.equal(data.series.GGXWDG_NGDP[i], debt)
    assert.equal(
      data.series.GGXCNL.findLastIndex((v) => v != null),
      i,
    )
    const value = (code: string, index = i) => {
      const p = fiscalValue({ data, code, index })
      assert.ok(p.value != null && p.share != null, id + ' ' + code)
      return p.value
    }
    // Published domestic amounts are rounded to the nearest million.
    assert.ok(Math.abs(value('GGR') - value('GGX') - value('GGXCNL')) <= 1e6, id)
    const bop = (code: string) => value(code, fiscalYears.indexOf(2025))
    const net = bop('BN.CAB.XOKA.CD')
    assert.equal(Math.round(net / 1e6), current)
    assert.ok(
      Math.abs(net - bop('BN.GSR.MRCH.CD') - bop('services') - bop('BN.GSR.FCTY.CD') - bop('BN.TRF.CURR.CD')) < 1e6,
      id,
    )
    assert.ok(bop('FI.RES.TOTL.CD') > 0)
  }
})
