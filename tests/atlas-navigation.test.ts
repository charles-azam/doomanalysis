import test from 'node:test'
import assert from 'node:assert/strict'
import { atlasSections, type AtlasLocation } from '../src/model/atlas-navigation.ts'
import { worldSelection } from '../src/model/atlas-connections.ts'
import { atlasDestination, atlasLink } from '../src/model/atlas-present.ts'
import type { Economy } from '../src/data/atlas/metrics.ts'

const countries = ['FRA', 'DEU', 'CHN'].map((id) => ({ id }))
const base = 'https://doomanalysis.com'
const links = (location: AtlasLocation) =>
  Object.fromEntries(atlasSections(location).map(({ key, href }) => [key, href]))

test('the world overview has four sections and never supplies a default country', () => {
  const overview = atlasSections({ id: '', year: 2025, compare: 'DEU' })
  assert.deepEqual(
    overview.map(({ title, href }) => [title, href]),
    [
      ['Statistics', '/world/'],
      ['Economy', '/economy/'],
      ['Planet', '/planet/'],
      ['Societies', '/societies/'],
    ],
  )
})

test('the selected country, location, comparison and year travel only to compatible sections', () => {
  assert.deepEqual(links({ id: 'FRA', year: 2022, compare: 'CHN', where: '&lat=45&lon=2' }), {
    world: '/world/?country=FRA&compare=CHN&year=2022',
    economy: '/economy/?country=FRA&partner=CHN',
    planet: '/planet/?country=FRA&lat=45&lon=2&year=2022',
    societies: '/societies/?country=FRA&lat=45&lon=2&partner=CHN&year=2022',
  })
  assert.equal(links({ id: 'FRA', year: 1960 }).world, '/world/?country=FRA&year=1960')
  assert.equal(links({ id: 'FRA', year: 1959 }).world, '/world/?country=FRA')
  const future = links({ id: 'DEU', year: 2026, compare: 'DEU' })
  assert.equal(future.economy, '/economy/?country=DEU')
  assert.equal(future.world, '/world/?country=DEU')
  assert.equal(future.societies, '/societies/?country=DEU')
})

test('a bilateral comparison carries the partner and keeps a separate roll-call peer out of the pair', () => {
  for (const chapter of ['migration', 'relations', 'population'] as const) {
    const query = new URLSearchParams('country=FRA&partner=DEU&rollPeer=CHN')
    const statistics = worldSelection({ chapter, query, id: 'FRA', countries })
    const targets = links({ id: 'FRA', year: 2024, statistics })
    assert.equal(targets.world, '/world/?country=FRA&compare=DEU&year=2024')
    assert.equal(targets.economy, '/economy/?country=FRA&partner=DEU')
    assert.equal(targets.planet, '/planet/?country=FRA&year=2024')
    query.set('partner', 'XYZ')
    assert.equal(worldSelection({ chapter, query, id: 'FRA', countries }), '')
  }
})

test('returning to the global map clears the country and keeps the selected indicator and year', () => {
  const url = new URL('/world/?country=FRA&metric=SP.POP.TOTL&year=2018#profile', base)
  const map = atlasLink({ url, map: true, id: '' })
  assert.equal(map.href, base + '/world/?metric=SP.POP.TOTL&year=2018')
  assert.deepEqual(atlasDestination({ url: map, places: new Map<string, Economy>() }), { id: '', map: true })
})
