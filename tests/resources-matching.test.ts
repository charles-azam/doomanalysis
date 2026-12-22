import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  markets,
  palettes,
  policies,
  procurement,
  readMatching,
  rule,
  type Sheet,
} from '../src/model/resources/matching.ts'

const raw = JSON.parse(
  readFileSync('src/data/atlas/resources/matching.json', 'utf8'),
) as typeof import('../src/data/atlas/resources/matching.json')
const tables: Sheet[] = raw.tables
const get = (zone: string, year: number, buyers: number) =>
  tables.find((s) => s.zone === zone && s.year === year && s.buyers === buyers)!
const near = (v: number, target: number, error = 1e-5) => assert.ok(Math.abs(v - target) < error, v + ' vs ' + target)

test('an available case follows the active country unless a specific market was selected', () => {
  for (const [country, zone] of Object.entries({ DEU: 'DE', DNK: 'DK', POL: 'PL', IRL: 'IE', BRA: 'IE' })) {
    assert.equal(readMatching(new URLSearchParams({ country })).zone, zone)
    assert.equal(readMatching(new URLSearchParams({ country, zone: 'DK' })).zone, 'DK')
  }
})

test('buyer alternatives keep grid credit separate and subtract surplus revenue once', () => {
  const row = {
    gross: 100,
    revenue: 12,
    local: 0.8,
    grid: 0.12,
    euros: [13, 11, 8, 0, 0, 0, 68],
    capacity: [180, 100, 60, 0, 0, 0],
  }
  const cases = [row, { ...row, gross: 80 }]
  const sheet = { mw: 100, year: 2025, zone: 'IE', buyers: 10, cases: { p1: cases, p2: cases, p3: cases } }
  const result = procurement({ sheet, matching: 'ref', palette: 'p1' })
  assert.equal(result.net, 88)
  assert.equal(result.relative, 25)
  assert.equal(result.installed, 280)
  assert.equal(result.twh, 0.876)
  assert.equal(result.achieved, 0.92)
  assert.deepEqual(
    result.selected.map((x) => x.index),
    [0, 1, 2, 6],
  )
  assert.equal(result.selected.at(-1)?.mw, undefined)
})

test('filters restore only supported regions, participation levels and technology options', () => {
  const read = (q: string) => readMatching(new URLSearchParams(q))
  assert.deepEqual(read(''), { zone: 'IE', buyers: 10, plan: 2025, matching: 'cfe100', palette: 'p1' })
  assert.deepEqual(read('zone=constructor&buyers=30&plan=2045&matching=__proto__&palette=p4'), read(''))
  assert.deepEqual(read('zone=DK&buyers=25&plan=2030&matching=cfe95&palette=p2'), {
    zone: 'DK',
    buyers: 25,
    plan: 2030,
    matching: 'cfe95',
    palette: 'p2',
  })
  assert.equal(rule('cfe98'), '98%')
  assert.equal(rule('res100'), 'Annual')
  assert.equal(rule('ref'), 'Grid only')
})

test('432 model cases retain denominator, matched energy, costs and published policy order', () => {
  assert.deepEqual(raw.policies, policies)
  assert.equal(tables.length, 16)
  let count = 0
  for (const zone of Object.keys(markets)) {
    for (const buyers of [10, 25]) {
      for (const year of [2025, 2030]) {
        const sheet = get(zone, year, buyers)
        assert.ok(sheet && sheet.mw > 0)
        for (const palette of palettes) {
          assert.equal(sheet.cases[palette].length, 9)
          for (const matching of policies) {
            const { row, selected, achieved, net } = procurement({ sheet, palette, matching })
            assert.equal(row.capacity.length, 6)
            assert.equal(row.euros.length, 7)
            assert.ok(row.capacity.every((v) => Number.isFinite(v) && v >= 0))
            near(
              row.gross,
              selected.reduce((sum, c) => sum + c.euro, 0),
            )
            near(row.local + row.grid, achieved)
            if (matching.startsWith('cfe')) assert.ok(achieved >= Number(matching.slice(3)) / 100 - 1e-5)
            assert.ok(net > 0 && row.gross >= net)
            count++
          }
        }
      }
    }
  }
  assert.equal(count, 432)
})

test('Irish demonstration shows annual purchasing leaves time mismatches and records battery discharge power', () => {
  const sheet = get('IE', 2025, 10)
  const full = procurement({ sheet, matching: 'cfe100', palette: 'p1' })
  const annual = procurement({ sheet, matching: 'res100', palette: 'p1' })
  assert.equal(sheet.mw, 220)
  near(annual.achieved, 0.836, 0.0008)
  near(full.twh, 1.9272)
  near(full.row.gross, 248.186649)
  near(full.net, 229.31012)
  near(full.annual.gross, 80.621, 0.0005)
  near(full.installed, 3969.70202)
  near(full.row.capacity[2], 220, 0.001)
  assert.ok(full.relative > 207 && full.relative < 208)
  near(procurement({ sheet, matching: 'cfe100', palette: 'p2' }).row.gross, 114.194, 0.0005)
  near(procurement({ sheet, matching: 'cfe100', palette: 'p3' }).row.gross, 92.250209)
})
test('system choice and market matter independently of the Irish grid', () => {
  const german = procurement({ sheet: get('DE', 2030, 10), matching: 'cfe100', palette: 'p1' })
  near(german.row.gross, 181.726, 0.001)
  assert.equal(get('DK', 2025, 10).mw, 224)
  assert.equal(get('PL', 2030, 25).mw, 2785)
  assert.equal(get('DE', 2025, 25).mw, 9602.5)
})
