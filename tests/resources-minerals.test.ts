import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import {
  annual,
  basis,
  comparable,
  measures,
  mineralLabel,
  mineralShare,
  minerals,
  observed,
  oreCase,
  oreRequired,
  tradeFigures,
  waterDuty,
  type MineralData,
  type MineralMarkets,
} from '../src/model/resources/minerals.ts'

const raw = (file: string) => readFileSync('src/data/atlas/resources/' + file)
const data = JSON.parse(raw('minerals.json').toString()) as MineralData
const goods = JSON.parse(raw('mineral-goods.json').toString()) as Record<string, Record<string, string>>
const ledgers = JSON.parse(gunzipSync(raw('mineral-trade.json.gz')).toString()) as Record<string, MineralMarkets>
const extra = JSON.parse(raw('mineral-partners.json').toString()) as Record<string, string>
const close = (x: number, y: number) => assert.ok(Math.abs(x - y) < 1e-6, String(x) + ' ≠ ' + y)

test('output years vary independently of the stock date, zero and unpublished values remain distinct', () => {
  const row = { reserve: 450, mine: 0, mine24: 'withheld' }
  assert.equal(observed({ row, measure: 'reserve', year: 2024 }), 450)
  assert.equal(observed({ row, measure: 'mine' }), 0)
  assert.equal(observed({ row, measure: 'mine', year: 2024 }), 'withheld')
  assert.equal(observed({ row, measure: 'refinery' }), undefined)
  assert.equal(mineralLabel('>21000000'), '>21 Mt')
  assert.equal(mineralLabel('included'), 'In total')
  assert.equal(mineralLabel(0), '0 t')
  assert.equal(mineralShare(0), '0.0%')
  assert.equal(mineralShare(undefined), '—')
})

test('verified ore balances match at fixed recovered copper. Zero recovery cannot unlock ore', () => {
  close(oreRequired({ grade: 0.5, recovery: 90 }), 222.2222222)
  close(oreRequired({ grade: 0.3, recovery: 90 }), 370.37037037)
  for (const grade of [0.3, 0.4, 0.5, 0.54, 0.6])
    for (const recovery of [85, 90, 95]) {
      const value = oreCase({ grade, recovery })
      close((value.throughput * 1000 * grade * recovery) / 1e4, 838.35)
      close(value.reference, 838.35)
      close(value.tonnes * value.atOption, 205000)
    }
  close(oreCase({ grade: 0.54, recovery: 90 }).throughput, 172.5)
  close(oreCase({ grade: 0.3, recovery: 90 }).throughput, 310.5)
  assert.throws(() => oreRequired({ grade: 0, recovery: 90 }))
  assert.throws(() => oreRequired({ grade: 1, recovery: 0 }))
  assert.throws(() => oreRequired({ grade: 1, recovery: 110 }))
})

test('400 litres per second continuously for one year and the first seawater pumping stage', () => {
  const value = waterDuty({ litresPerSecond: 400, lift: 1000, distance: 61, price: 50 })
  assert.equal(value.m3, 12614400)
  close(value.pump, 4.793112)
  close(value.gwh, 8.063112 * 12.6144)
  close(value.electricity, value.gwh * 50000)
  assert.throws(() => waterDuty({ litresPerSecond: 400, lift: 1000, distance: -1, price: 50 }))
})

test('all mineral maps retain their own units and each observed value has a defined indicator', () => {
  assert.deepEqual(Object.keys(data).sort(), [...minerals].sort())
  assert.deepEqual(Object.keys(goods).sort(), [...minerals].sort())
  assert.equal(minerals.length, 28)
  let count = 0
  for (const mineral of minerals) {
    const chapter = data[mineral]
    const fields = measures(mineral)
    const columns = fields.flatMap((k) => (annual(k) ? [k, k + '24'] : [k]))
    assert.deepEqual(Object.keys(chapter.rows.WLD).sort(), columns.sort())
    for (const field of fields) {
      assert.ok(basis({ mineral, measure: field }))
      assert.ok(
        Object.entries(chapter.rows).some(
          ([id, row]) => id in ledgers && typeof row[field] === 'number' && row[field] > 0,
        ),
      )
    }
    for (const [id, row] of Object.entries(chapter.rows)) {
      assert.ok(id === 'WLD' || id === 'OTH' || id in ledgers)
      for (const [field, value] of Object.entries(row)) {
        count++
        assert.ok(columns.includes(field))
        if (typeof value === 'number') assert.ok(Number.isFinite(value) && value >= 0)
        else assert.match(value, /^(withheld|included|unknown|small|large|>\d+)$/)
      }
    }
  }
  assert.equal(count, 1401 + 27)
  assert.equal(data.iron.rows.AUS.reserve, 27000000000)
  assert.equal(data.iron.rows.AUS.crude, 59000000000)
  assert.equal(data.iron.rows.AUS.mine, 600000000)
  assert.equal(data.iron.rows.AUS.usable, 980000000)
  assert.equal(data.iodine.rows.CHL.mine24, 22000)
  assert.equal(data.manganese.rows.WLD.reserve, 1800000000)
  assert.equal(data['rare-earths'].rows.BRA.reserve, 11000000)
  assert.equal(data['rare-earths'].rows.WLD.reserve, '>75000000')
  assert.equal(data.vanadium.rows.WLD.reserve, 21000000)
  assert.equal(data.rhenium.rows.WLD.mine, 81)
})

test('Chile, Bolivia and the US distinguish resources, reserves, sales and unavailable shares', () => {
  assert.deepEqual(data.copper.rows.CHL, {
    reserve: 180000000,
    mine: 5300000,
    mine24: 5510000,
    refinery: 1700000,
    refinery24: 1940000,
  })
  const copper = comparable({ mineral: 'copper', chapter: data.copper, measure: 'mine', id: 'CHL' })
  assert.equal(mineralShare(copper.share), '23.0%')
  assert.equal(data.lithium.rows.BOL.resource, 23000000)
  assert.equal(data.lithium.rows.BOL.reserve, undefined)
  assert.equal(data.lithium.rows.USA.mine, 'withheld')
  assert.equal(comparable({ mineral: 'potash', chapter: data.potash, id: 'CHL', measure: 'reserve' }).share, undefined)
  assert.equal(comparable({ mineral: 'lithium', chapter: data.lithium, id: 'USA', measure: 'mine' }).share, undefined)
  assert.equal(comparable({ mineral: 'lithium', chapter: data.lithium, id: 'USA', measure: 'resource' }).share, 20)
})

test('every one of the 45,703 commodity flows has a unique pair of partners, a valid product and consistent mirror', () => {
  const products = new Set(Object.values(goods).flatMap((rows) => Object.keys(rows)))
  const unique = new Set<string>()
  const codes = new Set<string>()
  let missing = 0
  for (const [id, account] of Object.entries(ledgers))
    for (const [code, markets] of Object.entries(account)) {
      assert.match(code, /^\d{6}$/)
      assert.ok(products.has(code))
      codes.add(code)
      for (const side of ['exports', 'imports'] as const) {
        const peers = new Set<string>()
        let prev = Infinity
        for (const [peer, value, tonnes] of markets[side]) {
          assert.notEqual(peer, id)
          assert.ok(!peers.has(peer))
          peers.add(peer)
          assert.ok(value > 0 && value <= prev)
          prev = value
          assert.ok(tonnes == null || tonnes >= 0)
          if (tonnes == null) missing++
          unique.add([code, ...(side === 'exports' ? [id, peer] : [peer, id])].join('/'))
          if (ledgers[peer]) {
            const mirror = ledgers[peer][code][side === 'exports' ? 'imports' : 'exports'].find((r) => r[0] === id)
            assert.deepEqual(mirror, [id, value, tonnes])
          } else assert.ok(extra[peer])
        }
      }
    }
  assert.equal(products.size, 61)
  assert.deepEqual(products, codes)
  assert.equal(unique.size, 45703)
  assert.equal(missing, 4567)
})

test('product tonnage disappears if incomplete, while Chile’s source trade values survive', () => {
  assert.equal(tradeFigures([]), undefined)
  assert.deepEqual(
    tradeFigures([
      ['AAA', 12, 0],
      ['BBB', 20, null],
    ]),
    { value: 32, missing: 1, tonnes: undefined },
  )
  const chile = ledgers.CHL
  assert.deepEqual(chile['260300'].exports[0], ['CHN', 20934604344, 9210398])
  assert.deepEqual(tradeFigures(chile['260300'].exports), { value: 30995596759, missing: 1, tonnes: undefined })
  assert.deepEqual(chile['740311'].exports[0], ['USA', 5842072355, 631850.824])
  assert.equal(tradeFigures(chile['740311'].exports)?.value, 17162025274)
  close(tradeFigures(chile['740311'].exports)!.tonnes!, 1889017.096)
  assert.equal(tradeFigures(chile['283691'].exports)?.value, 2812119363)
})
