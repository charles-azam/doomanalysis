import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { loadBook } from '../src/model/earth/archive.ts'
import { reading, missing } from '../src/model/earth/field.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import { countryScale, longitudinal, reportingPlaces } from '../src/model/earth/national.ts'
import {
  carbonLayer,
  fluxes,
  fluxInfo,
  emissionEdition as edition,
  gases,
  carbonSource,
  edgarAreas,
  chooseEmission,
  closestFootprint,
  co2Sources,
  contributions,
  countryYears,
  emissionLink,
  historicalBudget,
  models,
  selectors,
  sourcesFor,
  sourcePath,
  type GlobalCarbon,
  type Flux,
} from '../src/model/earth/carbon.ts'

test('A zero source, an absent denominator and a negative gap keep their different meanings', () => {
  const data = {
    territorial: { 2020: [0, 'GCP'], 2021: [10, 'GCP'] },
    coal: { 2020: [0, 'GCP'], 2021: [0, 'GCP'] },
    gap: { 2021: [-5, 'Δ'] },
    people: { 2021: [2, 'Pop'] },
    consumption: { 2021: [5, 'MRIO'] },
  } as const
  const row = (year: number) => contributions({ data, year, family: 'co2' })
  assert.equal(row(2020)[0].share, undefined)
  assert.equal(row(2021)[0].share, 0)
  assert.equal(row(2021)[1].value, undefined)
  assert.equal(closestFootprint({ data, year: 2020 }), undefined)
  assert.equal(closestFootprint({ data, year: 2024 }), 2021)
  for (const [key, expected] of [
    ['person', 5],
    ['gapPerson', -2.5],
    ['consumptionPerson', 2.5],
    ['coalShare', 0],
  ] as const) {
    const metric = selectors.co2[key]
    assert.equal(longitudinal({ data, year: 2021, metric, key }), expected)
    assert.equal(longitudinal({ data, year: 2020, metric, key }), undefined)
  }
  assert.equal(historicalBudget({ budget: {}, start: 2001, end: 2002 }), undefined)
})

test('Inventory changes preserve dates and matched IPCC groups only within their coverage', () => {
  assert.equal(chooseEmission({ key: '__proto__' }).current, 'territorial')
  assert.equal(chooseEmission({ key: 'person', year: 1750 }).year, 1950)
  assert.equal(chooseEmission({ key: 'consumption', year: 2025 }).year, 2024)
  assert.equal(chooseEmission({ key: 'person', year: 2020.1 }).year, 2025)
  assert.equal(chooseEmission({ key: 'gapPerson', year: 2023 }).year, 2023)
  assert.equal(
    countryYears({ family: 'n2o', key: 'ch4.1.A.3.bShare', previous: 'ch4', year: 2022 }).current,
    'n2o.1.A.3.bShare',
  )
  assert.equal(
    countryYears({ family: 'co2', key: 'ch4.1.A.3.bShare', previous: 'ch4', year: 2022 }).current,
    'territorial',
  )
  assert.equal(countryYears({ family: 'land', key: 'coal', previous: 'co2', year: 1800 }).year, 1850)
  assert.equal(emissionLink('consumptionPerson'), carbonSource.footprint)
  assert.equal(sourcePath({ key: 'ch4.3.C.7', id: 'IND' }), '/planet/land/?country=IND&crop=RCW')
  const keys = new Set<string>()
  for (const family of gases)
    for (const [key, metric] of Object.entries(selectors[family])) {
      assert.ok(!keys.has(key))
      keys.add(key)
      const pick = chooseEmission({ key })
      assert.equal(pick.family, family)
      assert.ok(metric.name && metric.unit && metric.note)
      assert.ok(edition.variables[metric.code ?? key])
      if (metric.denominator) assert.ok(edition.variables[metric.denominator])
      assert.ok(pick.years.length > 0 && pick.years.every((v, i) => v === pick.years[0] - i && v <= 2025))
      assert.ok(metric.ticks.every((t, i) => !i || t > metric.ticks[i - 1]))
      const scale = countryScale(metric)
      assert.notEqual(scale.shade(0), scale.shade(undefined))
      assert.match(emissionLink(key), /^https:\/\//)
    }
  assert.equal(keys.size, 121)
})

const book = loadBook('emissions')
const entries = Object.entries(book)
test('Every estimate agrees with its published coverage, date window, unit and source flag', () => {
  assert.deepEqual(Object.keys(book).sort(), Object.keys(edition.original).sort())
  assert.equal(entries.length, 219)
  const counts: Record<string, [number, number, number, number]> = {}
  for (const [, d] of entries)
    for (const [code, rows] of Object.entries(d)) {
      const count = (counts[code] ??= [Infinity, -Infinity, 0, 0])
      count[2]++
      for (const [year, [value, flag]] of Object.entries(rows)) {
        assert.ok(Number.isFinite(value) && Object.hasOwn(edition.flags, flag))
        count[0] = Math.min(count[0], Number(year))
        count[1] = Math.max(count[1], Number(year))
        count[3]++
      }
    }
  assert.equal(Object.keys(counts).length, 66)
  for (const [key, record] of Object.entries(edition.variables)) {
    assert.ok(record[0] && record[1])
    assert.deepEqual(counts[key], record.slice(2), key)
  }
  assert.deepEqual(counts.territorial, [1750, 2025, 208, 23308])
  assert.deepEqual(counts.consumption, [1990, 2024, 120, 4184])
  assert.deepEqual(counts.since1990, [1990, 2025, 201, 7236])
  assert.deepEqual(counts.landUse, [1850, 2025, 195, 34320])
  assert.deepEqual(counts.ch4, [1970, 2025, 207, 11592])
  assert.deepEqual(counts.n2o, counts.ch4)
})
test('Fossil totals reconcile with six components, cumulative emissions use complete years and each land estimate is signed', () => {
  for (const [, d] of entries) {
    for (const [s, [total]] of Object.entries(d.territorial ?? {})) {
      const split = co2Sources.reduce((sum, k) => sum + (d[k]?.[Number(s)]?.[0] ?? 0), 0)
      assert.ok(Math.abs(total - split) < 0.0000031)
    }
    let sum = 0,
      complete = true
    for (let year = 1990; year <= 2025; year++) {
      const amount = d.territorial?.[year]?.[0]
      const soFar = d.since1990?.[year]?.[0]
      if (amount == null) complete = false
      if (!complete) assert.equal(soFar, undefined)
      else {
        sum += amount!
        assert.ok(soFar != null && Math.abs(sum - soFar) < 1e-8)
      }
    }
    for (const [s, [value]] of Object.entries(d.landUse ?? {})) {
      const mean = models.reduce((sum, k) => sum + d[k][Number(s)][0], 0) / 3
      assert.ok(Math.abs(value - mean) < 0.0000000011)
    }
  }
  assert.equal(book.NLD.people[1931], undefined)
})
test('Consumer and producer footprint gaps retain transfers separately and omit the three negative records', () => {
  const discrepancies: number[] = []
  for (const [, d] of entries)
    for (const [y, [gap]] of Object.entries(d.gap ?? {})) {
      const yr = Number(y)
      assert.ok(Math.abs(gap - (d.consumption[yr][0] - d.territorial[yr][0])) < 0.000000001)
      discrepancies.push(Math.abs(gap + d.transfers[yr][0]))
    }
  assert.equal(discrepancies.length, 4183)
  assert.equal(discrepancies.filter((x) => x > 0.00001).length, 207)
  assert.equal(discrepancies.filter((x) => x > 1).length, 53)
  assert.equal(book.FRA.gap[2024][0], 137.374612471)
  assert.equal(book.CHN.gap[2024][0], -1508.455895333)
  assert.equal(book.CHN.transfers[2024][0], 1421.875600708)
  for (const year of [2006, 2008, 2016]) {
    assert.ok(book.PAN.territorial[year])
    assert.equal(book.PAN.consumption[year], undefined)
    assert.equal(book.PAN.gap[year], undefined)
    assert.equal(closestFootprint({ data: book.PAN, year }), year - 1)
  }
  assert.equal(book.NAM.consumption[1990][0], 0)
  assert.equal(book.NAM.gap[1990], undefined)
})
test('National methane and nitrous oxide reconcile with their activities apart from the flagged negative fuel series', () => {
  for (const gas of ['ch4', 'n2o'] as const) {
    const labels = sourcesFor(gas)
    assert.equal(labels.length, 24)
    for (const [id, d] of entries)
      for (const [s, [total]] of Object.entries(d[gas] ?? {})) {
        const yr = Number(s)
        const split = labels.flatMap((k) => d[k]?.[yr]?.[0] ?? [])
        if (id === 'MEX' && yr >= 2023 && gas === 'ch4') {
          assert.ok(total > 0)
          assert.equal(split.length, 0)
          continue
        }
        assert.ok(split.length > 0 && split.every((value) => value >= 0))
        assert.ok(Math.abs(split.reduce((a, b) => a + b, 0) - total) < 1e-8)
      }
  }
  const rice = contributions({ data: book.IND, year: 2025, family: 'ch4' }).find((r) => r.key === 'ch4.3.C.7')!
  assert.equal(rice.share?.toFixed(2), '12.92')
})

const { budget, forcing } = JSON.parse(readFileSync('public' + carbonSource.world, 'utf-8')) as GlobalCarbon
test('The world budget preserves the residual and includes international shipping and aviation once', () => {
  assert.equal(Object.keys(budget).length, 67)
  for (let end = 1959; end <= 2025; end++) {
    for (const start of [end, 1959, Math.max(end - 9, 1959)]) {
      const b = historicalBudget({ budget, start, end })!
      assert.ok(Math.abs(b.released - b.air - b.ocean - b.land - b.cement - b.residual) < 1e-8)
      assert.ok(Math.abs(b.airborne! - (b.air / b.released) * 100) < 1e-9)
    }
  }
  const b = historicalBudget({ budget, start: 2025, end: 2025 })!
  assert.equal(b.released.toFixed(2), '43.35')
  assert.equal(b.airborne!.toFixed(2), '36.98')
  assert.equal(budget[2025].shipping, 0.658598327)
  assert.equal(budget[2025].aviation, 0.580939866)
  assert.equal(budget[2026], undefined)
})
test('Atmospheric sample years retain the mole fractions, gas groups and NOAA index base', () => {
  assert.equal(Object.keys(forcing).length, 47)
  for (let y = 1979; y <= 2025; y++) {
    const gas = forcing[y]
    const sum = gas.co2 + gas.ch4 + gas.n2o + gas.cfc + gas.hcfc + gas.hfc
    assert.ok(Math.abs(gas.total - sum) < 0.0031)
    assert.ok(Math.abs(gas.total / forcing[1990].total - gas.index) < 0.001)
  }
  assert.equal(forcing[1990].index, 1)
  const { ppm, methane, nitrous, total, index } = forcing[2025]
  assert.deepEqual([ppm, methane, nitrous, total, index], [425.7, 1935.7, 338.9, 3.587, 1.559])
})
test('All seven flux grids preserve coordinate order, missing masks and the opposing uptake and land-use signs', () => {
  const expected: Record<Flux, [number, number]> = {
    land: [107658, 208.2],
    landCO2: [79410, 307],
    landClimate: [79349, -109.4],
    change: [352042, 260.6],
    ocean: [45285, -71.1],
    seaCO2: [45285, 24],
    seaClimate: [45285, 4.6],
  }
  for (const key of fluxes) {
    const layer = carbonLayer(key),
      info = fluxInfo(key)
    const file = gunzipSync(readFileSync('public' + layer.url)),
      data = new Uint16Array(file.buffer, file.byteOffset, file.byteLength / 2)
    assert.equal(data.length, layer.width ** 2 / 2)
    assert.equal(data.filter((n) => n !== missing).length, expected[key][0])
    assert.equal(reading({ data, layer, point: info.sea ? [-123.5, -1.5] : [-63.25, -3.25] }), expected[key][1])
    assert.equal(reading({ data, layer, point: info.sea ? [-63.25, -3.25] : [-123.5, -1.5] }), undefined)
    if (key === 'ocean') assert.equal(reading({ data, layer, point: [-34.5, 53.5] }), 114.2)
    assert.ok(layer.note?.includes(info.positive.toLowerCase()))
    assert.ok(layer.stops.some(([n]) => n === 0))
  }
  assert.equal(carbonLayer('land').stops[0][1], carbonLayer('change').stops.at(-1)![1])
})

test('EDGAR labels six joint reporting areas and ranks each once even when selected through the smaller member', () => {
  const areas = reportingPlaces({ countries: observations.rows, groups: edgarAreas })
  const ranked = areas.filter((c) => c.id === c.reporter)
  assert.equal(areas.length, 221)
  assert.equal(ranked.length, 214)
  assert.equal(ranked.filter((c) => book[c.reporter]?.ch4).length, 207)
  assert.equal(ranked.filter((c) => book[c.reporter]?.n2o).length, 207)
  assert.equal(areas.find((r) => r.id === 'SSD')?.name, 'Sudan & South Sudan')
  assert.equal(areas.find((r) => r.id === 'SSD')?.reporter, 'SDN')
  assert.equal(areas.find((r) => r.id === 'MCO')?.reporter, 'FRA')
  assert.equal(areas.find((r) => r.id === 'VAT')?.reporter, 'ITA')
  assert.equal(areas.find((r) => r.id === 'PSE')?.reporter, 'ISR')
  assert.equal(areas.find((r) => r.id === 'AND')?.reporter, 'ESP')
  assert.equal(areas.find((r) => r.id === 'LIE')?.reporter, 'CHE')
  for (const record of areas) {
    const area = edgarAreas[record.id]
    if (!area) continue
    assert.equal(area.members.length, area.reporter === 'ITA' ? 3 : 2)
    assert.ok(area.members.includes(record.id))
    assert.equal(ranked.filter((c) => c.reporter === area.reporter).length, 1)
    for (const [key, series] of Object.entries(book[area.reporter])) {
      if (!/^(ch4|n2o)(\.|$)/.test(key)) continue
      for (const [, flag] of Object.values(series)) assert.equal(flag, 'JRC ' + area.members.join('+'))
    }
  }
  const standalone = reportingPlaces({ countries: observations.rows })
  assert.deepEqual(
    standalone.map((c) => c.reporter),
    observations.rows.map((c) => c.id),
  )
  assert.equal(standalone.find((r) => r.id === 'SSD')?.name, 'South Sudan')
})
