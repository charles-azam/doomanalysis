import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { atlasCategories } from '../src/model/atlas.ts'
import type { Chain } from '../src/model/chain.ts'
import { chainTableSpecs, readTable, reportingYears, type TableSpec, type WorldTable } from '../src/model/tables.ts'
import { countryCode, placeOf } from '../src/data/places.ts'

/** A mock article as the cache writes it: a table whose header spans two lines, then a list of companies with a table of their countries. */
const article = [
  'Widgetite is a metal.',
  '== Production ==',
  'Country | Mine production | Reserves',
  '2024 | 2023 | ',
  'World total | 20,000 | 19,000 | 100,000',
  'Chile (OPEC+) | 12,000 | 11,500 | 40,000',
  'Peru[a] | 4,000 | 4,100 | 9,000',
  'Congo (Kinshasa) | 3,000 | 2,000 | —',
  'European Union | 500 | 400 | 1,000',
  'Bolivia | — | — | 21,000',
  'Production fell in 2023.',
  '== Makers ==',
  'Name | Based in | Notes',
  'Acme Widgets | Chile | The largest.',
  'Widget Works | Japan | ',
  '== Largest makers ==',
  'By revenue in 2025:',
  '- Acme Widgets – 50%',
  '- Widget Works – 40%',
  '- Other makers – 10%',
  'Note: shares are rounded.',
].join('\n')
const source = { article: 'Widgetite', revision: 7, date: '2026-01-01' }

const mock: Chain = {
  id: 'materials',
  kind: 'enabler',
  top: 'economy',
  scenario: [],
  nodes: [
    { id: 'economy', name: 'The economy', what: 'Everything made.', needs: ['widgetite', 'makers'], holders: [], measures: [], missing: [] },
    {
      id: 'widgetite',
      name: 'Widgetite',
      what: 'A metal.',
      needs: [],
      holderLabel: 'world widgetite mine production, 2024',
      holders: [{ place: 'CHL', share: 'mine_chile / mine_world', factId: 'mine_chile' }],
      measures: [],
      missing: [],
    },
    {
      id: 'makers',
      name: 'Widget makers',
      what: 'Who turns it into widgets.',
      needs: ['widgetite'],
      holderLabel: 'widget revenue, 2025',
      holders: [{ place: 'CHL', who: 'Acme Widgets', share: 'acme / 100', factId: 'acme' }],
      measures: [],
      missing: [],
    },
  ],
  facts: [
    { id: 'mine_chile', label: 'Widgetite mine production of Chile', value: 12000, unit: 't', year: 2024, written: '12,000', quote: 'Chile (OPEC+) | 12,000 | 11,500 | 40,000', header: 'Country | Mine production | Reserves 2024 | 2023', source: source },
    { id: 'mine_world', label: 'World widgetite mine production', value: 20000, unit: 't', year: 2024, written: '20,000', quote: 'World total | 20,000 | 19,000 | 100,000', header: 'Country | Mine production | Reserves 2024 | 2023', source: source },
    { id: 'acme', label: 'Acme share of widget revenue', value: 50, unit: '%', year: 2025, written: '50%', quote: 'Acme Widgets – 50%', source: source },
  ],
}

const iso3Of = (name: string): string | null => countryCode({ name: name })

test('mock article: a box quoted from one row gets its whole table, a list of companies gets its countries, the world page shows each once', () => {
  // The spec comes from the chain: the holder's column, the figure's column, the world total.
  const { specs, missed } = chainTableSpecs({ chains: [mock], iso3Of: iso3Of })
  assert.deepEqual(missed, [])
  assert.equal(specs.length, 1)
  assert.deepEqual({ boxes: specs[0].boxes, name: specs[0].name, value: specs[0].value, total: specs[0].total }, { boxes: ['materials/widgetite'], name: 0, value: 1, total: 20000 })

  // Every country row is read, notes and footnote marks dropped; the world row and the European Union are no countries.
  const mine = readTable({ text: article, spec: specs[0], iso3Of: iso3Of })
  assert.deepEqual(
    mine.rows.map((row) => [row.name, row.iso3, row.value, Number(row.share.toFixed(2))]),
    [
      ['Chile', 'CHL', 12000, 0.6],
      ['Peru', 'PER', 4000, 0.2],
      ['DR Congo', 'COD', 3000, 0.15],
    ],
  )
  assert.deepEqual(mine.skipped, ['World total | 20,000 | 19,000 | 100,000', 'European Union | 500 | 400 | 1,000'])

  // A list of companies takes each company's country from a table of the same article.
  const makers: TableSpec = {
    id: 'materials-makers',
    boxes: ['materials/makers'],
    title: 'Widget makers',
    line: 'Share of widget revenue, 2025',
    source: source,
    header: '== Largest makers ==',
    form: 'list',
    name: 0,
    value: 0,
    total: 100,
    unit: '% of revenue',
    placesFrom: { header: 'Name | Based in | Notes', name: 0, place: 1 },
  }
  const companies = readTable({ text: article, spec: makers, iso3Of: iso3Of })
  assert.deepEqual(
    companies.rows.map((row) => [row.name, row.iso3, row.share]),
    [
      ['Acme Widgets', 'CHL', 0.5],
      ['Widget Works', 'JPN', 0.4],
      ['Other makers', null, 0.1],
    ],
  )

  // Counting rows: two plants in Chile, one written "Country, City", and one in Japan.
  const plants: TableSpec = { ...makers, id: 'plants', form: 'table', header: 'Name | Based in | Notes', placesFrom: undefined, name: 1, value: 'count', total: 'sum' }
  const counted = readTable({ text: article.replace('Widget Works | Japan | ', 'Widget Works | Japan | \nWidget Works | Chile, Santiago | New.'), spec: plants, iso3Of: iso3Of })
  assert.deepEqual(
    counted.rows.map((row) => [row.name, row.value, Number(row.share.toFixed(2))]),
    [
      ['Chile', 2, 0.67],
      ['Japan', 1, 0.33],
    ],
  )

  // A table whose last column is "Year" gives every row its own year. Other tables carry none.
  const dated = readTable({
    text: 'Widgets by country\nCountry | Widgets | Year\nChile | 900 | 2024\nPeru | 700 | 2025[2]\nJapan | 100 | 2022/24\nNorway | 50 | n/a',
    spec: { ...specs[0], anchor: undefined, header: 'Country | Widgets | Year', total: 'sum' },
    iso3Of: iso3Of,
  })
  assert.deepEqual(
    dated.rows.map((row) => [row.iso3, row.year]),
    [
      ['CHL', '2024'],
      ['PER', '2025'],
      ['JPN', '2022/24'],
      ['NOR', undefined],
    ],
  )
  assert.ok(mine.rows.every((row) => !('year' in row)))
  assert.deepEqual(reportingYears({ rows: dated.rows }), [2022, 2024, 2025])
  const mixed = atlasCategories({ chains: [mock], tables: [{ ...mine, rows: dated.rows }], placeOf: (iso3) => placeOf({ iso3: iso3 }) })
  assert.equal(mixed[0].line, "Share of world widgetite mine production, 2024 · each country's latest year, 2022–2025")

  // The world page: the table under its box with the box's own words; the company list replaces the sentence that quotes it.
  const categories = atlasCategories({ chains: [mock], tables: [mine, companies], placeOf: (iso3) => placeOf({ iso3: iso3 }) })
  assert.deepEqual(
    categories.map((category) => [category.key, category.title, category.line, category.rows.length, Number(category.rest.toFixed(2))]),
    [
      ['materials-widgetite', 'Widgetite', 'Share of world widgetite mine production, 2024', 3, 0.05],
      ['materials-makers', 'Widget makers', 'Share of widget revenue, 2025', 3, 0],
    ],
  )
  const acme = categories[1].rows[0]
  assert.deepEqual([acme.name, acme.country, acme.numeric], ['Acme Widgets', 'Chile', '152'])
})

test('real data: every table on the world page is read whole and adds up', () => {
  const { tables } = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'src', 'data', 'world', 'tables.json'), 'utf8')) as { tables: WorldTable[] }
  const chainDir = join(import.meta.dirname, '..', 'src', 'data', 'chains')
  const boxes = new Set(
    readdirSync(chainDir)
      .filter((name) => name.endsWith('.json'))
      .flatMap((name) => (JSON.parse(readFileSync(join(chainDir, name), 'utf8')) as Chain).nodes.map((node) => `${name.replace('.json', '')}/${node.id}`)),
  )
  assert.ok(tables.length >= 30, `${tables.length} tables`)
  for (const table of tables) {
    assert.ok(table.rows.length >= 2, `${table.spec.id}: ${table.rows.length} rows`)
    for (const box of table.spec.boxes) assert.ok(boxes.has(box), `${table.spec.id}: no box ${box}`)
    const total = table.rows.reduce((sum, row) => sum + row.share, 0)
    // Rows read whole add up to the world total; Wikipedia's own rows and total may differ by a few percent (nuclear: 103.5%).
    assert.ok(total <= 1.05, `${table.spec.id}: the shares add up to ${total}`)
    for (const row of table.rows) assert.ok(row.quotes.length > 0 && row.value >= 0, `${table.spec.id}: ${row.name}`)
  }
})
