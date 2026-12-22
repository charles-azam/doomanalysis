import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { cellAt, missing, reading, type Coordinate } from '../src/model/earth/field.ts'
import { fields, type MapKey } from '../src/model/resources/energy-fields.ts'
import {
  annualCost,
  annualReading,
  budgetMap,
  charges,
  landScreen,
  pathways,
  price,
  quality,
  scopeNote,
  supplyCurve,
  technologies,
  withinBudget,
  zoneReading,
  type Deployment,
  type Potential,
  type PotentialBook,
  type SolarProfiles,
  type WindZone,
} from '../src/model/resources/energy.ts'
import {
  balance,
  cyclicStorage,
  dates,
  gapSeries,
  weekAt,
  weekLength,
  type EnergyBalance,
  type PowerTrace,
} from '../src/model/resources/reliability.ts'
import { getStaticPaths, GET } from '../src/pages/atlas/resources/reliability/[year].json.ts'

const load = <T>(name: string): T =>
  JSON.parse(readFileSync('src/data/atlas/resources/' + name + '.json', 'utf-8')) as T
function close(x: number, y: number, tolerance = 1e-6) {
  assert.ok(Math.abs(x - y) < tolerance, x + ' ≠ ' + y)
}
const paris: Coordinate = [2.35, 48.86]
function layerData(key: MapKey) {
  const layer = fields[key]
  const raw = gunzipSync(readFileSync('public' + layer.url))
  assert.equal(raw.length, layer.width ** 2)
  return new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2)
}

test('national figures keep a small rounded observation distinct from a missing one', () => {
  assert.equal(annualReading({ form: 'mw', year: 2025 }), undefined)
  const row = annualReading({ series: [[null, 0], '-e', 2], form: 'mw', year: 2017 })!
  assert.equal(row.number, 0)
  assert.equal(row.label, '~0')
  assert.match(row.note, /Below 0.5 MW.*IRENA estimate/)
  assert.equal(annualReading({ series: [[null, 0], '-e', 2], form: 'mw', year: 2016 }), undefined)
  assert.equal(annualReading({ series: [[1], 'q', 2], form: 'gwh', year: 2016 })!.number, 0.001)
})

test('the cost ceiling uses inclusive, ordered generation blocks and preserves empty source coverage', () => {
  const tech: Potential = {
    capex: 500,
    fixed: 0.02,
    annuity: 0.08,
    variable: 0.002,
    years: 20,
    rows: {
      X: [
        [100, 100000],
        [500, 1000000],
      ],
    },
  }
  close(annualCost({ tech, mw: 500, mwh: 1000000 }), 27e6)
  const curve = supplyCurve({ tech, id: 'X' })
  assert.deepEqual(
    curve.map((s) => [s.start, s.end, s.cost]),
    [
      [0, 1e6, 27],
      [1e6, 1.1e6, 52],
    ],
  )
  assert.equal(withinBudget({ curve, ceiling: 26 })!.count, 0)
  assert.equal(withinBudget({ curve, ceiling: 26 })!.average, undefined)
  assert.equal(withinBudget({ curve, ceiling: 27 })!.average, 27)
  assert.equal(withinBudget({ curve, ceiling: 27 })!.twh, 1)
  assert.equal(withinBudget({ curve, ceiling: 27 })!.gw, 0.5)
  close(withinBudget({ curve, ceiling: 52 })!.average!, 32.2 / 1.1)
  assert.equal(withinBudget({ curve: supplyCurve({ tech, id: 'Y' }), ceiling: 99 }), undefined)
  assert.equal(price('0'), 0)
  assert.equal(price('0.875'), 0.875)
  for (const raw of [null, '', '  ', '-1', '1e20', 'NaN']) assert.equal(price(raw), 50)
})

test('an annual energy match can have half-hour deficits and surpluses in the same week', () => {
  const load = Array.from({ length: weekLength }, () => 1000)
  const zero = load.map(() => 0)
  const profile: PowerTrace = {
    load,
    wind: load.map((_, i) => (i < 168 ? 0 : 2000)),
    solar: zero,
    hydro: zero,
    nuclear: zero,
    pump: zero,
    exchange: zero,
    exclude: [],
  }
  const week = weekAt({ profile, start: 0, multiplier: 1 })!
  assert.equal(week.hours, 84)
  assert.equal(week.consecutive, 84)
  close(week.deficit, 0.084)
  close(week.surplus, 0.084)
  close(week.load, week.scaled)
  close(week.storage, 0.084)
  const cycle = cyclicStorage({ profile, multiplier: 1 })!
  close(cycle.capacity, 0.084)
  close(cycle.levels[0], 0.084)
  close(cycle.levels[168], 0)
  close(cycle.levels[336], cycle.levels[0])
  assert.equal(cyclicStorage({ profile, multiplier: 1.5 }), undefined)
  const reversed = cyclicStorage({ profile: { ...profile, wind: profile.wind.toReversed() }, multiplier: 1 })!
  close(reversed.levels[0], 0)
  close(reversed.capacity, cycle.capacity)
  const many = profile.wind.map((_, i) => (i % 2 === 0 ? 0 : 2000))
  const week2 = weekAt({ profile: { ...profile, wind: many }, start: 0, multiplier: 1 })!
  close(week2.storage, 0.0005)
  close(week2.surplus, week.surplus)
  close(week2.deficit, week.deficit)
  assert.deepEqual(gapSeries({ profile, multiplier: 1 }), [0])
  for (const start of [-1, 0.5, 1]) assert.equal(weekAt({ profile, start, multiplier: 1 }), undefined)
  profile.exclude = [0]
  assert.equal(weekAt({ profile, start: 0, multiplier: 1 }), undefined)
  assert.deepEqual(gapSeries({ profile, multiplier: 1 }), [null])
})

test('World Bank daily yield, monthly summaries and land filters retain their published units', () => {
  const profiles = load<SolarProfiles>('solar')
  assert.equal(Object.keys(profiles).length, 209)
  assert.equal(profiles.FRA.yield, 3.3861)
  assert.equal(profiles.FRA.cost, 95.4)
  assert.equal(profiles.CHL.scope, 'up to parallel 45°S')
  assert.ok(profiles.FRA.fraction < 1)
  for (const r of Object.values(profiles)) {
    assert.equal(r.months.length, 12)
    assert.ok(r.area > 0 && r.fraction > 0 && r.fraction <= 1 && r.cost > 0 && r.season >= 1 && r.ghi > 0)
    assert.ok(r.distribution[0] <= r.distribution[1] && r.distribution[1] <= r.distribution[2])
    close(r.yield, r.months.reduce((sum, n) => sum + n, 0) / 12, 0.011)
  }
  const checks: [MapKey, number, number | undefined][] = [
    ['pv', 1793806, 3.12],
    ['sun', 1771130, 3.18],
    ['physical', 1155442, undefined],
    ['land', 1081807, undefined],
    ['cost', 1690518, 104.4],
    ['season', 1768925, 3.38],
    ['zones', 1768967, 0],
  ]
  for (const [k, size, expected] of checks) {
    const data = layerData(k),
      layer = fields[k]
    assert.equal(reading({ layer, data, point: paris }), expected)
    assert.equal(reading({ layer, data, point: [-147, 0] }), undefined)
    let count = 0,
      first = 0,
      second = 0
    for (let i = 0; i < data.length; i++) {
      const raw = data[i]
      if (raw === missing) continue
      count++
      if (k === 'zones') {
        const { clear, remaining } = landScreen(raw)
        if (clear > 100 || remaining > clear) assert.fail('non-nested masks at cell ' + i)
        if (clear) first++
        if (remaining) second++
      }
    }
    assert.equal(count, size)
    if (k === 'zones') {
      assert.deepEqual(landScreen(data[cellAt({ point: [-71, -30], width: layer.width }).index]), {
        clear: 49,
        remaining: 49,
      })
      assert.equal(first, 1155442)
      assert.equal(second, 1081807)
    }
  }
})

test('wind polygons always identify a workbook zone and preserve both GIS disagreements', () => {
  const zones = load<WindZone[]>('offshore')
  assert.equal(zones.length, 179)
  assert.equal(new Set(zones.map((z) => z.sheet + z.row)).size, zones.length)
  assert.equal(zones.filter((z) => z.id).length, 130)
  assert.equal(new Set(zones.flatMap((z) => (z.id ? [z.id] : []))).size, 130)
  assert.deepEqual(
    zones.filter((z) => z.floatingGIS != null).map((z) => [z.id, z.floating, z.floatingGIS]),
    [
      ['USA', 2786.815, 1298.097613],
      ['KWT', 0.09925032, 0.049625],
    ],
  )
  const data = layerData('wind'),
    layer = fields.wind
  const sample = zoneReading(reading({ layer, data, point: [-1.05, 49.99] })!)
  assert.equal(sample.kind, 4)
  assert.equal(zones[sample.index].id, 'FRA')
  assert.equal(zones[sample.index].floating, 453.62068)
  const seen = new Set<number>(),
    classes = [0, 0, 0, 0, 0]
  for (let i = 0; i < data.length; i++) {
    const raw = data[i]
    if (raw === missing) continue
    const { kind, index } = zoneReading(raw)
    if (kind < 1 || kind > 4 || !zones[index]) assert.fail('invalid wind zone at ' + i)
    seen.add(index)
    classes[kind]++
  }
  assert.deepEqual(classes, [0, 40956, 86507, 61076, 227547])
  assert.equal(seen.size, 168)
  assert.deepEqual(zones.find((z) => z.id === 'DNK')!.pin, [11.125, 56.208333])
  zones.forEach((zone, index) => {
    assert.equal(Boolean(zone.pin), seen.has(index))
    if (zone.pin) {
      const sample = reading({ layer, data, point: zone.pin as Coordinate })
      assert.notEqual(sample, undefined)
      assert.equal(zoneReading(sample!).index, index)
    }
  })
})

test('geothermal observations count each parent ID once and retain the median and its source IDs', () => {
  const raw = layerData('heat'),
    layer = fields.heat
  const records = JSON.parse(readFileSync('public/atlas/resources/heat.json', 'utf-8')) as Record<number, number[]>
  assert.equal(Object.keys(records).length, 10229)
  assert.equal(reading({ layer, data: raw, point: paris }), 76)
  assert.deepEqual(records[cellAt({ point: paris, width: 360 }).index], [24, 44, 156.8, 24373, 24377])
  let n = 0
  const medians = new Set<number>()
  for (let i = 0; i < raw.length; i++) {
    const row = records[i]
    if (raw[i] === missing) {
      if (row) assert.fail('missing median at ' + i)
      continue
    }
    const [size, min, max, ...ids] = row
    const value = layer.decode!(raw[i])
    assert.ok(value >= min && value <= max)
    assert.equal(ids.length, size % 2 ? 1 : 2)
    for (const id of ids) {
      assert.ok(id > 0 && id <= 71934 && !medians.has(id))
      medians.add(id)
    }
    n += size
  }
  assert.equal(n, 71934)
})

test('IRENA deployment maps retain each source year, quality flag and separate pumped generation', () => {
  const data = load<Deployment>('deployment')
  const expected = {
    pv: [2388375, 2091123],
    onshore: [1199875, 2295782],
    offshore: [91141, 203509],
    hydro: [1295806, 4472387],
    pumped: [159879, 160674],
    marine: [490, 810],
    geothermal: [15624, 97679],
    csp: [8334, 14669],
  }
  for (const tech of technologies) {
    const world = data[tech].WLD
    assert.deepEqual([world.mw![0].at(-1), world.gwh![0].at(-1)], expected[tech])
    for (const row of Object.values(data[tech]))
      for (const form of ['mw', 'gwh'] as const) {
        const series = row[form]
        if (!series) continue
        const [values, flags, page] = series
        assert.equal(values.length, form === 'mw' ? 10 : 9)
        assert.equal(flags.length, values.length)
        assert.ok(page > 0)
        values.forEach((v, i) => {
          if (v === null) assert.equal(flags[i], '-')
          else assert.ok(v >= 0 && Number.isInteger(v) && quality[flags[i]])
        })
      }
  }
  assert.equal(annualReading({ series: data.pv.FRA.mw, form: 'mw', year: 2025 })!.number, 31.443)
  assert.equal(annualReading({ series: data.pv.FRA.gwh, form: 'gwh', year: 2025 }), undefined)
  assert.deepEqual(charges.pv, [44, 667, 16])
  const costs = load<Record<string, Record<string, number[]>>>('energy-costs')
  assert.equal(Object.keys(costs.pv).length, 12)
  assert.equal(Object.keys(costs.onshore).length, 11)
  assert.deepEqual(costs.onshore.Europe, [40, 54, 83])
})

test('a higher price ceiling cannot make an expanding national resource fade on the DLR map', () => {
  const book = load<PotentialBook>('potential')
  for (const path of pathways) {
    const tech = book[path]
    const zero = budgetMap({ tech, ceiling: 0 })
    const low = budgetMap({ tech, ceiling: 50 })
    const high = budgetMap({ tech, ceiling: 80 })
    const maximum = Math.max(...Object.values(tech.rows).map((rows) => rows.reduce((a, r) => a + r[1], 0) / 1e6))
    assert.equal(low.scale.unit, 'TWh/year')
    close(low.scale.ticks.at(-1)!.value, maximum)
    assert.deepEqual(zero.scale.ticks, low.scale.ticks)
    assert.deepEqual(high.scale.ticks, low.scale.ticks)
    for (const [id, row] of low.data) {
      assert.equal(zero.data.get(id)!.twh, 0)
      const enlarged = high.data.get(id)!
      assert.ok(high.scale.position(enlarged.twh) >= low.scale.position(row!.twh))
    }
    if (path === 'fixed') {
      close(low.data.get('FRA')!.twh, 304.39, 0.005)
      close(high.data.get('FRA')!.twh, 319.98, 0.005)
      assert.equal(low.data.get('CHE'), undefined)
    }
  }
})

test('DLR 2030 potential by technology re-prices each site block and excludes separately reported areas', () => {
  const book = load<PotentialBook>('potential')
  const counts = { ground: [197, 304], roof: [196, 341], onshore: [197, 6033], fixed: [137, 725], floating: [139, 634] }
  const economies = new Set<string>()
  for (const path of pathways) {
    const tech = book[path]
    close(tech.annuity, 0.06 / (1 - 1.06 ** -tech.years))
    const ids = Object.keys(tech.rows)
    assert.deepEqual([ids.length, ids.reduce((sum, id) => sum + tech.rows[id].length, 0)], counts[path])
    for (const id of ids) {
      economies.add(id)
      const curve = supplyCurve({ tech, id })
      let total = 0,
        last = 0
      for (const block of curve) {
        assert.ok(block.mw > 0 && block.mwh > 0 && block.mwh <= 8784 * block.mw)
        assert.ok(block.cost > 0 && block.cost >= last)
        assert.equal(block.start, total)
        total += block.mwh
        assert.equal(block.end, total)
        last = block.cost
      }
      const budget = withinBudget({ curve, ceiling: last })!
      assert.equal(budget.share, 1)
      assert.equal(budget.count, curve.length)
    }
  }
  assert.equal(economies.size, 216)
  const curve = supplyCurve({ tech: book.onshore, id: 'FRA' })
  const result = withinBudget({ curve, ceiling: 35 })!
  assert.equal(result.count, 2)
  close(result.gw, 400.00427)
  close(result.twh, 1418.49344)
  assert.match(scopeNote({ id: 'USA', path: 'floating' })!, /Alaska/)
  assert.equal(scopeNote({ id: 'USA', path: 'ground' }), undefined)
})

test('RTE annual demand, generation, gaps, daylight-saving omissions and archived worst windows reconcile', async () => {
  const reports = load<Record<string, EnergyBalance>>('low-weeks')
  const paths = getStaticPaths()
  assert.equal(paths.length, 14)
  const sum = (values: number[]) => values.reduce((s, n) => s + n, 0)
  for (const path of paths) {
    const y = path.params.year
    const year = Number(y)
    const profile = (await GET({ props: path.props }).json()) as PowerTrace
    const slots = (year % 4 === 0 ? 366 : 365) * 48
    for (const [key, values] of Object.entries(profile)) assert.equal(values.length, key === 'exclude' ? 2 : slots)
    const row = reports[y],
      baseline = balance(row)
    assert.equal(row.demand, sum(profile.load))
    assert.equal(row.renewable, sum(profile.solar) + sum(profile.wind))
    close(baseline.annual, baseline.multiplier * baseline.annualObserved)
    const series = gapSeries({ profile, multiplier: baseline.multiplier })
    assert.equal(series.length, slots - 335)
    assert.equal(series.filter((s) => s === null).length, 2 * (336 + 47))
    const maximum = Math.max(...series.map((s) => s ?? -Infinity))
    close(maximum, baseline.gap)
    assert.equal(series.indexOf(maximum), row.start)
    for (const at of profile.exclude) {
      assert.equal(series[at], null)
      assert.equal(series[at - 335], null)
      assert.equal(series[at + 47], null)
      assert.notEqual(series[at - 336], null)
      assert.notEqual(series[at + 48], null)
    }
    const week = weekAt({ profile, start: row.start, multiplier: baseline.multiplier })!
    close(week.deficit - week.surplus, maximum)
    close(week.load, baseline.load)
    const cycle = cyclicStorage({ profile, multiplier: baseline.multiplier })!
    close(cycle.levels[0], cycle.levels.at(-1)!)
    close(cycle.levels[cycle.high], cycle.capacity)
    close(cycle.levels[cycle.low], 0)
    assert.ok(cycle.capacity >= week.storage && week.storage >= maximum - 1e-8)
    for (let i = 0; i < slots; i++) {
      const net = ((profile.solar[i] + profile.wind[i]) * baseline.multiplier - profile.load[i]) / 1000
      if (net > cycle.charge || -net > cycle.discharge || cycle.levels[i] < 0 || cycle.levels[i] > cycle.capacity)
        assert.fail('ideal storage crossed its recorded bounds')
      close(cycle.levels[i + 1], cycle.levels[i] + net / 2000)
    }
    close(week.actual, baseline.generated)
    if (year === 2025) {
      assert.equal(row.start, 657)
      assert.match(dates({ year, index: row.start, clock: true }), /14 Jan.*16:30/)
      close(baseline.annual, 443.879279)
      close(baseline.annualObserved, 82.128768)
      close(baseline.gap, 9.11244, 0.00001)
      assert.equal(week.hours, 168)
      close(cycle.capacity, 43.7696, 0.0001)
      close(cycle.charge, 105.344, 0.001)
      close(cycle.discharge, 78.10045, 0.00001)
      assert.equal(cycle.low, 4148)
      assert.equal(cycle.high, 15257)
      assert.equal(week.consecutive, 168)
      close(week.rows[week.peak].gap, 78.10045, 0.00001)
    }
  }
})
