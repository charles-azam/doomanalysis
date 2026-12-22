import test from 'node:test'
import assert from 'node:assert/strict'
import { annualBalance, balances, metal, project, sizeAtRate } from '../src/model/resources/pelambres.ts'
import { oreCase } from '../src/model/resources/minerals.ts'

test('a project rate gives an engineering scale, including no material and invalid input', () => {
  assert.equal(sizeAtRate({ oreMt: 36.5, ktPerDay: 100 }), 1)
  assert.equal(sizeAtRate({ oreMt: 0, ktPerDay: 100 }), 0)
  assert.throws(() => sizeAtRate({ oreMt: 1200, ktPerDay: 0 }))
  assert.throws(() => sizeAtRate({ oreMt: Infinity, ktPerDay: 200 }))
  assert.throws(() => sizeAtRate({ oreMt: -10, ktPerDay: 200 }))
  assert.equal(metal({ tonnes: 100, cu: 0.5 }), 0.5)
})
test('paired annual report columns preserve gross tonnage, inclusive resource totals and independent rounding', () => {
  assert.equal(balances.length, 12)
  const pages = new Set()
  for (const [i, row] of balances.entries()) {
    assert.equal(row.year, 2014 + i)
    pages.add(row.source)
    assert.ok(row.resource.price > row.reserve.price)
    assert.ok(row.resource.mi > row.reserve.tonnes)
    assert.ok(row.orePage < row.resourcePage && row.resourcePage < row.notePage)
    const { resource: r, reserve: o } = row
    assert.ok(Math.abs(o.tonnes - o.proved - o.probable) < 0.101)
    assert.ok(Math.abs(r.tonnes - r.mi - r.inferred) < (row.year >= 2022 ? 1.01 : 0.11))
    assert.ok(Math.abs(r.mi - r.measured - r.indicated) < (row.year >= 2022 ? 1.01 : 0.11))
  }
  assert.equal(pages.size, 6)
  const latest = balances.at(-1)!
  assert.deepEqual(latest.reserve, { tonnes: 715.7, proved: 537.6, probable: 178.2, price: 4.15, cu: 0.58 })
  assert.deepEqual(latest.resource, {
    tonnes: 6047,
    measured: 1169,
    indicated: 2092,
    mi: 3262,
    inferred: 2786,
    price: 4.75,
    cu: 0.47,
  })
  assert.equal(balances[0].reserve.tonnes, 1367.8)
  assert.equal(balances[0].resource.tonnes, 6224.1)
  assert.equal(balances.at(-2)?.reserve.price, 3.8)
})
test('rock and contained copper give distinct shares while grades and price assumptions have none', () => {
  const row = balances.at(-1)!
  const rock = annualBalance({ row, basis: 'ore' }),
    copper = annualBalance({ row, basis: 'copper' })
  assert.ok(Math.abs(rock.share! - 715.7 / 6047) < 1e-10)
  assert.equal(copper.reserve.toFixed(2), '4.15')
  assert.equal(copper.resource.toFixed(2), '28.42')
  assert.equal((100 * copper.share!).toFixed(1), '14.6')
  const price = annualBalance({ row, basis: 'price' })
  assert.equal(price.share, undefined)
  assert.equal(annualBalance({ row, basis: 'grade' }).share, undefined)
  assert.equal(price.orePage, price.notes)
  assert.equal(price.resourcePage, price.notes)
  assert.match(price.notes, /#page=260$/)
  assert.match(rock.orePage, /#page=252$/)
  assert.match(copper.resourcePage, /#page=253$/)
})
test('the environmental filing keeps cumulative waste capacity, additional ore and daily peaks apart', () => {
  assert.equal(project.additionalOre, 1200)
  assert.equal(project.existingOre, 2100)
  assert.equal(project.existingTailings, 1700)
  assert.equal(project.extendedTailings, 2900)
  assert.equal(project.proposedMean, 205)
  assert.equal(project.previousPeak, 210)
  assert.equal(project.proposedPeak, 245)
  assert.equal(project.investment, 2_000_000_000)
  assert.equal(sizeAtRate({ oreMt: project.additionalOre, ktPerDay: project.proposedMean }).toFixed(1), '16.0')
  const { tonnes, atOption } = oreCase({ grade: 0.45, recovery: 90 })
  assert.equal(atOption, (project.proposedMean * 1000) / tonnes)
  assert.ok(project.review.startsWith('https://www.sea.gob.cl/'))
  assert.equal(project.target, 2051)
})
