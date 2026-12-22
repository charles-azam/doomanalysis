import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { book } from '../src/data/atlas/society/books.ts'
import { population } from '../src/data/atlas/society/population.ts'
import { coverLayer } from '../src/model/earth/cover.ts'
import { exposureFromQuery } from '../src/model/earth/exposure.ts'
import { cellAt, populationLayer, positionInUrl, reading, type Coordinate } from '../src/model/earth/field.ts'
import type { Basins } from '../src/model/earth/water.ts'
import { climateTile, weatherPoint } from '../src/model/earth/weather.ts'
import { yearFor, years, type LebanonBook } from '../src/model/relations/lebanon.ts'
import { stocks } from '../src/model/relations/pairs.ts'
import { displacementFilter, hazardLink } from '../src/model/society/displacement.ts'
import { annualSettings, type FlowBook } from '../src/model/society/flows.ts'
import { flowRelationLink, lebanonLink, referenceYear, societyParams } from '../src/model/society/links.ts'
import { pairStock, stockProfile, tradeSelection, type StockBook } from '../src/model/society/migration.ts'
import { firstYear } from '../src/model/society/population.ts'
import { recordValue, protectionChoice, type ProtectionProfile } from '../src/model/society/protection.ts'
import { gridDates, pinLinks } from '../src/model/society/settlement.ts'
import { GET as lebanon } from '../src/pages/atlas/relations/lebanon.json.ts'
import { GET as protection } from '../src/pages/atlas/society/protection/[id].json.ts'

const read = (address: string) => new URL(address, 'https://doomanalysis.com')
function raster(path: string) {
  const raw = gunzipSync(readFileSync('public' + path))
  return new Uint16Array(raw.buffer, raw.byteOffset, raw.length / 2)
}

test('A Nile Delta pin follows the same location and zoom into the basin, cropland and local weather', () => {
  const id = 'EGY',
    point: Coordinate = [31.01, 30.71],
    view = '22,-11722.998,-3062.616'
  for (const year of gridDates) {
    const links = pinLinks({ id, point, view, year })
    for (const address of Object.values(links)) {
      const url = read(address)
      assert.deepEqual(positionInUrl(url), point)
      assert.equal(url.searchParams.get('view'), view)
      assert.equal(url.searchParams.get('country'), id)
    }
    assert.equal(read(links.climate).searchParams.get('year'), String(year))
    assert.equal(read(links.water).searchParams.get('terrain'), 'pop')
    assert.equal(read(links.land).searchParams.get('field'), 'cover')
    assert.equal(read(links.land).searchParams.get('year'), '2020')
  }
  for (const invalid of ['', '3,,1', '2,1,-1&country=FRA', '0,0,0', 'Infinity,1,1']) {
    const url = read(pinLinks({ id, point, view: invalid, year: 2020 }).land)
    assert.equal(url.searchParams.get('view'), null)
  }
  const code = raster('/atlas/earth/basins.bin')[cellAt({ point, width: 4320 }).index]
  const basins: Basins = JSON.parse(readFileSync('public/atlas/earth/basins.json', 'utf8'))
  assert.equal(basins[code].name, 'Nile')
  assert(basins[code].land.EGY > 0 && basins[code].land.ETH > 0)
  const cover = coverLayer('LC02')
  assert.equal(cover.width, populationLayer.width)
  assert.equal(reading({ point, layer: cover, data: raster(cover.url) }), 81.1)
  assert.equal(Math.round(reading({ point, layer: populationLayer, data: raster(populationLayer.url) })!), 2472)
  // The precipitation grid is coarser. Read the correct local tile and
  // check the station threshold used to display the 2020 monthly sum.
  const tile = climateTile(point)
  const weather = weatherPoint({ data: new Uint16Array(raster(tile.url)).buffer, index: tile.index })
  assert(weather.stations('pre')[2020 - 1961]! >= 10)
  assert.equal(weather.history('pre')[2020 - 1961], 54)
})

test('A disaster links to the available exposure interval and never reuses displacement as the exposure count', () => {
  const link = (hazard: string, year: number) =>
    hazardLink({
      id: 'PAK',
      filter: displacementFilter(new URLSearchParams('hazard=' + hazard + '&displacedYear=' + year)),
    })
  for (const [hazard, year, risk, date] of [
    ['wildfire', 2024, 'burn', 2020],
    ['wildfire', 2018, 'burn', 2018],
    ['drought', 2024, 'spei03', 2024],
    ['extreme', 2013, 'tmax35', 2013],
  ] as const) {
    const item = link(hazard, year)!
    const url = read(item.href)
    const view = exposureFromQuery(url.searchParams)
    assert.equal(url.searchParams.get('country'), 'PAK')
    assert.equal(view.risk, risk)
    assert.equal(view.year, date)
    assert(item.label.endsWith(String(date)))
  }
  assert.equal(link('flood', 2022)?.href, '/planet/exposure/?country=PAK#flood')
  assert.equal(link('earthquake', 2024), undefined)
})

test('Lebanon’s observation year survives the 2023 age ceiling. Every common UNHCR year agrees for both profiles', async () => {
  const data: LebanonBook = await lebanon().json()
  const lebanese: ProtectionProfile = await protection({ params: { id: 'LBN' } }).json()
  const syrian: ProtectionProfile = await protection({ params: { id: 'SYR' } }).json()
  assert.deepEqual(lebanese.origins.SYR, syrian.hosts.LBN)
  for (const selected of years) {
    const year = Math.min(2023, selected)
    const query = new URLSearchParams(
      'country=LBN&year=' + year + (year === selected ? '' : '&referenceYear=' + selected),
    )
    const original = referenceYear({ from: 'population', year, query })
    assert.equal(original, selected)
    const url = read(lebanonLink({ year: original, section: 'residents' }))
    assert.equal(url.hash, '#residents')
    assert.equal(yearFor({ requested: Number(url.searchParams.get('year')), actor: '', ties: data.ties }), selected)
    assert.equal(data.population[year], population.LBN.stats.population[year - firstYear])
    if (selected >= 2012 && selected <= 2025) assert(data.refugees[selected] > 0)
    if (data.refugees[selected] != null)
      assert.equal(
        data.refugees[selected],
        recordValue({ kind: 'refugees', year: selected, records: lebanese.origins.SYR }),
      )
  }
  assert.equal(data.population[2024], undefined)
  assert.equal(data.refugees[2026], undefined)
  assert.equal(recordValue({ kind: 'refugees', year: 2026, records: lebanese.origins.SYR }), 889625)
  assert.equal(read(lebanonLink({ year: 1946, section: 'history' })).search, '')
  assert.equal(
    referenceYear({ from: 'population', year: 1988, query: new URLSearchParams('referenceYear=2026') }),
    1988,
  )
})

test('Bilateral migrant stocks match the diplomatic timeline in each direction and have no interpolated years', () => {
  const atlas = book<StockBook>({ name: 'migration' })
  for (const [id, partner] of [
    ['FRA', 'DEU'],
    ['FRA', 'DZA'],
    ['LBN', 'SYR'],
    ['CHL', 'CHN'],
    ['PER', 'NOR'],
  ]) {
    const profile = stockProfile({ book: atlas, id }),
      reverse = stockProfile({ book: atlas, id: partner })
    for (const [index, year] of atlas.years.entries()) {
      const onMap = pairStock({ atlas, profile, id, partner, index })
      const seen = stocks({ book: profile, partner, year })
      const swapped = stocks({ book: reverse, partner: id, year })
      assert.equal(seen.residents, onMap.origins.count ?? null)
      assert.equal(seen.abroad, onMap.destinations.count ?? null)
      assert.deepEqual(seen, { abroad: swapped.residents, residents: swapped.abroad })
    }
    assert.deepEqual(stocks({ book: profile, partner, year: 2023 }), { abroad: null, residents: null })
  }
})

test('A 2025 Danish move can be inspected with a 2024 stock and an independent 2026 protection selection', () => {
  const data = book<FlowBook>({ name: 'flows' })
  const names = new Map(Object.entries(data.names))
  const id = 'DNK',
    countries = [{ id }, { id: 'SWE' }]
  const query = new URLSearchParams(
    'partner=SWE&year=2000&referenceYear=2004&product=0302&flow=total&movesYear=2025&movesSource=register&moves=departures&movesUnit=share&reportBy=partner&asylumYear=2026&asylumUnit=country&asylumMap=partners&asylumSide=origins&protection=pending',
  )
  const link = read(flowRelationLink({ id, countries, query, year: 2025 }))
  assert.equal(link.searchParams.get('year'), '2025')
  assert(!link.searchParams.has('referenceYear'))
  const again = societyParams({ id, countries, from: 'relations', to: 'migration', query: link.searchParams })
  assert.equal(again.get('year'), '2024')
  assert.equal(again.get('referenceYear'), '2025')
  assert.equal(tradeSelection({ query: again }), '&product=0302&flow=total')
  assert.equal(again.get('asylumUnit'), 'country')
  assert.equal(again.get('asylumMap'), 'partners')
  const moves = annualSettings({ id, query: again, names, book: data })
  assert.equal(moves.year, 2025)
  assert.equal(moves.key, 'outward')
  assert.equal(moves.unit, 'share')
  assert.deepEqual(moves.selected?.[moves.key].values?.[moves.index], [3533, 'r'])
  const asylum = protectionChoice({ id, query: again, known: new Set(names.keys()) })
  assert.deepEqual(asylum, { kind: 'pending', side: 'origins', year: 2026, partner: 'SWE', worldShare: false })
  const invalid = new URLSearchParams(
    'movesYear=2030&movesSource=etc&moves=total&movesUnit=shareover&reportBy=none&asylumYear=1950&asylumSide=bad&asylumMap=off&asylumUnit=all&protection=all',
  )
  assert.equal(societyParams({ from: 'migration', to: 'relations', id, query: invalid }).size, 0)
})
