import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  areaMines,
  companyIndex,
  producerCosts,
  copperMap,
  copperQuery,
  cuYears,
  equivalents,
  isPin,
  localFocus,
  locationSource,
  mineReport,
  netReliance,
  pelambresWater,
  producerSource,
  readCopper,
  regions,
  unitValue,
  waterIntake,
  type CopperBook,
  type Mine,
  type Run,
} from '../src/model/resources/copper.ts'

import { sortRows } from '../src/model/rank-order.ts'
import { fraction } from '../src/model/resources/format.ts'
import { waterDuty } from '../src/model/resources/minerals.ts'
const copper = JSON.parse(readFileSync('src/data/atlas/resources/copper.json', 'utf8')) as CopperBook
const { national, costs, acid, reports, intensity } = copper
const mines: Mine[] = copper.mines
const area = copper.regions
const site = (id: string) => mines.find((m) => m.id === id)!
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
const close = (a: number, b: number, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, a + ' ≠ ' + b)

test('Chilean operation, year and region resolve together, including zero-output years and invalid requests', () => {
  const read = (query: string) => readCopper({ mines, query: new URLSearchParams(query) })
  assert.deepEqual(read(''), { mine: 'escondida', year: 2025, area: undefined })
  assert.deepEqual(read('mine=__proto__&cuYear=2027&cuRegion=unknown'), read(''))
  assert.deepEqual(read('mine=tomic&cuRegion=coquimbo&cuYear=2006'), { mine: 'pelambres', year: 2006, area: 4 })
  assert.deepEqual(read('mine=cerro-colorado&cuYear=2025&cuRegion=tarapaca'), {
    mine: 'cerro-colorado',
    year: 2025,
    area: 1,
  })
  assert.equal(read('cuRegion=ohiggins').mine, 'teniente')
  assert.equal(read('mine=cenizas').mine, 'cenizas')
  assert.equal(read('cuRegion=arica&cuYear=2000').mine, 'pampa-camarones')
  assert.deepEqual(
    cuYears,
    [...Array(26)].map((_, i) => 2025 - i),
  )
  for (const [j, key] of regions.entries()) {
    const places = areaMines({ mines, area: j })
    assert.ok(places.length > 0)
    for (const m of places) {
      const current = localFocus({ mines, year: 2013, area: j, mine: m.id })
      const { mine, cuRegion, cuYear } = copperQuery(current)
      assert.equal(cuRegion, key)
      assert.deepEqual(read('mine=' + mine + '&cuRegion=' + cuRegion + '&cuYear=' + cuYear), current)
    }
  }
})

test('All 26 vintages tie independently across operations, producing regions and the national account', () => {
  assert.equal(mines.length, 35)
  assert.equal(new Set(mines.map((m) => m.id)).size, 35)
  assert.equal(area.length, 8)
  for (const [i, output] of national.output.entries()) {
    close(sum(mines.map((m) => m.output[i])), output)
    close(sum(mines.filter((m) => m.division).map((m) => m.output[i])), national.codelco[i])
    close(sum(area.map((r) => r.output[i])), output)
    close(sum(area.map((r) => r.sx[i])), national.sx[i])
    close(sum(area.map((r) => r.other[i])), national.other[i])
    close(national.sx[i] + national.fire[i] + national.electro[i], national.refined[i], 0.100001)
    for (const row of area) close(row.sx[i] + row.other[i], row.output[i])
  }
  assert.equal(national.output[25], 5388.2)
  assert.equal(national.refined[25], 1671.2)
  assert.equal(national.smelter[25], 821.1)
  assert.equal(site('escondida').output[25], 1345.1)
  assert.equal(site('cerro-colorado').output[25], 0)
  assert.equal(site('pelambres').output[25], 305.9)
  // Two official breakdowns disagree locally. Never synthesize a regional total from pins.
  close(sum(areaMines({ mines, area: 4 }).map((m) => m.output[12])), 511.4)
  assert.equal(area[4].output[12], 497.8)
})

test('Los Pelambres plant design, mine share and surveyed Coquimbo intake have separate denominators', () => {
  const { year, region, plant, mineSeaPercent } = pelambresWater({ book: copper })
  const row = area[site('pelambres').region!]
  assert.equal(year, 2025)
  assert.equal(row.name, 'Coquimbo')
  assert.deepEqual(region, { name: row.name, ...waterIntake({ row, year }) })
  assert.equal(region.water, 1516.7)
  assert.equal(region.continental, 1209.2)
  assert.equal(region.desal, 307.5)
  assert.equal(region.raw, 0)
  assert.equal(fraction({ value: region.sea, sum: region.water }), '20.3%')
  assert.equal(waterIntake({ row, year: 2024 }).sea, 365)
  assert.equal(waterIntake({ row, year: 2014 }).sea, null)
  assert.equal(mineSeaPercent, 44)
  assert.deepEqual(plant, { capacity: 400, target: 800 })
  const design = waterDuty({ litresPerSecond: plant.capacity, distance: 61, lift: 1000, price: 50 })
  assert.equal(design.m3, 12_614_400)
  assert.equal(design.gwh.toFixed(2), '101.71')
})

test('33 reference points are individually sourced and remain visible at national and regional zoom', () => {
  const pins = mines.filter(isPin)
  assert.equal(pins.length, 33)
  assert.equal(new Set(pins.filter((m) => m.usgs).map((m) => m.usgs)).size, 31)
  assert.deepEqual(
    mines.filter((m) => !isPin(m)).map((m) => m.id),
    ['cenizas', 'other'],
  )
  assert.deepEqual(
    pins.filter((m) => m.survey === 2015).map((m) => m.id),
    ['caserones', 'franke'],
  )
  for (const m of pins) {
    assert.ok(m.lon <= -67 && m.lon >= -72 && m.lat <= -17 && m.lat >= -35)
    assert.ok(locationSource(m).startsWith('https://'))
    for (const box of [area[m.region].box, undefined]) {
      const map = copperMap({ box })
      const [x, y, w, h] = map.viewBox.split(' ').map(Number)
      assert.ok(m.x > x && m.y > y && m.x < x + w && m.y < y + h)
      assert.equal(w, map.span)
      assert.ok(map.bar < map.span)
    }
  }
  assert.match(locationSource(site('kozan')), /1104195272#page=5$/)
  assert.match(locationSource(site('pampa-camarones')), /1104217703#page=5$/)
  assert.match(producerSource({ site: site('pelambres'), year: 2015 }), /xlsx$/)
  assert.match(producerSource({ site: site('pelambres'), year: 2016 }), /#page=19$/)
  assert.match(producerSource({ site: site('teniente'), year: 2024 }), /#page=18$/)
})

test('Water extraction, consumption and electricity use have different coverage and units', () => {
  for (const key of ['water', 'continental', 'desal', 'raw'] as const) {
    for (let i = 0; i < 26; i++) {
      if (i < 15) assert.equal(national[key][i], null)
      else close(sum(area.map((r) => r[key][i]!)), national[key][i]!)
    }
  }
  for (const r of [...area, national]) {
    for (let i = 15; i <= 25; i++) close(r.water[i]!, r.continental[i]! + r.desal[i]! + r.raw[i]!)
  }
  assert.equal(national.water[25], 22048.8)
  assert.equal(national.desal[25]! + national.raw[25]!, 8111.7)
  assert.equal(national.allMillWater[25], 0.6)
  assert.equal(national.millWater[25], 0.32)
  assert.equal(national.hydroWater[25], 0.053)
  assert.equal(national.seaPower[14], null)
  assert.equal(national.seaPower[15], 2198)
  close(national.seaPower[25]! / 3600, 3.45)
  assert.equal(national.oreEnergy[25], null)
  assert.equal(national.copperEnergy[25], null)
  close(national.oreEnergy[24]! / national.oreEnergy[5]!, 1.0921, 0.0001)
  close(national.copperEnergy[24]! / national.copperEnergy[5]!, 1.8064, 0.0001)
  assert.equal(national.grade[0], 1.29)
  assert.equal(national.grade[25], 0.58)
})

test('Corporate real cost indices retain their own bases, gaps and company scopes', () => {
  assert.equal(Object.keys(costs).length, 13)
  assert.ok(Object.values(costs).every((values) => values[5] === 100 && values.slice(0, 5).every((n) => n == null)))
  assert.deepEqual(costs['Mantos Copper'].slice(19, 23), [null, null, null, null])
  assert.equal(costs['Cerro Colorado'][25], null)
  assert.equal(costs['Los Pelambres'][25], 371.1)
  assert.equal(companyIndex({ site: site('teniente'), costs }), 'Codelco')
  assert.equal(companyIndex({ site: site('pelambres'), costs }), 'Los Pelambres')
  assert.equal(companyIndex({ site: site('pampa-camarones'), costs }), undefined)
  assert.equal(companyIndex({ site: site('mantoverde'), costs }), 'Mantos Copper')
  assert.equal(companyIndex({ site: site('soldado'), costs }), 'Anglo American Sur')
})

test('Five operations retain distinct reporting periods and two separate Centinela feed grades', () => {
  assert.equal(mineReport('constructor'), undefined)
  assert.equal(mineReport('escondida'), 'escondida')
  assert.equal(mineReport('teniente'), undefined)
  const runs = Object.values(reports).flat() as Run[]
  assert.equal(runs.length, 75)
  for (const [key, series] of Object.entries(reports)) {
    for (const [i, row] of series.entries()) {
      assert.equal(row.year, series[0].year + i)
      assert.ok(row.grade > 0 && row.grade < 2 && row.ore > 0)
      assert.match(row.url, /\.pdf#page=\d+$/)
    }
    assert.equal(series.at(-1)?.year, key === 'escondida' ? 2026 : 2025)
  }
  for (const row of reports.escondida) {
    const recovery = row.metal / ((row.ore * row.grade) / 100)
    assert.ok(recovery > 0.79 && recovery < 0.86)
  }
  assert.equal(reports.escondida[0].ore, 71878)
  assert.equal(reports.escondida[7].grade, 0.99)
  assert.equal(reports.escondida[13].ore, 130864)
  assert.equal(reports.escondida[16].metal, 1082.5)
  assert.equal(reports.centinela.at(-1)?.grade, 0.56)
  assert.equal(reports.cathodes.at(-1)?.grade, 0.46)
  assert.equal(reports.zaldivar[0].year, 2018)
})

test('Los Pelambres mill balance is consistent with contained metal and distinct from payable metal', () => {
  const siteOutput = site('pelambres').output
  for (const r of reports.pelambres) {
    const recovered = (r.ore * (r.year % 4 === 0 ? 366 : 365) * r.grade * r.recovery) / 10000
    const cu = siteOutput[r.year - 2000]
    assert.ok(Math.abs(recovered / cu - 1) < 0.01)
    assert.ok(r.metal < cu)
  }
  const last = reports.pelambres.at(-1)!
  assert.equal(last.metal, 295.3)
  assert.equal(last.recovery, 90)
  assert.equal(last.net, 0.82)
  assert.equal(last.cost, 2.21)
  assert.equal(last.ore, 172.5)
  close((last.ore * 365 * last.grade * last.recovery) / 10000, 305.99775)
})

test('Acid imports reconcile by origin, customs value and apparent use without inventing a zero-tonne price', () => {
  assert.equal(acid.origins.length, 22)
  for (let i = 0; i <= 25; i++) {
    close(sum(acid.origins.map((r) => r.tonnes[i])), acid.tonnes[i])
    close(sum(acid.origins.map((r) => r.value[i])), acid.value[i])
    close(acid.imports[i] * 1000, acid.tonnes[i], 50.001)
    close(acid.made[i] + acid.imports[i] - acid.exports[i], acid.use[i])
  }
  assert.equal(acid.origins.find((o) => o.id === 'CHN')?.tonnes[25], 1473415)
  assert.equal(acid.origins.find((o) => o.id === 'PER')?.tonnes[25], 957524)
  assert.equal(netImportShare(25), 50.2)
  function netImportShare(i: number) {
    return Math.round(1000 * netReliance({ imports: acid.imports[i], exports: acid.exports[i], use: acid.use[i] })) / 10
  }
  close(unitValue({ thousand: acid.value[25], tonnes: acid.tonnes[25] })!, 154.75, 0.01)
  assert.equal(unitValue({ thousand: 24, tonnes: 0 }), undefined)
})

test('Copper scale comparisons use whole vehicles and megawatts, never kWh of battery capacity or energy generated', () => {
  assert.equal(intensity.auto['Electric car'], 53.2)
  assert.equal(intensity.auto['Conventional car'], 22.3)
  assert.equal(intensity.power['Offshore wind'], 8000)
  assert.equal(intensity.power['Solar PV'], 2822.1)
  assert.equal(equivalents({ kt: 53.2, intensity: intensity.auto['Electric car'] }), 1e6)
  close(equivalents({ kt: site('pelambres').output[25], intensity: intensity.power['Offshore wind'] }) / 1000, 38.2375)
  assert.equal(equivalents({ kt: 0, intensity: 53.2 }), 0)
})

test('cost ranks and readouts use the same year, omitting unavailable group indices', () => {
  for (const name of ['GMP-10', 'GMP-10 + Codelco'] as const) {
    assert.deepEqual(costs[name].slice(19, 23), [null, null, null, null])
  }
  for (const year of cuYears.filter((y) => y >= 2005)) {
    const rows = producerCosts({ costs, year })
    for (const r of rows) {
      assert.equal(r.amount, costs[r.name as keyof typeof costs][year - 2000])
      assert.equal(r.values[year - 2005], r.amount)
      assert.ok(r.amount == null || r.amount > 0)
    }
    const ordered = sortRows({ rows, value: (r) => r.amount, ascending: false })
    if (year === 2025)
      assert.deepEqual(
        ordered.slice(0, 3).map((r) => [r.name, r.amount]),
        [
          ['Quebrada Blanca', 437.7],
          ['Los Pelambres', 371.1],
          ['Zaldívar', 365.9],
        ],
      )
    if (year === 2020) assert.equal(ordered[0].amount, 1228.4)
  }
})
