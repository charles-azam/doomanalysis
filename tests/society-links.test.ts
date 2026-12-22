import assert from 'node:assert/strict'
import test from 'node:test'
import { changePlace } from '../src/model/atlas-sections.ts'
import { cantons } from '../src/model/relations/switzerland.ts'
import {
  annualMigrationLink,
  journeyLinks,
  partnerContext,
  societyParams,
  stockReturn,
} from '../src/model/society/links.ts'
import { cantonVoteLink, cantonSurveyLink, regionalLink } from '../src/model/society/regionalLinks.ts'

const id = 'FRA'
const countries = ['FRA', 'DZA', 'DEU'].map((id) => ({ id }))
const read = (address: string) => new URL(address, 'https://doomanalysis.com')
const pair = 'partner=DZA&product=2709&flow=imports'

test('Changing the population map country keeps the pair, reversing it when the partner becomes home', () => {
  const url = read('/societies/?country=FRA&' + pair + '&peer=DEU&lat=12&lon=3#regions')
  const swap = changePlace({ url, id: 'DZA' })
  assert.equal(swap.searchParams.get('partner'), 'FRA')
  assert.equal(swap.searchParams.get('country'), 'DZA')
  assert.equal(swap.searchParams.get('product'), '2709')
  for (const key of ['peer', 'lat', 'lon']) assert(!swap.searchParams.has(key))
  assert.equal(swap.hash, '#regions')
  assert.equal(changePlace({ url, id: 'DEU' }).searchParams.get('partner'), 'DZA')
  url.pathname = '/societies/communities/'
  assert(!changePlace({ url, id: 'DZA' }).searchParams.has('partner'))
})

test('Population, Migration, Relations retain a bilateral view across the three date schedules', () => {
  const query = new URLSearchParams(pair + '&year=2004&metric=olderShare&age=3&ages=1980&gridYear=1990')
  const stock = stockReturn({ id, query })
  const address = read(stock.href)
  assert.equal(address.pathname, '/societies/migration/')
  assert.equal(address.hash, '#stocks')
  assert.equal(stock.year, 2000)
  assert.equal(address.searchParams.get('referenceYear'), '2004')
  assert.equal(address.searchParams.get('popMetric'), 'olderShare')
  address.searchParams.set('scope', 'destinations')
  address.searchParams.set('unit', 'share')
  const links = journeyLinks({ from: 'migration', id, query: address.searchParams, countries })
  assert.equal(links.migration, '')
  const relation = new URLSearchParams(links.relations.slice(1))
  assert.equal(relation.get('year'), '2004')
  assert.equal(relation.get('stockUnit'), 'share')
  assert.equal(relation.get('stockScope'), 'destinations')
  const back = societyParams({ from: 'relations', to: 'population', id, query: relation, countries })
  for (const [key, value] of query.entries()) assert.equal(back.get(key), value, key)
  assert(!back.has('scope'))
  assert(!back.has('unit'))
  relation.set('year', '2019')
  const changed = societyParams({ from: 'relations', to: 'migration', id, query: relation, countries })
  assert.equal(changed.get('year'), '2015')
  assert.equal(changed.get('referenceYear'), '2019')
  assert.equal(changed.get('scope'), 'destinations')
  assert.equal(changed.get('unit'), 'share')
})

test('Stock counts and annual net migration retain their own dates, even at the series limits', () => {
  const query = new URLSearchParams(pair + '&year=2024&unit=share&scope=origins&popTrend=life')
  const address = read(annualMigrationLink({ id, query, year: 2024, countries }))
  assert.equal(address.pathname, '/societies/')
  assert.equal(address.hash, '#population')
  assert.equal(address.searchParams.get('year'), '2023')
  assert.equal(address.searchParams.get('metric'), 'migration')
  assert.equal(address.searchParams.get('referenceYear'), '2024')
  assert(!address.searchParams.has('trend'))
  const stock = stockReturn({ id, query: address.searchParams })
  for (const [key, value] of query.entries())
    if (key !== 'popTrend') assert.equal(read(stock.href).searchParams.get(key), value)
  for (const [year, annual, stock] of [
    [1946, 1950, 1990],
    [1987, 1987, 1990],
    [2026, 2023, 2024],
  ]) {
    const journey = journeyLinks({ from: 'relations', id, countries, query: new URLSearchParams('year=' + year) })
    for (const [from, target] of [
      ['population', annual],
      ['migration', stock],
    ] as const) {
      const actual = new URLSearchParams(journey[from].slice(1))
      assert.equal(Number(actual.get('year')), target)
      const returned = societyParams({ from, to: 'relations', id, countries, query: actual })
      assert.equal(Number(returned.get('year')), year)
    }
  }
})

test('A dated comparison cannot override an explicit later pick or mask a selected partner with the world view', () => {
  const query = new URLSearchParams(pair + '&year=2010&referenceYear=2004&stockScope=global&popAge=5')
  const stock = societyParams({ from: 'relations', to: 'migration', id, query, countries })
  assert.equal(stock.get('year'), '2010')
  assert(!stock.has('referenceYear'))
  assert(!stock.has('scope'))
  stock.set('referenceYear', '2013')
  stock.set('scope', 'origins')
  stock.set('unit', 'share')
  const saved = partnerContext({ id, countries, query: stock })
  const changed = new URLSearchParams('partner=DEU' + saved)
  assert.deepEqual(Object.fromEntries(changed), {
    partner: 'DEU',
    flow: 'imports',
    product: '2709',
    referenceYear: '2013',
    popAge: '5',
  })
})

test('Unrelated chapters, unrecognised partners and malformed parameters do not escape their page', () => {
  const blank = { population: '', migration: '', relations: '' }
  assert.deepEqual(
    journeyLinks({ from: 'climate', query: new URLSearchParams(pair + '&year=2015'), id, countries }),
    blank,
  )
  for (const partner of ['FRA', 'ANT', '%26x', '__proto__']) {
    const query = new URLSearchParams(
      'partner=' + partner + '&year=0x07d0&scope=bad&metric=foo%26x&unit=bad&product=hy&flow=net&extra=secret',
    )
    assert.deepEqual(journeyLinks({ from: 'population', query, id, countries }), blank)
  }
})

test('Every cantonal survey returns to its own vote, using two distinct regional naming systems', () => {
  const query = new URLSearchParams(
    'proposal=6360&council=2023&align=p-svp&localTopic=language&localYear=2020&other=off',
  )
  assert.equal(Object.keys(cantons).length, 26)
  for (const [canton, district] of Object.entries(cantons)) {
    const address = cantonVoteLink({ id: 'CHE', district, query })
    assert.equal(
      address,
      '/societies/politics/?country=CHE&canton=' +
        canton +
        '&proposal=6360&council=2023&align=p-svp&localTopic=language&localYear=2020#swiss',
    )
  }
  assert.equal(
    cantonVoteLink({ id: 'CHE', district: 'CH013', query: new URLSearchParams('council=12&align=constructor') }),
    '/societies/politics/?country=CHE&canton=GE#swiss',
  )
  assert.equal(cantonVoteLink({ id: 'CHE', district: 'constructor', query }), undefined)
  assert.equal(cantonVoteLink({ id: 'CAN', district: 'CH013', query }), undefined)
  const href = '/societies/?country=CHE&area=CHE.CH056#regions'
  const age = read(regionalLink({ id: 'CHE', href, query }))
  assert.equal(age.hash, '#regions')
  age.searchParams.set('regional', 'older')
  const local = read(
    regionalLink({
      id: 'CHE',
      href: '/societies/communities/?country=CHE&district=CH056#local',
      query: age.searchParams,
    }),
  )
  assert.equal(local.searchParams.get('localTopic'), 'language')
  assert.equal(local.searchParams.get('regional'), 'older')
  assert.equal(local.searchParams.get('proposal'), '6360')
  assert(!local.searchParams.has('other'))
  const historical = '/societies/communities/?country=IND#local'
  assert.equal(regionalLink({ id: 'IND', href: historical, query }), historical)
})

test('A vote detour restores survey year, group and units only where the question still matches', () => {
  const query = new URLSearchParams(
    'localYear=2019&localTopic=language&localGroup=4&localUnit=count&regional=older&areaYear=2024',
  )
  const vote = read(cantonVoteLink({ id: 'CHE', district: 'CH056', query })!)
  const fields = { canton: 'GR', number: 6360, year: 2023, group: 'p-svp', query: vote.searchParams }
  const original = read(cantonSurveyLink({ ...fields, link: 'language' }))
  assert.equal(original.hash, '#local')
  assert.equal(original.searchParams.get('district'), 'CH056')
  for (const [key, value] of query.entries()) assert.equal(original.searchParams.get(key), value, key)
  const crossed = read(cantonSurveyLink({ ...fields, canton: 'GE', link: 'religion' }))
  assert.equal(crossed.searchParams.get('district'), 'CH013')
  assert.equal(crossed.searchParams.get('localTopic'), 'religion')
  assert.equal(crossed.searchParams.get('localYear'), '2019')
  assert.equal(crossed.searchParams.get('localUnit'), 'count')
  assert(!crossed.searchParams.has('localGroup'))
  const detailed = new URLSearchParams('localTopic=work&localGroup=4&localBase=3&localYear=1970')
  const same = read(cantonSurveyLink({ ...fields, link: 'language', query: detailed }))
  assert.equal(same.searchParams.get('localTopic'), 'work')
  assert.equal(same.searchParams.get('localBase'), '3')
  assert.equal(same.searchParams.get('localGroup'), '4')
  assert.equal(same.searchParams.get('localYear'), '2024')
  const changed = read(cantonSurveyLink({ ...fields, link: 'religion', query: detailed }))
  assert(!changed.searchParams.has('localBase'))
  assert(!changed.searchParams.has('localGroup'))
})
