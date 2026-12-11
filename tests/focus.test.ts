import assert from 'node:assert/strict'
import test from 'node:test'
import { borrowing, focus, share } from '../src/atlas/focus.ts'
import { countries, balances, trade } from '../src/atlas/data.ts'
import type { Point } from '../src/atlas/format.ts'

test('shares need a complete numerator and a positive denominator', () => {
  assert.equal(share({ parts: [3, 5], total: 32 }), 25)
  assert.equal(share({ parts: [0], total: 8 }), 0)
  assert.equal(share({ parts: [-1], total: 2 }), -50)
  assert.equal(share({ parts: [3, undefined], total: 8 }), undefined)
  assert.equal(share({ parts: [3], total: 0 }), undefined)
  assert.equal(share({ parts: [], total: 8 }), undefined)
})

test('borrowing only counts negative observations across ten consecutive years', () => {
  const series: Point[] = Array.from({ length: 11 }, (_, i) => [2000 + i, i - 6])
  assert.equal(borrowing({ series })?.value, '5 of 10')
  assert.equal(borrowing({ series })?.when, '2001–2010')
  assert.equal(borrowing({ series: series.slice(0, 9) }), undefined)
  assert.equal(borrowing({ series: series.filter(([year]) => year !== 2006) }), undefined)
})

test('country features retain direct evidence links and matching releases', () => {
  const france = focus({ iso: 'FRA' }),
    egypt = focus({ iso: 'EGY' })
  assert.equal(france.length, 6)
  assert.equal(egypt.length, 6)
  assert.equal(france[0].lead.value, '68.3%')
  assert.equal(france[2].lead.value, '10 of 10')
  assert.equal(egypt[0].lead.value, '62.9%')
  assert.equal(egypt[0].facts.at(-1)?.value, '58.8%')
  const bangladesh = trade.countries.BGD.exports
  const apparel = bangladesh.products.filter(([code]) => ['61', '62'].includes(code)).reduce((n, [, value]) => n + value, 0)
  assert.equal(focus({ iso: 'BGD' })[0].lead.value, ((100 * apparel) / bangladesh.total).toFixed(1) + '%')
  for (const iso of Object.keys(countries))
    for (const card of focus({ iso })) {
      for (const { href, name, value, when } of [card.lead, ...card.facts]) {
        assert.doesNotMatch(name + value + when, /undefined|NaN|Infinity/)
        if (href.startsWith('#balance-')) {
          const sheet = balances.countries[iso][href.slice('#balance-'.length)]
          assert.equal(when, String(sheet.year))
        } else if (href.startsWith('/goods/')) {
          const id = href.split('/')[2]
          assert.ok(trade.products[id] ?? trade.essentials?.products[id])
          assert.equal(when, String(trade.year))
        } else if (href === '#exchange') {
          assert.ok(trade.countries[iso])
        } else {
          const date = Number(when.split('–').at(-1))
          assert.ok(countries[iso].series[href.slice(1)].some(([year]) => year === date))
        }
      }
    }
})
