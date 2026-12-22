import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getStaticPaths, GET } from '../src/pages/atlas/resources/hydro/[place].json.ts'
import {
  type RiverBook,
  type SmallProject,
  type NetworkReach,
  type HydroPlant,
  budget,
  costSteps,
  distances,
  headExamples,
  hydroMetric,
  hydroFile,
  hydroSources,
  inside,
  outputHours,
  plantAt,
  plantEnergy,
  projectLink,
  screenProjects,
  stationLabel,
  stationKey,
} from '../src/model/resources/hydropower.ts'
import { hydroCamera, nearbyDot, stationProjection } from '../src/model/resources/hydro-view.ts'
import type { Coordinate } from '../src/model/earth/field.ts'
const estimates = JSON.parse(readFileSync('src/data/atlas/resources/hydro-potential.json', 'utf-8')) as RiverBook
const sites = JSON.parse(readFileSync('public' + hydroSources.projectFile, 'utf-8')) as SmallProject[]
const paths = getStaticPaths()
const plants = Object.fromEntries(paths.map((row) => [row.params.place, row.props.data]))
const all: HydroPlant[] = Object.values(plants).flat()

test('short hydro labels retain local unit distinctions and keep source names searchable', () => {
  const drance = all.find((s) => s.id === 'GHR06043')!
  const maison = all.find((s) => s.id === 'GHR02923')!
  assert.equal(stationLabel(drance), 'Nant de Drance')
  assert.match(drance.name, /NANT DE DRANCE/)
  assert.equal(stationLabel(maison), 'Grand’Maison')
  assert.equal(stationKey(stationLabel(maison)), stationKey('Grand maison'))
  assert.equal(stationKey('Höljes'), 'holjes')
  assert.ok(all.filter((s) => stationLabel(s) !== s.name).length >= 500)
  for (const rows of Object.values(plants)) {
    const labels = new Map<string, string>()
    for (const plant of rows as HydroPlant[]) {
      const label = stationLabel(plant).toLowerCase()
      assert.ok(label.length > 0)
      if (labels.has(label)) assert.equal(labels.get(label), plant.name.toLowerCase())
      labels.set(label, plant.name.toLowerCase())
    }
  }
})

test('power from a unit volume has the correct dimensions and no value for unknown head', () => {
  assert.equal(plantEnergy({}), undefined)
  assert.equal(plantEnergy({ head: 0 }), undefined)
  assert.equal(plantEnergy({ head: 13, volume: -1 }), undefined)
  assert.equal(plantEnergy({ head: 1 }), 2.725)
  assert.equal(plantEnergy({ head: 100 }), 272.5)
  assert.equal(plantEnergy({ head: 50, volume: 2_000_000 }), 272.5)
  assert.equal(plantAt({ plants: [], requested: 'absent' }), undefined)
  assert.equal(plantAt({ plants: plants.NOR, requested: 'missing' })?.id, plants.NOR[0].id)
})

test('investment ceilings are inclusive, reject invalid URLs and preserve zero as an empty portfolio', () => {
  assert.equal(budget(null), 8)
  assert.equal(budget(''), 8)
  assert.equal(budget('8.01'), 8)
  assert.equal(budget('-1'), 8)
  assert.equal(budget('abc'), 8)
  assert.equal(budget(' 0 '), 0)
  assert.equal(budget('6.123'), 6.12)
  const example = { ...sites[0], line: 1000, price: 4 }
  assert.equal(inside({ site: example, reach: 'one', limit: 4 }), true)
  assert.equal(inside({ site: example, reach: 'near', limit: 8 }), false)
  assert.equal(inside({ site: example, reach: 'one', limit: 3.99 }), false)
  const series = costSteps({
    sites: [
      { ...example, gwh: 0.1 },
      { ...example, gwh: 0.2 },
    ],
    reach: 'one',
  })
  assert.deepEqual(series, [
    { price: 0, gwh: 0 },
    { price: 4, gwh: 0.3 },
  ])
  assert.deepEqual(screenProjects({ sites: [example], reach: 'all', limit: 0 }), {
    included: [],
    cost: 0,
    kw: 0,
    gwh: 0,
  })
})

test('global hydro estimates use the correct thresholds and leave countries absent in table S2 blank', () => {
  assert.equal(Object.keys(estimates).length, 84)
  for (const [id, r] of Object.entries(estimates)) {
    assert.ok(r.river >= r.under500 && r.under500 >= r.under100 && r.under100 > 0, id)
    assert.ok(plants[id], id)
  }
  assert.deepEqual(estimates.CHN, { river: 8452, under500: 3068, under100: 2249, page: 21 })
  assert.deepEqual(estimates.NOR, { river: 324, under500: 59, under100: 5, page: 22 })
  assert.deepEqual(estimates.FRA, { river: 219, under500: 21, under100: 1, page: 23 })
  assert.equal(estimates.GNB, undefined)
  assert.equal(estimates.COG.under100, 22)
  assert.equal(estimates.COD.under100, 119)
  const sums = (['river', 'under500', 'under100'] as const).map((metric) =>
    Object.values(estimates).reduce((s, r) => s + r[metric], 0),
  )
  assert.deepEqual(sums, [55190, 10647, 5270])
  const layer = hydroMetric({ book: estimates, metric: 'under500' })
  const lower = hydroMetric({ book: estimates, metric: 'under100' })
  assert.deepEqual(lower.scale.ticks, layer.scale.ticks)
  assert.equal(lower.scale.ticks.at(-1)!.value, 3068)
  assert.equal(lower.scale.shade(lower.at('EGY')), layer.scale.shade(layer.at('EGY')))
  assert.ok(lower.scale.position(lower.at('CHN')) < layer.scale.position(layer.at('CHN')))
  assert.equal(hydroMetric({ book: estimates, metric: 'river' }).scale.ticks.at(-1)!.value, 8452)
  assert.equal(layer.at('CHN'), 3068)
  assert.ok(layer.sourceFor('NOR')?.endsWith('#page=22'))
  assert.equal(layer.at('QAT'), undefined)
  assert.equal(layer.sourceFor('QAT'), undefined)
})

test('all 680 January 2026 NVE capital ratios match the independent rounding intervals', () => {
  assert.equal(sites.length, 680)
  assert.equal(new Set(sites.map((r) => r.id)).size, 680)
  assert.equal(new Set(sites.map((r) => r.object)).size, 680)
  assert.equal(new Set(sites.map((r) => r.county)).size, 11)
  for (const row of sites) {
    assert.ok(row.price >= 1.66 && row.price <= 8 && row.gwh > 0)
    assert.ok((row.cost - 0.5) / (1000 * (row.gwh + 0.05)) <= row.price + 0.005)
    assert.ok((row.cost + 0.5) / (1000 * (row.gwh - 0.05)) >= row.price - 0.005)
    assert.ok(row.line >= 0 && row.road >= 0 && row.head > 0 && row.flow > 0)
    assert.ok(outputHours(row) > 0 && outputHours(row) < 8760)
    assert.equal(Number(new URL(projectLink(row)).searchParams.get('objectIds')), row.object)
  }
  assert.equal(sites[0].id, '156_284')
  assert.equal(sites[0].head, 12)
  assert.equal(sites[0].line, 369)
  assert.equal(sites[0].gwh, 33.4)
  assert.equal(sites[0].cost, 55415)
})

test('the cost frontier agrees with project sums and keeps capital and line reach as separate constraints', () => {
  for (const [limit, reach, n, kw, cost, gwh] of [
    [8, 'all', 680, 1799909, 36078002, 5946.9],
    [6, 'all', 189, 803758, 12798028, 2668.8],
    [6, 'one', 141, 607133, 9419343, 2009.4],
    [7, 'five', 336, 1123051, 19812398, 3715.5],
    [4, 'near', 17, 129496, 1411942, 433.2],
    [1.66, 'all', 1, 9833, 55415, 33.4],
  ] as const) {
    const result = screenProjects({ sites, reach, limit })
    assert.deepEqual([result.included.length, result.kw, result.cost, result.gwh], [n, kw, cost, gwh])
  }
  for (const reach of Object.keys(distances) as NetworkReach[]) {
    const steps = costSteps({ sites, reach })
    for (const [i, step] of steps.entries()) {
      if (i) assert.ok(step.gwh > steps[i - 1].gwh && step.price > steps[i - 1].price)
      const subset = screenProjects({ sites, reach, limit: step.price })
      assert.equal(step.gwh, subset.gwh)
    }
  }
})

test('country station files preserve inventory IDs and published heads with no fabricated coordinates', async () => {
  assert.equal(paths.length, 221)
  assert.equal(all.length, 7777)
  assert.equal(new Set(all.map((plant) => plant.id)).size, 7777)
  assert.equal(Object.values(plants).filter((group) => group.length).length, 127)
  assert.equal(all.filter((r) => r.head).length, 5355)
  assert.equal(all.filter((r) => !r.point).length, 4)
  assert.equal(all.filter((r) => r.duplicate).length, 4)
  for (const row of paths) {
    const data = await GET({ props: row.props }).json()
    assert.deepEqual(data, row.props.data)
    assert.equal(hydroFile(row.params.place), '/atlas/resources/hydro/' + row.params.place + '.json')
  }
  for (const x of headExamples) {
    const record = plantAt({ plants: plants[x.country], requested: x.id })
    assert.equal(record?.id, x.id)
    assert.equal(record?.name, x.name)
    assert.equal(record?.head, x.head)
  }
})

test('conservative storage join rejects the 56 large point shifts and retains exact inventory references', () => {
  const excluded = new Set([
    294, 718, 731, 1204, 1333, 1407, 2027, 2033, 2183, 2295, 2296, 2524, 2525, 2931, 2944, 3215, 3312, 3564, 3596, 3597,
    3714, 3722, 3734, 3749, 3784, 4016, 4104, 4109, 4119, 4178, 4215, 4309, 4340, 4510, 4534, 4727, 4741, 4774, 4810,
    4819, 4911, 4921, 4922, 4928, 4948, 4962, 4978, 5037, 5209, 5313, 5392, 5449, 5465, 5783, 6188, 6754,
  ])
  const joined = all.filter((r) => r.grand != null)
  assert.equal(joined.length, 2171)
  assert.equal(new Set(joined.map((r) => r.grand)).size, 2039)
  assert.ok(joined.every((r) => !excluded.has(r.grand!)))
  assert.equal(plants.EGY.find((r) => r.id === 'GHR02685')?.grand, 4478)
  assert.equal(plants.NOR.find((r) => r.id === 'GHR04608')?.grand, 3160)
  assert.equal(plants.CHN.find((r) => r.id === 'GHR02329')?.grand, 5410)
})

test('each country projection fits every observed coordinate, including one-point inventories', () => {
  const width = 502,
    height = 294
  for (const rows of [...Object.values(plants), sites]) {
    const projection = stationProjection({ rows, width, height })
    if (!rows.some((row) => row.point)) {
      assert.equal(projection, undefined)
      continue
    }
    assert.ok(projection)
    for (const row of rows) {
      if (!row.point) continue
      const xy = projection(row.point)!
      assert.ok(xy[0] > 0 && xy[0] < width && xy[1] > 0 && xy[1] < height, row.id)
    }
  }
})

test('site selection follows the zoomed map and keeps the selected point reachable at boundaries', () => {
  const pivot: Coordinate = [240, 70],
    width = 502,
    height = 294
  const view = hydroCamera({ pivot, width, height, k: 20 })
  assert.equal(view.k, 16)
  const x = pivot[0],
    y = pivot[1],
    cx = x * view.k + view.x,
    cy = y * view.k + view.y
  assert.equal(cx, width / 2)
  assert.equal(cy, height / 2)
  const candidates = [
    { x: x + 2, y },
    { x, y },
  ]
  assert.equal(nearbyDot({ dots: candidates, view, coords: [cx, cy] }), candidates[1])
  assert.equal(nearbyDot({ dots: candidates, view, coords: [0, 0] }), undefined)
  assert.deepEqual(hydroCamera({ pivot: [0, 0], width, height, k: 0 }), { x: 0, y: 0, k: 1 })
})
