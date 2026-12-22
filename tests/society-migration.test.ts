import assert from 'node:assert/strict'
import test from 'node:test'
import { book, profiles } from '../src/data/atlas/society/books.ts'
import {
  basis,
  countryStock,
  measureStock,
  numberOf,
  pairStock,
  reportedPartners,
  reportedTotal,
  stockProfile,
  stockScale,
  tradeSelection,
  type StockBook,
  type StockProfile,
} from '../src/model/society/migration.ts'
import {
  columns,
  comparable,
  danishFertilityLink,
  nationalSource,
  nationalView,
  registerComparison,
  registerLink,
  registerPlaces,
  type Registers,
} from '../src/model/society/registers.ts'
import { GET as dataFor } from '../src/pages/atlas/society/migration/[id].json.ts'
import { GET as totals } from '../src/pages/atlas/society/migration.json.ts'

test('a trade round trip carries just the four-digit HS product and the selected flow', () => {
  const carry = (search: string) => tradeSelection({ query: new URLSearchParams(search) })
  assert.equal(carry('country=FRA&partner=DZA&year=2024&product=2709&flow=imports'), '&product=2709&flow=imports')
  assert.equal(carry('product=0101&flow=exports'), '&product=0101&flow=exports')
  assert.equal(carry('product=0101%26unsafe&flow=net'), '')
  assert.equal(carry('flow=imports'), '&flow=imports')
})

test('absent pairs, withheld cells and reported zeroes stay distinct', () => {
  const missing = measureStock({ index: 0 })
  const zero = measureStock({ index: 0, series: [0] })
  assert.equal(zero.count, 0)
  assert.equal(zero.percentage, undefined)
  assert.equal(missing.count, undefined)
  assert.equal(numberOf({ cell: missing }), 'No separate estimate')
  assert.equal(measureStock({ index: 0, series: [null] }).count, null)
  assert.deepEqual(reportedTotal({ cells: [missing, zero] }), { total: 0, covered: 1, represented: 2 })
  assert.deepEqual(reportedTotal({ cells: [missing] }), { total: undefined, covered: 0, represented: 1 })
  assert.match(basis({ code: 'I R' }), /Imputed/)
  assert.match(basis({ code: 'C B R' }), /Birthplace & citizenship/)
})

const atlas = book<StockBook>({ name: 'migration' })
const registers = book<Registers>({ name: 'registers' })

test('the public bilateral route reverses correctly and uses each receiving population', async () => {
  const profile = (await dataFor({ params: { id: 'FRA' } }).json()) as StockProfile
  const reverse = (await dataFor({ params: { id: 'DEU' } }).json()) as StockProfile
  const catalogue = await totals().json()
  assert.equal(catalogue.origins, undefined)
  assert.equal(catalogue.places.FRA.population[7], 66_548_530)
  assert.deepEqual(profile.years, [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024])
  assert.deepEqual(profile.origins.DEU, reverse.destinations.FRA)
  assert.deepEqual(profile.destinations.DEU, reverse.origins.FRA)
  const pair = pairStock({ atlas, profile, id: 'FRA', partner: 'DEU', index: 7 })
  assert.deepEqual(numberOf({ cell: pair.origins }), '189,761 ÷ 66,548,530 = 0.2851%')
  assert.deepEqual(numberOf({ cell: pair.destinations }), '155,932 ÷ 84,552,242 = 0.1844%')
  assert.equal(pair.origins.female, 108_587)
  assert.equal(pair.destinations.female, 82_950)
  assert.equal(profile.origins.DZA[7], 1_405_235)
  assert.equal(profile.destinations.DZA[7], 563)
  assert.equal(profile.origins.FRA, undefined)
  assert.equal(countryStock({ atlas, id: 'FRA', index: 7 }).destinations.percentage, undefined)
  assert.equal(countryStock({ atlas, id: 'FRA', index: 7 }).origins.count, 9_186_757)
  assert.match(atlas.places.FRA.coverage, /Réunion/)
  assert.match(atlas.places.FRA.boundary, /do not include French Guiana/)
})

test('the archive preserves the UN coverage and flags for challenging geographies', () => {
  assert.deepEqual(
    profiles()
      .map((p) => p.params.id)
      .filter((id) => !atlas.origins[id])
      .sort(),
    ['MAF', 'XKX'],
  )
  assert.equal(atlas.places.MAF.residents[7], null)
  assert.equal(atlas.places.XKX, undefined)
  assert.equal(atlas.origins.HUN.ARE[0], null)
  assert.equal(atlas.origins.DNK.VAT[0], 0)
  assert.match(atlas.places.DNK.coverage, /Faroe Islands/)
  assert.match(atlas.places.SDN.coverage, /South Sudan/)
  assert.equal(atlas.places.LBN.basis, 'C R')
  assert.equal(atlas.places.LBN.residents.at(-1), 1_422_583)
  assert.equal(atlas.places.LBN.population.at(-1), 5_805_962)
  assert.equal(atlas.places.ERI.basis, 'I R')
})

test('all bilateral rows reconcile to each UN destination and origin at every date', () => {
  const destinations = Object.keys(atlas.origins)
  assert.equal(destinations.length, 233)
  assert.equal(
    Object.values(atlas.origins).reduce((n, rows) => n + Object.keys(rows).length, 0),
    9581,
  )
  const population = stockScale({ scope: 'global', unit: 'people' })
  const people = stockScale({ scope: 'origins', unit: 'people' })
  const sum = (row: (number | null | undefined)[]) => row.reduce<number>((s, n) => s + (n ?? 0), 0)
  for (const index of atlas.years.keys()) {
    const world = atlas.places.WLD.residents[index]
    assert.equal(sum(destinations.map((d) => atlas.places[d].residents[index])), world)
    assert.equal(sum(destinations.map((d) => atlas.places[d].abroad[index])) + atlas.places.OTH.abroad[index]!, world)
    for (const id of destinations) {
      const entries = Object.entries(atlas.origins[id])
      const residents = atlas.places[id].residents[index]!
      assert.ok(residents < population.ticks.at(-1)!.value)
      assert.equal(sum(entries.map(([, counts]) => counts[index])), residents)
      assert.equal(sum(destinations.map((d) => atlas.origins[d][id]?.[index])), atlas.places[id].abroad[index])
      for (const [partner, series] of entries) {
        assert.ok(!['WLD', id].includes(partner))
        const n = series[index]
        if (n == null) continue
        assert.ok(Number.isInteger(n) && n >= 0 && n < people.ticks.at(-1)!.value)
        const female = atlas.women[id][partner][index]
        assert.ok(female != null && female >= 0 && female <= n)
      }
    }
  }
  assert.equal(atlas.places.WLD.residents.at(-1), 304_021_813)
  const france = reportedPartners({
    atlas,
    id: 'FRA',
    index: 7,
    profile: stockProfile({ book: atlas, id: 'FRA' }),
    names: new Map(),
  })
  assert.equal(reportedTotal({ cells: france.map((row) => row.origins) }).total, 9_186_757)
  assert.ok(france.some((row) => row.region === 'Northern Africa' && row.id === 'DZA'))
})

test('Swedish parental groupings are not double counted or used to repair disclosure-protected totals', () => {
  const { summary, rows } = registers.SWE
  assert.deepEqual([summary.residents[7], summary.born[7], summary.citizens[7]], [10_605_529, 2_210_638, 828_544])
  assert.equal(summary.two[7], 726_205)
  assert.equal(summary.one[7], 845_089)
  const sum = (field: string, index: number) =>
    Object.values(rows).reduce((n, row) => n + (row[field]?.[index] ?? 0), 0)
  for (let i = 0; i < 7; i++) {
    assert.equal(sum('twoMother', i), sum('twoFather', i))
    assert.equal(sum('twoFather', i) + sum('both', i), summary.two[i])
    assert.equal(sum('oneFather', i) + sum('oneMother', i), summary.one[i])
  }
  assert.notEqual(sum('born', 7), summary.born[7])
  assert.equal(rows.SY.born[7], 194_606)
  assert.equal(rows.SY.citizens[7], 34_729)
  assert.equal(columns({ id: 'SWE', year: 2025, parents: true }).length, 4)
  assert.match(columns({ id: 'SWE', year: 2025, parents: false })[1].href, /6647/)
  assert.match(columns({ id: 'SWE', year: 2024, parents: false })[1].href, /4012/)
})

test('Denmark separates country of birth, assigned origin and citizenship', () => {
  const { summary, rows } = registers.DNK
  assert.equal(summary.residents[7], 6_025_603)
  assert.equal(summary.domestic[7], 5_133_434)
  assert.equal(summary.citizens[7], 706_882)
  assert.equal(summary.immigrants[7], 780_954)
  assert.equal(summary.descendants[7], 230_082)
  assert.equal(rows['5901'].born[7], 10_804)
  assert.equal(rows['5101'].born[7], 17_483)
  assert.equal(rows['5101'].immigrants, undefined)
  for (const i of summary.residents.keys()) {
    assert.equal(summary.danish[i] + summary.immigrants[i] + summary.descendants[i], summary.residents[i])
    assert.equal(
      Object.values(rows).reduce((n, row) => n + row.born[i], 0),
      summary.residents[i],
    )
  }
})

test('Eurostat comparisons require compatible denominators and retain suppression and status flags', () => {
  const { places } = registers.europe
  assert.equal(Object.keys(places).length, 32)
  assert.equal(places.GBR, undefined)
  assert.equal(places.MCO, undefined)
  assert.equal(comparable({ record: { foreign: 0, nonCitizen: 1, birthTotal: 15, citizenTotal: 14 } }), undefined)
  assert.equal(comparable({ record: { foreign: 0, birthTotal: 15, citizenTotal: 15 } }), undefined)
  assert.equal(comparable({ record: { foreign: 0, nonCitizen: 1, birthTotal: 15, citizenTotal: 15 } })?.foreignShare, 0)
  assert.equal(
    comparable({ record: { foreign: 1, nonCitizen: 1, birthTotal: 15, citizenTotal: 15, foreignStatus: 'bep' } })
      ?.notes,
    'series break · estimate · provisional',
  )
  assert.equal(Object.values(places).filter((table) => comparable({ record: table[2025] })).length, 32)
  assert.equal(places.DNK[2025].foreign, 862_074)
  assert.equal(places.SWE[2025].nonCitizen, 822_876)
  assert.equal(places.SWE[2025].unknownBirth, 1_192)
})

test('National registers reconcile with the separate Eurostat unknown cells on every paired date', () => {
  for (const id of ['SWE', 'DNK'] as const) {
    const national = registers[id]
    for (const year of registers.europe.years) {
      const current = registerComparison({ id, year, data: registers })
      assert.ok(current)
      const index = national.years.indexOf(id === 'SWE' ? year - 1 : year)
      const eu = registers.europe.places[id][year]
      assert.equal(current.residents, national.summary.residents[index])
      assert.equal(current.residents, eu.citizenTotal)
      assert.equal(current.citizenship.national, eu.nonCitizen! + eu.unknownCitizen!)
      assert.equal(current.citizenship.reported, eu.nonCitizen)
      assert.equal(current.citizenship.unknown, eu.unknownCitizen)
      assert.equal(eu.stateless, national.rows[id === 'SWE' ? 'ÖSL' : '5103'].citizens[index])
      if (id === 'SWE') assert.equal(current.birthplace?.national, eu.foreign! + eu.unknownBirth!)
      else assert.equal(current.birthplace, undefined)
    }
    // Neither 31 Dec 2025 nor 1 Jan 2026 has a paired Eurostat observation yet.
    assert.equal(registerComparison({ id, year: 2026, data: registers }), undefined)
  }
  const swe = registerComparison({ id: 'SWE', year: 2025, data: registers })!
  assert.equal(swe.date, '31 Dec 2024')
  assert.equal(swe.residents, 10_587_710)
  assert.equal(swe.citizenship.national, 831_813)
  assert.equal(swe.citizenship.unknown, 8_937)
  assert.equal(swe.birthplace?.national, 2_200_238)
  assert.match(swe.citizenship.href, /4012/)
  assert.match(swe.birthplace!.href, /4824/)
  assert.match(nationalSource({ id: 'SWE', year: 2025, field: 'citizens' }), /6647/)
  assert.match(nationalSource({ id: 'SWE', year: 2025, field: 'born' }), /6648/)
  const dk = registerComparison({ id: 'DNK', year: 2025, data: registers })!
  assert.equal(dk.date, '1 Jan 2025')
  assert.equal(dk.residents, 5_992_734)
  assert.equal(dk.citizenship.national, 677_547)
  assert.equal(dk.citizenship.unknown, 38)
  assert.match(dk.citizenship.href, /FOLK1D/)
  // The detailed national label "Not stated" and Eurostat's "Unknown" can differ.
  assert.equal(registers.DNK.rows['5999'].citizens[5], 47)
  assert.equal(registerComparison({ id: 'DNK', year: 2024, data: registers })?.citizenship.unknown, 50)
})

test('No reconciliation if bases differ, the total fails or an unknown category is absent', () => {
  const data = structuredClone(registers)
  const check = () => registerComparison({ id: 'SWE', year: 2025, data })
  const row = data.europe.places.SWE[2025]
  assert.equal(registerComparison({ id: 'CHE', year: 2025, data }), undefined)
  row.citizenTotal = row.birthTotal = 10_000_000
  assert.equal(check(), undefined)
  row.citizenTotal = row.birthTotal = 10_587_710
  row.unknownCitizen = 0
  assert.equal(check(), undefined)
  row.nonCitizen = 831_813
  assert.equal(check()?.citizenship.unknown, 0)
  delete row.unknownBirth
  assert.equal(check()?.birthplace, undefined)
  delete row.unknownCitizen
  assert.equal(check(), undefined)
})

test('Community links and register visibility follow published geographic coverage', () => {
  assert.deepEqual(registerPlaces, Object.keys(registers.europe.places).sort())
  for (const id of ['SWE', 'DNK', 'FRA', 'LBN', 'GBR', 'USA']) {
    const profile = nationalView({ id, query: new URLSearchParams(), anchor: '' })
    const link = registerLink({ id })
    const present = Object.hasOwn(registers.europe.places, id)
    assert.equal(profile.display, present)
    assert.equal(profile.expanded, id === 'SWE' || id === 'DNK')
    assert.ok(link.href.endsWith(present ? '#registers' : '#stocks'))
    assert.ok(link.href.includes('country=' + id))
  }
  assert.equal(nationalView({ id: 'FRA', query: new URLSearchParams('registry=SWE'), anchor: '' }).expanded, true)
  assert.equal(nationalView({ id: 'USA', query: new URLSearchParams(), anchor: '#nordic-register' }).display, true)
  assert.equal(nationalView({ id: 'USA', query: new URLSearchParams(), anchor: '#euro-register' }).display, true)
})

test('Fertility links leave the Swedish comparison for Denmark without losing the selected pair or date', () => {
  const query = new URLSearchParams(
    'country=DNK&partner=SYR&birthYear=2024&registry=SWE&registerMetric=two&background=parents&registerYear=2018',
  )
  const target = new URL(danishFertilityLink({ query }), 'https://doomanalysis.com/societies/migration/')
  const profile = nationalView({ id: 'DNK', query: target.searchParams, anchor: target.hash })
  assert.equal(profile.active, 'DNK')
  assert.equal(target.hash, '#nordic-fertility')
  assert.equal(target.searchParams.get('partner'), 'SYR')
  assert.equal(target.searchParams.get('birthYear'), '2024')
  assert.equal(target.searchParams.has('registerYear'), false)
  assert.equal(target.searchParams.has('registerMetric'), false)
  assert.equal(target.searchParams.has('background'), false)
  assert.equal(query.get('registry'), 'SWE')
  assert.equal(danishFertilityLink({ query: target.searchParams }), '#nordic-fertility')
})
