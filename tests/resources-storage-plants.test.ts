import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  annualFee,
  drance,
  grandMaison,
  reserveTerms,
  scaleStore,
  unchallengedHead,
  waterBalance,
  type ReserveYear,
} from '../src/model/resources/storage-plants.ts'
import type { HydroPlant } from '../src/model/resources/hydropower.ts'

const raw = JSON.parse(
  readFileSync('src/data/atlas/resources/storage-plants.json', 'utf8'),
) as typeof import('../src/data/atlas/resources/storage-plants.json')
const list: ReserveYear[] = raw.reserve
const close = (v: number, target: number, tolerance = 1e-6) =>
  assert.ok(Math.abs(v - target) < tolerance, v + ' vs ' + target)
test('a water reservation pays for retained energy. Missing prices and genuine zero prices differ', () => {
  const base = { start: 2000, url: 'example', gwh: 100 }
  assert.equal(annualFee({ ...base, eur: 100 }), 10)
  assert.equal(annualFee({ ...base, eur: null }), undefined)
  assert.equal(annualFee({ ...base, eur: 0 }), 0)
})
test('plant output and stored energy are compared separately, including a week with only surplus', () => {
  assert.deepEqual(scaleStore({ weeklyTwh: 0.08, peakGw: 1.8 }), { energy: 4, power: 2 })
  assert.deepEqual(scaleStore({ weeklyTwh: 0, peakGw: -0.2 }), { energy: 0, power: 0 })
  const example = waterBalance({ pumped: 100, output: 80 })
  assert.deepEqual(example, { net: -20, turns: 4, ratio: 0.8 })
})
test('Nant de Drance full-year reports preserve the two directions of electricity flows', () => {
  assert.deepEqual(
    raw.years.map((r) => [r.year, r.output, r.pumped]),
    [
      [2023, 1010, 1222],
      [2024, 974, 1176],
      [2025, 1046, 1284],
    ],
  )
  const { net, turns, ratio } = waterBalance(raw.years[2])
  assert.equal(net, -238)
  assert.equal(turns, 52.3)
  close(ratio, 1046 / 1284)
})
test('the 2023/24 and 2024/25 tranches reconcile within a cent and the later mandate keeps the corrected quantity', () => {
  assert.equal(list.length, 5)
  assert.deepEqual(
    list.map((r) => r.gwh),
    [400, 400, 250, 246.53, 250],
  )
  assert.deepEqual(
    list.map((r) => r.eur),
    [739.97, 138.67, 66.12, 64.44, null],
  )
  for (const year of list.filter((y) => y.parts)) {
    const offers = year.parts!
    assert.equal(
      offers.reduce((n, [v]) => n + v, 0),
      year.gwh,
    )
    close(offers.reduce((n, [v, p]) => n + v * p, 0) / year.gwh, year.eur!, 0.01)
  }
  close(list[3].gwh, 250 - 3467.16 / 1000, 0.005)
  close(annualFee(list[3])!, 15.9, 0.05)
  assert.equal(annualFee(list[4]), undefined)
})
test('2026/27 Swiss reserve allocation retains every legal participant and joint entry without inventing dispatch', () => {
  const all = raw.participants
  assert.equal(new Set(all.map((r) => r.name)).size, 86)
  assert.equal(all.filter((r) => r.mwh > 0).length, 79)
  close(
    all.reduce((n, r) => n + r.mwh, 0),
    250000.02,
  )
  close(
    all.reduce((n, r) => n + r.share, 0),
    100,
    0.0001,
  )
  for (const r of all) {
    close(r.mwh, r.share * 2500, 0.018)
    assert.ok(r.page >= 2 && r.page <= 4 && r.mwh >= 0)
  }
  assert.equal(all.find((r) => r.name === 'Alpiq AG')?.mwh, 56388.91)
  assert.equal(all.find((r) => r.name === 'Edison S.p.A. Milano')?.mwh, 0)
  assert.deepEqual(reserveTerms(250), { minMw: 750, limitGwh: 75 })
})
test('raw catalogue entries remain visible but the disputed Nant de Drance head cannot drive a conversion', () => {
  const plants = JSON.parse(
    gunzipSync(readFileSync('src/data/atlas/resources/hydro-plants.json.gz')).toString(),
  ) as Record<string, HydroPlant[]>
  const fr = plants.FRA.find((r) => r.id === grandMaison.id)!
  assert.equal(fr.mw, 1690)
  assert.equal(fr.grand, 3412)
  assert.equal(grandMaison.mw, 1800)
  assert.equal(unchallengedHead(fr), 950)
  const ch = plants.CHE.find((r) => r.id === drance.id)!
  assert.equal(ch.mw, drance.mw)
  assert.equal(ch.head, 71.1)
  assert.equal(unchallengedHead(ch), undefined)
})
