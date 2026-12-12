import test from 'node:test'
import assert from 'node:assert/strict'
import { classify, references, study } from '../src/atlas/frequencies.ts'
import { GET } from '../src/pages/frequencies.csv.ts'

test('the replay holds out all places in the target year and preserves unscored estimates', () => {
  const panel = {
    AAA: { 2015: 1, 2016: 5, 2017: 6, 2018: 0 },
    BBB: { 2017: -10, 2018: 10 },
    CCC: { 2017: 4 },
    DDD: { 2018: 8 },
    WLD: { 2017: 9, 2018: 7 },
  }
  const run = () => study({ key: 'growth', panel })
  const before = run()
  const target = before.annual.find(a => a.year === 2018)!
  assert.deepEqual(target.training, { n: 5, events: 2 })
  assert.equal(target.eligible, 3)
  assert.equal(target.n, 3)
  assert.equal(target.rate, 2 / 3)
  assert.deepEqual(target.rows.map(r => r.estimate), [
    { pooled: 0.4, local: 2 / 3, repeat: 1 },
    { pooled: 0.4, local: 0, repeat: 0 },
    { pooled: 0.4, local: 0, repeat: 0 },
    undefined,
  ])
  assert.equal(target.test?.n, 2)
  assert.equal(target.test?.pooled, 0.26)
  assert.equal(target.test?.repeat, 1)
  assert.equal(before.annual.find(a => a.year === 2019)?.training.events, 4)
  panel.AAA[2018] = 100
  panel.BBB[2018] = 0
  assert.deepEqual(run().annual.find(a => a.year === 2018)?.rows.map(r => r.estimate), target.rows.map(r => r.estimate))
})

test('crossings require the stated initial side, and gaps never substitute for a zero', () => {
  const panel = { AAA: { 2010: 24, 2011: 25, 2012: 25, 2014: 0, 2015: 1, 2016: 25, 2017: 24, 2018: 25 } }
  const rise = study({ key: 'fighting', panel })
  const fall = study({ key: 'easing', panel })
  assert.equal(rise.reference.events, 3)
  assert.equal(rise.reference.n, 4)
  assert.equal(fall.reference.events, 1)
  assert.equal(fall.reference.n, 2)
  assert.equal(fall.annual.find(a => a.year === 2014)?.rate, undefined)
  assert.equal(rise.test?.repeat, 1)
  assert.equal(fall.test, undefined)
  assert.equal(study({ key: 'foodDrop', panel: { AAA: { 2010: 100, 2012: 50 } } }).reference.n, 0)
})

test('cutoffs include exact equality, preserving reported decimals and percentage points', () => {
  assert.equal(classify({ key: 'contraction', value: -5 }), true)
  assert.equal(classify({ key: 'inflation', value: 9.999 }), false)
  assert.equal(classify({ key: 'power', prior: 7.1, value: 10.1 }), true)
  assert.equal(classify({ key: 'power', prior: 7.1, value: 10 }), false)
  assert.equal(classify({ key: 'mortality', prior: 42, value: 39.9 }), true)
  assert.equal(classify({ key: 'mortality', prior: 0, value: 0 }), undefined)
  assert.equal(classify({ key: 'foodGain', prior: 2000.2, value: 2100.21 }), true)
  assert.equal(classify({ key: 'foodDrop', prior: 2000.2, value: 1900.19 }), true)
  assert.equal(classify({ key: 'foodDrop', prior: 2000.2, value: 1900.2 }), false)
  assert.equal(classify({ key: 'lifeDrop', prior: 72.5, value: 71.5 }), true)
  assert.equal(classify({ key: 'lifeGain', prior: 72.5, value: 73.49 }), false)
})

test('references agree with the snapshot, including the FAO sample and 2020 contraction spike', () => {
  const refs = references()
  assert.deepEqual(Object.values(refs).map(r => [r.events, r.n]), [
    [498, 2923], [201, 2923], [315, 2584], [234, 3010], [395, 2744], [245, 3038],
    [163, 3038], [31, 2489], [31, 2489], [52, 2281], [41, 417],
  ])
  const { annual, test } = study({ key: 'contraction' })
  assert.equal(annual.find(a => a.year === 2020)?.events, 103)
  assert.equal(test?.n, 1453)
  assert.equal(test?.eligible, 1464)
  assert.equal(test?.bands.reduce((n, b) => n + b.n, 0), test?.n)
  assert.equal(test?.pooled.toFixed(5), '0.09038')
  assert.equal(test?.local.toFixed(5), '0.09065')
  assert.equal(test?.repeat.toFixed(5), '0.16311')
})

test('CSV preserves observed inputs, gaps and the initial training years', async () => {
  const csv = await GET().text()
  assert.match(csv, /foodDrop,food,SDN,2023,2647.99,2246.13,1,0\./)
  assert.match(csv, /easing,intra,LBY,2012,3762,1,1,,,\n/)
  assert.match(csv, /fighting,intra,LBY,2012,3762,1,,,,\n/)
  assert.doesNotMatch(csv, /,WLD,|NaN|undefined|Infinity/)
})
