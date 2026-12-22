import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GET } from '../src/pages/atlas/relations/peacemaking.json.ts'
import {
  dimensions,
  documentCount,
  documentScale,
  examples,
  facets,
  isPeace,
  peaceKeys,
  peaceQuery,
  peaceYears,
  type PeaceData,
  type PeaceKey,
} from '../src/model/relations/peacemaking.ts'

const book: PeaceData = await GET().json()
test('Place totals add numerator and denominator separately, counting zero only where the source has documents', () => {
  const fixture: PeaceData = { ...book, fields: ['all', 'Ce'], years: { XYZ: { 2000: [4, 0], 2001: [8, 3] } } }
  const base = { book: fixture, id: 'XYZ', key: 'ceasefireTerms' } as const
  assert.deepEqual(documentCount({ ...base, year: 0 }), { value: 3, total: 12, share: 25 })
  assert.deepEqual(documentCount({ ...base, year: 2000 }), { value: 0, total: 4, share: 0 })
  assert.equal(documentCount({ ...base, year: 2003 }), undefined)
  assert.equal(documentCount({ ...base, year: 0, id: 'ZYX' }), undefined)
  assert.equal(documentCount({ ...base, year: 0, key: 'elections' }), undefined)
  assert.equal(isPeace('peace'), true)
  assert.equal(isPeace('constructor'), false)
  assert.equal(isPeace('deaths'), false)
})

const record = (id: string, key: PeaceKey = 'peace', year = 0) => documentCount({ book, id, key, year })
test('Every PA-X document has one status, scope and stage. Country tags may overlap but the world total is distinct', () => {
  assert.deepEqual(
    peaceKeys.map((k) => facets[k][1]),
    book.fields,
  )
  assert.equal(new Set(Object.values(book.locations)).size, 106)
  assert.deepEqual(Object.keys(book.years.WLD).map(Number), peaceYears)
  let tags = 0,
    placeYears = 0
  for (const [id, byYear] of Object.entries(book.years)) {
    if (id !== 'WLD') assert.ok(book.locations[id])
    for (const [date, values] of Object.entries(byYear)) {
      const year = Number(date)
      assert.ok(peaceYears.includes(year))
      assert.equal(values.length, peaceKeys.length)
      const total = values[0]
      assert.ok(total > 0 && total <= book.years.WLD[year][0])
      assert.ok(values.every((n) => n >= 0 && n <= total && Number.isInteger(n)))
      if (id !== 'WLD') {
        placeYears++
        tags += total
      }
      for (const [name, keys] of dimensions) {
        if (name === 'Subjects') continue
        assert.equal(
          keys.reduce((n, k) => n + record(id, k, year)!.value, 0),
          total,
        )
      }
    }
  }
  assert.equal(placeYears, 831)
  assert.equal(tags, 2717)
  assert.deepEqual(
    peaceKeys.map((k) => record('WLD', k)!.value),
    [
      2257, 2099, 137, 13, 8, 94, 278, 1489, 396, 602, 594, 124, 400, 49, 483, 5, 1038, 606, 142, 620, 382, 345, 256,
      137, 238, 452, 275, 494, 585, 191, 292, 250, 264, 224,
    ],
  )
  assert.match(book.credit.license, /by-nc-sa\/4\.0/)
  assert.match(book.credit.rights, /Edinburgh/)
})
test('Verified PA-X search filters link counts to original agreement records', () => {
  const get = (id: string, key: PeaceKey = 'peace', year = 0) =>
    Object.fromEntries(new URL(peaceQuery({ book, id, key, year })).searchParams)
  const basic = { search_type: 'basic-search' }
  assert.deepEqual(get('LBN', 'politicalSharing', 2008), {
    ...basic,
    countries: '74',
    issue: '18',
    signed_after: '2008-01-01',
    signed_before: '2008-12-31',
  })
  assert.deepEqual(get('ISR', 'ceasefire'), { ...basic, countries: '67', stage: '6' })
  assert.deepEqual(get('WLD', 'civilianTerms'), { ...basic, subissue: '153' })
  assert.deepEqual(get('CHE'), {})
  assert.equal(record('LBN')?.value, 9)
  assert.equal(record('LBN', 'politicalSharing')?.value, 3)
  assert.deepEqual(record('LBN', 'politicalSharing', 2008), { value: 1, total: 3, share: 100 / 3 })
  assert.equal(record('LBN', 'civilianTerms')?.value, 1)
  assert.equal(record('PSE')?.value, 47)
  assert.equal(record('SDN')?.value, 142)
  assert.equal(record('ISR', 'ceasefire')?.value, 6)
  assert.equal(record('CHE'), undefined)
  assert.equal(record('COL', 'ceasefireTerms', 2023)?.value, 28)
  assert.equal(record('COL', 'ceasefire', 2023)?.value, 15)
  assert.equal(new Set(examples.map((t) => t.number)).size, examples.length)
  for (const t of examples) for (const id of t.places) assert.ok(record(id, 'peace', t.year))
})
test('All annual maps use one scale per measure with ascending integer ticks. Share maps span 0–100%', () => {
  for (const key of peaceKeys) {
    for (const annual of [true, false]) {
      const scale = documentScale({ book, key, annual, share: false })
      assert.notEqual(scale.shade(0), scale.shade(undefined))
      assert.equal(scale.ticks[0].at, 0)
      assert.equal(scale.ticks.at(-1)?.at, 1)
      scale.ticks.forEach((v, i) => {
        assert.ok(Number.isInteger(v.value))
        if (i > 0) assert.ok(v.at > scale.ticks[i - 1].at)
      })
      if (key === 'peace') assert.equal(scale.ticks.at(-1)?.value, annual ? 43 : 240)
    }
    const scale = documentScale({ book, key, annual: true, share: true })
    assert.deepEqual(
      scale.ticks.map((t) => t.label),
      ['0%', '25%', '50%', '75%', '100%'],
    )
  }
})
