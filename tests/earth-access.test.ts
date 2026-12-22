import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  gradeLedger,
  gradeFile,
  compareSystems,
  matchFile,
  caseList,
  screeningLayer,
  systems,
  systemKey,
  rasterSource,
  surfaceList,
  accessFolder,
  type Scenario,
  type Graded,
  type Matched,
} from '../src/model/earth/access.ts'
import { cellAt, reading, type Coordinate } from '../src/model/earth/field.ts'
import { changePlace } from '../src/model/atlas-sections.ts'

const raw = (s: string) => readFileSync('public' + s)
const json = <T>(path: string): T => JSON.parse(raw(path).toString())
const close = (v: number, expected: number, at = 0.01) => assert.ok(Math.abs(v - expected) <= at, v + ' vs ' + expected)

test('a water comparison counts distinct hectares in both directions and keeps land that fails every threshold', () => {
  const rows: Matched[string] = [
    [100, 65, 35, 10],
    [4, 2, 1, 1],
    [9, 6, 2, 3],
    [16, 8, 2, 4],
  ]
  const m = compareSystems({ crop: 'MZE', rows })!
  assert.equal(m.graded, 129)
  assert.deepEqual(m.switches, [{ inputs: 'H', rain: 2, irrigated: 6, both: 8 }])
  assert.deepEqual(
    m.cases.map((r) => [r.all, r.outside, r.cropArea, r.grass]),
    [
      [20, 10, 3, 5],
      [25, 14, 4, 7],
    ],
  )
  assert.equal(compareSystems({ crop: 'WHE', rows }), undefined)
  assert.equal(compareSystems({ crop: 'WHE' }), undefined)
})
test('unclassified, water and no cropland do not register as unsuitable or imply a measured zero', () => {
  const sample: Graded[string] = Array.from({ length: 11 }, () => [0, 0, 0, 0, 0, 0, 0, 0])
  sample[10][0] = 3
  sample[0][0] = 4
  sample[9][0] = 3
  assert.equal(gradeLedger(sample), undefined)
  sample[8][0] = 90
  const zero = gradeLedger(sample)!
  assert.equal(zero.ranked, true)
  assert.equal(zero.all, 0)
  sample[8][0] = 89
  assert.equal(gradeLedger(sample)?.ranked, false)
  sample[3] = [35, 2, 2, 3, 4, 12, 5, 3]
  sample[4][0] = 400
  const result = gradeLedger(sample)!
  assert.equal(result.outside, 24)
  assert.equal(result.all, 35)
  assert.equal(result.other, 4)
  assert.equal(result.grass, 8)
})
test('a low-input maize link never substitutes a high-input map, or reuses the coarse series', () => {
  const checks = JSON.parse(readFileSync('scripts/earth/access-manifest.json', 'utf8'))
  assert.equal(checks['fineMZELRLM.tif'], checks['fineMZELILM.tif'])
  assert.equal(new Set(Object.values(checks)).size, Object.keys(checks).length - 1)
  const files = readdirSync('public' + accessFolder)
  assert.equal(
    files.some((f) => f.startsWith('MZEL')),
    false,
  )
  for (const alt of systems('MZE')) {
    const s = { ...alt, inputs: 'L' } as const
    assert.equal(gradeFile(s), undefined)
    assert.equal(screeningLayer({ ...s, surface: 'outside' }), undefined)
    assert.ok(rasterSource(s).endsWith('MZE.L' + s.supply + 'LM.tif'))
  }
  assert.equal(files.length, 116)
  const url = new URL(
    'https://host/planet/land/?country=BRA&field=screen&crop=RCW&rice=dry&surface=crop&supply=I&inputs=L&lat=14&lon=13#screen',
  )
  assert.equal(
    changePlace({ url, id: 'IND' }).href,
    'https://host/planet/land/?country=IND&field=screen&crop=RCW&rice=dry&surface=crop&supply=I&inputs=L#screen',
  )
})
test('all 22 single-system accounts reconcile to the world with unassigned cells and bound the joint areas', () => {
  const ranked = new Set<number>()
  let total = 0
  for (const crop of caseList) {
    const match = json<Matched>(matchFile(crop))
    const files = systems(crop)
    assert.equal(Object.keys(match).length, 222)
    for (const [index, s] of files.entries()) {
      total++
      const rows = json<Graded>(gradeFile(s)!)
      assert.equal(Object.keys(rows).length, 222)
      assert.equal(rows.VAT, undefined)
      let count = 0
      const sums = Array.from({ length: 11 }, () => Array<number>(8).fill(0))
      for (const [id, lines] of Object.entries(rows)) {
        assert.equal(lines.length, 11)
        for (const [g, row] of lines.entries()) {
          assert.equal(row.length, 8)
          assert.ok(row.every((n) => Number.isFinite(n) && n >= 0))
          assert.ok(row[0] + 0.005 >= row.slice(1).reduce((a, v) => a + v, 0))
          if (id !== 'world') row.forEach((v, j) => (sums[g][j] += v))
        }
        const l = gradeLedger(lines)!
        assert.ok(l.all <= l.graded && l.graded <= l.frame)
        close(l.outside + l.wdpa + l.kba + l.wet + l.trees, l.all)
        close(l.crop + l.grass + l.other, l.outside)
        if (id.length === 3 && l.ranked) count++
        const joint = compareSystems({ crop, rows: match[id] })!
        const a = joint.cases[index]
        assert.equal(systemKey(a), systemKey(s))
        assert.ok(joint.graded <= l.graded + 0.02)
        assert.ok(
          a.all <= l.all + 0.02 &&
            a.outside <= l.outside + 0.02 &&
            a.cropArea <= l.crop + 0.02 &&
            a.grass <= l.grass + 0.02,
        )
        const change = joint.switches[Math.floor(index / 2)]
        close(change.both + (index % 2 ? change.irrigated : change.rain), a.outside)
      }
      sums.forEach((row, g) => row.forEach((v, j) => close(v, rows.world[g][j], 0.12)))
      ranked.add(count)
      for (const surface of surfaceList) {
        const layer = screeningLayer({ ...s, surface })!
        assert.ok(existsSync('public' + layer.url))
        assert.ok(layer.credit[1].href.endsWith(crop + '.' + s.inputs + s.supply + 'LM.tif'))
      }
    }
  }
  assert.equal(total, 22)
  assert.deepEqual(
    [...ranked].sort((a, b) => a - b),
    [37, 40, 196, 218],
  )
})
test('the 30″ to 5′ aggregation reproduces independent native samples on the Nile and south of Paris', () => {
  const examples: [Scenario, Coordinate, number[]][] = [
    [{ crop: 'WHE', inputs: 'H', supply: 'I' }, [31.11, 30.23], [78, 57, 34.5, 7.3]],
    [{ crop: 'WHE', inputs: 'H', supply: 'R' }, [2.52, 48.32], [86, 0, 0, 0]],
  ]
  for (const [scenario, point, reference] of examples) {
    const file = json<Graded>(gradeFile(scenario)!)
    const national = gradeLedger(file.EGY)!
    close(national.all, scenario.supply === 'R' ? 0 : 4425518.893)
    for (const [i, surface] of surfaceList.entries()) {
      const layer = screeningLayer({ ...scenario, surface })!
      const grid = gunzipSync(raw(layer.url))
      assert.equal(grid.byteLength, 4320 * 2160 * 2)
      const data = new Uint16Array(grid.buffer, grid.byteOffset, grid.byteLength / 2)
      assert.equal(reading({ layer, data, point }), reference[i])
      assert.equal(reading({ layer, data, point: [-144, 0] }), undefined)
      assert.equal(layer.format!(layer.decode!(1001)), '<0.05')
      assert.notEqual(data[cellAt({ point, width: 4320 }).index], 65535)
    }
  }
})
