import test from 'node:test'
import assert from 'node:assert/strict'
import { mainSection, sections, futurePages } from '../src/model/site-navigation.ts'
import { atlasSections } from '../src/model/atlas-navigation.ts'
import { sectors, sectorPath } from '../src/model/sector.ts'
import { sectors as markets } from '../src/data/atlas/industries.ts'
import { industryGroups } from '../src/data/atlas/industry-index.ts'
import { makeFinder } from '../src/model/atlas-directory.ts'

test('Main navigation is stable, with the full atlas and the forecasts one level down', () => {
  assert.deepEqual(sections.map((s) => [s.title, s.href]), [
    ['World', '/world/'],
    ['Industries', '/industries/'],
    ['Futures', '/'],
  ])
  assert.equal(mainSection({ page: 'world' }), 'world')
  assert.equal(mainSection({ page: 'industries' }), 'industries')
  for (const { key } of futurePages) assert.equal(mainSection({ page: key }), 'futures')
  assert.equal(atlasSections({ id: '' }).find((s) => s.title === 'Economy')?.href, '/economy/')
})

test('Every industry sheet has a single place in the index, including the original Robotics address', () => {
  const sheets = new Set([...Object.keys(sectors), ...markets.map((m) => m.slug), 'energy', 'oil', 'robotics', 'defense'])
  sheets.delete('steel-copper') // A comparison beside the market leaders table.
  const entries = Object.values(industryGroups).flat()
  assert.deepEqual(entries.map(([, slug]) => slug).sort(), [...sheets].sort())
  assert.equal(industryGroups.Technology[0][1], 'robotics')
  assert.equal(sectorPath('robotics', 'FRA'), '/technologies/robotics/')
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
    assert.equal(first('France steel'), '/industries/steel/?country=FRA')
    for (const { title, href } of futurePages) assert.equal(first(title), href, title)
    assert.equal(first('Futures'), '/')
    assert.ok(!find({ input: 'France', url }).items.some((item) => item.key === 'futures'))
  }
})
