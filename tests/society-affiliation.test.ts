import assert from 'node:assert/strict'
import test from 'node:test'
import { faithNames, labelSets, type Faith } from '../src/data/atlas/society/affiliation.ts'
import {
  affiliations,
  faithFilter,
  faithScale,
  subtotal,
  type Affiliations,
  type FaithFilter,
  type Profile,
  type RecordSource,
} from '../src/model/society/affiliation.ts'
import { GET } from '../src/pages/atlas/society/affiliation.json.ts'

const filters = (faith: Faith, source: RecordSource = 'archive', counts = false): FaithFilter => ({
  faith,
  source,
  counts,
  since: 0,
})

test('numerical ambiguity, partial rows and unknown denominations stay out of subtotals', () => {
  const profile: Profile = {
    href: 'sample',
    year: 2013,
    rows: [
      { name: 'Christian', faith: 'christian', pct: 13 },
      { name: 'Other Christian', faith: 'christian', bounded: '<1%' },
      { name: 'Other', pct: 86.7 },
      { name: 'Other or none', pct: 0.1 },
    ],
  }
  assert.equal(subtotal({ profile, filter: filters('largest') }).name, 'Other')
  assert.equal(subtotal({ profile, filter: filters('christian') }).value, undefined)
  assert.equal(subtotal({ profile, filter: filters('muslim') }).value, undefined)
  assert.equal(subtotal({ profile, filter: filters('none') }).value, undefined)
  assert.equal(subtotal({ profile, filter: { ...filters('largest'), since: 2015 } }).value, undefined)
  assert.equal(subtotal({ profile: { ...profile, omit: 'Excluded' }, filter: filters('largest') }).value, undefined)
  assert.equal(
    subtotal({
      profile: {
        ...profile,
        rows: [
          { name: 'Religious', bounded: '80-90%' },
          { name: 'Other', pct: 15 },
        ],
      },
      filter: filters('largest'),
    }).value,
    undefined,
  )
})

test('URL filters force compatible measures and a numeric scale', () => {
  assert.deepEqual(faithFilter(new URLSearchParams('faith=constructor&since=2012&faithUnit=count')), filters('largest'))
  assert.deepEqual(faithFilter(new URLSearchParams('faith=muslim&faithSource=un&faithUnit=count&since=2015')), {
    ...filters('muslim', 'un', true),
    since: 2015,
  })
  assert.equal(faithScale(filters('largest', 'un', true)).ticks.at(-1)?.value, 1e9)
  assert.equal(faithScale(filters('none')).ticks.at(-1)?.label, '100%')
})

test('each mapped record carries a source and original date, across two independent sources', async () => {
  const data = (await GET().json()) as Affiliations
  assert.match(data.version, /^[a-f0-9]{40}$/)
  const terms = new Set<string>()
  const allLabels = Object.values(labelSets)
    .flat()
    .map((x) => x.toLowerCase())
  assert.equal(new Set(allLabels).size, allLabels.length)
  for (const source of ['un', 'archive'] as const) {
    const values = Object.values(data[source])
    assert.equal(values.length, source === 'archive' ? 220 : 111)
    assert.equal(values.filter((p) => p.year).length, source === 'archive' ? 201 : 111)
    assert.equal(
      values.filter((profile) => subtotal({ profile, filter: filters('largest', source) }).value != null).length,
      source === 'archive' ? 175 : 104,
    )
    for (const p of values) {
      const un = source === 'un'
      if (!un && p.rows.length) assert.match(p.href, /\/blob\/[a-f0-9]{40}\/[^/]+\/[a-z]{2}\.json#L\d+-L\d+$/)
      if (un) assert.match(p.href, /tableCode%3a28/)
      for (const row of p.rows) {
        terms.add(row.name.toLowerCase())
        assert.equal(!un, row.count == null)
        if (row.bounded) assert.equal(row.pct, undefined)
      }
      for (const key of Object.keys(faithNames) as Faith[]) {
        const sub = subtotal({ profile: p, filter: filters(key, source) })
        if (sub.value == null) {
          assert.ok(sub.reason)
          continue
        }
        assert.ok(p.year && p.date && p.year >= 1995 && p.year <= 2024)
        assert.ok(sub.value >= 0 && sub.value <= 100)
        assert.ok(sub.selected.length)
        assert.ok(sub.selected.every((r) => !r.bounded))
        if (un) assert.ok(sub.count != null && p.base && Math.abs((100 * sub.count) / p.base - sub.value) < 1e-8)
        else assert.equal(sub.count, undefined)
      }
    }
  }
  for (const label of allLabels) assert.ok(terms.has(label), label)
})

test('archive labels, tails below 1% and unexplained totals remain visible without silently becoming zeroes', async () => {
  const { archive } = (await GET().json()) as Affiliations
  const get = (iso: string, faith: Faith) => subtotal({ profile: archive[iso], filter: filters(faith) })
  assert.equal(get('FRA', 'largest').value, 47)
  assert.equal(get('FRA', 'christian').value, 50)
  assert.deepEqual(
    get('FRA', 'christian').selected.map((r) => r.name),
    ['Roman Catholic', 'Protestant', 'Orthodox'],
  )
  assert.equal(get('FRA', 'muslim').value, 4)
  assert.equal(get('FRA', 'unknown').value, 9)
  assert.equal(get('FRA', 'none').value, 33)
  assert.equal(get('POL', 'largest').value, 70.7)
  assert.equal(get('POL', 'muslim').value, undefined)
  assert.equal(archive.POL.rows.find((r) => r.name === 'Islam')?.bounded, '<1%')
  assert.equal(get('GRC', 'christian').value, undefined)
  assert.equal(get('GRC', 'muslim').value, 2)
  assert.equal(get('HUN', 'largest').name, 'no answer')
  assert.equal(get('HKG', 'none').value, undefined)
  assert.equal(get('HKG', 'buddhist').value, undefined)
  assert.equal(get('AFG', 'muslim').value, 99.7)
  assert.equal(get('EGY', 'muslim').value, undefined)
  assert.equal(archive.PSE, undefined)
  for (const id of ['RUS', 'LBN', 'SWE', 'JPN', 'NZL', 'SAU', 'VUT', 'PAN', 'HND', 'BRA']) assert.ok(archive[id].omit)
  assert.match(archive.LBN.omit!, /Citizens/)
  assert.match(archive.FRA.href, /europe\/fr\.json#L168-L171/)
})

test('UN counts, nested totals, nonresponse and small-cell protection are independent of archive dates', async () => {
  const { un } = (await GET().json()) as Affiliations
  const get = (iso: string, faith: Faith) => subtotal({ profile: un[iso], filter: filters(faith, 'un', true) })
  assert.equal(get('SGP', 'christian').value, 654355)
  assert.equal(get('KOR', 'christian').value, 13566072)
  assert.equal(get('SGP', 'christian').selected.length, 1)
  assert.equal(get('MUS', 'muslim').value, 158212 + 65527 + 327)
  assert.equal(get('GBR', 'muslim').value, 2786635)
  assert.equal(un.GBR.year, 2011)
  assert.equal(get('PSE', 'muslim').selected[0].name, 'Islam')
  assert.equal(un.FRA, undefined)
  assert.ok(un.NZL.omit)
  assert.ok(un.ROU.omit)
  assert.equal(un.AUS.base, undefined)
  assert.equal(get('AUS', 'christian').value, undefined)
  assert.match(un.CAN.scope!, /round/)
  assert.match(un.CHE.scope!, /aged 15/)
  assert.deepEqual(affiliations({ archive: { version: 'test', profiles: {} }, census: {} }), {
    archive: {},
    un: {},
    version: 'test',
  })
})
