import test from 'node:test'
import assert from 'node:assert/strict'
import { directory, type Section } from '../src/data/atlas/directory.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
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
  assert.equal(empty.items[0].href, '/world/?metric=NY.GDP.MKTP.CD')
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
