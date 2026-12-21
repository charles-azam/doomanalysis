import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  curtailment,
  flows,
  gridLabel,
  gridScale,
  gridYears,
  mapGrid,
  readGrid,
  type FrenchRegion,
  type GridView,
} from '../src/model/resources/delivery.ts'

const raw = JSON.parse(
  readFileSync('src/data/atlas/resources/delivery.json', 'utf8'),
) as typeof import('../src/data/atlas/resources/delivery.json')
const regions: FrenchRegion[] = raw.regions
const byId = (id: string) => regions.find((r) => r.id === id)!
const query = (text: string) => readGrid({ regions, query: new URLSearchParams(text) })
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

test('net transfers reverse RTE’s import sign and retain the reported balance', () => {
  const months = Array.from({ length: 12 }, () => [70, 2, 12, 81])
  const region: FrenchRegion = { id: '00', name: 'Test', path: '', x: 0, y: 0, months }
  assert.deepEqual(flows({ region, year: 2014, period: 1 }), {
    output: 70,
    pumped: 2,
    net: -12,
    demand: 81,
    residual: -1,
  })
  assert.deepEqual(flows({ region, year: 2014 }), { output: 840, pumped: 24, net: -144, demand: 972, residual: -12 })
  assert.equal(flows({ region, year: 2025 }), undefined)
  assert.equal(flows({ region, year: 2014, period: 13 }), undefined)
  assert.equal(flows({ region, year: 2014, period: -1 }), undefined)
  assert.equal(flows({ region: { ...region, months: months.slice(1) }, year: 2014 }), undefined)
  assert.equal(curtailment({}), undefined)
})

test('links preserve independent periods for measured transfers and study seasons', () => {
  assert.deepEqual(query(''), { grid: 'limits', region: '75', period: 0, year: 2025 })
  assert.deepEqual(query('grid=constructor&gridyear=2013&period=5&region=__proto__'), query(''))
  assert.deepEqual(query('grid=flows&gridyear=2022&period=12&region=44'), {
    grid: 'flows',
    region: '44',
    period: 12,
    year: 2022,
  })
  assert.equal(query('grid=limits&period=3.5').period, 0)
  assert.equal(query('grid=flows&period=13&gridyear=2026').year, 2025)
  assert.equal(query('grid=flows&period=13&gridyear=2026').period, 0)
  const measured = mapGrid({ regions, view: query('grid=flows&region=44&period=12') }).find(
    (r) => r.region.id === '44',
  )!
  assert.equal(measured.value, 4.799032)
  assert.equal(measured.cut, 179791)
  const winter = mapGrid({ regions, view: query('region=44&period=4') }).find((r) => r.region.id === '44')!
  assert.equal(winter.value, 111.19)
  assert.equal(winter.balance?.net, 47110961)
})

test('13 region shapes have unique codes and internal label anchors on one Lambert grid', () => {
  assert.equal(regions.length, 13)
  assert.equal(new Set(regions.map((r) => r.id)).size, 13)
  for (const { id, x, y, path } of regions) {
    assert.match(id, /^\d{2}$/)
    assert.match(path, /^(?:M[\d, ]+Z)+$/)
    let inside = false
    for (const ring of path.slice(1, -1).split('ZM')) {
      const points = ring.split(' ').map((pair) => pair.split(',').map(Number))
      for (const [index, [a, b]] of points.entries()) {
        assert.ok(a >= 0 && a <= 1180 && b >= 0 && b <= 1092)
        const [c, d] = points.at(index - 1)!
        if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside
      }
    }
    assert.ok(inside, id + ' label fell outside its region')
  }
})

test('all 1,872 regional observations reconcile within the source residuals', () => {
  const residuals: number[] = []
  for (const region of regions) {
    assert.equal(region.months.length, 144)
    for (const year of gridYears) {
      const annual = flows({ region, year })!
      const monthly = Array.from({ length: 12 }, (_, i) => flows({ region, year, period: i + 1 })!)
      residuals.push(...monthly.map((m) => Math.abs(m.residual)))
      for (const key of ['output', 'pumped', 'net', 'demand', 'residual'] as const) {
        assert.equal(sum(monthly.map((m) => m[key])), annual[key])
      }
    }
  }
  assert.equal(residuals.length, 1872)
  assert.equal(residuals.filter((v) => v > 1).length, 63)
  assert.equal(Math.max(...residuals), 10102)
  assert.equal(flows({ region: byId('76'), year: 2021, period: 5 })?.residual, -10102)
  assert.equal(flows({ region: byId('11'), year: 2025 })?.net, -62827724)
  assert.deepEqual(flows({ region: byId('75'), year: 2025 }), {
    output: 58966192,
    pumped: 0,
    net: 17641645,
    demand: 41324548,
    residual: -1,
  })
  assert.deepEqual(flows({ region: byId('44'), year: 2025, period: 12 }), {
    output: 9027727,
    pumped: 92171,
    net: 4799032,
    demand: 4136524,
    residual: 0,
  })
})

test('the 2024 plan separates operating and declared MW from curtailment and leaves Corsica unassessed', () => {
  assert.equal(curtailment({ study: byId('94').study }), undefined)
  assert.equal(curtailment({ study: byId('11').study }), 0)
  assert.equal(curtailment({ study: byId('11').study, period: 5 }), undefined)
  const covered = regions.flatMap((r) => (r.study ? [r.study] : []))
  assert.equal(covered.length, 12)
  assert.deepEqual(
    [1, 2, 3, 4].map((period) => sum(covered.map((study) => curtailment({ study, period })!))),
    [115095, 518607, 77525, 384640],
  )
  const aquitaine = byId('75').study!
  assert.equal(aquitaine.renewables, 18829)
  assert.equal(aquitaine.peak, 2803)
  assert.equal(curtailment({ study: aquitaine }), 294018)
  assert.equal(curtailment({ study: aquitaine, period: 2 }), 204145)
  assert.equal(curtailment({ study: byId('44').study, period: 4 }), 111190)
})

test('407 estimated constraints cover 11 regions, with duration bands counted once', () => {
  const cases = regions.flatMap((row) => (row.study ? [row.study] : []))
  assert.equal(cases.filter((row) => row.limits > 0).length, 11)
  assert.equal(sum(cases.map((row) => row.limits)), 407)
  assert.equal(sum(cases.map((row) => row.frequent)), 41)
  assert.equal(sum(cases.map((row) => row.daytime)), 200)
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((i) => sum(cases.map((row) => row.durations[i]))),
    [72, 274, 52, 9, 0],
  )
  for (const c of cases) assert.equal(sum(c.durations), c.limits)
})

test('annual and monthly map extents contain every region without hiding small transfers', () => {
  for (const grid of ['flows', 'limits'] as const) {
    for (const year of gridYears) {
      for (let period = 0; period <= (grid === 'flows' ? 12 : 4); period++) {
        const view: GridView = { grid, year, period, region: '75' }
        const scale = gridScale(view)
        for (const row of mapGrid({ regions, view })) {
          if (row.value == null) {
            assert.equal(row.region.id, '94')
            assert.equal(grid, 'limits')
            continue
          }
          assert.ok(row.value >= scale.ticks[0].value && row.value <= scale.ticks.at(-1)!.value)
          const label = gridLabel({ value: row.value, signed: grid === 'flows' })
          if (row.value !== 0) assert.notEqual(Number(label.replace('−', '-')), 0)
          if (row.value < 0) assert.ok(label.startsWith('−'))
        }
      }
    }
  }
  assert.equal(gridLabel({ signed: true }), '—')
  assert.equal(gridLabel({ signed: false, value: 0 }), '0')
})

test('national cost accounts tie to original reports without pricing each curtailed MWh', () => {
  const cost = raw.cost
  assert.deepEqual(cost.gridGWh, [2, 6, 27, 48, 220, 373, 473])
  assert.deepEqual(cost.priceTWh, [1.7, 2.9])
  assert.equal(cost.naza, 31)
  assert.equal(Math.round(sum(cost.france) * 10), 719)
  const eurosPerMWh = (cost.france[1] * 1000) / cost.adjustmentGWh
  assert.equal(Math.round(eurosPerMWh), cost.adjustmentRate)
  assert.deepEqual(cost.germany.map(sum), [2954, 3079])
  assert.equal(sum(cost.germany[1].slice(2)), 1378)
  assert.equal(cost.interventionsGWh, 30392)
})
