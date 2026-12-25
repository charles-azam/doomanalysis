import test from 'node:test'
import assert from 'node:assert/strict'
import { centuryPages, mainSection, sections, futurePages } from '../src/model/site-navigation.ts'
import { atlasSections } from '../src/model/atlas-navigation.ts'
import { sectors, sectorPath } from '../src/model/sector.ts'
import { sectors as markets } from '../src/data/atlas/industries.ts'
import { industryGroups } from '../src/data/atlas/industry-index.ts'
import { makeFinder } from '../src/model/atlas-directory.ts'
import { offered } from '../src/components/century/opened.ts'
import { searchBooks } from '../src/components/century/shelf.ts'
import { writtenBooks } from '../src/model/century/published.ts'

test('Main navigation is stable, with the full atlas and the forecasts one level down', () => {
  assert.deepEqual(sections.map((s) => [s.title, s.href]), [
    ['World', '/world/'],
    ['Industries', '/industries/'],
    ['Futures', '/'],
    ['Century', '/century/'],
  ])
  assert.equal(mainSection({ page: 'world' }), 'world')
  assert.equal(mainSection({ page: 'industries' }), 'industries')
  for (const { key } of futurePages) assert.equal(mainSection({ page: key }), 'futures')
  assert.equal(atlasSections({ id: '' }).find((s) => s.title === 'Economy')?.href, '/economy/')
})

test('Every industry sheet has a single place in the index, including the original Robotics address', () => {
  const sheets = new Set([...Object.keys(sectors), ...markets.map((m) => m.slug), 'energy', 'oil', 'robotics', 'defense', 'housing'])
  sheets.delete('steel-copper') // A comparison beside the market leaders table.
  const entries = Object.values(industryGroups).flat()
  assert.deepEqual(entries.map(([, slug]) => slug).sort(), [...sheets].sort())
  assert.equal(industryGroups.Technology[0][1], 'robotics')
  assert.equal(sectorPath('robotics', 'FRA'), '/technologies/robotics/')
})

test('Search finds the written histories by who tells them, and the pages of the century by what one does there', () => {
  const countries = [{ id: 'GBR', name: 'United Kingdom' }, { id: 'CHL', name: 'Chile' }], url = new URL('https://doomanalysis.com/world/'), books = searchBooks({ written: offered() })
  const find = makeFinder({ section: 'world', countries: countries, id: '', books: books }), first = (input: string): string | undefined => find({ input: input, url: url }).items[0]?.href
  assert.equal(books.length, writtenBooks().length)
  for (const { title, href } of books) assert.equal(first(title), href, title)
  const lighthouse = find({ input: 'lighthouse', url: url }).items[0]
  assert.deepEqual([lighthouse.title, lighthouse.href, lighthouse.label], ['All Lights Correct', '/century/future/1968/?short', 'The night book of lighthouse keepers in Stornoway, Scotland'])
  assert.equal(first('football'), '/century/future/366/', 'a short book opens in full')
  assert.ok(find({ input: 'playful', url: url }).items.some((item) => item.href === '/century/future/366/'))
  for (const page of centuryPages.filter((page) => page.title !== 'Method')) assert.equal(first(page.title), page.href, page.title)
  assert.equal(first('game'), '/century/2000/')
  assert.equal(first('my life'), '/century/you/')
  // A country's own statistics come before the story that is set there.
  const chile = find({ input: 'Chile', url: url }).items
  assert.ok(chile[0].key !== 'century' && chile.some((item) => item.title === 'The Evening Nobody Was Out'))
  assert.equal(first('Chile telephone exchange'), '/century/future/1093/')
})

test('Search crosses sections without attaching selected countries to global pages', () => {
  const countries = [{ id: 'FRA', name: 'France' }]
  for (const section of ['futures', 'industry', 'world'] as const) {
    const id = section === 'futures' ? '' : 'FRA'
    const url = new URL('https://doomanalysis.com/' + (id ? '?country=FRA' : ''))
    const find = makeFinder({ section, countries, id })
    const first = (input: string) => find({ input, url }).items[0]?.href
    assert.equal(first('Economy'), '/economy/' + url.search)
    assert.equal(first('Robotics'), '/technologies/robotics/')
    assert.equal(first('France defense'), '/industries/defense/?country=FRA')
    assert.equal(first('Housing'), '/industries/housing/' + url.search)
    assert.equal(first('France housing'), '/industries/housing/?country=FRA')
    assert.equal(first('France steel'), '/industries/steel/?country=FRA')
    assert.equal(first('France medicine'), '/industries/medicine/?country=FRA')
    assert.equal(first('vaccines'), '/industries/medicine/' + (id ? '?country=FRA' : ''))
    for (const { title, href } of futurePages) assert.equal(first(title), href, title)
    assert.equal(first('Futures'), '/')
    assert.ok(!find({ input: 'France', url }).items.some((item) => item.key === 'futures'))
  }
})
