import test from 'node:test'
import assert from 'node:assert/strict'
import { statisticLink, worldSelection, activityLink } from '../src/model/atlas-connections.ts'
import { changePlace, chapterPath, type Chapter } from '../src/model/atlas-sections.ts'
import { measurement } from '../src/model/atlas-units.ts'
import { metrics } from '../src/data/atlas/metrics.ts'
import { makeFinder } from '../src/model/atlas-directory.ts'
import { isMetric } from '../src/model/society/population.ts'
import { waterIndicators } from '../src/model/earth/water.ts'
import { landIndicators } from '../src/model/earth/land.ts'
import { forestDisplay } from '../src/model/earth/forests.ts'
import { chooseEmission, sourcePath } from '../src/model/earth/carbon.ts'

const countries = [
  { id: 'DNK', name: 'Denmark' },
  { id: 'SWE', name: 'Sweden' },
  { id: 'FRA', name: 'France' },
]
const [home, other] = countries
const domain = 'https://doomanalysis.com'
const link = (metric: string, year: number, total = false) =>
  statisticLink({ ...measurement({ metric, total }), year, id: home.id, other })?.href
const sets = { land: landIndicators, forests: forestDisplay, water: waterIndicators }
test('World rates and totals open distinct long histories with both countries, units and period intact', () => {
  let scanned = 0
  for (const [metric] of metrics)
    for (const total of [false, true]) {
      const href = link(metric, 2020, total)
      if (!href) continue
      const url = new URL(href, domain)
      const chapter = (['population', 'land', 'water', 'forests'] as const).find(
        (key) => chapterPath({ key }) === url.pathname,
      )
      if (!chapter || url.hash === '#urban') continue
      const query = url.searchParams
      assert.equal(query.get('country'), 'DNK')
      assert.equal(query.get('year'), '2020')
      if (chapter === 'population') assert.ok(isMetric(query.get('metric')))
      else assert.ok(Object.hasOwn(sets[chapter], query.get('measure')!))
      const back = new URLSearchParams(worldSelection({ chapter, query, id: home.id, countries }).slice(1))
      assert.equal(back.get('compare'), 'SWE')
      assert.equal(
        measurement({ metric: back.get('metric')!, total: back.has('units') }).code,
        measurement({ metric, total }).code,
      )
      const swap = changePlace({ url, id: other.id })
      assert.equal(swap.searchParams.get(chapter === 'population' ? 'partner' : 'compare'), home.id)
      assert.equal(swap.hash, url.hash)
      scanned++
    }
  assert.equal(scanned, 34)
  assert.match(link('ER.H2O.FWST.ZS', 2022, true)!, /measure=4263/)
  assert.match(link('ER.H2O.INTR.PC', 2022)!, /measure=4158/)
  assert.match(link('ER.H2O.INTR.PC', 2022, true)!, /measure=4157/)
  assert.match(link('SP.POP.GROW', 2021, true)!, /metric=growth&/)
  assert.match(link('SH.DYN.MORT', 2021, true)!, /metric=underFive&/)
  assert.match(link('AG.LND.FRST.ZS', 2020, true)!, /measure=area.*year=2020&inventory=2020/)
})
test('Unsupported dates and unrelated comparisons are never carried to these charts', () => {
  assert.doesNotMatch(link('SP.DYN.TFRT.IN', 2024)!, /year=/)
  assert.doesNotMatch(link('AG.LND.FRST.ZS', 2021)!, /year=|inventory=/)
  assert.equal(link('SP.URB.TOTL.IN.ZS', 2024), '/societies/?country=DNK&urbanYear=2024#urban')
  assert.doesNotMatch(link('SG.GEN.PARL.ZS', 2019)!, /year=/)
  assert.match(link('SG.GEN.PARL.ZS', 2023)!, /measure=womenShare&year=2023#representation/)
  const back = (chapter: Chapter, q: string) =>
    worldSelection({ chapter, query: new URLSearchParams(q), id: home.id, countries })
  assert.equal(back('land', 'measure=arable&compare=DNK'), '&metric=AG.LND.ARBL.ZS&units=absolute')
  assert.equal(back('water', 'measure=4190&compare=ZZZ'), '')
  assert.equal(back('exposure', 'compare=periods'), '')
  assert.equal(
    changePlace({ url: new URL('/planet/exposure/?country=DNK&compare=periods', domain), id: 'SWE' }).searchParams.get(
      'compare',
    ),
    'periods',
  )
  assert.equal(link('WHR', 2025), undefined)
})
test('Pair searches land on actual chart comparisons and respect inventory years', () => {
  const find = makeFinder({ countries, id: home.id, section: 'world' })
  const href = (input: string) => find({ input, url: new URL('/world/?country=DNK', domain) }).items.map((x) => x.href)
  assert.ok(
    href('Denmark Sweden fertility 1980').includes(
      '/societies/?country=DNK&metric=fertility&partner=SWE&year=1980#population',
    ),
  )
  assert.deepEqual(href('Sweden Denmark arable land 2010').slice(0, 2), [
    '/world/?country=SWE&metric=AG.LND.ARBL.HA&compare=DNK&year=2010',
    '/planet/land/?country=SWE&measure=arable&compare=DNK&year=2010#land-comparison',
  ])
  assert.equal(
    href('France Sweden water stress 2022')[0],
    '/planet/water/?country=FRA&measure=4550&compare=SWE&year=2022#water-comparison',
  )
  assert.ok(
    href('France Sweden forest area 2000').includes(
      '/planet/forests/?country=FRA&measure=area&compare=SWE&year=2000#forest-comparison',
    ),
  )
  assert.ok(!href('France Sweden forest area 2001').some((t) => t.includes('measure=area&')))
  assert.equal(href('France Sweden age pyramid')[0], '/societies/?country=FRA&partner=SWE#population')
  assert.equal(link('TX.VAL.FUEL.ZS.UN', 2022), '/societies/relations/?country=DNK&partner=SWE&flow=exports&year=2022')
  assert.match(link('NE.IMP.GNFS.ZS', 2023)!, /flow=imports&year=2023/)
})
test('Linked industries open a dated activity in its own gas, and rice preserves harvest dates both ways', () => {
  for (const [slug, measure] of Object.entries({
    oil: 'oil',
    energy: 'territorial',
    coal: 'coal',
    'natural-gas': 'gas',
    cement: 'cement',
    rice: 'ch4.3.C.7',
    fertilizers: 'n2o.3.C.4',
  })) {
    const url = new URL(activityLink({ slug, id: 'IND', year: 2024 })!.href, domain)
    assert.equal(url.pathname, '/planet/emissions/')
    assert.equal(url.hash, '#by-source')
    assert.equal(url.searchParams.get('country'), 'IND')
    const selection = chooseEmission({
      key: url.searchParams.get('measure')!,
      year: Number(url.searchParams.get('year')),
    })
    assert.deepEqual([selection.current, selection.year], [measure, 2024])
  }
  assert.equal(activityLink({ slug: 'energy', id: 'WLD', year: 2024 }), undefined)
  assert.equal(activityLink({ slug: 'railways', id: 'IND', year: 2024 }), undefined)
  const rice = (year: number) => sourcePath({ id: 'IND', key: 'ch4.3.C.7', year })
  assert.match(rice(2010)!, /country=IND&crop=RCW&harvest=2010#harvest$/)
  assert.doesNotMatch(rice(2025)!, /harvest/)
  assert.doesNotMatch(rice(1995)!, /harvest/)
})
