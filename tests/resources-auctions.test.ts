import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { type SalmonSite, siteUrl } from '../src/model/resources/aquaculture.ts'
import {
  auctions,
  areaName,
  capacityRule,
  steps,
  permitCurve,
  productionCurve,
  auctionSource,
} from '../src/model/resources/auctions.ts'

test('cost blocks keep ties and exact volumes without assuming smooth supply', () => {
  const rows = steps({
    blocks: [
      { id: 1, tonnes: 19, price: 8, url: 'measured' },
      { id: 3, tonnes: 20, price: 5, url: 'measured' },
      { id: 2, tonnes: 30, price: 5, url: 'measured' },
    ],
  })
  assert.deepEqual(
    rows.map((r) => [r.id, r.start, r.end]),
    [
      [2, 0, 30],
      [3, 30, 50],
      [1, 50, 69],
    ],
  )
  assert.deepEqual(steps({ blocks: [] }), [])
})
test('Norwegian producer groups recover national production and cost each year', () => {
  for (const year of [2023, 2024, 2025]) {
    const curve = productionCurve({ year })
    assert.ok(curve)
    const { rows, sample, groups } = curve
    assert.equal(rows.length, 3)
    assert.equal(
      groups.reduce((a, r) => a + r.firms, 0),
      sample.firms,
    )
    assert.equal(
      groups.reduce((a, r) => a + r.permits, 0),
      sample.permits,
    )
    const kg = Math.round(rows.at(-1)!.end * 1000)
    assert.ok(Math.abs(kg - sample.kg * sample.firms) <= 41)
    assert.ok(Math.abs((rows.reduce((a, r) => a + r.price * r.tonnes, 0) * 1000) / kg - sample.unit) < 0.01)
    assert.ok(rows.every((r, i) => r.price >= 50 && r.price <= 70 && (!i || r.price >= rows[i - 1].price)))
  }
  const annual = productionCurve({ year: 2025 })!
  assert.deepEqual(
    annual.rows.map((r) => [r.id, r.tonnes, r.price]),
    [
      [3, 1159417.658, 60.23],
      [1, 261151.55, 64.32],
      [2, 237934.53, 66.58],
    ],
  )
  assert.equal(annual.sample.permits, 1085)
  assert.equal(annual.sample.margin, 5.3)
  assert.equal(productionCurve({ year: 2026 }), undefined)
})
const sale = (key: string) => auctions.find((a) => a.key === key)!
test('all seven auction rounds account for the occupied steps and total payments', () => {
  assert.equal(auctions.length, 7)
  for (const auction of auctions) {
    const { basis, rows, offered, sold } = permitCurve({ auction })
    assert.ok(offered >= sold)
    assert.equal(rows.at(-1)?.end, basis === 'floor' ? offered : sold)
    assert.ok(
      rows.every((r, i) => r.price > 0 && r.price <= 400000 && r.tonnes > 0 && (!i || r.price >= rows[i - 1].price)),
    )
    if (basis === 'floor') {
      assert.ok(auction.areas.every((a) => a.paid == null))
      continue
    }
    for (const a of auction.areas) {
      const parts = rows.filter((b) => b.id === a.area)
      assert.equal(
        parts.reduce((v, r) => v + r.tonnes, 0),
        a.sold,
      )
      assert.equal(Math.round(parts.reduce((v, r) => v + r.tonnes * r.price, 0)), a.paid)
    }
    assert.equal(Math.round(rows.reduce((v, r) => v + r.tonnes * r.price, 0)), auction.paid)
  }
})
test('2024 clock and exit prices reconcile area totals and gross consideration', () => {
  const auction = sale('2024')
  const { basis, rows, sold, offered } = permitCurve({ auction })
  assert.equal(basis, 'bid')
  assert.equal(auction.paid, 5288602600)
  assert.equal(sold, 17330)
  assert.equal(offered, sold)
  assert.equal(rows[0].price, 170000)
  assert.equal(rows.at(-1)!.price, 349000)
  assert.ok(rows.some((r) => r.id === 9 && r.tonnes === 19 && r.price === 325600))
  assert.ok(rows.every((r) => r.url === auctionSource.book))
})
test('2026 auction reports the floor separately from purchases and rounded national revenue', () => {
  const recent = sale('2026')
  const { rows, basis, sold, offered } = permitCurve({ auction: recent })
  assert.equal(basis, 'floor')
  assert.equal(recent.paid, undefined)
  assert.equal(sold, 1560)
  assert.equal(offered, 7755)
  assert.deepEqual(
    rows.map((r) => r.tonnes),
    [1191, 5691, 873],
  )
  assert.ok(rows.every((r) => r.price === 270000))
  assert.deepEqual(
    recent.areas.map((a) => a.sold),
    [780, 780, 0],
  )
  assert.ok(recent.areas.every((a) => capacityRule({ area: a.area }) === 'Up to +6%'))
})
test('2020 payments stay national when regional amounts disagree with buyer accounts', () => {
  const auction = sale('2020')
  assert.equal(auction.paid, 5975046552)
  assert.equal(permitCurve({ auction }).basis, 'floor')
  const zone = auction.areas.find((a) => a.area === 2)!
  assert.deepEqual([zone.sold, zone.floor, zone.paid], [2082, 156000, undefined])
})
test('the 2018 and 2023 follow-up auctions offer only unsold capacity from earlier rounds', () => {
  for (const [first, second] of [
    ['2018', '2018r'],
    ['2022', '2023'],
  ]) {
    const original = sale(first)
    const follow = sale(second)
    const unsold = original.areas.filter((r) => r.sold < r.offered).map((r) => [r.area, r.offered - r.sold])
    assert.deepEqual(
      follow.areas.map((r) => [r.area, r.offered]),
      unsold,
    )
  }
  assert.equal(permitCurve({ auction: sale('2018r') }).sold, 363)
  assert.equal(permitCurve({ auction: sale('2023') }).sold, 8243)
})
test('every production area has registered site examples without assigning new rights to a site', () => {
  const sites = JSON.parse(readFileSync('public' + siteUrl, 'utf-8')) as SalmonSite[]
  const areas = [...new Set(sites.map((r) => r.area))].sort((a, b) => a - b)
  assert.deepEqual(
    areas,
    Array.from({ length: 13 }, (_, i) => i + 1),
  )
  assert.ok(areas.every((area) => areaName(area) !== String(area)))
  assert.equal(sites.filter((s) => s.area === 3).length, 132)
  assert.equal(capacityRule({ area: 3 }), '−6%')
  assert.equal(areas.filter((area) => capacityRule({ area }) === 'Held').length, 9)
  assert.equal(capacityRule({ area: 0 }), '—')
})
