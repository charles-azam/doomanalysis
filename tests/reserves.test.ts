import assert from 'node:assert/strict'
import test from 'node:test'
import { load } from '../src/atlas/data.ts'
import {
  eu27,
  fitRecovery,
  grains,
  reserveArea,
  reserveErrors,
  reservePath,
  reserveReplay,
  reserveStep,
  type GrainBalance,
  type ReserveData,
} from '../src/atlas/reserves.ts'
import { GET as historyCSV } from '../src/pages/reserves.csv.ts'
import { GET as replayCSV } from '../src/pages/reserves-test.csv.ts'

const inputs = { opening: 50, production: 65, imports: 15, exports: 10, demand: 100, target: 50 }

test('bounded releases, exhaustion, unshipped exports and surplus recovery conserve grain', () => {
  const first = reserveStep({ ...inputs, drawFraction: 0.4 })
  assert.deepEqual(first, {
    closing: 30,
    use: 90,
    release: 20,
    addition: 0,
    shortfall: 10,
    exports: 10,
    unshipped: 0,
    restockNeed: 20,
    residual: 0,
  })
  const second = reserveStep({ ...inputs, opening: first.closing })
  assert.equal(second.closing, 0)
  assert.equal(second.shortfall, 0)
  const third = reserveStep({ ...inputs, opening: second.closing, imports: 0, production: 8 })
  assert.equal(third.exports, 8)
  assert.equal(third.unshipped, 2)
  assert.equal(third.shortfall, 100)
  assert.equal(third.residual, 0)
  const fourth = reserveStep({ ...inputs, opening: third.closing, production: 165 })
  assert.equal(fourth.closing, 70)
  assert.equal(fourth.addition, 70)
  assert.equal(fourth.restockNeed, 0)
  assert.equal(fourth.residual, 0)
  assert.throws(() => reserveStep({ ...inputs, drawFraction: 1.01 }))
  assert.throws(() => reserveStep({ ...inputs, production: -1 }))
  assert.throws(() => reserveStep({ ...inputs, opening: NaN }))
})

test('the harvest shock persists, decays, and never creates a purchase or a negative stock', () => {
  const history: GrainBalance[] = Array.from({ length: 5 }, (_, i) => ({
    year: 2020 + i,
    production: 100,
    opening: 15,
    imports: 10,
    exports: 10,
    use: 100,
    closing: 15,
  }))
  const path = reservePath({ history, cut: 0.4, persistence: 0.5 })
  assert.deepEqual(
    path.map((p) => p.production),
    [60, 80, 90, 95, 97.5],
  )
  assert.deepEqual(
    path.map((p) => p.shortfall),
    [25, 20, 10, 5, 2.5],
  )
  assert.ok(path.every((row) => !row.residual && row.closing >= 0))
  const locked = reservePath({ history, cut: 0.4, persistence: 0, drawFraction: 0 })
  assert.deepEqual(
    locked.map((p) => p.closing),
    [15, 15, 15, 15, 15],
  )
  assert.equal(locked[1].production, 100)
  assert.throws(() => reservePath({ history: history.slice(1), persistence: 0.5 }))
  history[2].year = 2011
  assert.throws(() => reservePath({ history, persistence: 0.5 }))
})

test('the forecast ignores future harvests and flows while the known-input diagnostic responds', () => {
  const rows: GrainBalance[] = Array.from({ length: 12 }, (_, i) => ({
    year: 2008 + i,
    opening: 30,
    production: 90 + i,
    imports: 10,
    exports: i,
    use: 100,
    closing: 30,
  }))
  const sample: ReserveData = {
    countries: { AAA: { wheat: rows } },
    names: { AAA: 'Test' },
    source: { url: '', release: '', retrieved: '', sha256: '', status: '' },
  }
  const run = () => reserveReplay({ data: sample, grain: 'wheat' })
  const before = run()
  rows[10].production += 50
  rows[10].closing += 50
  const revised = run()
  assert.deepEqual(revised.fit, before.fit)
  assert.deepEqual(revised.cases[0].model, before.cases[0].model)
  assert.equal(revised.cases[0].conditional.closing - before.cases[0].conditional.closing, 50)
  assert.equal(revised.cases[0].mean.production, before.cases[0].mean.production)
  rows.splice(10, 1)
  const missing = run()
  assert.ok(missing.eligible[0] > 0)
  assert.equal(missing.cases.length, 0)
  assert.equal(reserveErrors({ cases: [], key: 'closing' }), undefined)
})

const data = load<ReserveData>('reserves')

test('each USDA estimate reconciles across quantities and consecutive marketing years', () => {
  assert.equal(data.source.release, '2026-12-10')
  assert.equal(data.source.sha256, 'cf7d44ea59f618f3175456e4be22c4255c682095cd65ef380055b667a7dab500')
  assert.deepEqual(data.countries.NGA.wheat?.at(-1), {
    year: 2024,
    opening: 445,
    production: 125,
    imports: 6227,
    exports: 380,
    use: 5900,
    closing: 517,
  })
  assert.equal(data.countries.NGA.rice?.at(-1)?.production, 5752)
  assert.equal(data.countries.NGA.maize?.at(-1)?.closing, 331)
  assert.equal(new Set(eu27).size, 27)
  assert.equal(reserveArea({ iso: 'FRA' }), 'EU27')
  assert.equal(reserveArea({ iso: 'GBR' }), 'GBR')
  assert.equal(data.countries.EU27.maize?.[0].year, 2016)
  assert.equal(data.countries.GBR.wheat?.[0].year, 2016)
  for (const iso of eu27) assert.equal(data.countries[iso], undefined)
  assert.ok(!data.countries.SDN.rice?.some((r) => r.year === 2024))
  const coverage: number[] = []
  for (const grain of grains) {
    let count = 0
    for (const country of Object.values(data.countries)) {
      const rows = country[grain] ?? []
      for (const [i, r] of rows.entries()) {
        assert.ok(r.year >= 2000 && r.year <= 2024 && r.use > 0)
        if (r.year === 2024) count++
        if (i) {
          assert.ok(r.year > rows[i - 1].year)
          if (r.year === rows[i - 1].year + 1) assert.equal(r.opening, rows[i - 1].closing)
        }
        const solved = reserveStep({ ...r, demand: r.use, target: r.closing })
        assert.equal(solved.residual, 0)
        assert.equal(solved.closing, r.closing)
        assert.equal(solved.use, r.use)
        assert.equal(solved.unshipped, 0)
      }
    }
    coverage.push(count)
  }
  assert.deepEqual(coverage, [123, 125, 103])
})

test('holdout scores preserve stock failures and expose the bound on rice persistence', () => {
  assert.ok(fitRecovery({ data, grain: 'rice', through: 2017 }).raw > 1)
  const scores = grains.map((grain) => {
    const { cases, fit } = reserveReplay({ data, grain })
    assert.ok(fit.persistence >= 0 && fit.persistence <= 1)
    for (const horizon of [1, 3]) {
      const rows = cases.filter((c) => c.horizon === horizon)
      const stocks = reserveErrors({ cases: rows, key: 'closing' })
      assert.ok(stocks && stocks.model > stocks.repeat)
      const recovery = reserveErrors({ cases: rows.filter((c) => c.decline), key: 'production' })
      assert.ok(recovery && recovery.model > recovery.mean)
    }
    const first = reserveErrors({ cases: cases.filter((c) => c.horizon === 1), key: 'closing' })
    return [first?.n, first?.model.toFixed(5)]
  })
  assert.deepEqual(scores, [
    [865, '0.17200'],
    [860, '0.14815'],
    [723, '0.10632'],
  ])
})

test('historical and retrospective downloads have separate scopes and no unresolved rows masquerading as zero', async () => {
  const history = (await historyCSV().text()).trim().split('\r\n')
  assert.equal(history.length, 8767)
  assert.ok(history.includes('NGA,wheat,2024,445,125,6227,380,5900,517,2026-12-10'))
  const results = (await replayCSV().text()).trim().split('\r\n')
  const n = grains.reduce((sum, grain) => sum + reserveReplay({ data, grain }).cases.length, 0)
  assert.equal(results.length, n * 3 + 1)
  assert.ok(results.slice(1).every((row) => row.split(',').length === 11 && !row.includes('NaN')))
})
