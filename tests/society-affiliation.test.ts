import assert from 'node:assert/strict'
import test from 'node:test'
import {
  faithNames,
  labelSets,
  placeLabels,
  type Faith,
  type NamedFaith,
} from '../src/data/atlas/society/affiliation.ts'
import {
  affiliations,
  faithFilter,
  faithScale,
  family,
  labelNotes,
  subtotal,
  type Affiliations,
  type FaithFilter,
  type Profile,
  type RecordSource,
} from '../src/model/society/affiliation.ts'
import { book } from '../src/data/atlas/society/books.ts'
import type { CensusBook } from '../src/model/society/communities.ts'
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
  assert.equal(get('MUS', 'muslim').value, 158212 + 65527 + 327 + 819)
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

test('a national label keeps the meaning its own census gives it', async () => {
  const data = (await GET().json()) as Affiliations
  const get = ({ iso, faith, source }: { iso: string; faith: Faith; source: RecordSource }) =>
    subtotal({ profile: data[source][iso], filter: filters(faith, source) })
  const people = (iso: string, faith: Faith) => get({ iso, faith, source: 'un' }).count
  const percent = (iso: string, faith: Faith, source: RecordSource) =>
    Number(get({ iso, faith, source }).pct!.toFixed(1))

  // Mozambique’s Zionist Christians, Kenya’s African Instituted Churches, Cayman’s non-denominational churches.
  assert.equal(percent('MOZ', 'christian', 'archive'), 62)
  assert.equal(percent('MOZ', 'christian', 'un'), 62)
  assert.equal(people('KEN', 'christian'), 40378982)
  assert.equal(percent('KEN', 'christian', 'un'), 85.5)
  assert.equal(people('CYM', 'christian'), 51835)
  assert.equal(percent('CYM', 'christian', 'un'), 75.3)

  // Statistics Mauritius, 2022 census volume II, Table D6 · published religious groups.
  assert.equal(people('MUS', 'hindu'), 19052 + 63950 + 25216 + 7422 + 474623)
  assert.equal(people('MUS', 'muslim'), 224885)
  assert.equal(people('MUS', 'christian'), 11357 + 2457 + 307515 + 76883)
  // The same grouping of the 2011 rows returns the Factbook’s 2011 shares.
  const earlier = book<CensusBook>({ name: 'census' }).MUS.religion!.find((report) => report.year === 2011)!
  const group = earlier.groups['00']
  const share2011 = (faith: NamedFaith) => {
    const rows = group.rows.filter(([name]) => family({ name, place: 'MUS' }) === faith)
    return Number(((100 * rows.reduce((sum, [, count]) => sum + count, 0)) / group.basis![1]).toFixed(1))
  }
  assert.equal(share2011('hindu'), percent('MUS', 'hindu', 'archive'))
  assert.equal(share2011('muslim'), percent('MUS', 'muslim', 'archive'))
  assert.equal(share2011('christian'), percent('MUS', 'christian', 'archive'))

  // One label, two religions.
  assert.equal(family({ name: 'Revived', place: 'JAM' }), 'christian')
  assert.equal(family({ name: 'Revived', place: 'MUS' }), 'hindu')
  assert.equal(family({ name: 'Marathi', place: 'IND' }), undefined)

  // Every local label is in use, and its note and source stay beside the figure it changes.
  for (const [iso, groups] of Object.entries(placeLabels))
    for (const { faith, labels, note, href } of groups) {
      const rows = [...data.un[iso].rows, ...data.archive[iso].rows]
      for (const label of labels) assert.equal(rows.find((row) => row.name === label)?.faith, faith, iso + ' ' + label)
      const { selected } = get({ iso, faith, source: 'un' })
      assert.ok(labelNotes({ place: iso, selected, faith }).some((shown) => shown.note === note))
      assert.match(href, /^https:/)
      if (href.includes('factbook.json')) assert.equal(href, data.archive[iso].href)
    }
  assert.deepEqual(labelNotes({ place: 'MOZ', selected: data.un.MOZ.rows, faith: 'muslim' }), [])
})

test('the two sources agree within 2.5 points for the same census, apart from explained cases', async () => {
  const data = (await GET().json()) as Affiliations
  const explained = {
    'BMU unknown': 'The Factbook puts part of the UN’s two rows for others here.',
    'CPV christian': 'The UN base includes 138,739 unknowns that the Factbook leaves out.',
    'CPV none': 'Same base.',
    'CPV unknown': 'Same base.',
    'CZE unknown': 'The UN’s not specified row is the Factbook’s believers outside any religious society, 9.1%.',
    'PHL christian': 'The Factbook leaves many small churches in other, 8.2%.',
  }
  const apart: string[] = []
  for (const iso of Object.keys(data.un)) {
    if (data.un[iso].year !== data.archive[iso]?.year) continue
    for (const faith of Object.keys(labelSets) as NamedFaith[]) {
      const [un, archive] = (['un', 'archive'] as const).map(
        (source) => subtotal({ profile: data[source][iso], filter: filters(faith, source) }).pct,
      )
      if (un != null && archive != null && Math.abs(un - archive) > 2.5) apart.push(iso + ' ' + faith)
    }
  }
  assert.deepEqual(apart.sort(), Object.keys(explained))
})
