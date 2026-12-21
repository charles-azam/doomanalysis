import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  blockSteps,
  categories,
  cubicMetres,
  dependence,
  localVolumes,
  millionM3,
  portfolio,
  priceAxis,
  screenValue,
  selectedScreen,
  startScreen,
  supplyGroup,
  txDecades,
  txLink,
  type Screen,
  type WaterPlan,
} from '../src/model/earth/texas.ts'
const plan: WaterPlan = JSON.parse(readFileSync('public/atlas/earth/texas.json', 'utf8'))
const study = (overrides: Partial<Screen> = {}) =>
  portfolio({ ...startScreen, ...overrides, buyer: plan.destinations[overrides.buyer ?? startScreen.buyer] })
test('unpriced volume never passes a ceiling and reductions, storage and reuse stay distinct', () => {
  const austin = study()
  assert.deepEqual(
    austin.blocks.map((b) => b.line.row),
    [425, 417, 423, 422, 424],
  )
  assert.equal(austin.atCap, 29650)
  assert.equal(austin.priced, 47950)
  assert.equal(study({ cap: 0.5 }).atCap, 7250)
  assert.equal(study({ cap: 867 / cubicMetres }).atCap, 29650)
  assert.equal(study({ cap: 867 / cubicMetres - 1e-10 }).atCap, 7250)
  assert.equal(study({ cap: 0 }).atCap, 0)
  assert.equal(austin.groupTotals.storage, 44500)
  assert.equal(austin.groupTotals.conservation, 38310)
  assert.equal(austin.groupTotals.nonpotable, 13400)
  assert.equal(austin.groupTotals.other, 5700)
  assert.equal(study({ buyer: '3016', group: 'conservation', cap: 1 }).atCap, 18590)
  const zero = study({ buyer: '2981', focus: 25, cap: 100 })
  assert.equal(zero.selected?.price, undefined)
  assert.equal(zero.unpriced, 753)
  assert.equal(zero.atCap, 16300 + 7646 + 754)
  assert.equal(screenValue({ county: { total: 753, priced: 0, atCap: 0, buyers: [] } }), undefined)
  assert.equal(screenValue({ county: { total: 1, priced: 1, atCap: 0, buyers: [] } }), 0)
})
test('Corpus Christi shares one plant with other recipients, and a two acre-foot outlier still has its real volume and price', () => {
  const view: Screen = { buyer: '3004', year: 2050, group: 'supply', cap: 2, focus: 1871 }
  const selected = selectedScreen({ plan, url: new URL(txLink(view), 'https://example.org') })
  assert.deepEqual(selected, view)
  const s = study(selected)
  const b = s.selected!
  assert.deepEqual([b.line.strategy, b.line.links, b.af, b.cost], [5225, [4252], 15626, 1753])
  assert.equal(plan.projects[4252].places, 5)
  assert.equal(b.volume, millionM3(15626))
  assert.equal(b.price, 1753 / cubicMetres)
  assert.equal(study({ ...view, year: 2040 }).selected?.cost, 3786)
  const steps = blockSteps({ blocks: s.blocks })
  const axis = priceAxis({ steps })
  assert.deepEqual(
    axis.above.map((a) => a.line.row),
    [1875],
  )
  assert.equal(axis.peak, 3333333 / cubicMetres)
  assert.equal(axis.max, 4)
  const removed = dependence({ buyer: plan.destinations['3004'], group: 'supply', cap: 2, project: 4252 })
  assert.deepEqual(removed[2], { year: 2050, atCap: 29526, removed: 15626, remaining: 13900, rows: [1871] })
  assert.equal(removed[1].removed, 0)
  assert.equal(
    dependence({ buyer: plan.destinations['3016'], group: 'conservation', cap: 1, strategy: 5021 })[2].remaining,
    0,
  )
  assert.equal(axis.at(axis.peak), 1)
  assert.equal(axis.at(1), 0.25)
  assert.equal(axis.above[0].volume, millionM3(2))
  assert.equal(s.atCap, 15626 + 5952 + 7948)
  assert.ok(Math.abs(steps.at(-1)!.end - millionM3(s.priced)) < 1e-8)
  assert.equal(study({ ...view, cap: 5000 }).atCap, s.priced)
  assert.deepEqual(
    selectedScreen({
      plan,
      url: new URL('https://example.org/?user=__proto__&cap=-1&plan=1997&allocation=1871&stream=bogus'),
    }),
    { ...startScreen, focus: undefined },
  )
})
test('all 25,824 receiving-area balances reconcile to TWDB recommendations independently of project joins', () => {
  const all = Object.values(plan.destinations),
    rows = new Set<number>(),
    projects = new Set<number>()
  assert.equal(all.length, 4304)
  assert.equal(Object.keys(plan.geography).length, 254)
  let linked = 0
  for (const buyer of all) {
    assert.ok(plan.geography[buyer.county].shape.startsWith('M'))
    for (const a of buyer.allocations) {
      assert.ok(!rows.has(a.row))
      rows.add(a.row)
      assert.ok(categories.includes(supplyGroup(a)))
      if (a.links.length) linked++
      for (const key of a.links) {
        assert.ok(plan.projects[key].investment >= 0)
        projects.add(key)
      }
    }
    for (const i of txDecades.keys()) {
      assert.equal(
        buyer.allocations.reduce((s, a) => s + a.volumes[i], 0),
        buyer.proposed[i],
      )
      assert.equal(buyer.existing[i] + buyer.proposed[i] - buyer.transfer[i] - buyer.demand[i], buyer.net[i])
    }
  }
  assert.equal(rows.size, 10910)
  assert.equal(linked, 8435)
  assert.equal(projects.size, 3013)
  assert.deepEqual(
    txDecades.map((_, i) => all.reduce((s, r) => s + r.proposed[i], 0)),
    [2736795, 4674763, 5796484, 6376225, 7043837, 7550279],
  )
  const totals = localVolumes({ plan, ...startScreen })
  assert.equal(Object.keys(totals).length, 254)
  assert.equal(
    Object.values(totals).reduce((s, c) => s + c.atCap, 0),
    all.reduce((s, buyer) => s + portfolio({ ...startScreen, buyer }).atCap, 0),
  )
  assert.equal(totals.Travis.buyers[0].key, '2986')
})
