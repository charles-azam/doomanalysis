import assert from 'node:assert/strict'
import test from 'node:test'
import { book, profiles } from '../src/data/atlas/society/books.ts'
import {
  categories,
  recordLink,
  recordValue,
  sourcePlaces,
  protectionChoice,
  protectionScale,
  protectionMeasure,
  protectionText,
  refugeeScopeChange,
  relevantNotes,
  reportDate,
  type ProtectionBook,
  type ProtectionIndex,
  type ProtectionKind,
  type ProtectionProfile,
  type ProtectionRow,
} from '../src/model/society/protection.ts'
import { GET as directory } from '../src/pages/atlas/society/protection.json.ts'
import { GET as country, getStaticPaths } from '../src/pages/atlas/society/protection/[id].json.ts'

const raw = book<ProtectionBook>({ name: 'protection' })
const kinds = Object.keys(categories) as ProtectionKind[]
const known = new Set(Object.keys(raw.names))
const read = async (id: string) => (await country({ params: { id } }).json()) as ProtectionProfile

test('UNHCR shows zero, suppressed small values and absent figures differently from positive reports', () => {
  const records: ProtectionRow[] = [
    [2017, 10, 0, null, 0],
    [2019, 14, 2, 9, 0],
  ]
  assert.equal(recordValue({ records, year: 2017, kind: 'pending' }), 0)
  assert.equal(recordValue({ records, year: 2017, kind: 'other' }), undefined)
  assert.equal(recordValue({ records, year: 2018, kind: 'returns' }), undefined)
  assert.equal(protectionText({ value: 0 }), '0*')
  assert.equal(protectionText({}), '—')
  assert.equal(protectionMeasure({ count: 0, total: 14, percent: true }), undefined)
  assert.equal(protectionMeasure({ count: 7, total: 14, percent: true }), 50)
  const scale = protectionScale({ worldShare: false, bilateral: true })
  assert.ok(scale.position(100000) > scale.position(1000))
  assert.ok(scale.position(100) > 0.25)
  assert.equal(protectionScale({ worldShare: false, bilateral: true, country: 'LBN' }).unit, '% of LBN total')
})

test('links and dates preserve origin, asylum and the precise midyear cutoff', () => {
  const choose = (str: string) => protectionChoice({ id: 'LBN', query: new URLSearchParams(str), known })
  assert.deepEqual(choose('partner=LBN&asylumYear=2030'), {
    side: 'hosts',
    partner: '',
    year: 2026,
    worldShare: false,
    kind: 'refugees',
  })
  assert.equal(choose('protection=returns').year, 2025)
  assert.equal(choose('protection=pending&asylumYear=1997').year, 2026)
  assert.equal(choose('protection=returns&asylumYear=2026').year, 2026)
  assert.equal(choose('partner=SYR&asylumSide=origins&asylumYear=2023').partner, 'SYR')
  assert.equal(choose('partner=OTHER').partner, '')
  assert.equal(reportDate({ year: 2026, kind: 'pending' }), '30 Jun 2026')
  assert.equal(reportDate({ year: 2026, kind: 'returns' }), '1 Jan – 30 Jun 2026')
  assert.equal(reportDate({ year: 2025, kind: 'refugees' }), '31 Dec 2025')
  const forward = sourcePlaces({ id: 'LBN', partner: 'SYR', side: 'hosts' })
  assert.deepEqual(forward, { host: 'LBN', origin: 'SYR' })
  assert.deepEqual(forward, sourcePlaces({ id: 'SYR', partner: 'LBN', side: 'origins' }))
  assert.equal(
    recordLink({ year: 2026, ...forward }),
    'https://api.unhcr.org/population/v1/population/?year=2026&cf_type=ISO&coo=SYR&coa=LBN',
  )
})

test('every bilateral row reconciles with host and origin margins and all 76 worldwide reports', () => {
  const margins = new Map<string, number[]>()
  for (const [key, series] of [
    ...Object.entries(raw.hosts).map(([id, s]) => ['h' + id, s] as const),
    ...Object.entries(raw.origins).map(([id, s]) => ['o' + id, s] as const),
    ['w', raw.world] as const,
  ]) {
    for (const [year, ...numbers] of series)
      margins.set(
        key + year,
        numbers.map((v) => v ?? 0),
      )
  }
  let count = 0
  for (const [host, pairs] of Object.entries(raw.pairs)) {
    for (const [origin, rows] of Object.entries(pairs)) {
      assert.ok(raw.names[origin] && raw.names[host])
      assert.equal(new Set(rows.map((r) => r[0])).size, rows.length)
      for (const [year, ...values] of rows) {
        count++
        for (const key of ['w', 'h' + host, 'o' + origin]) {
          const row = margins.get(key + year)!
          for (let i = 0; i < values.length; i++) row[i] -= values[i] ?? 0
        }
      }
    }
  }
  assert.equal(count, 145098)
  assert.equal(raw.world.length, 76)
  for (const [key, row] of margins)
    assert.ok(
      row.every((n) => n === 0),
      key,
    )
  assert.deepEqual(raw.world.at(-2), [2025, 28461306, 8998098, 7177473, 4362272])
  assert.deepEqual(raw.world.at(-1), [2026, 28505014, 8577140, 7173976, 1438795])
})

test('country data support both directions, omitted partners and source-specific notes', async () => {
  const data = (await directory().json()) as ProtectionIndex
  assert.equal(data.credit.source, 'UNHCR Refugee Population Statistics Database')
  assert.match(data.credit.terms, /terms-use-datasets/)
  assert.equal('pairs' in data, false)
  assert.equal(getStaticPaths().length, profiles().length)
  const france = await read('FRA'),
    algeria = await read('DZA')
  assert.deepEqual(france.origins.DZA, algeria.hosts.FRA)
  assert.deepEqual(france.hosts.DZA, algeria.origins.FRA)
  assert.deepEqual(france.credit, data.credit)
  assert.equal(recordValue({ year: 2025, records: france.origins.DZA, kind: 'refugees' }), 3728)
  assert.equal(recordValue({ year: 2025, records: france.origins.DZA, kind: 'pending' }), 571)
  assert.ok(!france.origins.NOT)
  assert.equal(recordValue({ year: 2025, records: data.hosts.LBN, kind: 'refugees' }), 535168)
  assert.equal(recordValue({ year: 1951, records: data.origins.UNK, kind: 'refugees' }), 2116011)
  assert.equal(recordValue({ year: 1993, records: data.world, kind: 'pending' }), undefined)
  for (const k of kinds) assert.ok(recordValue({ records: data.world, year: categories[k].from, kind: k }))
})

test('Lebanon’s expanded 2026 scope appears with Syrian records and never with unrelated places', async () => {
  const lebanon = await read('LBN')
  const records = lebanon.origins.SYR
  assert.equal(recordValue({ records, year: 2025, kind: 'refugees' }), 532357)
  assert.equal(recordValue({ records, year: 2026, kind: 'refugees' }), 889625)
  assert.equal(recordValue({ records, year: 2025, kind: 'returns' }), 465578)
  assert.equal(recordValue({ records, year: 2026, kind: 'returns' }), 197000)
  const notes = relevantNotes({ notes: lebanon.notes, origin: 'SYR', host: 'LBN', year: 2026, kind: 'refugees' })
  assert.ok(notes.some((n) => n.body.includes('methodological change')))
  assert.ok(!(await read('FRA')).notes.some((n) => n.host === 'LBN' && !n.origin))
})

test('the 2026 revision affects both chart directions and changes the base used for shares', () => {
  const host = { id: 'LBN', side: 'hosts', kind: 'refugees' } as const
  const origin = { id: 'SYR', side: 'origins', kind: 'refugees' } as const
  assert.equal(refugeeScopeChange(host), 'count')
  assert.equal(refugeeScopeChange(origin), 'count')
  assert.equal(refugeeScopeChange({ ...host, partner: 'SYR' }), 'count')
  assert.equal(refugeeScopeChange({ ...origin, partner: 'LBN' }), 'count')
  assert.equal(refugeeScopeChange({ ...origin, partner: 'DEU' }), undefined)
  assert.equal(refugeeScopeChange({ ...origin, partner: 'DEU', countryShare: true }), 'country')
  assert.equal(refugeeScopeChange({ ...host, id: 'DEU', worldShare: true }), 'world')
  assert.equal(refugeeScopeChange({ ...host, side: 'origins' }), undefined)
  assert.equal(refugeeScopeChange({ ...host, kind: 'returns' }), undefined)
})
