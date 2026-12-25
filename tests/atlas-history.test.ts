import test from 'node:test'
import assert from 'node:assert/strict'
import { firstYear, historyStart, lastYear, metrics, type Economy } from '../src/data/atlas/metrics.ts'
import { coverageOf, join, readArchive, seriesFile, shown } from '../src/data/atlas/history.ts'
import { breaks, breaksFor } from '../src/data/atlas/breaks.ts'
import {
  axisYears,
  decades,
  nearestYear,
  padded,
  recordYears,
  reporting,
  seriesPath,
  type Coverage,
} from '../src/model/atlas-history.ts'
import { displaySeries, ranked, years } from '../src/model/atlas-present.ts'
import { mapScale } from '../src/model/map-scale.ts'
import { absolute, measurement, withTotals, type Supplement } from '../src/model/atlas-units.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import totals from '../src/data/atlas/totals.json' with { type: 'json' }
import coverageData from '../src/data/atlas/coverage.json' with { type: 'json' }

const coverage: Coverage = coverageData
const archive = readArchive({ path: 'src/data/atlas/history.json.gz' })
const joined = join({ archive })
const file = (code: string) => seriesFile({ code, archive, joined })
const value = ({ code, id, year }: { code: string; id: string; year: number }) => file(code).values[id][year - historyStart]

test('the year axis stays legible, the slider lands on published years and the page knows what it has not loaded', () => {
  const series = { metric: [1, null, ...Array(years.length - 2).fill(3)] }
  const rows = [{ id: 'A', name: 'A', numeric: '1', iso2: 'A', series }] satisfies Economy[]
  const short: Coverage = { metric: { from: 2011, places: [2, 2, 0, 1], low: 1, high: 3 } }
  const counts = reporting({ rows, code: 'metric', coverage: short })
  assert.deepEqual([...counts.keys()].slice(0, 5), [2011, 2012, 2014, 2015, 2017])
  assert.equal(counts.get(2016), undefined)
  assert.equal(nearestYear({ years: [...counts.keys()], target: 2013.4 }), 2014)
  assert.deepEqual(
    decades([2025, 2020, 2019, 1960]).map(([decade, list]) => [decade, list.length]),
    [
      [2020, 2],
      [2010, 1],
      [1960, 1],
    ],
  )
  assert.equal(padded(series.metric)!.length, recordYears.length)
  assert.equal(padded(series.metric)![firstYear - historyStart], 1)
  for (const from of [1960, 1961, 1970, 1985, 1990, 1997, 2001, 2011, 2015])
    for (let selected = from; selected <= lastYear; selected++) {
      const marks = axisYears({ from, to: lastYear, selected })
      assert.equal(marks.filter(({ year }) => year === selected).length, 1)
      const gaps = marks.slice(1).map(({ year }, i) => (year - marks[i].year) / (lastYear - from))
      assert.ok(Math.min(...gaps) > 0.066, from + ' ' + selected)
      const phone = marks.filter(({ close }) => !close)
      assert.ok(phone.slice(1).every(({ year }, i) => (year - phone[i].year) / (lastYear - from) > 0.12), from + ' ' + selected)
    }
  assert.equal(seriesPath({ code: 'total:SP.POP.GROW' }), '/atlas/series/SP.POP.GROW.total.json')
})

test('the history continues the page’s own series without a seam, and both come from one release', () => {
  assert.deepEqual([archive.firstYear, archive.lastYear], [historyStart, firstYear - 1])
  const released: Record<string, string> = { ...totals.releases, ...observations.releases }
  assert.deepEqual(archive.releases, Object.fromEntries(Object.keys(archive.releases).map((code) => [code, released[code]])))
  assert.deepEqual(
    Object.keys(archive.series).sort(),
    [...new Set([...metrics.map(([code]) => code as string), ...Object.keys(totals.names)])].sort(),
  )
  const extra = totals.values as unknown as Supplement
  // 2014 belongs to both files: totals keep one year before the page for annual differences.
  for (const [id, series] of Object.entries(extra))
    for (const [code, values] of Object.entries(series))
      assert.equal(archive.series[code][id]?.at(-1) ?? null, values[0], id + ' ' + code)
  const page = (observations.rows as unknown as Economy[]).map((row) =>
    withTotals({ row: { ...row, series: displaySeries(row.series) }, extra: displaySeries(extra[row.id] ?? {}) }),
  )
  for (const code of shown) {
    const { values, firstYear: start, lastYear: end } = file(code)
    assert.deepEqual([start, end], [historyStart, lastYear])
    for (const row of page) {
      const recent = row.series[code] ?? []
      years.forEach((year, i) => {
        const long = values[row.id]?.[year - historyStart] ?? null
        const short = recent[i] == null ? null : Number(recent[i].toPrecision(10))
        assert.equal(long, short, [code, row.id, year].join(' '))
      })
    }
  }
})

test('values from 1960 to 2014 match those read one by one from the World Bank on 23 December 2026', () => {
  for (const [id, code, year, expected] of [
    ['FRA', 'NY.GDP.MKTP.CD', 1960, 61959085885.3427],
    ['CHN', 'SP.POP.TOTL', 1960, 667070000],
    ['IND', 'SP.DYN.LE00.IN', 1960, 45.61],
    ['KHM', 'SP.DYN.LE00.IN', 1977, 11.295],
    ['YEM', 'SP.DYN.TFRT.IN', 1985, 8.864],
    ['BRA', 'FP.CPI.TOTL.ZG', 1990, 2947.73277248299],
    ['NGA', 'SH.DYN.MORT', 1975, 243.3],
    ['SWE', 'SG.GEN.PARL.ZS', 1997, 40.4011461318052],
    ['USA', 'AG.LND.ARBL.HA', 1969, 189244000],
    ['DEU', 'NY.GDP.MKTP.KD.ZG', 1975, -0.866738867415734],
    ['KEN', 'SP.ADO.TFRT', 1980, 159.5],
    ['ZMB', 'TX.VAL.MMTL.ZS.UN', 1970, 99.067702373383],
  ] as const)
    assert.equal(value({ id, code, year }), Number(expected.toPrecision(10)), id + ' ' + code + ' ' + year)
  assert.equal(file('NY.GDP.MKTP.CD').release, '2026-12-16')
  assert.equal(value({ id: 'RUS', code: 'NY.GDP.MKTP.CD', year: 1987 }), null)
  // A calculated total needs every input of its own year, and the first year has no year before it.
  const growth = file('total:SP.POP.GROW')
  assert.equal(growth.values.FRA[0], null)
  assert.equal(
    growth.values.FRA[1],
    value({ id: 'FRA', code: 'SP.POP.TOTL', year: 1961 })! - value({ id: 'FRA', code: 'SP.POP.TOTL', year: 1960 })!,
  )
  assert.equal(growth.unit, 'people')
  assert.ok(growth.formula)
})

test('impossible readings leave the charts, are listed in the file and stay in the full download', () => {
  const venezuela = file('NE.EXP.GNFS.ZS')
  assert.equal(venezuela.values.VEN[1995 - historyStart], null)
  assert.ok(venezuela.withheld.VEN.includes(1995) && !venezuela.withheld.VEN.includes(1990))
  const raw = joined.rows.find((row) => row.id === 'VEN')!.series['NE.EXP.GNFS.ZS']
  assert.equal(raw[1995 - historyStart], 0)
  assert.deepEqual(Object.keys(file('TX.VAL.FUEL.ZS.UN').withheld).sort(), ['LAO', 'QAT'])
  assert.deepEqual(file('SP.POP.TOTL').withheld, {})
  // A real zero survives: Iceland had no recorded homicide in 2006.
  assert.equal(value({ id: 'ISL', code: 'VC.IHR.PSRC.P5', year: 2006 }), 0)
  for (const [code, , unit] of metrics) {
    if (!/^% (exports|imports|land|parliament|generation|jobs)/.test(unit)) continue
    for (const series of Object.values(file(code).values))
      assert.ok(series.every((v) => v == null || (v >= 0 && v <= 100.01)), code)
  }
})

test('coverage and colour scales describe the whole record before it is loaded', () => {
  assert.deepEqual(coverageData, coverageOf(joined))
  assert.deepEqual(Object.keys(coverage).sort(), [...shown].sort())
  for (const { code } of Object.values(absolute)) assert.ok(coverage[code], code)
  for (const code of shown) {
    const { from, places, low, high } = coverage[code]
    const { values } = file(code)
    if (places.length) assert.equal(from + places.length, firstYear)
    const rows = joined.rows.map((row) => ({ ...row, series: { [code]: values[row.id] ?? [] } }))
    for (const year of [from, 1990, 2014])
      if (year < firstYear)
        assert.equal(ranked({ rows, code, year, start: historyStart }).length, places[year - from] ?? 0, code + ' ' + year)
    const { unit } = measurement({ metric: code, total: code.startsWith('total:') })
    const scale = mapScale({ values: [low, high], unit })
    assert.ok(scale.ticks[0].value <= low && scale.ticks.at(-1)!.value >= high, code)
  }
})

test('notes on borders and methods name atlas places and appear only where a chart reaches their years', () => {
  const ids = new Set(observations.rows.map((row) => row.id))
  for (const { id } of breaks) assert.ok(ids.has(id), id)
  const german = (code: string, from: number) => breaksFor({ id: 'DEU', code, from }).length
  assert.equal(german('NY.GDP.MKTP.CD', 1960), 1)
  assert.equal(german('NY.GDP.PCAP.PP.CD', 1991), 0)
  assert.equal(german('SP.DYN.LE00.IN', 1960), 0)
  assert.equal(breaksFor({ id: 'IDN', code: 'SP.POP.TOTL', from: 1960 }).length, 1)
  assert.equal(breaksFor({ id: 'IDN', code: 'IS.SHP.GOOD.TU', from: 2005 }).length, 0)
})
