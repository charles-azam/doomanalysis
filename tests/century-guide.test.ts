import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { figure, figures, written } from '../scripts/century/guide-figures.ts'
import { fill, misplaced, wrong } from '../scripts/century/guide.ts'
import { assumed, missing, steps, type Origin } from '../src/data/century/method.ts'
import { fixed, remaining } from '../src/model/century/limits.ts'
import type { Replay } from '../src/model/century/replay.ts'

test('Every number of the engine guide is the one of the files and the code', () => {
  // A guide in small: one number that is right, one that is old, one that no file holds yet, an empty table.
  const files: Record<string, string> = { countries: '177', 'growth:1': '1.9', table: '| a |\n|---|\n| 1 |' }
  const text = ['There are <!--=countries-->177<!--/--> countries.', 'They grow by <!--=growth:1-->2.4<!--/-->%, then <!--=later-->3<!--/-->.', '', '<!--=table-->', '', '<!--/-->', ''].join('\n')
  const first = fill({ text: text, figureOf: ({ key }) => files[key] ?? null })
  assert.equal(first.text, ['There are <!--=countries-->177<!--/--> countries.', 'They grow by <!--=growth:1-->1.9<!--/-->%, then <!--=later-->…<!--/-->.', '', '<!--=table-->', '', '| a |', '|---|', '| 1 |', '', '<!--/-->', ''].join('\n'))
  assert.deepEqual(first.stale.map(({ key, line, had }) => [key, line, had]), [['growth:1', 2, '2.4'], ['later', 2, '3'], ['table', 4, '']])
  assert.deepEqual(first.missing, ['later'])
  assert.deepEqual(fill({ text: first.text, figureOf: ({ key }) => files[key] ?? null }).stale, [], 'a second run changes nothing')

  // Marks that a reader would see, or that would turn the text after them into HTML.
  assert.deepEqual(misplaced({ text: first.text }), [])
  assert.equal(misplaced({ text: '<!--=countries-->177<!--/--> countries' }).length, 1)
  assert.equal(misplaced({ text: '- <!--=countries-->177<!--/--> countries' }).length, 1)
  assert.equal(misplaced({ text: 'It is `x + <!--=countries-->177<!--/-->`.' }).length, 1)
  assert.equal(misplaced({ text: 'It is <!--=law-->`x + 177`<!--/--> and `y`.' }).length, 0)
  assert.equal(misplaced({ text: '    x + <!--=countries-->177<!--/-->' }).length, 1)

  assert.deepEqual(['', ':2', ':%', ':%1', ':p1', ':$', ':y', ':+3', ':-2'].map((form) => written({ value: 1234.5678, form: form.slice(1) })), ['1,234.6', '1,234.57', '123,460%', '123,456.8%', '123,456.8', '$1,234.6', '1234.5678', '+1,234.568', '−1,234.57'])

  // The guide itself. After a new result file: node --experimental-strip-types scripts/century/guide.ts
  assert.deepEqual(wrong(), [])

  // Tables hold together: every row has as many cells as its head.
  for (const [name, make] of Object.entries(figures)) {
    const rows = (make() ?? '').split('\n').filter((row) => row.startsWith('|'))
    assert.ok(rows.every((row) => row.replaceAll('\\|', '').split('|').length === rows[0].split('|').length), `${name} has a row of another length`)
  }

  assert.ok(readFileSync('src/pages/method/details.astro', 'utf8').includes("replace(/<!--.*?-->/gs, '')"), 'the method page takes the marks out')
})

/** A sentence that lost a figure: a stop or a comma after a space or a colon, an empty pair of brackets, a sign without its number. */
const lostFigure = /\s[.,;](?:\s|$)|[:(,–$]\s*[.,;)]|\(\s*\)|\s%/
test('No mark is left empty, and no sentence of the method page ends where a figure should stand', () => {
  for (const file of ['research/century/engine.md', 'research/century/next.md', 'src/data/century/method.ts', 'src/model/century/limits.ts']) {
    // A mark may hold nothing only where its figure is a sentence that has nothing to say.
    const empty = [...readFileSync(file, 'utf8').matchAll(/<!--=([^>]+?)-->\s*<!--\/-->/g)].map(([, key]) => key).filter((key) => figure({ key: key }) !== '')
    assert.deepEqual(empty, [], `${file}: run scripts/century/guide.ts`)
  }
  assert.match('expected before today’s AI: . What AI adds', lostFigure)
  for (const text of ['about 1.4 (0.9–3.5), 2.5 °C', 'the first: one, two.', 'in 1.4% of futures, and more']) assert.doesNotMatch(text, lostFigure)
  for (const text of [...assumed, ...missing, ...fixed, ...remaining].flatMap((line) => Object.values(line)).filter((value) => typeof value === 'string')) assert.doesNotMatch(text, lostFigure)
})

/** Where the code of the engine shows each origin that the page claims for a block of the year: the text has to stand in that block, or in a function it calls (`calls`). */
type Evidence = { calls?: string[] } & Partial<Record<Origin, string>>
const shown: Record<string, Evidence> = {
  Technology: { judged: 'technology.thinking' },
  'World economy': { counted: 'rates.growth', published: 'harvest.spread', judged: 'tuned.jumps' },
  'Scarce goods': { counted: 'good.sellersAt', published: 'squeeze', judged: '(judged)' },
  Disasters: { published: 'hazard.yearly', judged: 'judged.engineeredPandemic' },
  'Every country’s state': { counted: 'look({ c: c' },
  'Conflicts inside': { counted: 'rules.onset.base', published: 'strainOf(', judged: 'c.cast.tilt.civilWar' },
  'States at war': { calls: ['fightBetween', 'callAllies'], counted: 'pairRates.weights', published: "draws.uniform('ally joins'", judged: 'judged.taiwan' },
  'Coups and votes': { calls: ['govern'], counted: 'rules.coup.base', published: 'Marx, Pons and Rollet', judged: 'tilt.coup' },
  'What groups do': { calls: ['act'], judged: 'divide.rung' },
  'AI out of control': { published: 'judged.lossOfControl', judged: 'judged.misuse' },
  Lives: { counted: 'rates.moves', published: "number('refugees-per-war-death'", judged: 'Judged.' },
  'Stories and dates': { calls: ['keepDates', 'tell'], published: 'setup.scheduled', judged: 'thread.' },
}
/** What the code must hold (`has`), or must not name anywhere (`lacks`), for a sentence of the page to be true. */
const held: Record<string, { has?: string[]; lacks?: RegExp }> = {
  'AI by the end of 2027': { has: ['judged && !dated ? assumedYear'] },
  'How societies answer': { has: ['const harm = harms[response]', '** contagion[response]'] },
  'Crises that feed each other': { has: ['links.startToCoup * near(c.lastStart)', 'entry.income -= scar', '* put[stages[c.at]] * spreads'] },
  'Catching up': { has: ['let catching = from < 2025'] },
  Debt: { has: ["draws.uniform('debt', c.at, year)", '* failing)'] },
  'Russia and its neighbours in NATO': { has: ['facingRussia.has(pair.b.iso3)'] },
  'The industry of Europe': { has: ['year <= industry.until'] },
  'Lost living conditions': { has: ['Math.log(10) - c.mu) / c.spread', 'sheltered[response] + c.gdp'] },
  'Clean power': { has: ["cleanYear = 2043 + 6 * draws.normal('clean year'", 'CHN: cleanOf(year + 8)'] },
  'Long-run growth': { has: ["draws.pick('growth source', 0, 0, tuned.outlooks", 'past = (year - 2031) / 10'] },
  Births: { has: ['settle: number'] },
  'A nuclear power’s promise': { has: ['A halving is judged.'] },
  'The United States': { has: ["friend.iso3 === 'TWN' ? 0.4"] },
  'Nuclear use': { has: ['judged!.nuclearUse * carried * share'] },
  'A war between China and the United States': { has: ["drawn('trade-lost-to-great-war'"] },
  'The richest countries': { has: ['Taken for all by judgment'] },
  Elections: { has: ['c.cast.election'] },
  'A survey of who feels safe': { has: ['free = clamp(entry.libdem / 0.2, 0, 1)'] },
  Immigration: { has: ["drawn('conflict-per-arrivals'", 'dilution({ came: c.beyond', 'share * hosting.homicides[k]'] },
  'Whose view of AI is right': { has: ["readings[Math.floor(draws.uniform('reading', 0, 0) * readings.length)]"] },
  'The country files': { has: ['leans: lean, cap: mostStarts })', 'putBackOn({ values: chances.map((chance, at) => own(chance * tilts[at], at))', 'leans: countries.map((c) => (c.cast?.tilt.coup ?? 1) * shaken[c.at])', 'Math.log(c.cast?.tilt.growth ?? 1) * 0.012'] },
  'Armed groups fighting each other, and violence against civilians': { lacks: /non-state|one-sided/i },
  'Far allies': { has: ['countries.filter((c) => c.nuclear && c.iso3 !== against && reach.has(c.iso3)', 'if (away(friend, pair) || safe(pair, side)) return', 'strength[side] >= 5 * strength[1 - side]'] },
  'Causes that move together': { has: ["drawn('conflict-per-degree'", "number('harvest-spread'"] },
  'Extreme heat': { has: ['clamp((c.heat - 15) / 5, 0, 1)'] },
  Metals: { lacks: /lithium|cobalt|nickel/i },
  'Drugs that stop working against germs': { lacks: /resistan|antibiotic/i },
  'Tipping points of the climate': { has: ['each degree above two costs half as much again (judged)'], lacks: /tipping/i },
  'Sellers of oil': { has: ['What that money paid for at home is left out.'] },
  Inequality: { lacks: /\bgini\b|inequality/i },
  'People shut out of power': { lacks: /\.shut (?:[-+*/]?=) / },
  'Trade and finance': { has: ['setup.goods.goods', "drawn('trade-lost-to-great-war'"], lacks: /interest rate|creditor/i },
  'Rivers, rain and cities': { has: ["draws.tails('harvest', 0, year, 5)"], lacks: /rainfall|river|urban/i },
  'Net zero': { has: ['const land = ', 'const landEnds = '] },
  Borders: { has: ["pairOf.get('CHN-TWN')"], lacks: /countries\.(?:push|splice)\(/ },
  Policies: { lacks: /carbon tax|carbon price/i },
}

test('Every origin and every sentence of the method page has its place in the engine', () => {
  const engine = readFileSync('src/model/century/engine.ts', 'utf8')
  const from = (text: string, start: string, end: RegExp): string => { const at = text.indexOf(start); assert.ok(at >= 0, `the engine no longer holds “${start}”`); const rest = text.slice(at + start.length), stop = rest.search(end); return stop < 0 ? rest : rest.slice(0, stop) }
  const called = (name: string): string => from(engine, `  function ${name}(`, /\n {2}(?:function|const|\/\*\*)/)
  assert.deepEqual(steps.map((step) => step.name), Object.keys(shown))
  for (const [k, step] of steps.entries()) {
    const { calls = [], ...claims } = shown[step.name], block = from(engine, `\n    // ${k + 1}. `, k + 1 === steps.length ? /\n {2}}/ : new RegExp(`\n    // ${k + 2}\\. `)), text = [block, ...calls.map(called)].join('\n')
    for (const name of calls) assert.ok([block, ...calls.map(called)].some((code) => code.includes(`${name}(`)), `${step.name} calls ${name}`)
    assert.deepEqual([...step.from].sort(), Object.keys(claims).sort(), `${step.name}: the origins claimed`)
    for (const [origin, line] of Object.entries(claims)) assert.ok(text.includes(line), `${step.name}: nothing there is ${origin}, “${line}” is gone`)
  }

  assert.deepEqual([...assumed, ...missing].map((entry) => entry.head), Object.keys(held))
  for (const [head, { has = [], lacks }] of Object.entries(held)) {
    for (const line of has) assert.ok(engine.includes(line), `${head}: “${line}” is no longer in the engine`)
    assert.ok(lacks === undefined || !lacks.test(engine), `${head}: the engine now names it`)
  }

  // Numbers are written by the script, never typed, in digits or in words. The last year of a century is a name.
  const source = readFileSync('src/data/century/method.ts', 'utf8'), typedIn = [...source.slice(source.indexOf('export const assumed'), source.indexOf('/** Taken from research/century/earlier-work.md')).matchAll(/text: '(.*?)'(?:,| \})/g)].map(([, text]) => text.replace(/<!--=.+?-->.*?<!--\/-->|\b2100\b/g, ''))
  assert.equal(typedIn.length, assumed.length + missing.length)
  for (const text of typedIn) assert.doesNotMatch(text, /\d|\b(?:three|four|five|six|seven|eight|nine|ten|twenty|hundred|thousand|half|twice|halves)\b/i)
  for (const entry of [...assumed, ...missing, ...fixed, ...remaining].flatMap((line) => Object.values(line)).filter((value) => typeof value === 'string')) assert.ok(!entry.includes('<!--') && !entry.includes('…'), entry)

  // What the past starts are said not to test, they do not test.
  const met = ['replay', 'fresh'].some((name) => { const { starts } = JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as Replay; return Object.values(starts).some((score) => score.paths.some((path) => path.id === 'energy')) })
  assert.equal(remaining.some((limit) => limit.text.startsWith('The account of energy, clean power, warming')), !met, 'the starts in the past now meet the record of energy: say so in limits.ts')
})
