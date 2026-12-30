import test from 'node:test'
import assert from 'node:assert/strict'
import { directory, type Section } from '../src/data/atlas/directory.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import { topicDate } from '../src/model/atlas-search-dates.ts'
import { firstYear, historyStart, lastYear } from '../src/data/atlas/metrics.ts'
import coverage from '../src/data/atlas/coverage.json' with { type: 'json' }
import type { Coverage } from '../src/model/atlas-history.ts'
import { datedAnchor, localMaps, positionSuffix, selectedYear, yearSuffix } from '../src/model/atlas-period.ts'
import { makeFinder } from '../src/model/atlas-directory.ts'
import { changePlace, chapterPath, published } from '../src/model/atlas-sections.ts'
import { metricIds } from '../src/model/society/population.ts'
import { indicators } from '../src/model/relations/politics.ts'
import { isMemberMeasure } from '../src/model/relations/representation.ts'
import { isOpinion } from '../src/model/relations/opinion.ts'
import { isValues } from '../src/model/relations/values.ts'
import { isEurope } from '../src/model/relations/europe.ts'
import { isPeace } from '../src/model/relations/peacemaking.ts'
import { measures } from '../src/model/relations/conflict.ts'
import { variables } from '../src/model/earth/weather.ts'
import { carbonLayerNames, chooseEmission } from '../src/model/earth/carbon.ts'
import { hazards } from '../src/model/earth/exposure.ts'
import { cropLayers } from '../src/model/earth/land.ts'
import { energyLayers } from '../src/model/resources/energy-fields.ts'
import { commodityNames } from '../src/model/resources/minerals.ts'

const countries = observations.rows
function query({ section = 'climate', path = '/planet/?country=FRA' }: { section?: Section; path?: string } = {}) {
  const url = new URL(path, 'https://doomanalysis.com')
  const finder = makeFinder({ countries, id: url.searchParams.get('country') ?? '', section })
  return (input: string) => finder({ input, url })
}

test('Topics opens the specific chart, switches place for a local case and keeps a country pair in order', () => {
  const find = query()
  const examples = [
    ['China consumption footprint', '/planet/emissions/?country=CHN&measure=consumption#consumption'],
    ['Sweden cabinets', '/societies/politics/?country=SWE#coalitions'],
    ['Germany coalitions', '/societies/politics/?country=DEU#coalitions'],
    ['DR Congo cobalt refining', '/planet/minerals/?country=COD&mineral=cobalt&measure=mine#refining'],
    ['China rare earths refining', '/planet/minerals/?country=CHN&mineral=rare-earths&measure=mine#refining'],
    ['India methane rice', '/planet/emissions/?country=IND&measure=ch4.3.C.7'],
    ['France three generations', '/societies/communities/?country=FRA&homeOrigin=all#home-generations'],
    ['UK age of MPs', '/societies/politics/?country=GBR&measure=youngRatio#representation'],
    ['France uranium', '/planet/minerals/?country=FRA&mineral=uranium&cost=130#mineral-map'],
    ['Egypt water', '/planet/water/?country=EGY#account'],
    ['Egypt high stress months', '/planet/water/?country=EGY&terrain=dryMonths'],
    ['France water consumption', '/planet/water/?country=FRA&terrain=depletion&waterMonth=1'],
    ['Egypt irrigation', '/planet/water/?country=EGY#irrigation'],
    ['Egypt desalination plants', '/planet/water/?country=EGY&egSource=sea#egypt-water'],
    ['Egypt water price', '/planet/water/?country=EGY#delivery'],
    ['salmon', '/planet/oceans/?country=NOR#salmon'],
    ['Chile copper', '/planet/minerals/?country=CHL#chile'],
    ['Lebanon Taif', '/societies/lebanon/?period=taif&actor=amal#history'],
    ['Lebanon elections', '/societies/lebanon/?year=2022#districts'],
    ['FRANCE AND GERMANY defence', '/societies/relations/?country=FRA&partner=DEU#security'],
    ['Algeria France migration', '/societies/migration/?country=DZA&partner=FRA#stocks'],
    ['Germany China trade', '/economy/?country=DEU&partner=CHN'],
    ['Papua New Guinea GDP', '/world/?country=PNG&metric=NY.GDP.MKTP.CD'],
    ['Cote d’Ivoire GDP', '/world/?country=CIV&metric=NY.GDP.MKTP.CD'],
    ['births birthplace', '/societies/migration/?country=FRA#births'],
    ['India language', '/societies/communities/?country=IND&localTopic=language#local'],
    ['Switzerland referendum', '/societies/politics/?country=CHE#swiss'],
    ['CHL ore grades', '/planet/minerals/?country=CHL#ore-grades'],
    ['robotics', '/technologies/robotics/'],
  ]
  for (const [input, href] of examples) assert.equal(find(input).items[0]?.href, href, input)
  assert.equal(find('Spain salmon').items.length, 0)
  assert.equal(find('France Germany Japan').items.length, 0)
  assert.equal(find('unlisted term').items.length, 0)
  assert.match(find('US solar grid').items[0].href, /resource=pv/)
  assert.match(find('Texas grid').items[0].href, /resource=wind/)
})
test('Topics retains coordinates only on compatible maps and carries a trade selection to the pair timeline', () => {
  const find = query({ path: '/planet/?country=EGY&lat=30.1&lon=31.2&view=5%2C0%2C4' })
  const location = new URL(find('drought').items[0].href, 'https://doomanalysis.com')
  assert.equal(location.searchParams.get('lat'), '30.1')
  assert.equal(location.searchParams.get('lon'), '31.2')
  assert.equal(location.searchParams.get('view'), '5,0,4')
  assert.doesNotMatch(find('France drought').items[0].href, /lat=|lon=|view=/)
  assert.doesNotMatch(find('migration').items[0].href, /lat=|lon=|view=/)
  const trade = query({ section: 'trade', path: '/economy/?country=DEU&partner=CHN&product=7403&flow=imports' })
  assert.equal(
    trade('UN votes').items[0]?.href,
    '/societies/relations/?country=DEU&partner=CHN&product=7403&year=2024&flow=imports#votes',
  )
  assert.equal(trade('US elections').items[0].href, '/societies/politics/?country=USA&measure=turnout')
  const link = query({
    section: 'relations',
    path: '/societies/relations/?country=FRA&partner=DEU&year=2010&product=8703&flow=exports',
  })
  assert.equal(link('trade').items[0].href, '/economy/?country=FRA&partner=DEU&product=8703&flow=exports')
  assert.match(link('migration').items[0].href, /year=2010#stocks$/)
})
test('Every published chapter has a working index and its own valid layer codes, including the empty World selection', () => {
  const empty = query({ section: 'world', path: '/world/' })('')
  assert.equal(empty.count, Object.values(directory).flat().length)
  assert.equal(empty.items[0].href, '/today/?metric=NY.GDP.MKTP.CD', 'without a country a statistic opens on the map')
  assert.ok(empty.items.length < 45)
  for (const key of published) {
    assert.ok(
      empty.items.some((item) => item.key === key && item.href.startsWith(chapterPath({ key }))),
      key,
    )
    const seen = new Set<string>()
    for (const [title, link, , id] of directory[key]) {
      assert.ok(title.length > 0 && (!id || countries.some((c) => c.id === id)), title)
      assert.ok(!seen.has(id + link), key + ' ' + link)
      seen.add(id + link)
      const params = new URLSearchParams(link.split('#')[0])
      const v = params.get('measure') ?? ''
      if (key === 'climate')
        assert.ok(Object.hasOwn(variables, params.get('layer')!) || params.get('layer') === 'humidity')
      if (key === 'politics' && v)
        assert.ok(
          indicators.some((x) => x === v) || isValues(v) || isOpinion(v) || isEurope(v) || isMemberMeasure(v),
          v,
        )
      if (key === 'conflict' && v) assert.ok(Object.hasOwn(measures, v) || isPeace(v), v)
      if (key === 'population' && params.has('metric')) assert.ok(metricIds.some((x) => x === params.get('metric')))
      if (key === 'energy' && params.has('layer')) assert.ok(Object.hasOwn(energyLayers, params.get('layer')!))
      if (key === 'land' && params.has('field'))
        assert.ok(params.get('field') === 'screen' || Object.hasOwn(cropLayers, params.get('field')!))
      if (key === 'emissions' && v) assert.equal(chooseEmission({ key: v }).current, v)
      if (key === 'emissions' && params.has('flux')) assert.ok(Object.hasOwn(carbonLayerNames, params.get('flux')!))
      if (key === 'exposure' && params.has('risk')) assert.ok(Object.hasOwn(hazards, params.get('risk')!))
      if (key === 'minerals' && params.has('mineral'))
        assert.ok(params.get('mineral') === 'uranium' || Object.hasOwn(commodityNames, params.get('mineral')!))
    }
  }
})

test('Changing the country keeps the chapter and resets election-specific identifiers', () => {
  const move = (path: string) => changePlace({ url: new URL(path, 'https://doomanalysis.com'), id: 'FRA' })
  const parliament = move(
    '/societies/politics/?country=SWE&poll=2010&cabinet=2022-10-18&caucus=SE25&year=2022#coalitions',
  )
  assert.equal(parliament.hash, '#coalitions')
  assert.equal(parliament.search, '?country=FRA&year=2022')
  const inventory = move('/planet/emissions/?country=IND&measure=ch4.3.C.7&year=2020&lat=18&lon=75#by-source')
  assert.equal(inventory.hash, '#by-source')
  assert.equal(inventory.search, '?country=FRA&measure=ch4.3.C.7&year=2020')
  const refined = move('/planet/minerals/?country=COD&mineral=cobalt#refining')
  assert.equal(refined.hash, '#refining')
  assert.equal(refined.search, '?country=FRA&mineral=cobalt')
})

test('Search opens the panel with a matching year, including a common UN vote register for three countries', () => {
  const find = query()
  for (const [input, path] of [
    [
      'France Germany Algeria votes 2024',
      '/societies/relations/?country=FRA&partner=DEU&rollPeer=DZA&year=2024#resolution-register',
    ],
    [
      'DZA France Germany UN resolutions 2023',
      '/societies/relations/?country=DZA&partner=FRA&rollPeer=DEU&year=2023#resolution-register',
    ],
    ['Lebanon elections 2018', '/societies/lebanon/?year=2018#districts'],
    ['Lebanon 1989', '/societies/lebanon/?year=1989#history'],
    ['Egypt water 2020', '/planet/water/?country=EGY&year=2020#account'],
    ['Egypt irrigation 2018', '/planet/water/?country=EGY&irrYear=2018#irrigation'],
    ['Egypt wheat 2010', '/planet/land/?country=EGY&crop=WHE&field=difference&harvest=2010#harvest'],
    ['Egypt rainfall 2020', '/planet/?country=EGY&layer=pre&year=2020#climate-history'],
    ['India heat 2024', '/planet/exposure/?country=IND&risk=tmax35&year=2024'],
    ['India methane rice 2024', '/planet/emissions/?country=IND&measure=ch4.3.C.7&year=2024'],
    ['Sweden citizenship 2025', '/societies/migration/?country=SWE&euroYear=2025#euro-register'],
    ['Sweden immigration 2016', '/societies/migration/?country=SWE&movesYear=2016#flows'],
    ['France GDP 1999', '/world/?country=FRA&metric=NY.GDP.MKTP.CD&year=1999'],
    ['India life expectancy 1965', '/world/?country=IND&metric=SP.DYN.LE00.IN&year=1965'],
    ['France Germany GDP 2020', '/world/?country=FRA&metric=NY.GDP.MKTP.CD&compare=DEU&year=2020'],
  ])
    assert.equal(find(input).items[0]?.href, path, input)
  for (const input of [
    'France Germany Algeria 2025',
    'Germany Spain Algeria France votes',
    'France Germany Algeria trade 2020',
    'France GDP 1959',
    'SPEI 1901',
    '2024 2023 heat',
    '1972 wet bulb',
    '2025 China consumption footprint',
  ])
    assert.equal(find(input).items.length, 0, input)
  const compare = query({
    section: 'relations',
    path: '/societies/relations/?country=FRA&partner=DEU&year=2024&rollPeer=DZA',
  })
  assert.match(compare('votes').items[0].href, /partner=DEU&rollPeer=DZA&year=2024#votes$/)
  assert.doesNotMatch(compare('defence').items[0].href, /rollPeer/)
  assert.doesNotMatch(compare('France Spain votes').items[0].href, /rollPeer/)
  assert.match(compare('votes 1961').items[0].href, /year=1961#votes$/)
})
test('World and emissions date filters match every published year picker', () => {
  for (const [, target] of directory.world) {
    const link = new URL('https://doomanalysis.com/world/?' + target)
    const code = link.searchParams.get('metric')!
    const { from, places } = (coverage as Coverage)[code]
    for (let year = historyStart - 1; year <= lastYear + 1; year++) {
      const expected =
        year < firstYear
          ? !!places[year - from]
          : countries.some(
              (row) => (row.series as Record<string, (number | null)[]>)[code]?.[year - firstYear] != null,
            )
      assert.equal(!!topicDate({ key: 'world', year, link }), expected, code + ' ' + year)
    }
  }
  for (const [, target] of directory.emissions) {
    const link = new URL('https://doomanalysis.com/planet/emissions/?' + target)
    const metric = link.searchParams.get('measure')
    if (!metric) continue
    const { years } = chooseEmission({ key: metric })
    for (let year = 1749; year <= 2026; year++)
      assert.equal(!!topicDate({ key: 'emissions', year, link }), years.includes(year), metric + ' ' + year)
  }
})
test('A dated pin carries longitude, zoom and exact year only where comparable', () => {
  const q = new URLSearchParams('country=EGY&year=2020&lat=30.71&lon=31.01&view=5,-2000,-610')
  const year = selectedYear({ from: 'exposure', query: q })
  const local = localMaps({ id: 'EGY', query: q, year })
  assert.equal(local('land'), '/planet/land/?country=EGY&lat=30.71&lon=31.01&view=5%2C-2000%2C-610&year=2020')
  assert.equal(
    local('forests'),
    '/planet/forests/?country=EGY&lat=30.71&lon=31.01&view=5%2C-2000%2C-610&year=2020&inventory=2020',
  )
  assert.equal(local('fuels'), '/planet/fuels/?country=EGY&year=2020')
  assert.ok(local('storage').endsWith(positionSuffix({ query: q })))
  assert.ok(!local('water', 2024).includes('year='))
  assert.equal(positionSuffix({ query: new URLSearchParams('lat=91&lon=28&view=5,1') }), '')
  assert.equal(yearSuffix({ to: 'lebanon', year: 1990 }), '?year=1990')
  assert.equal(yearSuffix({ to: 'migration', year: 2001 }), '')
  assert.equal(
    selectedYear({ from: 'climate', query: new URLSearchParams('layer=humidity&year=1999&airYear=2019') }),
    2019,
  )
  assert.equal(selectedYear({ from: 'water', query: new URLSearchParams('year=2020-05') }), 0)
  const pin = query({ section: 'exposure', path: '/planet/exposure/?' + q.toString() })
  assert.match(pin('rainfall').items[0].href, /year=2020$/)
  assert.match(pin('Egypt rainfall 2021').items[0].href, /year=2021#climate-history$/)
  assert.doesNotMatch(pin('India rainfall').items[0].href, /year|lat|lon|view/)
})

test('Each secondary chart carries its own date through the topic search and exact links', () => {
  const wheat = query({
    section: 'land',
    path: '/planet/land/?country=EGY&crop=WHE&field=difference&year=2023&harvest=2010#harvest',
  })
  assert.match(wheat('water').items.find((t) => t.href.endsWith('#account'))!.href, /year=2010#account/)
  assert.match(wheat('agricultural land use').items[0].href, /year=2010#land-account/)
  assert.doesNotMatch(wheat('France water').items[0].href, /year=2010/)
  const period = (query: string, hash: string) =>
    selectedYear({ from: 'population', query: new URLSearchParams(query), hash })
  const q = 'gridYear=change&cityYear=2015&urbanYear=2008'
  assert.equal(period(q, '#cities'), 2015)
  assert.equal(period(q, '#urban'), 2008)
  assert.equal(period(q, ''), 0)
  assert.equal(period(q + '&year=2000', '#settlement'), 2000)
  assert.equal(period('gridYear=2005', '#settlement'), 0)
  assert.equal(period('cityYear=2023', '#cities'), 0)
  assert.equal(selectedYear({ from: 'land', query: new URLSearchParams('harvest=2010') }), 2010)
  assert.equal(selectedYear({ from: 'forests', query: new URLSearchParams('inventory=2021') }), 0)
})

test('The last comparison changed determines which forest or crop chart a saved link opens', () => {
  const url = new URL('https://doomanalysis.com/planet/forests/?country=DEU&year=2010&inventory=2015')
  url.hash = datedAnchor({ url, changes: { inventory: 2015 } })
  assert.equal(url.hash, '#inventory')
  assert.equal(selectedYear({ from: 'forests', query: url.searchParams, hash: url.hash }), 2015)
  url.hash = datedAnchor({ url, changes: { year: 2010 } })
  assert.equal(url.hash, '#forest-comparison')
  assert.equal(selectedYear({ from: 'forests', query: url.searchParams, hash: url.hash }), 2010)
  assert.equal(datedAnchor({ url, changes: { wood: 1980 } }), '#removals')
  const crop = new URL('https://doomanalysis.com/planet/land/?country=EGY&crop=WHE#plot')
  assert.equal(datedAnchor({ url: crop, changes: { harvest: 2020 } }), '#harvest')
  assert.equal(datedAnchor({ url: crop, changes: { inputs: 'H' } }), '#plot')
})

test('The treaty calendar starts with the first agreement pair, after the trade flows begin', () => {
  const links = query()
  const treaties = (year: number) =>
    links('France Germany trade agreements ' + year).items.filter((row) => row.href.endsWith('#treaties'))
  assert.equal(treaties(1948).length, 0)
  assert.equal(treaties(1957).length, 0)
  assert.equal(treaties(1958).length, 1)
  assert.equal(treaties(2023).length, 1)
  assert.equal(treaties(2024).length, 0)
})
