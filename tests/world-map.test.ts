import assert from 'node:assert/strict'
import { test } from 'node:test'
import { join, readArchive, seriesFile } from '../src/data/atlas/history.ts'
import { edges as chosen, pastAndFuture, senses } from '../src/data/atlas/measures.ts'
import { metrics } from '../src/data/atlas/metrics.ts'
import { aheadFileOf, mapPlaces } from '../src/data/atlas/world-map.ts'
import { nations } from '../src/data/century/nations.ts'
import { absolute, isRate, rateSaid, sidesOf, wordsOf } from '../src/model/atlas-units.ts'
import { colorIn, edgesOf, noFigure, round, stepsOf } from '../src/model/map-steps.ts'
import { linesOf, openingYear, pointIn, rankedIn, recentIn, sheetOfAhead, sheetOfSeries, type AheadFile, type Sheet } from '../src/model/world-map.ts'

const archive = readArchive({ path: 'src/data/atlas/history.json.gz' }), joined = join({ archive: archive })
const sheetOf = (code: string): Sheet => sheetOfSeries({ file: seriesFile({ code: code, archive: archive, joined: joined }) })
/** The classes a reader sees for a statistic, and the class of a country in the year the map opens on. */
function mapOf(code: string) {
  const sheet = sheetOf(code), year = openingYear({ sheet: sheet }), carried = pastAndFuture.find((entry) => entry.code === code)
  const edges = carried?.edges ?? chosen[code] ?? edgesOf({ values: recentIn({ sheet: sheet }), rate: isRate({ code: code }) }), steps = stepsOf({ edges: edges, sense: senses[code] ?? 'more' })
  const valueOf = (id: string): number | undefined => pointIn({ sheet: sheet, id: id, year: year })?.value
  return { sheet: sheet, year: year, edges: edges, steps: steps, valueOf: valueOf, classOf: (id: string): number => steps.findIndex(({ color }) => color === colorIn({ steps: steps, value: valueOf(id) })) }
}

test('mock figures: the map opens on the last full year, ranks a year, keeps gaps and tells the simulated part from the record', () => {
  const file: AheadFile = { code: 'life', from: 2023, past: { AAA: [50, 60, 70], BBB: [80, 81, 82] }, years: [2030, 2035], ahead: { AAA: [[65, 72, 80], [66, 75, 84]], BBB: [[80, 83, 86], [79, 84, 88]] } }
  const sheet = sheetOfAhead({ file: file })
  assert.deepEqual([sheet.years, sheet.until, openingYear({ sheet: sheet })], [[2023, 2024, 2025, 2030, 2035], 2025, 2025])
  assert.deepEqual(pointIn({ sheet: sheet, id: 'AAA', year: 2030 }), { year: 2030, value: 72, low: 65, high: 80 })
  assert.deepEqual(rankedIn({ sheet: sheet, year: 2023 }), [{ id: 'BBB', value: 80 }, { id: 'AAA', value: 50 }])
  const { past, ahead } = linesOf({ points: sheet.values.get('AAA')!, until: sheet.until })
  assert.deepEqual([past.map((line) => line.map(({ year }) => year)), ahead.map(({ year }) => year)], [[[2023, 2024, 2025]], [2025, 2030, 2035]], 'the simulated line starts where the record ends')

  // A release with one country only is not the year a reader is shown first, and a gap of many years breaks the line.
  const measured = sheetOfSeries({ file: { code: 'X', firstYear: 2000, lastYear: 2010, values: { AAA: [1, null, 3, null, null, null, null, null, 9, 9, 10], BBB: [5, null, null, null, null, null, null, null, 6, 7, null] }, sources: ['https://data.worldbank.org/indicator/X'] } })
  assert.deepEqual(measured.sources, ['https://data.worldbank.org/indicator/X'])
  assert.deepEqual([measured.years, openingYear({ sheet: measured })], [[2000, 2002, 2008, 2009, 2010], 2009])
  assert.equal(pointIn({ sheet: measured, id: 'BBB', year: 2010 }), undefined)
  assert.deepEqual(linesOf({ points: measured.values.get('AAA')!, until: 2010 }), { past: [[{ year: 2000, value: 1 }, { year: 2002, value: 3 }], [{ year: 2008, value: 9 }, { year: 2009, value: 9 }, { year: 2010, value: 10 }]], ahead: [] })

  assert.deepEqual([0, 0.0123, 34, 740, 8200, -3].map((value) => round({ value: value })), [0, 0.01, 20, 500, 10_000, -2])
  // The year in which China has not reported yet is not the one a reader is shown first, however many others have.
  const late = sheetOfSeries({ file: { code: 'X', firstYear: 2000, lastYear: 2002, values: { CHN: [4, 5, null], AAA: [1, 2, 3], BBB: [1, 2, 3], CCC: [1, 2, 3], DDD: [1, 2, 3], EEE: [1, 2, 3] }, sources: [] } })
  assert.equal(openingYear({ sheet: late }), 2001)
  assert.deepEqual(recentIn({ sheet: late }).toSorted(), [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 4, 5])

  const better = stepsOf({ edges: [60, 70, 75, 80], sense: 'better' }), worse = stepsOf({ edges: [60, 70, 75, 80], sense: 'worse' })
  assert.equal(better.length, 5)
  assert.deepEqual(better.map(({ color }) => color), worse.map(({ color }) => color).reverse())
  assert.deepEqual([59.9, 60, 85, null].map((value) => colorIn({ steps: better, value: value })), [better[0].color, better[1].color, better[4].color, noFigure])
})

test('mock figures: amounts that are many times apart get round classes up to the top, and those on both sides of zero the same edges on each side', () => {
  const amounts = Array.from({ length: 150 }, (_, at) => 10 ** (6 + (at * 7) / 150)), edges = edgesOf({ values: amounts, rate: false })
  assert.equal(edges.length, 7)
  assert.ok(edges.every((edge, at) => /^[1235]e\+\d+$/.test(edge.toExponential()) && (at === 0 || edge >= 2 * edges[at - 1])), String(edges))
  assert.ok(edges[6] >= Math.max(...amounts) / 10, 'the last class holds the few largest only')
  assert.ok(edgesOf({ values: amounts, rate: true }).length <= 4, 'a rate needs fewer')
  const steps = stepsOf({ edges: edges, sense: 'more' })
  assert.equal(new Set(steps.map(({ color }) => color)).size, 8)

  const flows = [...amounts.map((value) => -value), ...amounts], sides = edgesOf({ values: flows, rate: false })
  assert.deepEqual(sides, sides.map((edge) => 0 - edge).reverse())
  assert.ok(sides.includes(0) && sides.length === 7)
  const signed = stepsOf({ edges: sides, sense: 'more' })
  assert.equal(new Set(signed.map(({ color }) => color)).size, 8)
  assert.notEqual(colorIn({ steps: signed, value: -1 }), colorIn({ steps: signed, value: 1 }))
})

test('Every statistic of the map, in shares and in amounts, has classes that tell countries apart in the year it opens on', () => {
  for (const code of [...Object.keys(senses), ...Object.keys(chosen)]) assert.ok(metrics.some(([key]) => key === code), code)
  for (const code of [...metrics.map(([key]) => key as string), ...Object.values(absolute).map((pair) => pair.code)]) {
    const { sheet, year, edges, steps } = mapOf(code), latest = rankedIn({ sheet: sheet, year: year })
    assert.ok(edges.length >= 3 && edges.length <= 7 && edges.every((edge, at) => at === 0 || edge > edges[at - 1]), `${code}: ${edges}`)
    assert.equal(new Set(steps.map(({ color }) => color)).size, steps.length, code)
    const counts = steps.map((step) => latest.filter(({ value }) => colorIn({ steps: steps, value: value }) === step.color).length)
    assert.ok(Math.max(...counts) < 0.8 * latest.length, `${code}: ${counts} at ${edges}`)
    // Surveys of a few countries a year leave the largest ones to other years.
    if (latest.length >= 40) assert.ok(counts.at(-1)! > 0, `${code}: nobody in the last class, ${edges}`)
  }
})

test('China, the United States, Germany, France and Poland are told apart by what they make, and France never looks like China in an amount many times larger', () => {
  const manufacturing = mapOf('NV.IND.MANF.CD')
  assert.equal(new Set(['CHN', 'USA', 'DEU', 'FRA', 'POL'].map(manufacturing.classOf)).size, 5)
  assert.ok(manufacturing.classOf('CHN') === 7 && manufacturing.classOf('DEU') === manufacturing.classOf('JPN'))
  const amounts = [...new Set([...metrics.map(([key]) => key as string).filter((code) => !isRate({ code: code })), ...Object.values(absolute).map((pair) => pair.code)])]
  let apart = 0
  for (const code of amounts) {
    const { year, valueOf, classOf } = mapOf(code), china = valueOf('CHN'), france = valueOf('FRA')
    if (china === undefined || france === undefined || Math.sign(china) !== Math.sign(france)) continue
    const times = Math.abs(china) / Math.abs(france)
    if (Math.max(times, 1 / times) < 5) continue
    apart++
    assert.notEqual(classOf('CHN'), classOf('FRA'), `${code} in ${year}: ${china} and ${france}`)
  }
  assert.ok(apart >= 25, `${apart} amounts`)
  // Of the years the map opens on, none lacks one of the largest countries for being late.
  for (const code of ['NV.IND.MANF.CD', 'NE.EXP.GNFS.CD', 'NY.GDP.MKTP.CD', 'SP.POP.TOTL']) for (const id of ['CHN', 'IND', 'USA']) assert.ok(mapOf(code).valueOf(id) !== undefined, `${code} ${id}`)
})

test('Every share and every rate gives its amount too, unless the data has none', () => {
  // A price change, births, a score of opinion or of law, a concentration in the air, seats, and births to women aged 15 to 19: the data has no total for any of them.
  const without = ['FP.CPI.TOTL.ZG', 'SP.DYN.TFRT.IN', 'WHR', 'EN.ATM.PM25.MC.M3', 'GD_WBL_OVL_LAW', 'SG.GEN.PARL.ZS', 'SP.ADO.TFRT']
  assert.deepEqual(metrics.map(([code]) => code as string).filter((code) => isRate({ code: code }) && sidesOf({ code: code }) === undefined), without)
  for (const [code] of metrics) {
    const sides = sidesOf({ code: code })
    if (sides === undefined) continue
    assert.ok(sides.rate.code !== sides.amount.code && isRate({ code: sides.rate.code }) && !isRate({ code: sides.amount.code }), code)
    assert.deepEqual(sidesOf({ code: sides.amount.code }), sidesOf({ code: sidesOf({ code: sides.amount.code })!.rate.code }), `${code}: the two words lead back to each other`)
    assert.notEqual(wordsOf(sides.rate), wordsOf(sides.amount), code)
  }
  const food = sidesOf({ code: 'TX.VAL.FOOD.ZS.UN' })!
  assert.deepEqual([wordsOf(food.rate), wordsOf(food.amount), food.amount.worked], ['% of exports', 'dollars', true])
  // The amount is the share of the exports of that country in that year, and nothing where one of the two is missing.
  const share = sheetOf('TX.VAL.FOOD.ZS.UN'), dollars = sheetOf(food.amount.code), exports = joined.supplement
  assert.equal(dollars.sources.length, 2)
  let checked = 0
  for (const [id, points] of share.values) for (const { year, value } of points) {
    const all = exports[id]['TX.VAL.MRCH.CD.WT']?.[year - 1960], found = pointIn({ sheet: dollars, id: id, year: year })?.value
    if (all == null) assert.equal(found, undefined, `${id} ${year}`)
    else { checked++; assert.ok(Math.abs(found! - (value * all) / 100) <= 1e-6 * all, `${id} ${year}`) }
  }
  assert.ok(checked > 5000, String(checked))
  assert.deepEqual([9.4, 0, 0.0000051].map((value) => rateSaid({ value: value, ...food.rate })), ['9.4%', '0%', '<0.01%'])
})

test('The three figures that run to 2100 hold every simulated country, and every place of the map has a name', () => {
  for (const { code, edges } of pastAndFuture) {
    const file = aheadFileOf({ code: code }), sheet = sheetOfAhead({ file: file })
    assert.equal(edges.length, code === 'people' ? 7 : 4)
    // People are counted in the same classes on record as in the futures.
    if (code === 'people') assert.deepEqual(chosen['SP.POP.TOTL'], edges)
    assert.deepEqual([sheet.values.size, sheet.years[0], sheet.until, sheet.years.at(-1), openingYear({ sheet: sheet })], [nations.length, 1960, 2026, 2100, 2026])
    for (const [iso3, points] of sheet.values) for (const { year, value, low = value, high = value } of points) assert.ok(value > 0 && low <= value && value <= high, `${iso3} ${code} ${year}`)
  }
  assert.equal(new Set(mapPlaces.map(({ id }) => id)).size, mapPlaces.length)
  assert.equal(mapPlaces.filter(({ path }) => path !== undefined).length, nations.length, 'each simulated country leads to its page')
  for (const { id, name, numeric } of mapPlaces) assert.ok(name.length > 0 && numeric.length > 0, id)
})
