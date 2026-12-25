import test from 'node:test'
import assert from 'node:assert/strict'
import { detailRoutes, routes, routeGroups } from '../src/data/production/index.ts'
import { comparison } from '../src/data/production/compare.ts'
import { productionPrompt } from '../src/model/production-prompt.ts'
import { evidence } from '../src/data/production/evidence.ts'
import { illustrations } from '../src/data/production/figures.ts'
import { subjects } from '../src/model/subjects.ts'
import { citedText, productionGraph } from '../src/data/production/recipe.ts'

// Every page of an industry, and none of the index that compares them.
const slugs = subjects
  .flatMap(({ pages }) => pages.map(({ href }) => href.split('/')))
  .filter(([, part, slug]) => slug && (part === 'industries' || part === 'technologies'))
  .map(([, , slug]) => slug)
test('Every industry and the metals comparison offer multiple detailed production routes', () => {
  assert.deepEqual(Object.keys(routes).sort(), slugs.toSorted())
  for (const [page, list] of Object.entries(routes)) {
    assert.ok(list.length >= 4, page)
    assert.ok(list.reduce((total, route) => total + productionGraph({ route }).length, 0) >= 18, page)
    assert.equal(new Set(list.map((r) => r.name)).size, list.length)
    assert.equal(new Set(list.map((r) => r.id)).size, list.length)
    for (const route of list) {
      const nodes = productionGraph({ route })
      assert.ok(route.steps.length >= 5 && route.focus >= 1 && route.focus <= route.steps.length, route.id)
      assert.equal(nodes.length, new Set(nodes.map((n) => [n.column, n.row].join('/'))).size, route.id)
      assert.equal(route.figures.split(' ').length, route.steps.length)
      for (const [i, { column, row, from, figure }] of nodes.entries()) {
        assert.ok(column > 0 && column <= route.steps.length, route.id)
        if (row === 2) assert.ok(figure && illustrations[figure]?.[0].startsWith('M'), figure)
        for (const prev of from) {
          const before = nodes[prev]
          // Every arrow spans one gutter in landscape and portrait.
          if (before.row === row) assert.equal(before.column, column - 1)
          else {
            assert.equal(before.column, column)
            assert.equal(Math.abs(before.row - row), 1)
          }
        }
        if (row !== 2 && !from.length)
          assert.ok(
            nodes.some((n) => n.from.includes(i)),
            route.id,
          )
      }
      const seen = new Set<number>([0])
      for (let pass = 0; pass < nodes.length; pass++)
        nodes.forEach((node, i) => {
          for (const f of node.from)
            if (seen.has(f) || seen.has(i)) {
              seen.add(i)
              seen.add(f)
            }
        })
      assert.equal(seen.size, nodes.length, route.id)
    }
  }
})
test('The coke route starts from a coking coal mine and the power route from a thermal one', () => {
  const mine = (id: string, step: string) =>
    productionGraph({ route: routes.coal.find((r) => r.id === id)! })
      .find((n) => n.step[0] === step)!
      .step[5].split(' ')
  assert.ok(mine('ovens', 'Coking coal').includes('cokem') && !mine('ovens', 'Coking coal').includes('coalm'))
  assert.ok(mine('steam', 'Coal mine').includes('coalm') && !mine('steam', 'Coal mine').includes('cokem'))
  assert.match(evidence.cokem[1], /Shoal-Creek/)
})
test('Each stage has a mechanism, limit, cited evidence and valid destinations', () => {
  const used = new Set<string>()
  for (const list of Object.values(routes))
    for (const route of list) {
      for (const {
        step: [name, who, output, how, limit, refs, next],
      } of productionGraph({ route })) {
        assert.ok(name && who && output.includes('→') && how.length > 45 && limit.length > 30, route.id + ' / ' + name)
        if (next) assert.ok(slugs.includes(next) || list.some((r) => r.id === next), next)
        const keys = refs.split(' ')
        for (const key of keys) {
          used.add(key)
          assert.ok(evidence[key]?.[0], name + ' / ' + key)
          assert.equal(new URL(evidence[key][1]).protocol, 'https:')
        }
        for (const text of [how, limit]) {
          const spans = citedText({ text })
          for (const { text: part, source } of spans) {
            assert.doesNotMatch(part, /[[\]|]/)
            if (source) assert.ok(keys.includes(source), source)
          }
        }
      }
    }
  assert.deepEqual([...used].sort(), Object.keys(evidence).sort())
})
test('Logic fabrication and packaging require separate suppliers. Soy meal branches at crushing.', () => {
  const nodes = productionGraph({ route: routes.semiconductors[0] })
  const inputs = (stage: string) => nodes.find((n) => n.step[0] === stage)?.from.map((i) => nodes[i].step[0])
  assert.deepEqual(inputs('Wafer fab'), ['Wafers', 'Photomasks', 'Lithography'])
  assert.deepEqual(inputs('Packaging'), ['Wafer fab', 'Stacked memory', 'Substrate'])
  assert.deepEqual(
    routes.semiconductors.map((r) => r.id),
    ['accelerator', 'hbm', 'siliconCarbide', 'wafer'],
  )
  assert.deepEqual(
    routes.agriculture.map((r) => r.id),
    ['wheat', 'rice', 'soy', 'milkLine', 'urea', 'phosphate', 'potash', 'bulk', 'chilled'],
  )
  const beans = productionGraph({ route: routes.agriculture[2] })
  const crusher = beans.findIndex((n) => n.step[0] === 'Crushing')
  assert.deepEqual(
    beans.filter((n) => n.from.includes(crusher)).map((n) => n.step[0]),
    ['Refining', 'Soy meal'],
  )
})

test('Every cross-reference can open another process from that exact step', () => {
  for (const [source, targets] of Object.entries(detailRoutes)) {
    const books = Object.values(routes).filter((book) => book.some((r) => r.id === source))
    assert.ok(books.length, source)
    for (const [label, target] of Object.entries(targets)) {
      const route = books[0].find((r) => r.id === source)!
      assert.equal(productionGraph({ route }).filter((n) => n.step[0] === label).length, 1, source + ' / ' + label)
      assert.ok(
        books.some((book) => book.some((r) => r.id === target)),
        source + ' → ' + target,
      )
    }
  }
})
test('Important plant inputs and separately recovered outputs keep their direction', () => {
  for (const [industry, id, from, to] of [
    ['forestry', 'kraft', 'Washing', 'Black liquor'],
    ['copper', 'secondary', 'Clean scrap', 'Anode casting'],
    ['oil', 'cracking', 'Fractionator', 'Gas separation'],
    ['batteries', 'electrodes', 'Active powder', 'Coating'],
    ['water', 'osmosis', 'Membranes', 'Pressure recovery'],
    ['steel', 'flat-steel', 'Blast furnace', 'Blast furnace slag'],
    ['electricity', 'hvdc', 'Platform', 'Rectifier'],
  ]) {
    const nodes = productionGraph({ route: routes[industry].find((r) => r.id === id)! })
    const dest = nodes.find((n) => n.step[0] === to)
    assert.ok(
      dest?.from.some((index) => nodes[index].step[0] === from),
      industry + ' / ' + from + ' → ' + to,
    )
  }
})

test('Each comparison has one named input and constraint per route including the shared diagrams', () => {
  const ids = new Set(
    Object.values(routes)
      .flat()
      .map((r) => r.id),
  )
  assert.deepEqual(new Set(Object.keys(comparison)), ids)
  for (const [slug, groups] of Object.entries(routeGroups)) {
    assert.ok(Object.keys(groups).length >= 2, slug)
    for (const [key, list] of Object.entries(groups)) assert.ok(key && list.length)
    const lines = routes[slug].map((route) => comparison[route.id])
    assert.equal(new Set(lines.map(([name]) => name)).size, lines.length)
    for (const row of lines) assert.ok(row.length === 3 && row.every((s) => s.trim()))
  }
})
test('A step that cites a coal mine cites one that digs the right grade', () => {
  // COAL TYPE on each mine's own page, read on 23 December 2026.
  const grades: Record<string, string> = {
    'North-Antelope-Rochelle-Mine': 'thermal',
    'Shoal-Creek-Mine': 'coking',
  }
  const cited = new Set<string>()
  for (const route of new Set(Object.values(routes).flat()))
    for (const {
      step: [name, , output, , , refs],
    } of productionGraph({ route }))
      for (const key of refs.split(' ')) {
        const url = new URL(evidence[key][1])
        if (url.hostname !== 'www.peabodyenergy.com') continue
        const mine = url.pathname.split('/').at(-1)!
        const wanted = /coking|coke|metallurgical/i.test(name + ' ' + output) ? 'coking' : 'thermal'
        assert.equal(grades[mine], wanted, route.id + ' / ' + name + ' / ' + mine)
        cited.add(mine)
      }
  assert.deepEqual([...cited].sort(), Object.keys(grades).sort())
})
test('Copper contents at Lünen are those of the plant description', () => {
  // Pages 6 and 9 give 75–85% for black copper. Page 6 gives about 99% for anodes, but only inside
  // the flowsheet, which a text search of the PDF misses. The 2024 statement repeats it on page 68.
  // Its page 44, with 99.5%, describes Hamburg and stays off this route.
  const nodes = productionGraph({ route: routes.copper.find((r) => r.id === 'secondary')! })
  const figures = nodes.flatMap(({ step: [name, , , how] }) =>
    citedText({ text: how })
      .filter((span) => span.source)
      .map((span) => [name, span.text, span.source]),
  )
  assert.ok(nodes.every(({ step }) => !step[5].split(' ').includes('curef')))
  assert.deepEqual(figures, [
    ['Lance furnace', '75–85% copper', 'cuf'],
    ['Converter', '95% copper', 'cuf'],
    ['Anode casting', 'about 99% copper', 'cuf'],
  ])
})
test('The question can be copied with references and no location or user query', () => {
  const ask = productionPrompt({
    path: '/industries/steel/?country=FRA#other',
    step: 'make-arc-2',
    route: 'Electric arc furnace',
    stage: 'Melting',
    change: 'Scrap → molten steel',
    mechanism: 'Electricity',
    constraint: 'Scrap chemistry',
    sources: ['https://worldsteel.org/', 'https://worldsteel.org/'],
    related: ['Blast furnace', 'Direct reduction'],
  })
  assert.match(ask, /https:\/\/doomanalysis.com\/industries\/steel\/#make-arc-2/)
  assert.doesNotMatch(ask, /country|FRA|#other/)
  assert.match(ask, /Blast furnace, Direct reduction/)
  assert.match(ask, /Scrap chemistry/)
  assert.equal(ask.split('worldsteel.org').length, 2)
})
