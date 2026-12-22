import test from 'node:test'
import assert from 'node:assert/strict'
import data from '../src/data/atlas/resources/uranium.json' with { type: 'json' }
import {
  annualAccounts,
  costs,
  eight,
  estimatedOutput,
  evidence,
  expenseNotes,
  productionYears,
  proximity,
  readUranium,
  redPage,
  sectorLink,
  stockAt,
  stockProfile,
  uraniumQuery,
  uraniumValue,
  worldAccount,
  type UraniumMeasure,
  type UraniumStock,
} from '../src/model/resources/uranium.ts'
import { resourceLink } from '../src/model/resources/format.ts'

const value = (id: string, measure: UraniumMeasure, cost = 130, year = 2022) =>
  uraniumValue({ id, measure, cost, year })
test('unreported bands do not rank as a zero, even when the publication prints a zero', () => {
  assert.equal(data.stocks.recovered.AUS[0], 0)
  assert.equal(value('AUS', 'recovered', 40), undefined)
  assert.equal(value('AUS', 'ground', 80), undefined)
  assert.equal(value('FRA', 'recovered', 260), undefined)
  assert.equal(value('FRA', 'mine'), 0)
  assert.equal(value('ITA', 'mine'), undefined)
  assert.equal(value('EGY', 'need'), 0)
  assert.equal(value('AUS', 'need'), undefined)
  assert.equal(value('WLD', 'near'), undefined)
  assert.equal(value('KAZ', 'inferred', 55), undefined)
  assert.equal(value('USA', 'inferred', 260), undefined)
  assert.equal(value('CHL', 'recovered', 260), 1400)
  assert.equal(value('GRL', 'recovered', 260), 114000)
  assert.equal(value('DNK', 'recovered', 260), undefined)
})
test('annual and stock choices round-trip independently while dropping stale periods and invalid parameters', () => {
  const setup = (query: string) => readUranium(new URLSearchParams(query))
  for (const text of [
    'measure=near&cost=80',
    'measure=ground&cost=40',
    'measure=mine&period=2023',
    'measure=need&period=2021',
    'measure=assured&cost=260',
  ]) {
    const opts = setup(text)
    const url = resourceLink({
      from: new URL('https://doomanalysis.com/planet/minerals/?country=AUS&period=2024#chile'),
      section: 'mineral-map',
      values: uraniumQuery(opts),
    })
    assert.equal(url.hash, '#mineral-map')
    assert.equal(url.searchParams.get('country'), 'AUS')
    assert.equal(url.searchParams.get('mineral'), 'uranium')
    assert.equal(url.searchParams.has('period'), opts.measure === 'mine')
    assert.deepEqual(readUranium(url.searchParams), opts)
  }
  assert.deepEqual(setup('measure=__proto__&cost=0&period=2024'), { measure: 'recovered', cost: 130, year: 2022 })
  assert.deepEqual(setup('measure=near&cost=40'), { measure: 'near', cost: 130, year: 2022 })
  assert.deepEqual(setup('measure=mine&period=2025'), { measure: 'mine', cost: 130, year: 2022 })
})
test('the four published ceilings are cumulative and global totals stay independent of country rounding', () => {
  assert.deepEqual(costs, [40, 80, 130, 260])
  const ids = Object.keys(data.stocks.recovered).filter((k) => k !== 'WLD')
  assert.equal(ids.length, 59)
  assert.deepEqual(
    costs.map((c) => ids.filter((id) => value(id, 'recovered', c) != null).length),
    [4, 21, 38, 59],
  )
  assert.deepEqual(
    stockProfile('WLD').map((r) => r.recovered),
    [666900, 1881100, 5925700, 7934500],
  )
  assert.deepEqual(
    stockProfile('WLD').map((r) => r.ground),
    [808300, 2313000, 7943700, 10714400],
  )
  assert.equal(value('WLD', 'recovered', 260)! - value('WLD', 'recovered')!, 2008800)
  for (const measure of ['ground', 'recovered', 'assured', 'inferred'] as UraniumStock[]) {
    for (const cost of costs) {
      const sum = ids.reduce((total, id) => total + (stockAt({ measure, id, cost }) ?? 0), 0)
      assert.ok(Math.abs(value('WLD', measure, cost)! - sum) <= 300)
    }
    for (const row of Object.values(data.stocks[measure]))
      assert.deepEqual(
        row,
        [...row].sort((a, b) => a - b),
      )
  }
  for (const id of [...ids, 'WLD']) {
    for (const { recovered, ground, assured, inferred } of stockProfile(id)) {
      assert.ok((recovered ?? 0) <= (ground ?? 0))
      assert.ok(Math.abs((recovered ?? 0) - (assured ?? 0) - (inferred ?? 0)) <= 100)
    }
  }
})
test('resource geography and proximity cover exactly the populations assessed by the source', () => {
  assert.equal(value('AUS', 'ground'), 2644900)
  assert.equal(value('AUS', 'recovered'), 1671200)
  assert.equal(value('AUS', 'assured'), 1236200)
  assert.equal(value('AUS', 'inferred'), 435000)
  assert.equal(value('AUS', 'near'), 1398700)
  assert.equal(value('KAZ', 'near'), 675500)
  assert.equal(proximity.length, 8)
  assert.deepEqual(eight, { recovered: 4866300, value: 3185800 })
  assert.ok(eight.recovered < value('WLD', 'recovered')!)
  for (const row of proximity) {
    assert.equal(row.recovered, value(row.id, 'recovered'))
    assert.ok(row.share > 0 && row.share <= 1)
  }
})
test('all four mine years reconcile and reactor requirements include Taiwan exactly once', () => {
  assert.deepEqual(productionYears, [2020, 2021, 2022, 2023])
  assert.deepEqual(worldAccount.production, [47588, 47361, 49490, 54345])
  assert.equal(annualAccounts.filter((r) => r.production != null).length, 38)
  assert.equal(annualAccounts.filter((r) => (r.production?.[2] ?? 0) > 0).length, 17)
  assert.equal(annualAccounts.filter((r) => r.need != null).length, 36)
  for (const [i, n] of worldAccount.production.entries()) {
    assert.equal(
      annualAccounts.reduce((s, r) => s + (r.production?.[i] ?? 0), 0),
      n,
    )
  }
  assert.equal(value('FRA', 'need'), 7000)
  assert.equal(value('CHN', 'need'), 10117)
  assert.equal(value('TWN', 'need'), 304)
  assert.equal(value('WLD', 'need'), 59018)
  assert.equal(
    annualAccounts.reduce((s, r) => s + (r.need ?? 0), 0),
    worldAccount.need,
  )
  assert.equal(estimatedOutput({ id: 'USA', year: 2023 }), true)
  assert.equal(estimatedOutput({ id: 'USA', year: 2022 }), false)
  assert.equal(estimatedOutput({ id: 'NAM', year: 2022 }), true)
})
test('selected quantities link to exact table pages and notes flag likely misreadings', () => {
  assert.equal(evidence({ measure: 'ground', id: 'NAM' }), redPage(26))
  assert.equal(evidence({ measure: 'recovered', id: 'NAM' }), redPage(25))
  assert.equal(evidence({ measure: 'assured', id: 'AUS' }), redPage(30))
  assert.equal(evidence({ measure: 'inferred', id: 'ZAF' }), redPage(35))
  assert.equal(evidence({ measure: 'mine' }), redPage(86))
  assert.equal(evidence({ measure: 'need' }), redPage(114))
  assert.equal(evidence({ measure: 'near' }), redPage(46))
  assert.match(expenseNotes({ id: 'AUS' }).join(' '), /does not report/)
  assert.match(expenseNotes({ id: 'IND' }).join(' '), /No cost/)
  assert.match(expenseNotes({ id: 'BGR' }).join(' '), /No cost/)
  assert.match(expenseNotes({ id: 'CHL' }).join(' '), /five years/)
  assert.match(expenseNotes({ id: 'USA' }).join(' '), /inferred/)
  assert.equal(
    sectorLink({ id: 'FRA', trade: true }),
    '/industries/nuclear/?country=FRA&measure=uranium&product=284410#trade',
  )
})
