import assert from 'node:assert/strict'
import test from 'node:test'
import { loadBook } from '../src/model/earth/archive.ts'
import { forestDisplay, inventory } from '../src/model/earth/forests.ts'
import { landIndicators } from '../src/model/earth/land.ts'
import { comparisonCountry, historyPoints, ratioExpression } from '../src/model/earth/national.ts'
import { waterIndicators } from '../src/model/earth/water.ts'

test('only an explicit, different, listed country with a series gets a comparison download', () => {
  const countries = [
    { id: 'FRA', name: 'France' },
    { id: 'GBR', name: 'United Kingdom' },
    { id: 'MCO', name: 'Monaco' },
  ]
  const edition = { original: { FRA: 'France', GBR: 'United Kingdom' } }
  const find = (requested: string | null, book = 'forest') =>
    comparisonCountry({ requested, id: 'FRA', countries, book, edition })
  for (const value of [null, '', 'FRA', 'ZZZ', '__proto__', '../FRA']) assert.equal(find(value), undefined)
  assert.deepEqual(find('MCO'), { id: 'MCO', name: 'Monaco', url: undefined })
  assert.equal(find('GBR')?.url, '/atlas/earth/forest/GBR.json')
  assert.equal(find('GBR', 'wood')?.url, '/atlas/earth/wood/GBR.json')
})

test('each national trend uses its own denominator, preserves zero and leaves missing years blank', () => {
  const options = { years: [2023, 2022, 2021], key: 'cropShare', metric: landIndicators.cropShare }
  const data = {
    '6620': { 2021: [0, 'A'], 2022: [1, 'A'], 2023: [5, 'A'] },
    '6601': { 2021: [50, 'A'], 2022: [0, 'A'], 2023: [20, 'A'] },
  } as const
  assert.deepEqual(historyPoints({ ...options, data }), { start: 2021, points: [0, undefined, 25], observed: true })
  assert.equal(historyPoints({ ...options, data: {} }).observed, false)
  const land = loadBook('land')
  const at = (country: string) =>
    historyPoints({ ...options, years: [2024], data: land[country] }).points[0]?.toFixed(3)
  assert.equal(at('FRA'), '33.209')
  assert.equal(at('GBR'), '25.493')
  const water = loadBook('water')
  const stress = (country: string) =>
    historyPoints({ data: water[country], years: [2022, 2023], metric: waterIndicators['4550'], key: '4550' })
  assert.equal(stress('EGY').points[1]?.toFixed(3), '112.933')
  assert.equal(stress('GBR').points[1]?.toFixed(3), '14.355')
})

test('sparse forest comparisons retain every calendar gap while roundwood keeps annual observations', () => {
  const forest = loadBook('forest')
  const years = inventory('area').dates
  for (const [country, last] of [
    ['FRA', 17.795],
    ['GBR', 3.278],
  ] as const) {
    const trend = historyPoints({ data: forest[country], years, metric: forestDisplay.area, key: 'area' })
    assert.equal(trend.start, 1990)
    assert.equal(trend.points.length, 36)
    assert.equal(trend.points.at(-1), last)
    assert.deepEqual(
      trend.points.flatMap((v, i) => (v == null ? [] : [trend.start + i])),
      [1990, 2000, 2010, 2015, 2020, 2025],
    )
  }
  const wood = historyPoints({
    data: loadBook('wood').GBR,
    metric: forestDisplay.round,
    key: 'round',
    years: inventory('round').dates,
  })
  assert.equal(wood.start, 1961)
  assert.equal(wood.points.filter((v) => v != null).length, 65)
})

test('share arithmetic distinguishes hectares, carbon and population and never divides by missing or zero', () => {
  const edition = {
    variables: {
      area: ['Area', '1000 ha'],
      land: ['Land', '1000 ha'],
      mass: ['Emissions', 'Mt CO₂'],
      population: ['Population', 'million people'],
    },
  }
  const ratio = (n: number, d: number, carbon = false) =>
    ratioExpression({
      metric: { ...landIndicators.cropShare, denominator: carbon ? 'population' : 'land', factor: carbon ? 1 : 100 },
      code: carbon ? 'mass' : 'area',
      edition,
      row: { area: [n, 'A'], land: [d, 'A'], mass: [n, 'A'], population: [d, 'A'] },
    })
  assert.equal(ratio(17898, 53895), '17.898 Mha ÷ 53.895 Mha × 100')
  assert.equal(ratio(0, 230), '0 Mha ÷ 0.23 Mha × 100')
  assert.equal(ratio(0, 0), undefined)
  assert.equal(ratio(1, 2, true), '1 Mt CO₂ ÷ 2 million people')
  assert.equal(
    ratioExpression({ row: { area: [0, 'A'] }, metric: landIndicators.cropShare, code: 'area', edition }),
    undefined,
  )
})
