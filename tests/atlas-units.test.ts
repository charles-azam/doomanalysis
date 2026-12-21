import test from 'node:test'
import assert from 'node:assert/strict'
import { absolute, extraCodes, measurement, withTotals, type Supplement } from '../src/model/atlas-units.ts'
import { displayEconomy, ranked, referenceYear, years } from '../src/model/atlas-present.ts'
import type { Economy } from '../src/data/atlas/metrics.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import supplement from '../src/data/atlas/totals.json' with { type: 'json' }

test('one switch changes values, ranks and units without modifying published percentages', () => {
  const make = (id: string, n: number, pct: number) =>
    withTotals({
      row: {
        id,
        iso2: id,
        name: id,
        numeric: id,
        series: { 'IT.NET.USER.ZS': [pct, 0, null], 'SP.POP.TOTL': [n, 100, n] },
      },
    })
  const rows = [make('A', 100, 85), make('B', 1000, 60)]
  const metric = 'IT.NET.USER.ZS'
  const { code, source, unit } = measurement({ metric, total: true })
  assert.equal(source, metric)
  assert.equal(unit, 'people')
  assert.deepEqual(rows[0].series[code].slice(0, 3), [85, 0, null])
  assert.equal(ranked({ rows, code: metric, year: 2015 })[0].id, 'A')
  assert.equal(ranked({ rows, code, year: 2015 })[0].id, 'B')
  assert.equal(measurement({ metric: 'AG.LND.FRST.K2', total: false }).code, 'AG.LND.FRST.ZS')
  assert.equal(measurement({ metric: 'AG.LND.ARBL.ZS', total: true }).code, 'AG.LND.ARBL.HA')
  assert.equal(measurement({ metric: 'FP.CPI.TOTL.ZG', total: true }).pair, undefined)
})
test('absolute figures preserve signs, numeric zeros, gaps and the undernourishment reporting floor', () => {
  const row: Economy = {
    name: 'Test',
    numeric: '123',
    iso2: 'XX',
    id: 'XXX',
    series: {
      'SP.POP.TOTL': [1000, 750, 500, null, 510],
      'SN.ITK.DEFC.ZS': [2.5, 4, 0],
      'GB.XPD.RSDV.GD.ZS': [2, 1, 1],
      'NY.GDP.MKTP.CD': [200, null, 0],
      'EG.IMP.CONS.ZS': [-50, 50],
      'TX.VAL.FOOD.ZS.UN': [25, 0, 10],
      'SL.UEM.TOTL.ZS': [20],
      'SL.IND.EMPL.ZS': [50],
    },
  }
  const { series } = withTotals({
    row,
    extra: {
      'SP.POP.TOTL': [990],
      'TX.VAL.MRCH.CD.WT': [1, 400, 300],
      'SL.TLF.TOTL.IN': [0, 100],
      'EG.USE.PCAP.KG.OE': [0, 2000, 2000],
    },
  })
  assert.deepEqual(series['total:SP.POP.GROW'].slice(0, 5), [10, -250, -250, null, null])
  assert.deepEqual(series['total:SN.ITK.DEFC.ZS'].slice(0, 3), [null, 30, 0])
  assert.deepEqual(series['total:GB.XPD.RSDV.GD.ZS'].slice(0, 3), [4, null, 0])
  assert.equal(series['total:SL.IND.EMPL.ZS'][0], 40)
  assert.equal(series['total:EG.IMP.CONS.ZS'][0], -0.001)
  assert.deepEqual(series['total:TX.VAL.FOOD.ZS.UN'].slice(0, 3), [100, 0, null])
})
test('every Atlas alternative has observations and traceable inputs in the checked-in release', () => {
  const extra = supplement.values as unknown as Supplement
  const rows = (observations.rows as unknown as Economy[]).map((r) =>
    withTotals({ row: displayEconomy(r), extra: extra[r.id] }),
  )
  assert.equal(supplement.firstYear, years[0] - 1)
  assert.equal(supplement.lastYear, years.at(-1))
  assert.deepEqual(Object.keys(supplement.names).sort(), [...extraCodes].sort())
  for (const [metric, { code }] of Object.entries(absolute)) {
    const year = referenceYear({ rows, code })
    // Child marriage is collected in intermittent national surveys.
    assert.ok(ranked({ rows, code, year }).length >= (metric === 'SP.M18.2024.FE.ZS' ? 10 : 40), metric)
    assert.ok(rows.filter((row) => row.series[code]?.some((v) => v != null)).length >= 40, metric)
    assert.ok(!measurement({ metric, total: true }).source.startsWith('total:'))
    for (const row of rows)
      if (row.series[code]) {
        assert.equal(row.series[code].length, years.length)
        assert.ok(row.series[code].every((v) => v == null || Number.isFinite(v)))
      }
  }
  const fra = rows.find((r) => r.id === 'FRA')!.series
  assert.equal(fra['AG.LND.ARBL.HA'][9], 16881995)
  assert.equal(fra['SP.URB.TOTL'][9], extra.FRA['SP.URB.TOTL'][10])
  assert.equal(rows.find((r) => r.id === 'VEN')!.series['total:GB.XPD.RSDV.GD.ZS'][0], null)
})
