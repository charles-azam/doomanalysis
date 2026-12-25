import test from 'node:test'
import assert from 'node:assert/strict'
import { history, trade, snapshot, directory } from '../src/data/atlas/sectors.ts'
import { linkedProduct, marketMetric, metricYear, sectors, series, type Product } from '../src/model/sector.ts'
import { industryFor, productYear } from '../src/model/trade-products.ts'
import { routes, routeGroups } from '../src/data/production/index.ts'
import { productionGraph } from '../src/data/production/recipe.ts'

const chapter: Product[] = ['3001', '3002', '3003', '3004', '3005', '3006']
const sum = (rows: [string, number][]) => rows.reduce((total, [, v]) => total + v, 0)

test('medicine trade sums the six headings of chapter 30 and keeps every other heading apart', () => {
  const world = history.WLD[productYear]
  assert.equal(world.medOut, world.medIn)
  assert.equal(world.medOut, 863494574323)
  assert.equal(world.vaccineOut, sum(trade.WLD['3002']!.exports))
  for (const side of ['exports', 'imports'] as const) {
    assert.equal(
      chapter.reduce((total, code) => total + sum(trade.WLD[code]![side]), 0),
      world[side === 'exports' ? 'medOut' : 'medIn'],
    )
  }
  for (const [id, years] of Object.entries(history)) {
    const row = years[productYear]
    if (!row) continue
    for (const [key, side] of [
      ['medOut', 'exports'],
      ['medIn', 'imports'],
    ] as const)
      assert.equal(
        row[key] ?? 0,
        chapter.reduce((total, code) => total + sum(trade[id]?.[code]?.[side] ?? []), 0),
        id + ' ' + key,
      )
  }
  // Bulk antibiotics, hormones, reagents and devices stay outside the chapter total.
  for (const code of ['2941', '2937', '3822', '9018', '9021', '9022'] as Product[]) {
    assert.ok(sum(trade.WLD[code]!.exports) > 0)
    assert.ok(!chapter.includes(code))
  }
  assert.equal(trade.WLD['3004']!.exports[0][0], 'DEU')
  assert.equal(snapshot('medicine').find((p) => p.id === 'S19')?.name, 'Other Asia, nes')
})

test('health indicators keep their own latest year, their units and the World Bank totals', () => {
  assert.equal(metricYear('healthSpend'), 2023)
  assert.equal(metricYear('oopShare'), 2023)
  assert.equal(metricYear('childRate'), productYear)
  assert.equal(history.WLD[2023].healthSpend, 1317.44300629165)
  assert.equal(history.WLD[2023].oopShare, 17.3300850386042)
  assert.equal(history.WLD[2024].childRate, 37.4)
  assert.equal(history.WLD[2024].lifeYears, 73.4830732048507)
  assert.equal(history.WLD[2024].vaccinated, 84.7805894211456)
  assert.equal(history.WLD[2000].childRate, 76.7)
  assert.equal(history.FRA[2023].healthSpend, 5149.0546875)
  assert.equal(history.FRA[2024].childRate, 4.3)
  assert.equal(history.IND[2024].childRate, 26.6)
  for (const metric of sectors.medicine.metrics) {
    const [title, unit, definition, source] = series[metric]
    assert.ok(title && unit && definition.length > 20 && source)
    const year = metricYear(metric)
    const reporting = Object.values(history).filter((years) => years[year]?.[metric] != null).length
    assert.ok(reporting > 100, metric + ' ' + reporting)
  }
  // Nothing is carried forward into a year the indicator does not cover.
  assert.equal(history.WLD[2024].healthSpend, undefined)
  assert.equal(history.WLD[2022].medOut, undefined)
})

test('a medicine product opens its own market and the page keeps the country selection', () => {
  const entry = directory.find((d) => d.slug === 'medicine')!
  assert.equal(entry.leader, 'Germany')
  assert.equal(entry.year, productYear)
  assert.ok(entry.share > 10 && entry.share < 20)
  assert.equal(marketMetric({ slug: 'medicine', product: '3002' }), 'vaccineOut')
  assert.equal(marketMetric({ slug: 'medicine', product: '3004' }), 'medOut')
  assert.equal(marketMetric({ slug: 'medicine', product: '9018' }), undefined)
  assert.equal(linkedProduct({ slug: 'medicine', metric: 'medOut' }), '3004')
  assert.equal(linkedProduct({ slug: 'medicine', metric: 'vaccineOut' }), '3002')
  assert.equal(linkedProduct({ slug: 'medicine', metric: 'childRate', current: '9018' }), '9018')
  for (const code of ['3004', '300490', '3002', '2941', '9018', '9022', '3822']) assert.equal(industryFor(code), 'medicine')
  assert.equal(industryFor('2942'), undefined)
})

test('each medicine route names its firms, its transformation and a source for every step', () => {
  const book = routes.medicine
  assert.deepEqual(
    book.map((r) => r.id),
    ['tablet', 'antibiotic', 'antibody', 'insulin', 'mrna', 'eggVaccine', 'saline', 'scanner', 'isotope'],
  )
  assert.deepEqual(Object.keys(routeGroups.medicine), ['Medicines', 'Vaccines', 'Hospital care'])
  assert.equal(book.reduce((total, route) => total + productionGraph({ route }).length, 0), 57)
  for (const route of book) {
    const nodes = productionGraph({ route })
    assert.ok(route.steps.length >= 5)
    for (const { step } of nodes) {
      const [label, firm, change, , , refs] = step
      assert.ok(label && firm && change.includes('→') && refs.split(' ').length >= 1)
    }
  }
  const vaccine = productionGraph({ route: book.find((r) => r.id === 'mrna')! })
  assert.deepEqual(
    vaccine.map((n) => n.step[0]),
    ['DNA template', 'Transcription', 'Encapsulation', 'Fill and freeze', 'Cold chain', 'Programmes'],
  )
  const bag = productionGraph({ route: book.find((r) => r.id === 'saline')! })
  const sterilise = bag.find((n) => n.step[0] === 'Terminal sterilisation')!
  assert.deepEqual(
    sterilise.from.map((i) => bag[i].step[0]),
    ['Bag and fill'],
  )
})
