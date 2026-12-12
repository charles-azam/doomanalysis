import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countries, places, trade } from '../src/atlas/data.ts'
import { women, profiles, snapshots, measures } from '../src/atlas/women.ts'
import { featuredTests, lawOrder, lawURL, compareURL, selectionFor, replaceChoice, womenURL } from '../src/atlas/perspective.ts'
import { rights } from '../src/atlas/rights.ts'
import { GET as single } from '../src/pages/women/[iso].json.ts'
import { GET as all } from '../src/pages/women.json.ts'
import { explore, selection } from '../src/atlas/struggles.ts'

test('country selection stays unique, preserves an explicit list and swaps existing columns', () => {
  const known = new Set(places.map((p) => p.iso))
  const codes = ['IRN', 'TUR', 'EGY']
  assert.deepEqual(selectionFor({ search: new URL(compareURL(codes), 'https://doomanalysis.com').search, known }), codes)
  assert.deepEqual(replaceChoice({ codes, index: 1, iso: 'IRN' }), ['TUR', 'IRN', 'EGY'])
  assert.deepEqual(selectionFor({ search: '?country=egY&compare=EGY&third=__proto__', known }), ['EGY', 'IDN', 'FRA'])
  assert.equal(womenURL({ iso: 'IRN', section: 'internal' }), '/women/?country=IRN#internal')
  assert.equal(lawURL({ iso: 'TUR', test: 'job' }), '/women/?country=TUR&test=job#law')
})
test('all 217 local profiles reproduce the complete export, with dated values, gaps and legal citations intact', async () => {
  const dump = (await all().json()) as { countries: typeof women }
  assert.equal(dump.countries.length, 217)
  assert.deepEqual(lawOrder.toSorted(), rights.questions.map((q) => q.id).sort())
  for (const p of dump.countries) {
    assert.deepEqual(await single({ params: { iso: p.iso } }).json(), p)
    assert.deepEqual(
      snapshots[p.iso].law,
      featuredTests.map((id) => p.laws?.[id]?.value ?? null),
    )
    for (const id of measures) {
      const value = p.record[id]
      assert.deepEqual(value ? [value.y, value.v] : undefined, countries[p.iso].series[id]?.at(-1))
    }
    assert.equal(p.chipImports?.amount, trade.essentials?.countries[p.iso]?.imports.products.find(([code]) => code === '8542')?.[1])
  }
  assert.equal(profiles.EGY.laws?.job.value, false)
  assert.equal(profiles.TUR.laws?.job.value, true)
  assert.equal(profiles.IRN.laws?.job.basis, 'Civil Code, Art. 1117')
  assert.equal(profiles.TUV.laws, null)
  assert.equal(snapshots.FRA.ai?.[0], '37%')
  assert.equal(snapshots.IRN.ai, null)
})
test('every organized violence count agrees with its linked country, calendar year and filter', () => {
  assert.equal(profiles.ISR.violence, null)
  assert.equal(profiles.PSE.violence, null)
  assert.equal(profiles.UKR.violence?.interstate.deaths, 90323)
  assert.equal(profiles.EGY.violence?.interstate.deaths, 0)
  for (const p of women) {
    if (!p.violence) continue
    assert.ok(p.violence.communal.deaths <= p.violence.groups.deaths)
    for (const v of Object.values(p.violence)) {
      const current = selection({ search: new URL(v.url, 'https://doomanalysis.com').search })
      assert.equal(current.country, p.iso)
      assert.equal(current.year, 2025)
      const { entries } = explore(current)
      assert.equal(
        entries.reduce((n, r) => n + r.row[3], 0),
        v.deaths,
      )
      if (v.range) assert.ok(v.range[0] <= v.deaths && v.deaths <= v.range[1])
    }
  }
})
