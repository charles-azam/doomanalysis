import assert from 'node:assert/strict'
import test from 'node:test'
import {
  bilateral, filterProducts, leadingPartner, selection, tradeCSV, tradeLink,
  type Area, type Details,
} from '../src/atlas/bilateral.ts'
import { byISO, load, trade } from '../src/atlas/data.ts'

const goods = { ...trade.products, ...trade.essentials?.products }
const read = (iso: string) => load<Details>('trade/' + iso)
const area = (iso: string): Area => ({ iso, name: trade.names[iso] })

test('Partner totals use recorded chapters once, including sparse and one-way pairs', () => {
  const detail: Details = {
    exports: { '01': [['BB', 5]], '10': [['CC', 12], ['BB', 7]], '1001': [['BB', 6]] },
    imports: { '10': [['CC', 42]] },
  }
  const labels = { '01': 'Animals', '10': 'Cereals', '1001': 'Wheat' }
  const { rows, totals } = bilateral({ detail, to: 'BB', goods: labels })
  assert.deepEqual(totals, { exports: 12 })
  assert.deepEqual(bilateral({ detail, to: 'DD', goods: labels }).totals, {})
  const view = selection({ search: '?from=AA&to=BB', areas: [] })
  assert.deepEqual(filterProducts({ rows, view }).map((row) => row.code), ['10', '01'])
  assert.deepEqual(filterProducts({ rows, view: { ...view, level: 4 } }), [{ code: '1001', name: 'Wheat', exports: 6 }])
  const csv = tradeCSV({ rows, from: { iso: 'AA', name: 'A, B' }, to: { iso: 'BB', name: 'C' }, source: trade })
  assert.ok(csv.includes('"A, B","BB","C",2,"01","Animals",5,,"CEPII BACI HS22 v202601"'))
})

test('Selection URLs retain reporting-area codes, level, row, sort and search', () => {
  const areas = [{ ...area('COL'), totals: { exports: 30, imports: 15, partner: leadingPartner(trade.countries.COL) } }]
  const view = selection({ search: '?from=col', areas })
  assert.equal(view.to, 'USA')
  const filtered = { ...view, to: 'S19', level: 4 as const, query: 'oils & waxes', sort: 'imports' as const, gaps: true }
  assert.deepEqual(selection({ search: tradeLink(filtered).split('?')[1], areas }), filtered)
  const exact = selection({ search: '?from=FRA&to=DZA&hs=0207', areas })
  assert.equal(exact.level, 4)
  assert.equal(exact.query, '0207')
  assert.equal(tradeLink(exact), '/trade/?from=FRA&to=DZA&hs=0207')
  assert.equal(selection({ search: '?from=XKX&to=FRA', areas }).from, 'XKX')
  assert.equal(byISO.S19, undefined)
  assert.equal(trade.countries.XKX, undefined)
})

test('The default France–Algeria pair reconciles in both directions and isolates selected products', () => {
  const view = selection({ search: '', areas: [] })
  const { rows, totals } = bilateral({ detail: read(view.from), to: view.to, goods })
  assert.deepEqual(totals, { exports: 5_172_582_608, imports: 6_918_102_957 })
  assert.deepEqual(bilateral({ detail: read(view.to), to: view.from, goods }).totals, { imports: totals.exports, exports: totals.imports })
  assert.equal(filterProducts({ rows, view })[0].code, '27')
  assert.equal(filterProducts({ rows, view: { ...view, sort: 'exports' } })[0].code, '87')
  assert.equal(filterProducts({ rows, view: { ...view, level: 4, query: 'petroleum crude' } })[0].imports, 2_696_937_925)
  assert.equal(filterProducts({ rows, view: { ...view, gaps: true } }).length, 96)
  assert.equal(filterProducts({ rows, view: { ...view, level: 4, gaps: true } }).length, 38)
  const selected = filterProducts({ rows, view: { ...view, hs: '2709', level: 4 } })
  const csv = tradeCSV({ rows: selected, from: area(view.from), to: area(view.to), source: trade })
  assert.ok(csv.includes('"2709","Crude petroleum and bituminous mineral oils",,2696937925,'))
  assert.ok(csv.includes(trade.url))
  assert.equal(csv.trim().split('\r\n').length, 2)
  assert.deepEqual(bilateral({ detail: read('TKL'), to: 'KEN', goods }).totals, { exports: 14_193 })
})

test('All area pairs reconcile to both partner ledgers, with HS4 subsets bounded by their chapters', () => {
  let both = 0, single = 0, missing = 0
  for (const [from, country] of Object.entries(trade.countries)) {
    const detail = read(from)
    const imports = new Map(country.imports.partners)
    const exports = new Map(country.exports.partners)
    for (const to of Object.keys(trade.names)) {
      if (from >= to) continue
      const { totals, rows } = bilateral({ detail, to, goods })
      assert.equal(totals.exports, exports.get(to))
      assert.equal(totals.imports, imports.get(to))
      assert.equal(totals.exports, trade.countries[to].imports.partners.find(([p]) => p === from)?.[1])
      assert.equal(totals.imports, trade.countries[to].exports.partners.find(([p]) => p === from)?.[1])
      if (totals.exports && totals.imports) both++
      else if (totals.exports || totals.imports) single++
      else missing++
      for (const direction of ['exports', 'imports'] as const) {
        const chapters = new Map<string, number>()
        const subsets = new Map<string, number>()
        for (const row of rows) {
          const value = row[direction]
          if (value === undefined) continue
          const key = row.code.slice(0, 2)
          const amounts = row.code.length === 2 ? chapters : subsets
          amounts.set(key, (amounts.get(key) ?? 0) + value)
        }
        for (const [chapter, amount] of subsets) assert.ok(amount <= (chapters.get(chapter) ?? 0))
      }
    }
  }
  assert.deepEqual({ both, single, missing }, { both: 12660, single: 3589, missing: 9176 })
})
