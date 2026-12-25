import { test } from 'node:test'
import assert from 'node:assert/strict'
import { diplomacy } from '../src/data/atlas/relations/diplomacy.ts'
import { documented, official, rio, ecowas } from '../src/data/atlas/relations/official.ts'
import { records } from '../src/model/relations/files.ts'
import type { Missions } from '../src/model/relations/missions.ts'

const archives = records<Missions>('missions')
test('Official events keep dated sources, named signatories and the same orientation when reversed', () => {
  const rows = Object.keys(archives)
  const countries = new Set(official.flatMap((r) => r.countries.split(' ')))
  for (const id of countries) assert.ok(rows.includes(id))
  for (const row of official) {
    assert.ok(row.year >= 1946 && row.year <= 2026 && row.text && row.citation)
    assert.equal(new URL(row.url).protocol, 'https:')
    if (row.extra) assert.equal(new URL(row.extra[1]).protocol, 'https:')
    if (row.center) assert.ok(row.countries.split(' ').includes(row.center))
  }
  const active = new Set<string>()
  for (const entry of official) {
    const members = entry.countries.split(' ')
    for (const a of members) for (const b of members) if (a < b) active.add(a + b)
  }
  for (const source of [rio, ecowas])
    for (const a of Object.keys(source)) for (const b of Object.keys(source)) if (a < b) active.add(a + b)
  for (const pair of active) {
    const id = pair.slice(0, 3),
      partner = pair.slice(3)
    const rows = diplomacy({ id, partner })
    assert.deepEqual(rows, diplomacy({ id: partner, partner: id }))
    assert.equal(new Set(rows.map((r) => r.label)).size, rows.length)
    assert.ok(rows.every((r, i) => !i || r.year <= rows[i - 1].year))
  }
})

test('Deposits, accessions, later suspension and withdrawal are separate historical acts', () => {
  assert.equal(Object.keys(rio).length, 23)
  assert.equal(Object.keys(ecowas).length, 13)
  const rioNotes = documented({ id: 'ARG', partner: 'USA' })
  assert.equal(rioNotes.length, 1)
  assert.equal(rioNotes[0].year, 1950)
  assert.match(rioNotes[0].text, /30 Dec 1947/)
  assert.match(rioNotes[0].text, /21 Aug 1950/)
  const sahel = diplomacy({ id: 'BFA', partner: 'MLI' })
  assert.deepEqual(
    sahel.map((r) => r.year),
    [2025, 2023, 1998],
  )
  const nz = diplomacy({ id: 'USA', partner: 'NZL' })
  assert.deepEqual(
    nz.map((r) => r.year),
    [1986, 1951],
  )
  assert.equal(
    diplomacy({ id: 'AUS', partner: 'USA' }).find((r) => r.year === 1986),
    undefined,
  )
  assert.ok(diplomacy({ id: 'AUS', partner: 'PNG' }).some((r) => r.year === 2026 && r.text.includes('2025')))
  assert.ok(diplomacy({ id: 'ARM', partner: 'RUS' }).some((r) => r.year === 2024 && r.text.includes('frozen')))
  assert.ok(!diplomacy({ id: 'BLR', partner: 'RUS' }).some((r) => r.year === 2024 && r.text.includes('frozen')))
})

test('The 1995 restoration of US and Vietnamese relations cites the country page that describes it', () => {
  const restored = diplomacy({ id: 'USA', partner: 'VNM' }).find((r) => r.year === 1995)
  assert.match(restored?.text ?? '', /5 August/)
  assert.equal(restored?.url, 'https://history.state.gov/countries/vietnam')
})

test('Selected examples distinguish the diplomatic act, directory entry and scope of a treaty', () => {
  assert.equal(diplomacy({ id: 'SYR', partner: 'LBN' })[0]?.year, 2008)
  for (const entries of [archives.LBN.sent.SYR, archives.SYR.sent.LBN]) {
    assert.equal(entries.find((p) => p[2] === 6)?.[0], 2009)
  }
  assert.ok(diplomacy({ id: 'FRA', partner: 'DZA' }).some((r) => r.year === 2013 && r.text.includes('2008')))
  assert.ok(diplomacy({ id: 'FRA', partner: 'POL' }).some((r) => r.year === 2026 && r.text.includes('2025')))
  assert.ok(diplomacy({ id: 'USA', partner: 'UKR' }).some((r) => r.text.includes('where possible')))
  assert.ok(diplomacy({ id: 'RUS', partner: 'CHN' }).some((r) => r.text.includes('consultations')))
  assert.deepEqual(documented({ id: 'FRA', partner: 'FRA' }), [])
})
