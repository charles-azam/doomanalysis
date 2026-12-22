import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  australiaQuery,
  coverage,
  operationMap,
  readAustralia,
  related,
  reserveCoverage,
  resourceShares,
  statuses,
  viewAustralia,
  type Access,
  type AustralianBook,
  type AustralianSurvey,
} from '../src/model/resources/australia.ts'

const data = JSON.parse(readFileSync('src/data/atlas/resources/australia.json', 'utf8')) as AustralianBook
const items: Access[] = data.resources
const item = (id: string) => items.find((r) => r.id === id)!
const read = (text: string, mineral = 'nickel') => readAustralia({ data, query: new URLSearchParams(text), mineral })
const surveys: AustralianSurvey[] = ['mines', 'critical']

test('Australian access preserves bases, inequalities and explicitly unavailable estimates', () => {
  assert.equal(items.length, 41)
  assert.equal(new Set(items.map((r) => r.id)).size, 41)
  assert.equal(item('copper').economic, 107.95)
  assert.equal(item('copper').reserve, 25.03)
  assert.equal(item('lithium').unit, 'kt Li')
  assert.equal(item('lithium').production, 118)
  assert.equal(item('lithium').major, '<1')
  assert.equal(item('potash').production, '<1')
  assert.equal(item('potash').unit, 'Mt K₂O')
  assert.equal(item('indium').limited, '<0.1')
  assert.equal(item('bismuth').production, null)
  assert.equal(item('brown-coal').reserve, null)
  assert.equal(item('black-coal').economic, 69974)
  assert.equal(item('black-coal').accessible, 66810)
  assert.equal(item('iron').economic, 59124)
  assert.equal(item('iron').unit, 'Mt')
  assert.equal(item('phosphate').economic, 785)
  assert.equal(item('phosphate').unit, 'Mt')
  assert.equal(item('diamond').economic, 0)
  assert.equal(reserveCoverage(item('diamond')), undefined)
  assert.equal(item('cobalt').production, 3.1)
})

test('All 41 commodities retain separate economically demonstrated, access and ore reserve measures', () => {
  assert.equal(items.filter((r) => r.reserveShare != null).length, 25)
  assert.equal(items.filter((r) => r.operating != null).length, 22)
  assert.equal(items.filter((r) => r.operatingShare != null).length, 21)
  assert.equal(items.filter((r) => r.top10 != null).length, 24)
  for (const r of items) {
    assert.ok(r.accessible <= r.economic && r.accessible >= 0)
    if (r.reserve != null) {
      assert.ok(r.reserve <= r.economic)
      if (r.operatingReserves != null) assert.ok(r.operatingReserves <= r.reserve)
    }
    if (r.reserveShare != null) {
      const fromRounded = coverage({ value: r.reserve, economic: r.economic })
      assert.ok(fromRounded != null && Math.abs(fromRounded - r.reserveShare) < 0.55)
      assert.equal(reserveCoverage(r), r.reserveShare)
    }
    if (r.deposits != null) assert.ok(r.deposits >= r.edrDeposits!)
    if (r.top10 != null) assert.ok(r.top10 <= r.top20! && r.top20! <= 100)
  }
  assert.equal(coverage({ value: null, economic: 10 }), undefined)
  assert.equal(coverage({ value: 20, economic: 0 }), undefined)
  assert.equal(item('uranium').accessible, 1065)
  assert.equal(item('uranium').economic, 1266)
  assert.equal(item('uranium').reserve, 331)
  assert.equal(item('uranium').operatingReserves, 315)
})

test('Mine coverage and concentration use economic resources as denominator, not ore reserves or production', () => {
  for (const r of items) {
    const parts = resourceShares(r)
    if (!parts) continue
    assert.equal(parts.operating + parts.otherMines + parts.deposits, 100)
    assert.ok([parts.operating, parts.otherMines, parts.deposits].every((n) => n >= 0))
    assert.ok(r.edrOperatingMines! <= r.allMines! && r.allMines! <= r.edrDeposits!)
  }
  assert.deepEqual(resourceShares(item('nickel')), { operating: 7, otherMines: 40, deposits: 53 })
  assert.equal(reserveCoverage(item('nickel')), 28)
  assert.equal(item('nickel').operatingReserves, 1.2)
  assert.deepEqual(resourceShares(item('lithium')), { operating: 82, otherMines: 4, deposits: 14 })
  assert.equal(item('lithium').top10, 96)
  assert.equal(item('nickel').top10, 59)
  assert.equal(item('gold').top10, 45)
  assert.equal(resourceShares(item('tin')), undefined)
})

test('Mine status and critical association surveys overlap and are never combined into a count of physical sites', () => {
  for (const [survey, totals] of [
    ['mines', [347, 55, 136, 0]],
    ['critical', [47, 28, 42, 421]],
  ] as const) {
    const { groups, places } = data[survey]
    assert.equal(places.length, 538)
    assert.deepEqual(
      statuses.map((k) => places.filter((p) => p.status === k).length),
      totals,
    )
    assert.equal(new Set(places.map((p) => p.id)).size, 538)
    assert.ok(places.every((p) => groups[p.group] && Object.hasOwn(data.paths, p.state)))
    assert.ok(groups.every((g) => g.related.length && g.related.every((k) => items.some((r) => r.id === k))))
    const reachable = new Set(items.flatMap((r) => related({ data, metal: r.id, survey }).map((p) => p.id)))
    assert.equal(reachable.size, places.length)
  }
  const operating = read('')
  assert.equal(operating.focus.survey, 'mines')
  assert.deepEqual(
    operating.counts.map((r) => r.n),
    [2, 5, 20, 0],
  )
  assert.equal(
    operating.sites.some((r) => r.name === 'Beta Hunt'),
    false,
  )
  const critical = read('auSurvey=critical')
  assert.equal(
    critical.sites.some((r) => r.name === 'Beta Hunt'),
    true,
  )
  assert.equal(critical.counts[0].n, 3)
  assert.equal(critical.item.operating, 2)
})

test('URL state resolves each selected project only inside its commodity, map and state', () => {
  assert.equal(read('auSite=1009').active?.name, 'Mount Keith')
  assert.equal(read('auSite=1009').active?.status, 'suspended')
  assert.equal(read('auSite=615', 'lithium').active?.name, 'Greenbushes')
  assert.equal(read('auMineral=nickel&auSite=615', 'lithium').active?.name, 'Murrin Murrin')
  const selected = read('auMineral=lithium&auSite=2641&auSurvey=critical&auState=WA', 'copper')
  assert.equal(selected.active?.name, 'Greenbushes')
  assert.deepEqual(australiaQuery(selected.focus), {
    auMineral: 'lithium',
    auSurvey: 'critical',
    auSite: 2641,
    auState: 'WA',
  })
  assert.equal(read('auMineral=unknown&auSurvey=unknown&auState=__proto__', 'copper').focus.metal, 'copper')
  assert.equal(read('auSurvey=critical', 'copper').focus.survey, 'mines')
  assert.equal(read('auState=__proto__', 'lithium').focus.state, undefined)
  assert.equal(read('', 'cobalt').focus.survey, 'critical')
  assert.equal(read('', 'diamond').active, undefined)
  assert.equal(read('', 'thorium').sites.length, 0)
  assert.deepEqual(
    items.filter((r) => read('', r.id).sites.length === 0).map((r) => r.id),
    ['diamond', 'thorium'],
  )
})

test('Every relevant point fits each projected map, including a separate true-position scale for Christmas Island', () => {
  for (const survey of surveys) {
    for (const r of items) {
      const base = viewAustralia({ data, request: { survey, metal: r.id } })
      for (const state of [undefined, ...base.choices]) {
        const view = viewAustralia({ data, request: { survey, metal: r.id, state } })
        const map = operationMap({ data, view })
        const [x, y, w, h] = map.viewBox.split(' ').map(Number)
        assert.equal(w, map.width)
        assert.equal(h, map.height)
        assert.ok(map.bar < map.width)
        for (const p of view.sites) {
          assert.ok(p.x > x && p.y > y && p.x < x + w && p.y < y + h, [r.name, p.name, state, map.viewBox].join(' · '))
          assert.ok(p.lon > 100 && p.lon < 155 && p.lat < 0 && p.lat > -45)
          if (state) assert.equal(p.state, state)
        }
      }
    }
  }
  assert.equal(read('auState=IOT', 'phosphate').active?.name, 'Christmas Island')
})
