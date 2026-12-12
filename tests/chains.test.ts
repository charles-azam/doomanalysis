import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aggregateExports, chainData, networks } from '../src/atlas/chains-data.ts'
import { chainMenu } from '../src/atlas/chains.ts'
import { balances, physicalByISO as byISO, trade } from '../src/atlas/data.ts'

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
        assert.equal(m.path, '/balance/' + id + '/?metric=' + field + '&year=' + world.year)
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

test('oil separates EIA crude output from export values, site capacity and global fuel use', () => {
  const { steps } = chainData({ slug: 'oil' })
  const stage = Object.fromEntries(steps.map((s) => [s.id, s]))
  const crude = stage.crude.measure!
  assert.equal(crude.year, 2025)
  assert.equal(crude.unit, 'thousand barrels/day')
  assert.equal(crude.total, 84_675.4611913024)
  assert.deepEqual(crude.rows[0], { iso: 'USA', value: 13_661.9336712329 })
  assert.deepEqual(steps.flatMap((s) => s.hs ? [s.hs] : []), ['2709', '2710'])
  const exports = stage.crudeTrade.measure!
  assert.equal(exports.unit, 'US$')
  assert.equal(exports.total, 1_324_233_105_656)
  assert.deepEqual(exports.rows[0], { iso: 'SAU', value: 186_873_882_791, buyer: 'CHN', amount: 47_910_307_938 })
  assert.equal(stage.products.measure!.total, 883_642_898_355)
  assert.equal(stage.refining.measure, undefined)
  assert.equal(stage.refining.context!.site, true)
  assert.equal(stage.refining.context!.period, '1 Jan 2026')
  assert.equal(stage.refining.context!.fact, '656,400')
  for (const [fuel, daily] of Object.entries({ gasoline: '27.91M', distillate: '29.14M', jet: '7.31M' })) {
    assert.equal(stage[fuel].measure, undefined)
    const context = stage[fuel].context!
    assert.equal(context.period, '2025')
    assert.equal(context.basis, 'World use · barrels/day')
    assert.equal(context.fact, daily)
    assert.match(context.reference[1], /petroleum_annual\.csv$/)
  }
})

test('solar distinguishes silicon, unassembled cells, modules, manufacturing capacity and generation', () => {
  const { steps } = chainData({ slug: 'solar' })
  const nodes = Object.fromEntries(steps.map((s) => [s.id, s]))
  const expected = [
    ['silicon', '280461', 3_613_607_461, 61, 'DEU', 1_172_144_264, 'CHN', 526_388_773],
    ['cells', '854142', 5_704_552_908, 106, 'CHN', 2_613_397_181, 'IND', 1_230_884_114],
    ['panels', '854143', 48_573_534_155, 143, 'CHN', 27_847_474_919, 'BRA', 2_833_072_362],
  ] as const
  for (const [id, code, total, count, iso, value, buyer, amount] of expected) {
    const m = nodes[id].measure!
    assert.equal(nodes[id].hs, code)
    assert.equal(m.year, 2024)
    assert.deepEqual(m.history.map((h) => h.year), [2022, 2023])
    assert.equal(m.unit, 'US$')
    assert.equal(m.total, total)
    assert.equal(m.rows.length, count)
    assert.deepEqual(m.rows[0], { iso, value, buyer, amount })
  }
  assert.equal(nodes.pvWafers.context!.fact, '95%')
  assert.equal(nodes.pvWafers.context!.period, '2024')
  assert.equal(nodes.pvWafers.measure, undefined)
  assert.equal(nodes.solar.measure!.unit, 'TWh')
  assert.equal(nodes.solar.measure!.total, balances.countries.WLD.electricity.values.solar)
  assert.ok(nodes.panels.links.some((s) => s.slug === 'energy'))
})

test('diagram plates fit four columns and three rows in either orientation', () => {
  for (const { slug } of chainMenu) {
    const { steps, edges } = chainData({ slug })
    for (const a of steps) {
      assert.ok(a.x >= 0 && a.x <= 3 && a.y >= 0 && a.y <= 2)
      for (const b of steps) {
        if (a !== b) assert.ok(Math.abs(a.x - b.x) >= 1 || Math.abs(a.y - b.y) >= 1, slug + ' ' + a.id + ' ' + b.id)
      }
    }
    for (const edge of edges) {
      const a = steps.find((s) => s.id === edge.from)!
      const b = steps.find((s) => s.id === edge.to)!
      assert.ok(b.x >= a.x, 'routing expects left-to-right or same-column links')
    }
  }
})
