import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import { makeFinder } from '../src/model/atlas-directory.ts'
import { countryPage, dividesPath, searchPages, worldRows, type Cite } from '../src/model/century/divides.ts'
import { problems, type Dossier } from '../src/model/century/dossier.ts'

const folder = new URL('../src/data/century/countries/', import.meta.url)
const files = readdirSync(folder).filter((file) => file.endsWith('.json'))
const dossiers = files.map((file) => JSON.parse(readFileSync(new URL(file, folder), 'utf8')) as Dossier)
const judged = new Set(['weight', 'arms', 'share', 'tilt', 'playbook', 'threads', 'chance'])

function keysOf({ value }: { value: unknown }): string[] {
  if (Array.isArray(value)) return value.flatMap((item) => keysOf({ value: item }))
  if (value === null || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([key, item]) => [key, ...keysOf({ value: item })])
}

test('Every country file is sound and gives its page: each statement cited, no judgement outside the fold, no possible future', () => {
  const names = new Map(observations.rows.map(({ id, name }) => [id, name]))
  const studied = new Set(dossiers.map(({ iso3 }) => iso3))
  for (const [at, dossier] of dossiers.entries()) {
    const iso3 = files[at].replace('.json', '')
    assert.deepEqual(problems({ dossier: dossier, iso3: iso3 }), [], iso3)
    const { judged: fold, ...page } = countryPage({ dossier: dossier, names: names, studied: studied })

    assert.deepEqual(keysOf({ value: page }).filter((key) => judged.has(key)), [], iso3)
    assert.equal(fold.organizations.length, dossier.actors.length)
    assert.equal(fold.divides.length, dossier.divides.length)
    const shown = JSON.stringify({ ...page, sources: [] })
    for (const thread of dossier.threads) assert.ok(!shown.includes(JSON.stringify(thread.headline)), `${iso3} shows the thread ${thread.id}`)

    const urls = new Set(dossier.sources.map(({ url }) => url))
    const cited = (cites: Cite[], where: string): void => {
      assert.ok(cites.length > 0, `${iso3}: ${where} has no source`)
      for (const cite of cites) assert.ok(urls.has(cite.href) && cite.label !== '' && cite.title !== '', `${iso3}: ${where}`)
    }
    const organizations = new Set(page.organizations.map(({ slug }) => slug))
    for (const divide of page.divides) {
      cited(divide.cites, divide.title)
      for (const side of divide.sides) {
        for (const { slug } of side.organizations) assert.ok(organizations.has(slug), `${iso3}: ${slug} has no row`)
        for (const backer of side.backers) cited(backer.cites, backer.who)
      }
      assert.equal(divide.sides.flatMap((side) => side.backers).length, dossier.divides.find(({ title }) => title === divide.title)!.backers.length)
      for (const { at: place, year, cites } of divide.line.precedents) {
        assert.ok(place >= 0 && place <= 1, `${iso3}: ${year} is off the time line of ${divide.title}`)
        cited(cites, `${divide.title}, ${year}`)
      }
    }
    for (const organization of page.organizations) {
      cited(organization.cites, organization.name)
      if (organization.size !== null) cited(organization.size.cites, `size of ${organization.name}`)
    }
    for (const rival of page.rivals) {
      cited(rival.cites, rival.name)
      assert.notEqual(rival.name, rival.iso3, `${iso3}: ${rival.iso3} has no name`)
    }
    const anchors = ['divides', 'rivals', 'organizations', 'sources', 'judged', ...page.divides.map(({ slug }) => slug), ...[...organizations].map((slug) => 'org-' + slug)]
    assert.equal(new Set(anchors).size, anchors.length, `${iso3}: two parts of the page share an address`)
  }
})

test('The world list and the search open the page of every country with a file', () => {
  const rows = worldRows({ dossiers: dossiers })
  assert.deepEqual(rows.map(({ iso3 }) => iso3).sort(), dossiers.map(({ iso3 }) => iso3).sort())
  assert.ok(rows.every((row, at) => at === 0 || rows[at - 1].rung >= row.rung))
  for (const row of rows) assert.equal(row.rung, Math.max(...dossiers.find(({ iso3 }) => iso3 === row.iso3)!.divides.map(({ rung }) => rung)))

  const countries = observations.rows.map(({ id, name }) => ({ id, name }))
  const find = makeFinder({ section: 'world', id: '', countries: countries, pages: searchPages({ dossiers: dossiers }) })
  const url = new URL('https://doomanalysis.com/world/')
  for (const { iso3 } of dossiers) assert.equal(find({ input: `${countries.find(({ id }) => id === iso3)!.name} divides`, url: url }).items[0].href, dividesPath({ iso3: iso3 }))
  assert.ok(find({ input: 'ELN', url: url }).items.some(({ href }) => href === dividesPath({ iso3: 'COL' })))
  assert.equal(find({ input: 'Lebanon world map of divides', url: url }).items[0].href, '/societies/divides/?country=LBN')
})
