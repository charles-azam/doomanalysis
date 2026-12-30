import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { industryNames, otherNames } from '../src/data/atlas/directory.ts'
import { sectors as markets } from '../src/data/atlas/industries.ts'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import { makeFinder } from '../src/model/atlas-directory.ts'
import { chapterPath, published } from '../src/model/atlas-sections.ts'
import { pageTitle, tabTitle } from '../src/model/page-title.ts'
import { sectorName, sectorPath, sectors as industries } from '../src/model/sector.ts'
import { futurePages, sectionAt, sections } from '../src/model/site-navigation.ts'
import { subjectAt, subjects } from '../src/model/subjects.ts'
import { offered } from '../src/components/century/opened.ts'
import { searchBooks } from '../src/components/century/shelf.ts'
import { writtenBooks } from '../src/model/century/published.ts'

const pages = subjects.flatMap((subject) => subject.pages)

/** Tests of what a hand has written wait for the next history: the twenty of the engine before 26 December 2026 told other futures. */
const skip = writtenBooks().length === 0 ? 'no history is written by hand for the futures of today' : false

test('The menu has three words, and every page of the future and of today stands under its own', () => {
  assert.deepEqual(sections.map(({ title, href }) => [title, href]), [
    ['The future', '/'],
    ['The world today', '/today/'],
    ['Method', '/method/'],
  ])
  for (const { key, href } of sections) assert.equal(sectionAt({ path: href }), key)
  for (const { href } of futurePages) assert.equal(sectionAt({ path: href }), 'future', href)
  for (const { href } of [...pages, { href: '/world/' }, { href: '/countries/brazil/' }]) assert.equal(sectionAt({ path: href }), 'today', href)
  assert.equal(sectionAt({ path: '/404/' }), undefined)
})

test('Every page of the list of subjects exists, stands there once and gives its name to the page itself', () => {
  assert.equal(new Set(pages.map(({ href }) => href)).size, pages.length)
  const chapters = new Set(published.map((key) => chapterPath({ key })))
  const sheets = [...Object.keys(industries), ...markets.map(({ slug }) => slug), 'energy', 'oil', 'robotics', 'defense', 'housing']
  const built = new Set([...chapters, ...sheets.map((slug) => sectorPath(slug, 'WLD')), '/economy/', '/economy/profile/', '/economy/dependencies/', '/industries/'])
  // Nothing is missing from the list, and nothing in it is missing from the site.
  assert.deepEqual(pages.map(({ href }) => href).toSorted(), [...built].toSorted())
  for (const [part, file] of [
    ['/planet/', 'planet/[...topic]'],
    ['/societies/', 'societies/[...topic]'],
    ['/societies/divides/', 'societies/divides/index'],
    ['/economy/', 'economy'],
    ['/economy/profile/', 'economy/[section]'],
    ['/industries/', 'industries/index'],
    ['/industries/steel/', 'industries/[slug]'],
    ['/industries/defense/', 'industries/defense'],
    ['/industries/housing/', 'industries/housing'],
    ['/technologies/robotics/', 'technologies/robotics'],
  ])
    assert.ok(built.has(part) && existsSync('src/pages/' + file + '.astro'), part)
  for (const { subject, page } of pages.map(({ href }) => subjectAt({ path: href })!)) {
    const main = page === subject.pages[0]
    assert.equal(pageTitle({ path: page.href }), main ? subject.title : page.title)
    assert.equal(tabTitle({ path: page.href }), main ? subject.title : page.title + ' · ' + subject.title)
  }
  // The data of an industry carries the same name as its page.
  for (const [slug, { name }] of Object.entries(industries)) assert.equal(name, sectorName(slug), slug)
  for (const { slug, name } of markets) assert.equal(name, sectorName(slug), slug)
  assert.equal(sectorName('unknown'), undefined)
  assert.equal(sectorPath('robotics', 'CHN'), '/technologies/robotics/')
  assert.equal(sectorPath('steel', 'CHN'), '/industries/steel/?country=CHN')
})

test('The old menus and the old index of industries are gone from the pages', () => {
  for (const file of ['src/layouts/AtlasPage.astro', 'src/components/AtlasMenu.tsx', 'src/components/SectorPage.astro', 'src/components/EnergyPage.astro', 'src/pages/industries/index.astro', 'src/pages/industries/[slug].astro', 'src/pages/industries/defense.astro', 'src/pages/industries/housing.astro', 'src/pages/technologies/robotics.astro'])
    assert.doesNotMatch(readFileSync(file, 'utf8'), /All industries|atlas-books|atlas-chapters|industry-index/, file)
})

test('Search finds every page by its title and by the names it had before, from anywhere', () => {
  const url = new URL('https://doomanalysis.com/'), countries = observations.rows
  for (const section of ['future', 'industry', 'world'] as const) {
    const find = makeFinder({ section, countries, id: '' }), first = (input: string) => find({ input, url }).items[0]
    for (const { href } of pages) assert.equal(new URL(first(pageTitle({ path: href })).href, url).pathname, href, section + ' ' + href)
    for (const [key, names] of Object.entries(otherNames)) for (const name of names) assert.equal(first(name)?.key, key, section + ' ' + name)
    for (const [slug, names = []] of Object.entries(industryNames))
      for (const name of names) assert.equal(first(name)?.href, slug ? sectorPath(slug, 'WLD') : '/industries/', section + ' ' + name)
  }
})

test('Search finds the written histories by who tells them, and the pages of the century by what one does there', { skip: skip }, () => {
  const countries = [{ id: 'GBR', name: 'United Kingdom' }, { id: 'CHL', name: 'Chile' }], url = new URL('https://doomanalysis.com/world/'), books = searchBooks({ written: offered() })
  const find = makeFinder({ section: 'world', countries: countries, id: '', books: books }), first = (input: string): string | undefined => find({ input: input, url: url }).items[0]?.href
  assert.equal(books.length, writtenBooks().length)
  for (const { title, href } of books) assert.equal(first(title), href, title)
  const lighthouse = find({ input: 'lighthouse', url: url }).items[0]
  assert.deepEqual([lighthouse.title, lighthouse.href, lighthouse.label], ['All Lights Correct', '/century/future/1968/?short', 'The night book of lighthouse keepers in Stornoway, Scotland'])
  assert.equal(first('football'), '/century/future/366/', 'a short book opens in full')
  assert.ok(find({ input: 'playful', url: url }).items.some((item) => item.href === '/century/future/366/'))
  for (const page of futurePages) assert.equal(first(page.title), page.href, page.title)
  assert.equal(first('game'), '/century/2000/')
  assert.equal(first('my life'), '/century/you/')
  // A country's own statistics come before the story that is set there.
  const chile = find({ input: 'Chile', url: url }).items
  assert.ok(chile[0].key !== 'future' && chile.some((item) => item.title === 'The Evening Nobody Was Out'))
  assert.equal(first('Chile telephone exchange'), '/century/future/1093/')
})

test('Search crosses sections without attaching selected countries to global pages', () => {
  const countries = [{ id: 'FRA', name: 'France' }]
  for (const section of ['future', 'industry', 'world'] as const) {
    const id = section === 'future' ? '' : 'FRA'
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
    for (const { title, href } of [...sections, ...futurePages]) assert.equal(first(title), href, title)
  }
})
