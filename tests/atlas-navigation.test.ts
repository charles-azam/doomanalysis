import test from 'node:test'
import assert from 'node:assert/strict'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import type { Economy } from '../src/data/atlas/metrics.ts'
import { chapterStart, economyStarts } from '../src/data/atlas/world-start.ts'
import { worldSelection } from '../src/model/atlas-connections.ts'
import { atlasDestination, atlasLink } from '../src/model/atlas-present.ts'
import { chapterPath, chapterTitle, placeInUrl, published } from '../src/model/atlas-sections.ts'
import { carried } from '../src/model/carried.ts'
import { pageTitle } from '../src/model/page-title.ts'
import { quickCountries, quickLinks } from '../src/model/world-start.ts'

const base = 'https://doomanalysis.com'
const countries = observations.rows.map(({ id, name, numeric }) => ({ id, name, numeric }))
const names = new Set(countries.map(({ id }) => id))
const at = (address: string) => new URL(address, base)

test('no chapter has a default country: without one, or with a wrong one, only the study of Lebanon names a place', () => {
  for (const key of published) {
    const path = chapterPath({ key })
    const place = (query: string) => placeInUrl({ url: at(path + query), countries, key })
    for (const query of ['', '?country=', '?country=XXX', '?country=france', '?partner=FRA'])
      assert.equal(place(query), key === 'lebanon' ? 'LBN' : '', path + query)
    assert.equal(place('?country=CHN'), key === 'lebanon' ? 'LBN' : 'CHN')
    assert.equal(chapterTitle(key), pageTitle({ path }))
  }
})

test('every page of a country opens on a world map with a title, a unit, a year, a source and most countries', () => {
  // The page of divides has a map of its own, and the study of Lebanon is about one country.
  const maps = published.filter((key) => key !== 'divides' && key !== 'lebanon').map((key) => [key, chapterStart({ chapter: key })] as const)
  const starts = [...maps, ...Object.entries(economyStarts).map(([key, start]) => [key, start()] as const)]
  assert.equal(starts.length, published.length - 2 + 3)
  for (const [key, start] of starts) {
    assert.ok(start, key)
    assert.ok(start.title && start.unit && /\d{4}/.test(start.when), key)
    assert.ok(start.source.label && start.source.href.startsWith('https://'), key)
    const ground = key === 'climate' || key === 'exposure'
    const values = Object.entries(start.values)
    assert.ok(ground ? values.length === 0 : values.length >= 160, key + ' ' + values.length)
    for (const [id, value] of values) assert.ok(names.has(id) && Number.isFinite(value), key + ' ' + id)
    for (const id of Object.keys(start.words ?? {})) assert.ok(id in start.values, key + ' ' + id)
    const { ticks } = start
    if (ticks) {
      assert.deepEqual(ticks, ticks.toSorted((a, b) => a - b), key)
      assert.ok(values.every(([, value]) => value >= ticks[0] && value <= ticks.at(-1)!), key + ' leaves its key')
    }
  }
})

test('the quick links are the same for every reader, and only those the page has', () => {
  assert.deepEqual(quickLinks({ countries }).map(({ id }) => id), [...quickCountries])
  assert.deepEqual(quickLinks({ countries }).map(({ name }) => name), ['United States', 'China', 'India', 'Nigeria', 'Brazil'])
  assert.deepEqual(quickLinks({ countries: [{ id: 'FRA' }, { id: 'CHN' }] }), [{ id: 'CHN' }])
})

test('the country goes with the reader to the next subject, and the partner only between pages that show a pair', () => {
  const next = (from: string, to: string) => carried({ from: at(from), to: at(to) }).href.slice(base.length)
  assert.equal(next('/planet/?country=CHN&lat=45&lon=2', '/planet/water/'), '/planet/water/?country=CHN')
  assert.equal(next('/planet/', '/planet/water/?country=CHN'), '/planet/water/')
  const pairs = ['/societies/', '/societies/migration/', '/societies/relations/', '/economy/']
  for (const from of pairs)
    for (const to of pairs) {
      assert.equal(next(from + '?country=USA&partner=CHN&year=2004', to), to + '?country=USA&partner=CHN')
      assert.equal(next(from + '?country=USA', to + '?country=USA&partner=CHN'), to + '?country=USA')
      assert.equal(next(from + '?partner=CHN', to), to)
    }
  assert.equal(next('/societies/divides/chn/', '/societies/'), '/societies/?country=CHN')
  assert.equal(next('/societies/divides/', '/societies/'), '/societies/')
  assert.equal(next('/economy/?country=USA&partner=CHN', '/economy/dependencies/'), '/economy/dependencies/?country=USA')
  assert.equal(next('/planet/?country=USA&partner=CHN', '/economy/'), '/economy/?country=USA')
})

test('a bilateral comparison carries the partner to the statistics and keeps a separate roll-call peer out of the pair', () => {
  for (const chapter of ['migration', 'relations', 'population'] as const) {
    const query = new URLSearchParams('country=FRA&partner=DEU&rollPeer=CHN')
    assert.equal(new URLSearchParams(worldSelection({ chapter, query, id: 'FRA', countries })).get('compare'), 'DEU')
    query.set('partner', 'XYZ')
    assert.equal(worldSelection({ chapter, query, id: 'FRA', countries }), '')
  }
})

test('returning to the global map clears the country and keeps the selected indicator and year', () => {
  const url = at('/world/?country=FRA&metric=SP.POP.TOTL&year=2018#profile')
  const map = atlasLink({ url, map: true, id: '' })
  assert.equal(map.href, base + '/world/?metric=SP.POP.TOTL&year=2018')
  assert.deepEqual(atlasDestination({ url: map, places: new Map<string, Economy>() }), { id: '', map: true })
})
