import assert from 'node:assert/strict'
import { test } from 'node:test'
import { companies, companySearch, companyChains, sources } from '../src/atlas/companies.ts'
import { chainData } from '../src/atlas/chains-data.ts'
import { GET } from '../src/pages/companies.json.ts'

test('every public role links to a measured stage, location, dated record and primary source', () => {
  assert.deepEqual(new Set(companyChains.map((c) => c.slug)), new Set(['food', 'solar', 'ai', 'oil']))
  assert.equal(new Set(companies.map((r) => r.id)).size, companies.length)
  for (const { slug } of companyChains) {
    const data = chainData({ slug })
    assert.ok(data.sites.length >= 3)
    assert.ok(data.example)
    for (const step of data.example.parts) {
      assert.equal(step.reference, sources[step.source])
      if (step.site) assert.ok(data.sites.some((r) => r.url === '/companies/#' + step.site))
    }
    for (const r of companies.filter((s) => s.chain === slug)) {
      const link = new URL(r.stageLink, 'https://doomanalysis.com')
      assert.equal(link.pathname, '/chains/' + slug + '/')
      assert.equal(link.searchParams.get('country'), r.iso)
      assert.equal(link.searchParams.get('stage'), r.stage)
      assert.ok(data.steps.some((step) => step.id === r.stage && step.name === r.stageName))
      assert.equal(data.locations[r.iso].url, r.country.url)
      assert.ok(r.facility && r.role && r.unit && r.value > 0 && r.scope)
      assert.match(r.date, /20\d\d/)
      assert.match(r.sourceLink[1], /^https:\/\//)
      assert.ok(companySearch.some((s) => s.url === r.url && s.name.includes(r.company) && s.name.includes(r.facility)))
    }
  }
})

test('project boundaries, gas supplier scope and two Port Arthur sites stay distinct', () => {
  const byId = Object.fromEntries(companies.map((r) => [r.id, r]))
  const units = companies.filter((r) => r.kind === 'Unit capacity')
  assert.equal(units.length, 3)
  assert.ok(units.every((r) => r.unit === 'MW' && r.facility === byId.rewa.facility))
  assert.equal(
    units.reduce((sum, r) => sum + r.value, 0),
    byId.rewa.value,
  )
  assert.deepEqual(
    companies.filter((r) => r.gas).map((r) => r.id),
    ['gorakhpur', 'sindri', 'barauni'],
  )
  assert.equal(byId.gorakhpur.value, 1_270_000)
  assert.equal(byId.isambard.value, 5448)
  assert.ok(byId.isambard.search.includes('NVIDIA'))
  assert.ok(byId.motiva.search.includes('Saudi Aramco'))
  assert.equal(byId.premcor.facility, byId.motiva.facility)
  assert.equal(byId.premcor.value, 385000)
  const refinery = chainData({ slug: 'oil' }).steps.find((s) => s.id === 'refining')!.context!
  assert.equal(byId.motiva.value.toLocaleString('en-US'), refinery.fact)
  assert.equal(byId.motiva.date, refinery.period)
  assert.equal(byId.motiva.sourceLink[1], refinery.reference[1])
})

test('download carries source and unit for each role without assigning any trade flows', async () => {
  const data = await GET().json()
  assert.equal(data.records.length, companies.length)
  for (const r of data.records) {
    const original = companies.find((company) => company.id === r.id)!
    assert.equal(r.url, original.sourceLink[1])
    assert.equal(r.value, original.value)
    assert.equal(r.unit, original.unit)
    assert.equal(r.gasSupplier?.name, original.gasSupplier)
    assert.ok(!('buyer' in r) && !('exports' in r))
  }
})

test('planned production, actual installations and agricultural yields remain distinct', () => {
  const rows = Object.fromEntries(companies.map((r) => [r.id, r]))
  assert.equal(rows.dresden.kind, 'Planned capacity')
  assert.equal(rows.dresden.stage, 'fabrication')
  assert.equal(rows.alps.value, 2688 * 4)
  assert.equal(rows.nasarawa.unit, 'tonnes of rice/hectare')
  assert.equal(rows.nasarawa.value, 4.3)
  assert.equal(rows.jiaxing.value, 10)
  assert.equal(rows['ras-tanura'].value, 550000)
  assert.ok(companies.filter((r) => r.iso === 'SAU').every((r) => r.kind === 'Gross refining capacity'))
})
