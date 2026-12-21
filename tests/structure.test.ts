import { test } from 'node:test'
import assert from 'node:assert/strict'
import { structure, structureYear, structureHistory, type Structure } from '../src/model/structure.ts'
import { getStaticPaths, GET } from '../src/pages/atlas/structure/[id].json.ts'

const inputs = {
  'NV.AGR.TOTL.CD': 100,
  'NV.IND.TOTL.CD': 400,
  'NV.SRV.TOTL.CD': 500,
  'SL.AGR.EMPL.ZS': 25,
  'SL.IND.EMPL.ZS': 25,
  'SL.SRV.EMPL.ZS': 50,
  'SL.TLF.TOTL.IN': 100,
  'SL.UEM.TOTL.ZS': 20,
  'NV.AGR.EMPL.KD': 2,
  'NV.IND.EMPL.KD': 4,
  'NV.SRV.EMPL.KD': 8,
}
test('Structure divides value added by the three sectors and adjusts labour force for unemployment', () => {
  const [a, b, c] = structure(inputs)
  assert.deepEqual([a.valueShare, b.valueShare, c.valueShare], [10, 40, 50])
  assert.deepEqual([a.workers, b.workers, c.workers], [20, 20, 40])
  assert.deepEqual([a.relative, b.relative, c.relative], [0.4, 1.6, 1])
  assert.deepEqual([a.perWorker, b.perWorker, c.perWorker], [5, 20, 12.5])
})

test('Structure distinguishes missing observations, zero output and zero workers', () => {
  const partial = structure({ ...inputs, 'NV.IND.TOTL.CD': undefined })
  assert.ok(partial.every((s) => s.valueShare == null && s.relative == null))
  const [a, b] = structure({ ...inputs, 'NV.AGR.TOTL.CD': 0, 'SL.IND.EMPL.ZS': 0 })
  assert.equal(a.relative, 0)
  assert.equal(b.workers, 0)
  assert.equal(b.relative, undefined)
  assert.equal(b.perWorker, undefined)
})

test('Structure uses a common year and preserves gaps in official constant-price history', () => {
  const years = { 2021: inputs, 2023: { ...inputs, 'NV.AGR.EMPL.KD': 3 }, 2024: { 'SL.AGR.EMPL.ZS': 30 } }
  assert.equal(structureYear({ id: 'XX', iso2: 'XX', release: '', years }), 2023)
  const series = structureHistory({ years, measure: 'real' })
  assert.deepEqual(series?.lines[0].values, [100, undefined, 150])
  assert.equal(series?.last, 2023)
})

test('Six countries use the latest complete year for employment and industrial value added', async () => {
  for (const [id, year, industry] of [
    ['FRA', 2025, 564766701983.136],
    ['DEU', 2025, 1270751916561.57],
    ['CHN', 2025, 6949424653959.95],
    ['USA', 2024, 5081250000000],
    ['JPN', 2024, 1122004764325.7],
    ['KOR', 2025, 653378389060.911],
  ] as const) {
    const data = (await GET({ params: { id } }).json()) as Structure
    assert.equal(data.id, id)
    assert.equal(structureYear(data), year)
    const sectors = structure(data.years[year])
    assert.equal(sectors[1].value, industry)
    assert.ok(sectors.every((s) => s.workers! > 0 && s.relative! > 0))
    assert.equal(structureHistory({ years: data.years, measure: 'real' })?.first, 2000)
  }
})

test('Structure routes cover the atlas, preserving missing economies without zero-filling', async () => {
  const all = await Promise.all(getStaticPaths().map(async (path) => (await GET(path).json()) as Structure))
  assert.equal(all.length, 221)
  assert.ok(all.filter((c) => Object.keys(c.years).length).length >= 210)
  assert.ok(
    all.filter((c) => structure(c.years[structureYear(c)] ?? {}).every((s) => s.value != null && s.workers != null))
      .length >= 180,
  )
  assert.ok(all.filter((c) => structureHistory({ years: c.years, measure: 'real' })).length >= 176)
  for (const c of all)
    for (const [date, year] of Object.entries(c.years)) {
      const sectors = structure(year)
      if (sectors.every((s) => s.jobShare != null))
        assert.ok(Math.abs(sectors.reduce((v, s) => v + s.jobShare!, 0) - 100) < 0.01, c.id + ' ' + date)
      for (const sector of sectors)
        for (const value of Object.values(sector)) if (typeof value === 'number') assert.ok(Number.isFinite(value))
    }
})
