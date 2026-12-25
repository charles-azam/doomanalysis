import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { drops, holderPages, holdersFile, holdersText, type Drops, type Moves, type Ranking } from '../scripts/atlas-holders.ts'
import type { Chain, ChainFact } from '../src/model/chain.ts'
import { subjects } from '../src/model/subjects.ts'
import type { WorldTable } from '../src/model/tables.ts'
import type { MapPlace } from '../src/model/world.ts'

const source = { article: 'Widgetite', revision: 7, date: '2026-01-01' }, makers = { article: 'Widget maker', revision: 8, date: '2026-01-02' }
const url = 'https://en.wikipedia.org/w/index.php?title=Widgetite&oldid=7', makersUrl = 'https://en.wikipedia.org/w/index.php?title=Widget_maker&oldid=8'
const fact = ({ id, value, quote, from }: { id: string; value: number; quote: string; from: ChainFact['source'] }): ChainFact => ({ id: id, label: id, value: value, unit: '%', year: 2025, written: String(value), quote: quote, source: from })

/** A metal read from a table, its makers read from sentences, and a refiner that stands alone. */
const chain: Chain = {
  id: 'materials',
  kind: 'enabler',
  top: 'economy',
  scenario: [],
  nodes: [
    { id: 'economy', name: 'The economy', what: 'Everything made.', needs: ['widgetite', 'makers', 'refining'], holders: [], measures: [], missing: [] },
    { id: 'widgetite', name: 'Widgetite', what: 'A metal.', needs: [], holderLabel: 'world widgetite mine production, 2024', holders: [{ place: 'CHL', share: '0.6', factId: 'mine' }], measures: [], missing: [] },
    {
      id: 'makers',
      name: 'Widget makers',
      what: 'Who turns it into widgets.',
      needs: ['widgetite'],
      holderLabel: 'widgets made in Japan (Japan), widget revenue (companies)',
      holders: [
        { place: 'JPN', share: '0.9', factId: 'mine' },
        { place: 'CHL', who: 'Little Widgets', share: null, factId: 'acme' },
        { place: 'JPN', who: 'Acme Widgets', share: 'acme / 100', factId: 'acme' },
      ],
      measures: [],
      missing: [],
    },
    { id: 'refining', name: 'Refining', what: 'One plant.', needs: ['widgetite'], holderLabel: 'refined widgetite', holders: [{ place: 'CHL', share: '1', factId: 'mine' }], measures: [], missing: [] },
  ],
  facts: [fact({ id: 'mine', value: 60, quote: 'Chile mines 60% of it.', from: source }), fact({ id: 'acme', value: 55.5, quote: 'Acme Widgets has 55.5%, ahead of Little Widgets.', from: makers })],
}
const row = ({ name, iso3, value }: { name: string; iso3: string; value: number }): WorldTable['rows'][number] => ({ name: name, iso3: iso3, value: value, share: value / 21000, quotes: [`${name} | ${value}`] })
const table: WorldTable = {
  spec: { id: 'materials-widgetite', boxes: ['materials/widgetite'], title: 'Widgetite', line: 'Share of world widgetite', source: source, header: 'Country | Mine production', anchor: 'Chile | 12600', form: 'table', name: 0, value: 1, total: 21000, unit: 't a year' },
  total: 21000,
  skipped: [],
  // Fourteen countries, the last one mining nothing.
  rows: [row({ name: 'Chile', iso3: 'CHL', value: 12600 }), row({ name: 'Russian Federation', iso3: 'RUS', value: 4000 }), ...Array.from({ length: 11 }, (_, index) => row({ name: `Country ${index}`, iso3: `C${index}`, value: 200 - index })), row({ name: 'Peru', iso3: 'PER', value: 0 })],
}
const names: Record<string, string> = { CHL: 'Chile', RUS: 'Russia', JPN: 'Japan', PER: 'Peru' }
const placeOf = (iso3: string): MapPlace | undefined => (names[iso3] === undefined ? undefined : { iso3: iso3, numeric: iso3.toLowerCase(), name: names[iso3], point: [0, 0] })
const mockMoves: Moves = {
  '/industries/copper/': [
    { key: 'materials-widgetite', title: 'Who mines widgetite' },
    { key: 'materials-makers', title: 'Who makes widgets', companies: { measure: 'Widget revenue, 2025' } },
  ],
}
const mockDrops: Drops = { 'one holder only': ['materials-refining'] }
const mockPages = ({ moves = mockMoves, drops = mockDrops }: { moves?: Moves; drops?: Drops }): Record<string, Ranking[]> => holderPages({ chains: [chain], tables: [table], placeOf: placeOf, moves: moves, drops: drops })

test('mock chain and table: each ranking lands on its page with its shares, its names and its revision, and no category goes undecided', () => {
  const [mines, companies, ...rest] = mockPages({})['/industries/copper/']
  assert.equal(rest.length, 0)

  // The table: the whole of it up to twelve rows, the largest first, without the country that mines nothing.
  assert.deepEqual({ title: mines.title, measure: mines.measure, unit: mines.unit, sources: mines.sources }, { title: 'Who mines widgetite', measure: 'World widgetite mine production, 2024', unit: 't a year', sources: [{ article: 'Widgetite', url: url, date: '2026-01-01' }] })
  assert.equal(mines.rows.length, 12)
  assert.deepEqual(mines.rows.slice(0, 3), [
    { country: 'Chile', company: null, share: 0.6, value: 12600 },
    { country: 'Russia', company: null, share: 0.1905, value: 4000 },
    { country: 'Country 0', company: null, share: 0.009524, value: 200 },
  ])

  // The sentences: companies only, the one with a share first, and only the article that names them.
  assert.deepEqual(companies, {
    title: 'Who makes widgets',
    measure: 'Widget revenue, 2025',
    unit: null,
    rows: [
      { country: 'Japan', company: 'Acme Widgets', share: 0.555, value: null },
      { country: 'Chile', company: 'Little Widgets', share: null, value: null },
    ],
    sources: [{ article: 'Widget maker', url: makersUrl, date: '2026-01-02' }],
  })

  assert.throws(() => mockPages({ drops: {} }), /materials-refining has no decision/)
  assert.throws(() => mockPages({ drops: { old: ['materials-refining', 'materials-gone'] } }), /materials-gone is no category/)
  assert.throws(() => mockPages({ drops: { twice: ['materials-refining', 'materials-makers'] } }), /materials-makers is decided twice/)
  assert.throws(() => mockPages({ moves: { '/nowhere/': mockMoves['/industries/copper/'] } }), /\/nowhere\/ is no page of a subject/)
  assert.throws(() => mockPages({ moves: { '/industries/copper/': [...mockMoves['/industries/copper/'], { key: 'materials-refining', title: 'Who refines it' }] }, drops: {} }), /fewer than two holders/)
})

test('real file: pages of subjects, shares that fall down each list, revisions of Wikipedia, and the same file when made again', () => {
  const text = readFileSync(holdersFile, 'utf8')
  assert.equal(holdersText(), text)

  const pages = Object.entries(JSON.parse(text) as Record<string, Ranking[]>)
  const hrefs = new Set(subjects.flatMap((subject) => subject.pages.map((page) => page.href)))
  assert.ok(pages.length > 0)
  for (const [href, rankings] of pages) {
    assert.ok(hrefs.has(href), href)
    assert.ok(rankings.length > 0, href)
    for (const { title, measure, rows, sources } of rankings) {
      assert.ok(title !== '' && measure !== '', href)
      assert.ok(rows.length >= 2 && rows.length <= 12, title)
      assert.ok(rows.every((entry) => (entry.company ?? entry.country) !== null), title)
      assert.ok(rows.some((entry) => entry.share !== null), title)
      // A holder without a share comes after those with one.
      const shares = rows.map((entry) => entry.share ?? 0)
      assert.ok(shares.every((share, index) => share >= 0 && share <= 1 && (index === 0 || share <= shares[index - 1])), title)
      assert.ok(shares.reduce((sum, share) => sum + share, 0) < 1.01, title)
      assert.ok(sources.length > 0, title)
      for (const entry of sources) assert.match(entry.url, /^https:\/\/en\.wikipedia\.org\/w\/index\.php\?title=[^&]+&oldid=\d+$/, title)
    }
  }
  // Nothing is both shown and dropped, and every reason drops something.
  assert.ok(Object.entries(drops).every(([why, keys]) => why !== '' && keys.length > 0))
})
