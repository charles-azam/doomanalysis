import test from 'node:test'
import assert from 'node:assert/strict'
import { firstYear, metrics, type Economy, type Trade } from '../src/data/atlas/metrics.ts'
import { mapScale, missingColor } from '../src/model/map-scale.ts'
import {
  atlasDestination,
  atlasLink,
  displayEconomy,
  displaySeries,
  amount,
  latest,
  partners,
  ranked,
  referenceYear,
  unitAfter,
  years,
} from '../src/model/atlas-present.ts'
import { industries } from '../src/model/industry-present.ts'
import { reportingYears, type WorldTable } from '../src/model/tables.ts'
import worldTables from '../src/data/world/tables.json' with { type: 'json' }
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import bilateral from '../src/data/atlas/trade.json' with { type: 'json' }

test('a sparse release leaves the map on a common year and the profile on its latest observation', () => {
  const rows = Array.from({ length: 5 }, (_, i) => ({
    id: String(i),
    name: String(i),
    numeric: String(i),
    iso2: String(i),
    series: { metric: [i, i === 1 ? 10 : null] },
  }))
  const year = referenceYear({ rows, code: 'metric' })
  assert.equal(year, firstYear)
  assert.deepEqual(latest({ series: rows[1].series.metric }), { year: firstYear + 1, value: 10 })
  assert.deepEqual(
    ranked({ rows, code: 'metric', year }).map((r) => r.value),
    [4, 3, 2, 1, 0],
  )
  assert.equal(latest({ series: [null, null] }), null)
  assert.equal(amount({ value: 0, unit: 'USD' }), '$0')
  assert.equal(amount({ value: null }), '—')
})

test('bilateral flows keep missing directions distinct from zero and exclude world totals', () => {
  const trade: Trade = {
    basis: 'CIF',
    exports: { G001: 200, A: 10, B: 90, C: 0 },
    imports: { G001: 200, A: 100, C: 20 },
  }
  assert.deepEqual(
    partners({ trade, sort: 'total' }).map((r) => r.id),
    ['A', 'B', 'C'],
  )
  assert.deepEqual(
    partners({ trade, sort: 'imports' }).map((r) => r.imports),
    [100, 20, undefined],
  )
  assert.deepEqual(
    partners({ trade, sort: 'exports' }).map((r) => r.exports),
    [90, 10, 0],
  )
})

const rows = observations.rows as unknown as Economy[]
const trade = bilateral as unknown as Record<string, Trade>
const ids = new Set(rows.map((r) => r.id))

test('atlas series have valid geographies, dates and usable coverage', () => {
  assert.equal(ids.size, rows.length)
  assert.equal(new Set(rows.map((r) => r.numeric)).size, rows.length)
  assert.equal(new Set(metrics.map((m) => m[0])).size, metrics.length)
  for (const [code] of metrics) {
    const year = referenceYear({ rows, code })
    const coverage = years.map((_, i) => rows.filter((r) => r.series[code]?.[i] != null).length)
    assert.ok(ranked({ rows, code, year }).length >= 0.8 * Math.max(...coverage), code)
    assert.ok(rows.filter((r) => r.series[code]).length >= 40, code)
    for (const row of rows) {
      const series = row.series[code]
      if (!series) continue
      assert.equal(series.length, years.length)
      assert.ok(series.every((value) => value == null || Number.isFinite(value)))
    }
  }
  assert.equal(rows.find((r) => r.id === 'FRA')!.series.WHR.at(-1), 6.586)
  assert.equal(rows.find((r) => r.id === 'FRA')!.series.GD_WBL_OVL_LAW.at(-1), 92.93)
})

test('IMF exports use FOB and imports use CIF once, with partner data labelled separately', () => {
  assert.equal(trade.FRA.exports.DEU, 90779812155)
  assert.equal(trade.FRA.imports.DEU, 121978062146)
  assert.equal(trade.AUS.imports.G001, 315252497199)
  assert.equal(trade.TWN.basis, 'mirror')
  assert.equal(trade.TWN.exports.USA, trade.USA.imports.TWN)
  for (const [id, flows] of Object.entries(trade)) {
    assert.ok(ids.has(id))
    if (flows.basis === 'CIF') assert.ok(flows.imports.G001 && flows.exports.G001)
    for (const p of partners({ trade: flows, sort: 'total' })) assert.ok(ids.has(p.id) && p.id !== id)
  }
})

test('industry rankings retain the original denominators and link each mapped place to the atlas', () => {
  assert.equal(new Set(industries.map((i) => i.slug)).size, industries.length)
  for (const sector of industries) {
    for (const m of sector.measures) {
      assert.match(m.source, /^https:\/\//)
      assert.ok(m.period && m.unit)
      assert.ok(m.entries.every((e, i) => Number.isFinite(e.value) && (!i || e.value <= m.entries[i - 1].value)))
      for (const row of m.places) assert.ok(ids.has(row.id))
      if (m.total) for (const e of m.entries) assert.ok(Math.abs(e.share! - (e.value / m.total) * 100) < 1e-8)
    }
  }
  const memory = industries.find((i) => i.slug === 'semiconductors')!.measures[2]
  assert.equal(memory.places.find((p) => p.id === 'KOR')!.value, 79)
  const forest = industries.find((i) => i.slug === 'forestry')!.measures[2]
  assert.equal(forest.places.find((p) => p.id === 'CHN')!.value, 168587.5)
})

test('rankings of mixed years say so and date every row that is older than the world total', () => {
  const tables = (worldTables as unknown as { tables: WorldTable[] }).tables
  const measures = industries.flatMap((s) => s.measures)
  for (const m of measures) {
    const years = reportingYears({ rows: tables.find((t) => t.spec.id === m.code)?.rows ?? [] })
    assert.equal(!!m.totalYear, years.length > 1, m.code)
    if (!m.totalYear) assert.ok(m.entries.every((e) => !e.year))
    else assert.equal(m.period, 'Latest year, ' + years[0] + '–' + years.at(-1))
  }
  const power = measures.find((m) => m.code === 'compute-electricity')!
  assert.deepEqual([power.period, power.totalYear], ['Latest year, 2009–2025', '2025'])
  const year = (id: string) => power.places.find((p) => p.id === id)!.year
  assert.deepEqual(['CHN', 'FRA', 'SAU', 'IDN', 'UKR'].map(year), [undefined, undefined, '2024', '2024', '2022'])
  assert.equal(measures.find((m) => m.code === 'materials-nickel')!.period, 'Latest year, 2022–2024')
})

test('every ranking prints its unit once', () => {
  for (const m of industries.flatMap((s) => s.measures)) {
    const unit = m.company ? '%' : m.unit
    const text = amount({ value: m.entries[0].value, unit }) + unitAfter({ unit })
    assert.ok((text.match(/%/g) ?? []).length <= 1 && !/\$.*USD/.test(text), m.code + ' ' + text)
  }
  assert.equal(amount({ value: 66.49, unit: '%' }) + unitAfter({ unit: '%' }), '66.49%')
  assert.equal(amount({ value: 454.64, unit: 'TWh' }) + unitAfter({ unit: 'TWh' }), '454.64 TWh')
})

test('GDP uses a common dollar legend with different colours for France and China', () => {
  const code = 'NY.GDP.MKTP.CD'
  const values = rows.flatMap((row) => row.series[code] ?? []).filter((v): v is number => v != null)
  const scale = mapScale({ values, unit: 'current US$' })
  assert.ok(scale.ticks.every((t) => t.label.startsWith('$')))
  assert.ok(scale.ticks.some((t) => t.label === '$1T'))
  const value = (id: string) => rows.find((r) => r.id === id)!.series[code].at(-1)!
  assert.ok(scale.position(value('FRA')) < scale.position(value('CHN')))
  assert.notEqual(scale.shade(value('FRA')), scale.shade(value('CHN')))
  assert.notEqual(scale.shade(0), scale.shade(undefined))
})
test('scores, percentages and negative flows retain meaningful units and zero', () => {
  const coverage = mapScale({ values: [31, 100], unit: '% land' })
  assert.deepEqual(
    coverage.ticks.map((t) => t.label),
    ['0%', '25%', '50%', '75%', '100%'],
  )
  const stress = mapScale({ values: [0, 250, 1200], unit: '%' })
  assert.ok(stress.position(250) < 1)
  assert.equal(mapScale({ values: [4, 8], unit: '/10' }).position(5), 0.5)
  const growth = mapScale({ values: [-5, 0, 50], unit: '%' })
  assert.equal(growth.position(0), 0.5)
  assert.equal(growth.position(-2) + growth.position(2), 1)
  assert.notEqual(growth.shade(-2), growth.shade(2))
  assert.equal(growth.ticks[2].label, '0%')
  assert.equal(growth.shade(undefined), missingColor)
})
test('readings a measure rules out remain in the download, and future corrections will display', () => {
  const key = 'GB.XPD.RSDV.GD.ZS'
  const raw = rows.find((r) => r.id === 'VEN')!
  assert.deepEqual(displayEconomy(raw).series[key].slice(0, 2), [null, null])
  assert.equal(raw.series[key][0], 13703115850)
  assert.equal(displayEconomy({ ...raw, series: { [key]: [0.5] } }).series[key][0], 0.5)
  const kept = displaySeries({ 'NE.EXP.GNFS.ZS': [0, 38.2], 'TX.VAL.FUEL.ZS.UN': [722.8, 100, 0], 'IT.NET.USER.ZS': [0] })
  assert.deepEqual(kept, { 'NE.EXP.GNFS.ZS': [null, 38.2], 'TX.VAL.FUEL.ZS.UN': [null, 100, 0], 'IT.NET.USER.ZS': [0] })
  // Within the years the page carries, nothing else is withheld.
  for (const row of rows)
    for (const [code, series] of Object.entries(row.series))
      if (row.id !== 'VEN' || code !== key) assert.deepEqual(displaySeries({ [code]: series })[code], series, row.id + code)
})
test('every World and industry measure has ordered ticks and covers its full range', () => {
  const displayed = rows.map(displayEconomy)
  const sets = [
    ...metrics.map(([code, , unit]) => ({
      unit,
      values: displayed.flatMap((r) => r.series[code] ?? []).filter((v): v is number => v != null),
    })),
    ...industries.flatMap((s) =>
      s.measures.map((m) => ({ unit: m.company ? '% of revenue' : m.unit, values: m.places.map((p) => p.value) })),
    ),
    ...(['imports', 'exports', 'total'] as const).flatMap((sort) =>
      Object.values(trade).map((data) => ({
        unit: 'US$',
        values: partners({ trade: data, sort }).flatMap((p) => p[sort] ?? []),
      })),
    ),
  ]
  for (const { values, unit } of sets) {
    const scale = mapScale({ values, unit })
    assert.ok(scale.ticks[0].value <= Math.min(...values))
    assert.ok(scale.ticks.at(-1)!.value >= Math.max(...values))
    for (const [i, t] of scale.ticks.entries()) {
      assert.equal(t.at, scale.position(t.value))
      if (i) assert.ok(t.at - scale.ticks[i - 1].at > 0.105, t.label)
    }
  }
})

test('Country links open a profile. Returning to the atlas keeps the map selection and clears the old section', () => {
  const places = new Map<string, Economy>([
    ['FRA', { id: 'FRA', name: 'France', numeric: '250', iso2: 'FR', series: {} }],
  ])
  const url = new URL('https://doomanalysis.com/world/?country=FRA&metric=SP.POP.TOTL&year=2023#trade')
  const profile = { id: 'FRA', map: false }
  assert.deepEqual(atlasDestination({ url, places }), profile)
  const map = atlasLink({ url, id: 'FRA', map: true })
  assert.deepEqual(atlasDestination({ url: map, places }), { id: 'FRA', map: true })
  assert.equal(map.hash, '')
  assert.equal(map.searchParams.get('metric'), 'SP.POP.TOTL')
  assert.equal(map.searchParams.get('year'), '2023')
  assert.deepEqual(atlasDestination({ url: atlasLink({ url: map, ...profile }), places }), profile)
  assert.deepEqual(atlasDestination({ url: new URL('#atlas', url), places }), { id: 'FRA', map: true })
  assert.deepEqual(atlasDestination({ url: new URL('?country=XXX', url), places }), { id: '', map: true })
})
