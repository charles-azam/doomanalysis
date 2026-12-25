import assert from 'node:assert/strict'
import test from 'node:test'
import { book } from '../src/data/atlas/society/books.ts'
import crimeData from '../src/data/century/origins-crime.json' with { type: 'json' }
import workData from '../src/data/century/origins-work.json' with { type: 'json' }
import type { StockBook } from '../src/model/society/migration.ts'
import {
  axes,
  bySize,
  lanes,
  measures,
  median,
  sameOriginView,
  shownOrigins,
  type CrimeFile,
  type WorkFile,
} from '../src/model/society/same-origin.ts'

const crime = crimeData as CrimeFile
const work = workData as unknown as WorkFile
const stock = book<StockBook>({ name: 'migration' })
const view = sameOriginView({ crime, work, stock })
// Sources a reader cannot check, or that repeat what an official page says. None may come back.
const refused = ['dnk-chart', 'dnk-plovsing', 'uil', 'euronews']

test('Every dot has a source of its own, never a second-hand one', () => {
  const listed = [...crime.sources, ...work.sources]
  assert.ok(listed.every(({ id, kind }) => !refused.includes(id) && !/second/i.test(kind ?? '')))
  const known = new Set([...crime.sources.map(({ url }) => url), ...work.sources.map(({ address }) => address)])
  for (const { name, url } of [...view.sources, view.money.source, view.life.source]) {
    assert.ok(name !== '' && new URL(url).protocol === 'https:' && known.has(url), url)
  }
  for (const measure of measures) {
    const hosts = view.hosts[measure].map(({ id }) => id)
    assert.equal(new Set(view.hosts[measure].map(({ code }) => code)).size, hosts.length)
    for (const { id } of view.origins) {
      const row = view.dots[measure][id]
      assert.ok(row.length >= 3, `${measure} ${id}`)
      assert.equal(new Set(row.map(({ host }) => host)).size, row.length, `${measure} ${id}: two dots for a host`)
      for (const dot of row) assert.ok(view.sources[dot.source] && hosts.includes(dot.host) && dot.host !== id, `${measure} ${id}`)
    }
  }
})

test('Ratios and rates of crime are those of the full data, and a ratio is its rate over that of the host', () => {
  const used = { CHE: 'che-even', NOR: 'nor-2021-first', FIN: 'fin-even', NLD: 'nld-even-first', DEU: 'deu-2024', USA: 'usa-natives' }
  const before = { CHE: 'che-raw', NOR: 'nor-2021-first', FIN: 'fin-raw', NLD: 'nld-raw-first', DEU: 'deu-2024', USA: '' }
  assert.deepEqual(view.hosts.crime.map(({ id }) => id), Object.keys(used))
  const figures = ({ id, origin }: { id: string; origin: string }) =>
    crimeData.series.find((series) => series.id === id)?.figures.find((figure) => 'origin' in figure && figure.origin === origin) as
      | { ratio: number; rate?: number; people?: number; expected?: number }
      | undefined
  let count = 0
  for (const [origin, row] of Object.entries(view.dots.crime)) {
    for (const { host, value, rate, people } of row) {
      const full = figures({ id: used[host as keyof typeof used], origin })!
      assert.equal(value, full.ratio, `${host} ${origin}`)
      assert.equal(people, full.people)
      assert.equal(rate, figures({ id: before[host as keyof typeof used], origin })?.rate)
      if (full.people != null && full.expected != null) assert.ok(Math.abs(full.people / full.expected / value - 1) < 0.01, `${host} ${origin}`)
      count += 1
    }
  }
  for (const id of ['nor-2021-first', 'deu-2024']) {
    const { referenceRate, figures: rows } = crimeData.series.find((series) => series.id === id)! as unknown as {
      referenceRate: number
      figures: { rate: number; ratio: number }[]
    }
    for (const { rate, ratio } of rows) assert.ok(Math.abs(rate / referenceRate / ratio - 1) < 0.01, id)
  }
  assert.ok(count >= 130)
  // The note says that most of every group is neither suspected, charged nor convicted in a year.
  const rates = Object.values(view.dots.crime).flatMap((row) => row.map(({ rate }) => rate ?? 0))
  assert.equal(view.highest.rate, Math.max(...rates))
  assert.ok(view.highest.rate < 500)
  // It also calls the highest group men, as the German figures are.
  assert.equal(view.highest.host, 'DEU')
  assert.deepEqual([view.life.host, view.life.group], [19, 52])
})

test('Gaps in work are the published share of the group less that of the host, of the same sex, ages and year', () => {
  const ages: Record<string, string> = { DNK: '20-64', FIN: '20-64', NOR: '20-64', SWE: '20-64', NLD: '25-64', GBR: '16-64' }
  for (const sex of ['men', 'women'] as const) {
    for (const [origin, row] of Object.entries(view.dots[sex])) {
      for (const { host, value, rate, source } of row) {
        const { rate: here, years } = view.hosts[sex].find(({ id }) => id === host)!
        assert.ok(Math.abs(rate! - here! - value) < 0.051, `${host} ${origin}`)
        const found = work.tables.filter(
          (table) =>
            table.host === host &&
            table.measure === 'employment' &&
            table.ages === ages[host] &&
            String(table.year) === years &&
            work.sources.find(({ id }) => id === table.source)!.address === view.sources[source].url,
        )
        const cell = ({ generation, id }: { generation: string; id: string }) =>
          found
            .filter((table) => table.generation === generation)
            .flatMap(({ rows }) => rows.filter(([name, who, stay, reason]) => name === id && who === sex && stay == null && reason == null))
            .map((cells) => cells[4])
        assert.deepEqual(cell({ generation: 'born abroad', id: origin }), [rate], `${host} ${origin} ${sex}`)
        const local = cell({ generation: 'no migrant background', id: 'none' })
        if (local.length > 0) assert.deepEqual(local, [here])
      }
    }
  }
})

test('The origins are the largest groups, taken in order of size and by no other rule', () => {
  assert.equal(view.origins.length, shownOrigins)
  const order = bySize({ stock })
  const places = view.origins.map(({ id }) => order.indexOf(id))
  assert.deepEqual(places, [...places].sort((a, b) => a - b))
  // Larger groups are absent only where fewer than three hosts publish a figure. OTH is the rest of the world.
  const last = places.at(-1)!
  const shown = new Set(view.origins.map(({ id }) => id))
  const absent = order.slice(0, last).filter((id) => !shown.has(id))
  assert.deepEqual(absent.sort(), ['EST', 'FIN', 'LTU', 'MEX', 'OTH'])
  assert.ok(Object.values(view.dots).every((rows) => Object.keys(rows).length === shownOrigins))
})

test('Danish finances are those of table B2, and the file stays small', () => {
  const table = (measure: string, generation: string) =>
    work.tables.find((row) => row.source === 'dk-b2' && row.measure === measure && row.generation === generation)!.rows
  const both = 'born abroad and born here'
  assert.equal(view.money.local, table('net contribution', 'no migrant background')[0][4])
  // The three groups of countries, which add up the others, are left out.
  assert.equal(view.money.rows.length, table('net contribution', both).length - 3)
  for (const { id, value, people } of view.money.rows) {
    assert.equal(value, table('net contribution', both).find(([name]) => name === id)![4], id)
    assert.equal(people, table('people', both).find(([name]) => name === id)![4], id)
    assert.ok(people > 5000)
  }
  assert.ok(JSON.stringify(view).length < 40_000)
})

test('Marks in one lane never touch, and stand where their figures are', () => {
  const at = [10, 12, 40, 41, 42, 90]
  const lane = lanes({ at, width: 20 })
  at.forEach((x, i) => at.forEach((y, j) => assert.ok(i === j || lane[i] !== lane[j] || Math.abs(x - y) >= 20)))
  assert.deepEqual(lanes({ at: [0, 50, 100], width: 20 }), [0, 0, 0])
  const { position } = axes.ratio
  assert.ok(Math.abs(position(4) - position(2) - (position(1) - position(0.5))) < 1e-9)
  for (const measure of measures) {
    const axis = measure === 'crime' ? axes.ratio : axes.gap
    const values = Object.values(view.dots[measure]).flatMap((row) => row.map(({ value }) => value))
    // One figure lies off the scale and stands at its edge: 0.04, Bulgaria in the United States.
    const off = values.filter((value) => axis.position(value) === 0 || axis.position(value) === 1)
    assert.deepEqual(off, measure === 'crime' ? [0.04] : [], measure)
  }
  assert.equal(median({ values: [3, 1, 2, 10] }), 2.5)
})
