import test from 'node:test'
import assert from 'node:assert/strict'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import { chapterStart, economyStarts } from '../src/data/atlas/world-start.ts'
import { worldSelection } from '../src/model/atlas-connections.ts'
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

test('a map that opens on a share gives the amount behind it for the same countries, and the arithmetic holds', () => {
  const start = (key: Parameters<typeof chapterStart>[0]['chapter']) => chapterStart({ chapter: key })!
  const starts = {
    water: start('water'), land: start('land'), forests: start('forests'), minerals: start('minerals'), migration: start('migration'), communities: start('communities'),
    profile: economyStarts.profile(), dependencies: economyStarts.dependencies(),
  }
  for (const [key, { unit, values, amount }] of Object.entries(starts)) {
    // Surveys of faith ask different groups of people: a page of the census gives their number where the source does.
    if (key === 'communities') { assert.equal(amount, undefined); continue }
    assert.ok(amount && amount.unit !== '%' && amount.choice[0] !== amount.choice[1] && amount.source.href.startsWith('https://'), key)
    const shared = Object.keys(values).filter((id) => id in amount.values)
    assert.ok(shared.length > 0.95 * Object.keys(values).length, `${key}: ${shared.length}`)
    const { ticks } = amount
    for (const [id, value] of Object.entries(amount.values)) {
      assert.ok(names.has(id) && Number.isFinite(value) && value >= 0, key + ' ' + id)
      if (ticks) assert.ok(value <= ticks.at(-1)!, key + ' leaves its key at ' + id)
      if (unit === '%' && values[id] === 0) assert.equal(value, 0, key + ' ' + id)
    }
  }
  const { land, forests, migration, dependencies } = starts
  // France: 17.9 of 53.9 million hectares under crops; its own share of the land follows from the two.
  assert.ok(Math.abs(land.amount!.values.FRA / (land.values.FRA / 100) - forests.amount!.values.FRA / (forests.values.FRA / 100)) < 1.5)
  assert.ok(migration.amount!.values.USA > migration.amount!.values.QAT && migration.values.QAT > migration.values.USA)
  assert.ok(dependencies.amount!.values.MEX > 1e11 && dependencies.words!.MEX === 'United States')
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
