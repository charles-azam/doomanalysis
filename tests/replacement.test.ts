import assert from 'node:assert/strict'
import test from 'node:test'
import { allocateReplacement, errors, horizons, limits, replayReplacement, type Archive, type Shipment } from '../src/atlas/replacement.ts'
import { evidence, replay, revisionCheck, source } from '../src/atlas/replacement-data.ts'
import { allocate, type Route } from '../src/atlas/scenarios.ts'

function example() {
  const years: Archive['years'] = {}
  for (let year = 2012; year <= 2024; year++) {
    const age = year - (year < 2020 ? 2013 : 2021)
    const start = age >= 0
    const routes: Shipment[] = [
      ['AAA','XXX',start ? 50 : 100], ['AAA','YYY',start ? 100 : 200],
      ['BBB','XXX',age === 2 ? null : age === 0 ? 50 : 40], ['BBB','ZZZ',start ? 100 : 300],
      ['CCC','XXX',!start ? 50 : age === 0 ? 80 : 100], ['CCC','YYY',start ? 180 : 150],
    ]
    if (start) routes.push(['DDD','XXX',1000])
    years[year] = { '100630': routes }
  }
  return { years }
}

test('simultaneous declines are netted once, new routes stay out, recovery requires matched observations', () => {
  const { rows } = replayReplacement(example())
  const path = rows.filter(r => r.year === 2021 && r.buyer === 'XXX')
  assert.equal(path.length, 3)
  const [a,b,c] = path
  assert.deepEqual(a.suppliers, ['BBB','AAA'])
  assert.equal(a.loss, 40)
  assert.equal(a.baseline, 190)
  assert.equal(a.change, 30)
  assert.equal(a.offset, 30)
  assert.equal(a.recovered, false)
  assert.equal(b.offset, 40)
  assert.equal(b.left, 50)
  assert.equal(b.recovered, true)
  assert.equal(c.left, undefined)
  assert.equal(c.recovered, undefined)
  assert.equal(c.offset, 40)
  assert.equal(a.complete, false)
  assert.equal(a.estimates.immediate, 5)
  assert.equal(a.estimates.scenario, 0)
  assert.equal(a.estimates.repeat, undefined)
  assert.equal(b.estimates.repeat, 30)
  assert.equal(b.estimates.scenario, 2.5)
  assert.equal(c.estimates.scenario, 5)
  assert.equal(rows.find(r => r.year === 2021 && r.buyer === 'ZZZ')?.offset, undefined)
})

test('fixed calibration and simultaneous rationing ignore future outcomes and follow-up exclusions', () => {
  const panel = example()
  const before = replayReplacement(panel)
  panel.years[2022]['100630'] = panel.years[2022]['100630'].filter(([a,b]) => a !== 'CCC' || b !== 'YYY')
  const after = replayReplacement(panel)
  const pick = (r: typeof before) => r.rows.find(t => t.year === 2021 && t.horizon === 2 && t.buyer === 'XXX')!
  assert.deepEqual(before.fits, after.fits)
  assert.deepEqual(pick(before).estimates, pick(after).estimates)
  assert.equal(after.rows.find(r => r.year === 2021 && r.horizon === 2 && r.buyer === 'YYY')?.offset, undefined)
})

test('same cap implementation reproduces single-exporter scenarios and respects joint supply and route limits', () => {
  const flows: Route[] = [['AAA','XXX',80],['AAA','YYY',100],['BBB','XXX',30],['BBB','YYY',20],['CCC','XXX',5]]
  const baseline = allocate({ flows, origin:'AAA', cut:0.5, ramp:1 })
  const buyers = baseline.buyers.map(r => ({
    buyer:r.iso, loss:r.loss,
    alternatives:r.sources.map(s => ({ origin:s.iso, buyer:r.iso, kg:s.volume, unusual:false })),
  }))
  const prediction = allocateReplacement({ buyers, exports:new Map([['BBB',50],['CCC',5]]), caps:limits })
  assert.equal([...prediction.values()].reduce((s,n) => s+n), 5.5)
  for (const b of baseline.buyers) assert.equal(prediction.get(b.iso),b.replaced)
  const routeBound = allocateReplacement({ buyers, exports:new Map([['BBB',5000],['CCC',500]]), caps:limits })
  assert.equal(routeBound.get('XXX'),17.5)
  assert.equal(routeBound.get('YYY'),10)
})

test('exact boundaries include a 25% decline and 90% matched weight', () => {
  const { years } = example()
  years[2020]['100630'].push(['EEE','XXX',90],['EEE','YYY',10],['FFF','XXX',89],['FFF','YYY',11])
  years[2021]['100630'].push(['EEE','XXX',67],['FFF','XXX',55])
  const report = replayReplacement({ years })
  assert.equal(report.screenRows.find(r => r.year === 2021 && r.origin === 'EEE')?.covered,true)
  assert.equal(report.screenRows.find(r => r.year === 2021 && r.origin === 'FFF')?.covered,false)
  years[2020]['100630'].push(['GGG','XXX',40])
  years[2021]['100630'].push(['GGG','XXX',30])
  assert.equal(replayReplacement({ years }).screenRows.find(r => r.year === 2021 && r.origin === 'GGG')?.decline,true)
})

test('HS12 release, anomalous quantities and embargoed endpoints reproduce independently', () => {
  assert.equal(Object.keys(source.labels).length,8)
  const routes = Object.values(source.years).flatMap(y => Object.values(y).flat())
  assert.equal(routes.length,173519)
  assert.equal(routes.filter(r => r[2] === null).length,1716)
  assert.deepEqual(source.years[2023]['270900'].find(([a,b]) => a === 'SAU' && b === 'PHL'),
    ['SAU','PHL',80923500000,2087884287])
  assert.equal(replay.screenRows.length,768)
  assert.equal(replay.screenRows.filter(s => s.covered && s.decline).length,86)
  assert.deepEqual(replay.fits.map(f => [f.n,f.caps.supplier,f.caps.route]),
    [[892,0.1,0.25],[696,0.2,0.25],[518,0.05,0.25]])
  const keys = new Set<string>()
  for (const r of replay.rows) {
    const key = [r.year,r.horizon,r.code,r.buyer].join('/')
    assert(!keys.has(key))
    keys.add(key)
    assert(r.loss > 0 && r.loss <= r.baseline)
    if (r.group === 'train') assert(r.year+r.horizon-1 <= 2020)
    if (r.group === 'test') assert(r.year >= 2021)
    if (r.offset !== undefined) assert(r.offset >= 0 && r.offset <= r.loss)
    for (const v of Object.values(r.estimates)) if (v !== undefined) assert(v >= 0 && v <= r.loss)
  }
  assert.equal(keys.size,4343)
})

test('held-out case counts, matched errors, delayed recovery and revision sensitivity are pinned', () => {
  const scores = horizons.map(h => {
    const rows = replay.rows.filter(r => r.horizon === h && r.group === 'test')
    return [rows.filter(r => r.offset !== undefined).length,rows.filter(r => r.recovered).length,
      rows.filter(r => r.complete).length,...(['zero','scenario','immediate','fitted'] as const).map(method =>
        Number(errors({ rows,method })!.toFixed(5)))]
  })
  assert.deepEqual(scores,[
    [385,148,85,0.04101,0.04101,0.03559,0.03665],
    [241,99,85,0.03824,0.03884,0.04027,0.03911],
    [123,51,85,0.03219,0.04092,0.04092,0.03260],
  ])
  const other = revisionCheck()
  assert.equal(other.rows.filter(r => r.horizon === 1 && r.offset !== undefined).length,276)
  assert.deepEqual(other.fits,replay.fits)
  const csv = evidence(replay).split('\n')
  assert.equal(csv.length,4344)
  assert(csv.every(row => row.split(',').length === 29 && !/NaN|undefined|Infinity/.test(row)))
})
