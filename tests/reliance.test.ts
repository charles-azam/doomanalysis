import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bilateralGoods, nationalAccounts } from '../src/model/economy.ts'
import { concentration, netRatio, priorShare, type BackSeries } from '../src/model/reliance.ts'
import { buyers, economyBuyers, economyPurchases } from '../src/data/atlas/product-routes.ts'
import { reliance } from '../src/data/atlas/reliance.ts'
import { outputByCountry } from '../src/data/atlas/output.ts'

test('Count only the majority flow per product and distinguish suppliers from customers', () => {
  const goods = nationalAccounts({
    countries: ['A'],
    buyers: [
      [
        'A',
        {
          '1001': [
            ['B', 50],
            ['C', 50],
          ],
          '1002': [
            ['B', 60],
            ['C', 40],
          ],
          '1003': [['B', 90]],
          '1004': [['C', 80]],
        },
      ],
      ['C', { '1002': [['A', 80]] }],
      ['B', { '1002': [['A', 20]] }],
    ],
  }).get('A')!
  const earlier: BackSeries = {
    imports: { '1002': [[0, 10], null] },
    exports: {
      '1002': [
        [10, 20],
        [15, 20],
      ],
    },
  }
  const im = concentration({ goods, side: 'imports', earlier })
  assert.equal(im.total, 370)
  assert.equal(im.exposed, 230)
  assert.deepEqual(im.groups, [
    { id: 'B', count: 2, value: 150, largest: '1003', peak: 90 },
    { id: 'C', count: 1, value: 80, largest: '1004', peak: 80 },
  ])
  assert.equal(im.rows.find((r) => r.code === '1002')!.delta, 60)
  assert.equal(im.rows.find((r) => r.code === '1003')!.delta, undefined)
  const ex = concentration({ goods, side: 'exports', earlier })
  assert.equal(ex.total, 100)
  assert.equal(ex.exposed, 80)
  assert.equal(ex.rows[0].id, 'C')
  assert.equal(ex.rows[0].delta, 30)
  assert.equal(priorShare(null), undefined)
  assert.equal(priorShare([0, 5]), 0)
})
test('Keep net exporters, stock adjustments, missing values and zero supply distinct', () => {
  assert.equal(netRatio({ imports: 2, exports: 4, supply: 10 }), -20)
  assert.equal(netRatio({ imports: 12, exports: 0, supply: 10 }), 120)
  assert.equal(netRatio({ imports: 0, exports: 0, supply: 10 }), 0)
  assert.equal(netRatio({ imports: 1, supply: 10 }), undefined)
  assert.equal(netRatio({ imports: 1, exports: 0, supply: 0 }), undefined)
  assert.equal(netRatio({ imports: 1, exports: 0, supply: -1 }), undefined)
})
test('BACI history follows each current partner in both directions for the six reference economies', () => {
  const countries = ['CHN', 'USA', 'FRA', 'DEU', 'JPN', 'KOR']
  const books = nationalAccounts({ countries, buyers: buyers() })
  for (const [id, goods] of books) {
    const { earlier } = reliance(id)
    for (const side of ['imports', 'exports'] as const) {
      const { rows, exposed, total } = concentration({ goods, side, earlier })
      assert.ok(exposed > 0 && total > exposed)
      assert.equal(rows.length, Object.keys(earlier[side]).length)
      for (const r of rows) {
        assert.equal(r.prior.length, 2)
        assert.ok(r.prior.every((p) => !p || (p[0] >= 0 && p[0] <= p[1] && p[1] > 0)))
      }
      if (id === 'DEU' && side === 'imports') {
        const battery = rows.find((r) => r.code === '8507')!
        assert.equal(battery.id, 'CHN')
        assert.equal(battery.share.toFixed(1), '51.2')
        assert.equal(battery.delta?.toFixed(1), '10.8')
      }
    }
  }
  assert.deepEqual(reliance('FRA').earlier.imports['8703'], [
    [8994074254, 38990552395],
    [10413705921, 48753303831],
  ])
})
test('Taiwan carries the trade BACI files under code 490, with the same flows seen from each partner', () => {
  const books = nationalAccounts({ countries: ['TWN', 'CHN', 'S19'], buyers: economyBuyers() })
  const goods = books.get('TWN')!
  const sum = (key: 'sold' | 'bought') => goods.reduce((n, r) => n + r[key], 0)
  assert.equal((sum('sold') / 1e9).toFixed(1), '526.1')
  assert.equal((sum('bought') / 1e9).toFixed(1), '349.3')
  assert.equal((goods.find((r) => r.code === '8542')!.sold / 1e9).toFixed(1), '220.8')
  assert.deepEqual(books.get('S19'), [])
  const pair = bilateralGoods({
    country: 'CHN',
    partner: 'TWN',
    imports: economyPurchases('CHN')!,
    foreign: economyPurchases('TWN')!,
  })
  assert.equal((pair.reduce((n, r) => n + r.bought, 0) / 1e9).toFixed(1), '104.6')
  const { earlier } = reliance('TWN')
  for (const side of ['imports', 'exports'] as const) {
    const { rows, exposed } = concentration({ goods, side, earlier })
    assert.ok(exposed > 0)
    assert.equal(rows.length, Object.keys(earlier[side]).length)
  }
  assert.equal(economyPurchases('XKX'), null)
})
test('FAO balances preserve reported supply while power uses generation plus net imports', () => {
  const wheat = reliance('FRA').food.find((f) => f.code === '2511')!
  assert.deepEqual(wheat.series[2024], { production: 26607, imports: 3995, exports: 17863, supply: 16285 })
  assert.equal(Object.keys(wheat.series).length, 10)
  assert.ok(wheat.path?.includes('product=1001'))
  assert.deepEqual(reliance('CHN').food.find((f) => f.code === '2555')!.series[2024], {
    production: 20650,
    imports: 105036,
    exports: 133,
    supply: 125135,
  })
  assert.deepEqual(reliance('DEU').inputs.find((r) => r.code === 'power')!.series[2024], {
    production: 514.009,
    imports: 81.658,
    exports: 55.389,
    supply: 540.278,
  })
})
test('Output shares and ranks refer to the same product and country as the industry link', () => {
  const all = outputByCountry()
  assert.equal(Object.values(all).filter((r) => r.length).length, 218)
  assert.equal(
    new Set(
      Object.values(all)
        .flat()
        .map((r) => r.label),
    ).size,
    42,
  )
  for (const [id, rows] of Object.entries(all)) {
    for (const row of rows) {
      assert.ok(row.year === 2024 && row.share != null && row.share > 0 && row.share <= 100)
      assert.equal(new URL(row.path, 'https://doomanalysis.com').searchParams.get('country'), id)
      assert.ok(row.rank >= 1 && row.rank <= row.reporters)
    }
  }
  const row = (id: string, label: string) => all[id].find((r) => r.label === label)!
  const ranks = (label: string, ids: string[]) => ids.map((id) => row(id, label)?.rank)
  assert.deepEqual(ranks('Iron ore', ['IRN', 'RUS', 'CAN', 'ZAF', 'UKR', 'USA', 'KAZ']), [5, 6, 7, 8, 9, 10, 11])
  assert.deepEqual(ranks('Bauxite', ['GIN', 'IND', 'IDN', 'SAU', 'JAM', 'RUS']), [1, 5, 6, 7, 8, 9])
  assert.equal(row('GIN', 'Bauxite').share!.toFixed(1), '33.2')
  assert.match(row('UKR', 'Iron ore').source, /69837e43/)
  assert.match(row('RUS', 'Iron ore').source, /6a849017/)
  assert.deepEqual(ranks('Potash mining · K₂O', ['CAN', 'RUS', 'CHN', 'BLR']), [1, 2, 3, 4])
  assert.equal(row('CHN', 'Potash mining · K₂O').value, 6.3)
  assert.equal(row('CHN', 'Potash mining · K₂O').prior, undefined)
  // An imputed output says so and shows no change, even when the earlier year was reported.
  assert.ok(row('CHN', 'Nitrogen fertilizer · N').imputed)
  for (const r of Object.values(all).flat()) if (r.imputed) assert.equal(r.prior, undefined)
  assert.ok(row('RUS', 'Nitrogen fertilizer · N').prior)
  assert.ok(
    reliance('CHN')
      .inputs.find((r) => r.code === 'k')!
      .imputed!.includes(2024),
  )
  assert.equal(all.CHN.find((r) => r.label === 'Crude steel')!.rank, 1)
  assert.equal(all.DEU.find((r) => r.label === 'Motor vehicles')!.rank, 7)
})
