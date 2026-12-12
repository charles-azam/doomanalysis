import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aggregateExports, chainData, networks } from '../src/atlas/chains-data.ts'
import { chainMenu } from '../src/atlas/chains.ts'
import { balances, byISO, trade } from '../src/atlas/data.ts'

test('one value per supplier and deterministic choice between equal buyers', () => {
  assert.deepEqual(aggregateExports({ routes: [['AAA', 'ZZZ', 20], ['AAA', 'BBB', 20], ['CCC', 'AAA', 1]] }), [
    { iso: 'AAA', value: 40, buyer: 'BBB', amount: 20 },
    { iso: 'CCC', value: 1, buyer: 'AAA', amount: 1 },
  ])
  assert.deepEqual(aggregateExports({ routes: [] }), [])
})

test('all diagrams connect, cite the links and agree on common nodes', () => {
  const measured = new Set<string>()
  for (const { slug } of chainMenu) {
    const { steps, edges, locations } = chainData({ slug })
    const ids = new Set(steps.map((s) => s.id))
    assert.equal(ids.size, steps.length)
    const connected = new Set([steps[0].id])
    for (let i = 0; i < steps.length; i++) {
      for (const edge of edges) {
        assert.match(edge.reference[1], /^https:\/\//)
        assert.ok(ids.has(edge.from) && ids.has(edge.to))
        if (connected.has(edge.from) || connected.has(edge.to)) connected.add(edge.from).add(edge.to)
      }
    }
    assert.deepEqual(connected, ids)
    for (const s of steps) {
      for (const link of s.links) assert.ok(chainData(link).steps.some((n) => n.id === s.id))
      if (s.related) assert.ok(trade.essentials!.products[s.related])
      const m = s.measure
      if (!m) {
        assert.ok(s.context?.period && s.context.reference[1].startsWith('https://'))
        continue
      }
      assert.ok(m.total > 0 && m.rows.length && m.title && m.source)
      assert.ok(m.rows.every((r, i) => r.value >= 0 && r.value <= m.total && locations[r.iso] && (!i || r.value <= m.rows[i - 1].value)))
      if (s.hs) {
        if (s.hs.length === 6) measured.add(s.hs)
        assert.ok(m.rows.every((r) => r.amount && r.amount <= r.value && r.buyer && locations[r.buyer]))
        assert.equal(m.year, trade.year)
      } else {
        const [id, field] = s.balance!
        const world = balances.countries.WLD[id]
        assert.equal(m.total, world.values[field])
        for (const r of m.rows) {
          assert.ok(byISO[r.iso])
          assert.equal(balances.countries[r.iso][id].year, world.year)
          assert.equal(balances.countries[r.iso][id].values[field], r.value)
        }
      }
    }
  }
  assert.deepEqual(measured, new Set(Object.keys(networks.products)))
})

test('HS6 histories reconcile to route dollars, with exact HS4 subset bounds', () => {
  assert.equal(networks.year, trade.year)
  for (const [hs, p] of Object.entries(networks.products)) {
    assert.deepEqual(Object.keys(p.years), ['2022', '2023', '2024'])
    for (const [year, routes] of Object.entries(p.years)) {
      const suppliers = aggregateExports({ routes })
      assert.ok(routes.every(([a, b, usd]) => a !== b && Number.isSafeInteger(usd) && usd > 0))
      assert.equal(new Set(routes.map(([a, b]) => a + b)).size, routes.length)
      assert.equal(routes.reduce((s, r) => s + r[2], 0), suppliers.reduce((s, r) => s + r.value, 0))
      if (year === '2024' && trade.essentials!.products[hs.slice(0, 4)]) {
        for (const r of suppliers) {
          const chapter = trade.essentials!.countries[r.iso].exports.products.find(([id]) => id === hs.slice(0, 4))
          assert.ok(chapter && chapter[1] >= r.value)
        }
      }
    }
  }
})

test('2024 chip tools and insulin medicines reproduce the pinned export leaders', () => {
  const tools = chainData({ slug: 'ai' }).steps.find((s) => s.id === 'equipment')!.measure!
  assert.equal(tools.total, 78_252_792_386)
  assert.equal(tools.rows[0].iso, 'JPN')
  assert.equal(tools.rows[0].value, 19_596_357_626)
  const insulin = chainData({ slug: 'health' }).steps.find((s) => s.id === 'medicines')!.measure!
  assert.equal(insulin.rows[0].iso, 'DEU')
  assert.equal(insulin.rows[0].value, 2_225_578_907)
  assert.equal(insulin.total, 8_015_778_973)
})
