import test from 'node:test'
import assert from 'node:assert/strict'
import {
  nationalAccounts,
  bilateralGoods,
  productAccounts,
  concentrated,
  sortProducts,
  balance,
  type TradeOrder,
} from '../src/model/economy.ts'
import { frenchEconomy } from '../src/data/atlas/france-economy.ts'
import {
  baseYear,
  lastAccount,
  labels,
  branches,
  electricity,
  generation,
  energyBill,
  companies,
  netTaxes,
  gdp,
  physicalCodes,
} from '../src/data/atlas/france.ts'
import history from '../src/data/atlas/france-branches.json' with { type: 'json' }

test('A product can have different leading customers and suppliers. Exactly half is not a majority', () => {
  const goods = productAccounts({
    country: 'A',
    buyers: [
      [
        'A',
        {
          '0101': [
            ['B', 6],
            ['C', 6],
          ],
          '0102': [['B', 2]],
        },
      ],
      [
        'B',
        {
          '0101': [
            ['A', 7],
            ['C', 60],
          ],
          '0103': [['A', 4]],
        },
      ],
      ['C', { '0101': [['A', 8]] }],
    ],
  })
  assert.equal(goods.length, 3)
  assert.deepEqual(goods[0].client, { id: 'C', value: 8 })
  assert.equal(balance(goods[0]), 3)
  assert.equal(concentrated(goods[0]), false)
  assert.deepEqual(
    sortProducts({ goods, order: 'majority' }).map((r) => r.code),
    ['0102'],
  )
  assert.deepEqual(
    sortProducts({ goods, order: 'surplus' }).map((r) => r.code),
    ['0103', '0101'],
  )
  assert.deepEqual(
    sortProducts({ goods, order: 'deficit' }).map((r) => r.code),
    ['0102'],
  )
})

test('All French branches are reachable once and current values reconcile in each year', () => {
  const data: Record<string, { current: number[]; real: number[] }> = history
  const visited = new Set<string>()
  function visit(code: string) {
    assert.ok(!visited.has(code), code)
    visited.add(code)
    const { current, real } = data[code]
    assert.equal(current.length, lastAccount - baseYear + 1)
    assert.equal(real.length, current.length)
    assert.ok(real.every(Number.isFinite) && real[0] > 0)
    const children = branches[code]
    if (!children) return
    children.forEach(visit)
    current.forEach((value, i) => {
      const sum = children.reduce((a, id) => a + data[id].current[i], 0)
      assert.ok(Math.abs(value - sum) < 0.003, code + ' ' + (baseYear + i))
    })
  }
  visit('_T')
  assert.deepEqual(visited, new Set(Object.keys(data)))
  assert.deepEqual(visited, new Set(Object.keys(labels)))
  assert.equal((history._T.current.at(-1)! + netTaxes).toFixed(1), String(gdp))
  const industry = history.A5_BE.real
  assert.equal((100 * (industry.at(-1)! / industry[0] - 1)).toFixed(1), '6.4')
})

test('France’s BACI totals include all buyers, with the largest bilateral flows on the correct side', () => {
  const { goods, output } = frenchEconomy()
  assert.equal(goods.length, 1228)
  assert.equal(
    goods.reduce((a, r) => a + r.sold, 0),
    636371457741,
  )
  assert.equal(
    goods.reduce((a, r) => a + r.bought, 0),
    745646808838,
  )
  const majority = goods.filter(concentrated)
  assert.equal(majority.length, 213)
  assert.equal(
    majority.reduce((a, r) => a + r.bought, 0),
    51103065074,
  )
  const first = (order: TradeOrder) => sortProducts({ goods, order })[0]
  assert.equal(first('exports').code, '8802')
  assert.equal(first('imports').code, '8703')
  assert.deepEqual(first('surplus').client, { id: 'USA', value: 3502382581 })
  assert.equal(first('deficit').code, '2709')
  assert.deepEqual(first('deficit').supplier, { id: 'USA', value: 6338944123 })
  assert.equal(first('majority').code, '7108')
  assert.equal(first('majority').supplier?.id, 'CHE')
  assert.deepEqual(
    output.map((r) => r.code),
    physicalCodes,
  )
  assert.ok(output.every((r) => r.rank >= 1 && r.value > 0 && r.source))
})
test('Energy totals agree within published rounding and company revenue follows world rank', () => {
  assert.ok(Math.abs(electricity - generation.reduce((sum, [, n]) => sum + n, 0)) < 0.11)
  assert.equal(energyBill.reduce((sum, [, n]) => sum + n, 0).toFixed(1), '45.8')
  assert.ok(companies.every(([rank, , , revenue], i) => !i || (rank > companies[i - 1][0] && revenue < companies[i - 1][3])))
})

test('Bilateral balances reverse with the reporting country and keep one-way products', () => {
  const imports = {
    '0101': [
      ['B', 20],
      ['C', 70],
    ],
    '0303': [['B', 55]],
  } satisfies import('../src/model/trade-products.ts').Purchases
  const foreign = { '0101': [['A', 30]], '0202': [['A', 90]] } satisfies import('../src/model/trade-products.ts').Purchases
  const a = bilateralGoods({ country: 'A', partner: 'B', imports, foreign })
  const b = bilateralGoods({ country: 'B', partner: 'A', imports: foreign, foreign: imports })
  assert.deepEqual(
    sortProducts({ goods: a, order: 'total' }).map((r) => [r.code, balance(r)]),
    [
      ['0202', 90],
      ['0303', -55],
      ['0101', 10],
    ],
  )
  for (const row of a) assert.equal(balance(row), -balance(b.find((r) => r.code === row.code)!))
  const books = nationalAccounts({
    countries: ['A', 'B', 'C', 'D'],
    buyers: [
      ['A', imports],
      ['B', foreign],
    ],
  })
  assert.equal(books.get('A')!.find((r) => r.code === '0101')!.bought, 90)
  assert.equal(books.get('C')![0].sold, 70)
  assert.deepEqual(books.get('D'), [])
  assert.equal(
    [...books.values()].flat().reduce((n, r) => n + balance(r), 0),
    0,
  )
})
