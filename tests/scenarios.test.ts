import test from 'node:test'
import assert from 'node:assert/strict'
import { allocate, catalogue, pathFor, type Markets, type Route } from '../src/atlas/scenarios.ts'
import { load } from '../src/atlas/data.ts'

test('two buyers compete for the same finite export increment', () => {
  const flows: Route[] = [
    ['A', 'B', 60],
    ['A', 'C', 60],
    ['X', 'B', 100],
    ['X', 'C', 100],
  ]
  const r = allocate({ flows, origin: 'A', cut: 1, ramp: 1 })
  assert.equal(r.loss, 120)
  assert.equal(r.replaced, 20)
  assert.equal(r.gap, 100)
  for (const b of r.buyers) assert.deepEqual(b.sources, [{ iso: 'X', volume: 100, request: 50, extra: 10 }])
  assert.equal(allocate({ flows, origin: 'A', cut: 1, ramp: 0.5 }).replaced, 10)
  assert.equal(allocate({ flows, origin: 'A', cut: 1, ramp: 0 }).replaced, 0)
})
test('no invented routes, missing weights and full replacement stay distinguishable', () => {
  const flows: Route[] = [
    ['A', 'B', 10],
    ['A', 'C', null],
    ['X', 'C', 20],
    ['A', 'D', 0.3],
    ['Y', 'D', 3],
    ['X', 'D', 7],
  ]
  const b = allocate({ flows, origin: 'A', cut: 1, ramp: 1 }).buyers
  assert.equal(b.find((r) => r.iso === 'B')!.gap, 10)
  assert.deepEqual(b.find((r) => r.iso === 'C')!.missing, ['A'])
  assert.equal(b.find((r) => r.iso === 'D')!.gap, 0)
  assert.throws(() => allocate({ flows, origin: 'A', cut: 1.5, ramp: 0 }))
  assert.throws(() => allocate({ flows: [['A', 'B', -1]], origin: 'A', cut: 1, ramp: 0 }))
})
test('released shocks obey route and supplier limits, conserve unfilled tonnes and recover', () => {
  const { markets } = load<{ markets: Markets }>('shipments')
  const all = catalogue({ markets })
  assert.equal(all.length, 576)
  assert.equal(new Set(all.map(({ code, origin, cut, duration }) => [code, origin, cut, duration].join('/'))).size, 576)
  assert.equal(all[0].origin, 'IND')
  for (const [index, shock] of all.entries()) {
    assert.equal(shock.id, index + 1)
    if (shock.cut !== 1 && shock.id !== 4) continue
    const market = markets[shock.code]
    const totals = new Map<string, number>()
    for (const [a, , q] of market.flows) totals.set(a, (totals.get(a) ?? 0) + (q ?? 0))
    const path = pathFor({ market, shock })
    assert.equal(path[0].gap, 0)
    assert.equal(path[1].replaced, 0)
    assert.equal(path[shock.duration].fraction, shock.cut)
    assert.equal(path[shock.duration + 1].fraction, shock.cut / 2)
    assert.equal(path[shock.duration + 2].loss, 0)
    assert.equal(path.at(-1)!.gap, 0)
    for (const f of path.filter((f) => f.fraction > 0)) {
      const extra = new Map<string, number>()
      if (shock.id === 4 && f.year === 2030) assert.equal(f.buyers.find((b) => b.iso === 'UZB')!.gap, 0)
      for (const b of f.buyers) {
        assert.ok(b.loss <= b.baseline && b.gap >= 0 && b.replaced >= 0)
        assert.ok(Math.abs(b.gap + b.replaced - b.loss) < 1e-6)
        for (const s of b.sources) {
          assert.ok(s.iso !== shock.origin && s.extra >= 0 && s.extra <= s.request && s.request <= s.volume * 0.5 * f.ramp)
          extra.set(s.iso, (extra.get(s.iso) ?? 0) + s.extra)
        }
      }
      for (const [a, q] of extra) assert.ok(q <= totals.get(a)! * 0.1 * f.ramp + 1e-6)
      assert.ok(Math.abs(f.loss - f.gap - [...extra.values()].reduce((a, b) => a + b, 0)) < 1e-5)
    }
  }
})
