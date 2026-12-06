import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { combine, forms, saidTo, stateText, type Question } from '../src/model/ask.ts'
import { causeLevels, missingAnswers, splitLevels, toAnswers } from '../src/model/assemble.ts'
import { chainIds, chainProblems, evaluate, formulaNames, weakestFirst, type Chain } from '../src/model/chain.ts'
import { buildModel, summarize } from '../src/model/futures.ts'
import { layout } from '../src/model/schema.ts'
import { htmlToText } from '../src/model/wikitext.ts'
import { formatMeasure, formatPercent, holderMarks, largestHolders, rankFigure, worldThings } from '../src/model/world.ts'
import { isoCodes, placeOf } from '../src/data/places.ts'
import { plan } from '../src/data/plan.ts'
import { questions } from '../src/data/questions.ts'
import { mockStored } from './fixtures/mock-answers.ts'

/** A mock article as Wikipedia serves it: a sentence with a reference mark, a table, and a source section. */
const html = `<div class="mw-parser-output"><p>The world mined <b>20&nbsp;million</b> tonnes of widgetite in 2024.<sup class="reference">[1]</sup> A robot holds 2 kg of it.</p>
<h2>Production</h2><table><caption>Mine production, 2024</caption><tbody><tr><th>Country</th><th>Tonnes</th></tr><tr><td>Chile</td><td>12,000,000</td></tr><tr><td>Peru</td><td>4,000,000</td></tr></tbody></table>
<ul><li>Reserves are 400 million tonnes.</li></ul><h2>References</h2><p>Smith 2024, 99 million.</p></div>`
const text = htmlToText({ html: html })
const source = { article: 'Widgetite', revision: 7, date: '2026-01-01' }

const mock: Chain = {
  id: 'materials',
  kind: 'enabler',
  top: 'economy',
  scenario: [{ id: 'robots', label: 'One billion robots', value: 1e9, unit: 'robots' }],
  nodes: [
    { id: 'economy', name: 'The economy', what: 'Everything made.', needs: ['widgetite', 'refining'], holders: [], measures: [], missing: [] },
    {
      id: 'widgetite',
      name: 'Widgetite',
      what: 'A metal.',
      needs: [],
      holderLabel: 'world mine production in 2024',
      holders: [
        { place: 'PER', share: 'mine_peru / mine_world', factId: 'mine_peru' },
        { place: 'CHL', share: 'mine_chile / mine_world', factId: 'mine_chile' },
      ],
      measures: [
        { kind: 'years', label: "Reserves at today's production", formula: 'reserves / mine_world' },
        { kind: 'need', label: 'A billion robots against a year of production', formula: 'robots * per_robot / 1000 / mine_world' },
      ],
      missing: ['Recycling rate'],
    },
    { id: 'refining', name: 'Refining', what: 'Turning ore into metal.', needs: ['widgetite'], holderLabel: 'refining', holders: [{ place: 'CHL', who: 'Refino', share: null, factId: 'mine_chile' }], measures: [], missing: [] },
  ],
  facts: [
    { id: 'mine_world', label: 'World mine production', value: 20e6, unit: 't a year', year: 2024, written: '20 million', quote: 'The world mined 20 million tonnes of widgetite in 2024.', source: source },
    { id: 'mine_chile', label: "Chile's mine production", value: 12e6, unit: 't a year', year: 2024, written: '12,000,000', quote: 'Chile | 12,000,000', header: 'Country | Tonnes', source: source },
    { id: 'mine_peru', label: "Peru's mine production", value: 4e6, unit: 't a year', year: 2024, written: '4,000,000', quote: 'Peru | 4,000,000', header: 'Country | Tonnes', source: source },
    { id: 'reserves', label: 'Reserves', value: 400e6, unit: 't', year: null, written: '400 million', quote: '- Reserves are 400 million tonnes.', source: source },
    { id: 'per_robot', label: 'Widgetite in a robot', value: 2, unit: 'kg', year: null, written: '2 kg', quote: 'A robot holds 2 kg of it.', source: source },
  ],
}
const check = (chain: Chain): string[] => chainProblems({ chain: chain, textOf: (asked) => (asked.article === 'Widgetite' ? text : undefined), places: isoCodes, minimumNodes: 3, minimumFacts: 5 })

test('mock chain: an article becomes text, a chain is checked and ranked, placed on the globe, and put to a model', () => {
  // The article: reference marks and source sections go, a table row is one line, spaces are plain.
  assert.equal(text, ['The world mined 20 million tonnes of widgetite in 2024. A robot holds 2 kg of it.', '== Production ==', 'Mine production, 2024', 'Country | Tonnes', 'Chile | 12,000,000', 'Peru | 4,000,000', '- Reserves are 400 million tonnes.'].join('\n'))

  // Formulas.
  assert.equal(evaluate({ formula: '(a + 2) * 3 - b / 4', values: { a: 1, b: 8 } }), 7)
  assert.equal(evaluate({ formula: '1e9 * 2 / 1000', values: {} }), 2e6)
  assert.deepEqual(formulaNames({ formula: 'reserves / mine_world * 2' }), ['reserves', 'mine_world'])
  assert.throws(() => evaluate({ formula: 'a +', values: { a: 1 } }))
  assert.throws(() => evaluate({ formula: 'a * unknown', values: { a: 1 } }))

  // A sound chain has no problem; each kind of mistake is named.
  assert.deepEqual(check(mock), [])
  const broken: Chain = {
    ...mock,
    scenario: [...mock.scenario, { id: 'mine_world', label: 'Clash', value: 1, unit: '' }],
    nodes: [
      mock.nodes[0],
      { ...mock.nodes[1], needs: ['refining'], holders: [{ place: 'XXX', share: 'mine_chile / mine_peru', factId: 'nothing' }], measures: [{ kind: 'exposure', label: 'Wrong kind', formula: 'reserves /' }] },
      mock.nodes[2],
      { id: 'orphan', name: 'Orphan', what: 'Hangs nowhere.', needs: [], holders: [], measures: [], missing: [] },
    ],
    facts: [{ ...mock.facts[0], written: '21 million' }, { ...mock.facts[1], quote: 'Chile | 13,000,000', written: '13,000,000' }, mock.facts[2], { ...mock.facts[3], source: { article: 'Nowhere', revision: 1, date: '2026-01-01' } }, mock.facts[4]],
  }
  const problems = check(broken)
  for (const expected of ['"21 million" is not written in its quote', 'the quote is not word for word', 'Wikipedia has no article "Nowhere"', 'scenario mine_world', 'XXX is not an ISO', 'uses unknown fact nothing', 'a share is between 0 and 1', 'has no "exposure" measure', 'formula "reserves /"', 'the chain loops', 'node orphan is not reached']) {
    assert.ok(problems.some((problem) => problem.includes(expected)), `missing problem: ${expected}\n${problems.join('\n')}`)
  }

  // Ranking: the need (a billion robots take 2 Mt, a tenth of a year's 20 Mt) is under 1, so the top holder's share decides.
  const ranked = weakestFirst({ chain: mock })
  assert.deepEqual(ranked.map((entry) => entry.node.id), ['widgetite', 'refining'])
  assert.equal(ranked[0].figures.topHolder?.place, 'CHL')
  assert.ok(Math.abs((ranked[0].figures.topShare ?? 0) - 0.6) < 1e-9)
  assert.deepEqual(ranked[0].figures.measures.map((entry) => entry.value), [20, 0.1])
  // A box shows the figure it is ranked by; a box with no such figure carries no rank.
  const named = (holder: { place: string; who?: string }): string => holder.who ?? holder.place
  assert.deepEqual(ranked.map((entry) => [entry.ranked, rankFigure({ kind: 'enabler', figures: entry.figures, nameOf: named })]), [[true, 'CHL 60%'], [false, 'Refino']])
  const harm: Chain = {
    id: 'war',
    kind: 'cause',
    top: 'harm',
    scenario: [],
    nodes: [
      { id: 'harm', name: 'Harm', what: 'People hurt.', needs: ['rumour', 'blast'], holders: [], measures: [], missing: [] },
      { id: 'rumour', name: 'Rumour', what: 'Nothing counted.', needs: [], holders: [], measures: [{ kind: 'years', label: 'Since the last one', formula: 'per_robot / 2' }], missing: [] },
      { id: 'blast', name: 'Blast', what: 'A blast.', needs: [], holderLabel: 'where it happened', holders: [{ place: 'CHL', share: null, factId: 'mine_chile' }], measures: [{ kind: 'exposure', label: 'People hit', formula: 'per_robot / 100' }], missing: [] },
    ],
    facts: mock.facts,
  }
  assert.deepEqual(weakestFirst({ chain: harm }).map((entry) => [entry.node.id, entry.ranked, rankFigure({ kind: 'cause', figures: entry.figures, nameOf: named })]), [['blast', true, '2% of humanity'], ['rumour', false, '']])

  // On the globe: holders placed, largest first, with what each goes into.
  const things = worldThings({ chains: [mock], placeOf: (iso3) => placeOf({ iso3: iso3 }) })
  assert.deepEqual(things.map((thing) => thing.key), ['materials/widgetite', 'materials/refining'])
  assert.deepEqual(things[0].holders.map((holder) => [holder.name, holder.numeric]), [['Chile', '152'], ['Peru', '604']])
  assert.deepEqual(things[0].into, ['materials/refining'])
  assert.deepEqual(things[0].path, ['Widgetite', 'The economy'])
  assert.deepEqual(things[0].measures, ["Reserves at today's production: 20 years", 'A billion robots against a year of production: 10%'])
  assert.equal(things[1].holders[0].who, 'Refino')
  assert.equal(placeOf({ iso3: 'TWN' })?.name, 'Taiwan')
  assert.equal(placeOf({ iso3: 'AUS' })?.name, 'Australia')
  const france = placeOf({ iso3: 'FRA' })?.point ?? [0, 0]
  assert.ok(france[0] > -5 && france[0] < 9 && france[1] > 42 && france[1] < 51, 'France is placed in Europe')
  assert.equal(formatPercent({ share: 0.074 }), '7.4%')
  assert.equal(formatMeasure({ kind: 'need', value: 2.74 }), '2.7 times')
  assert.equal(formatMeasure({ kind: 'exposure', value: 0.03 }), '3% of humanity')
  assert.equal(formatMeasure({ kind: 'years', value: 1 }), '1 year')
  assert.deepEqual(holderMarks({ holders: things[0].holders, most: 5 }).map((mark) => mark.label), ['Chile 60%', 'Peru 20%'])
  // The same mine quoted by a second chain is one thing on the globe, kept under the first chain; a harm carries its share of humanity.
  const twin: Chain = { ...mock, id: 'energy', nodes: mock.nodes.map((node) => (node.id === 'widgetite' ? { ...node, name: 'Widgetite wire' } : node)) }
  const merged = worldThings({ chains: [mock, twin, harm], placeOf: (iso3) => placeOf({ iso3: iso3 }) })
  assert.deepEqual(merged.map((thing) => thing.key), ['materials/widgetite', 'materials/refining', 'energy/refining', 'war/blast'])
  assert.deepEqual(merged[0].also, [{ chain: 'energy', name: 'Widgetite wire', path: ['Widgetite wire', 'The economy'] }])
  assert.deepEqual(merged[2].from, ['materials/widgetite'])
  assert.deepEqual([merged[3].kind, merged[3].exposure, merged[3].rank], ['cause', 0.02, 1])
  assert.deepEqual(largestHolders({ things: merged }).map((entry) => [entry.name, entry.things.length]), [['Chile', 1]])

  // Drawn: the top on the left, each box in the column of its longest way down, an edge per need, no two boxes on each other.
  const schema = layout({ chain: mock, order: ranked.map((entry) => entry.node.id) })
  assert.deepEqual(Object.fromEntries(schema.boxes.map((entry) => [entry.id, entry.depth])), { economy: 0, refining: 1, widgetite: 2 })
  assert.equal(schema.edges.length, 3)
  assert.equal(schema.width, 3 * schema.box.width + 2 * 64)
  for (const a of schema.boxes) for (const b of schema.boxes) assert.ok(a === b || a.x !== b.x || Math.abs(a.y - b.y) >= schema.box.height, `${a.id} and ${b.id} overlap`)

  // Put to a model: the facts, the computed figures and the assumption are in the state; each form reads back onto one scale.
  const yesNo: Question = { id: 'q', kind: 'noul', chains: ['materials'], assume: ['No superintelligence exists before 2100.'], ask: 'Widgetite runs short before 2100.', askNot: 'Widgetite never runs short before 2100.' }
  const state = stateText({ question: yesNo, chains: [mock], extra: ['An outside fact.'], reversed: false })
  for (const expected of ['[2] Wikipedia, "Widgetite" (2026-01-01), table row under [Country | Tonnes]: Chile | 12,000,000', 'An outside fact.', 'Widgetite: CHL holds 60% of world mine production in 2024.', 'Widgetite: PER holds 20% of world mine production in 2024.', "Widgetite. Reserves at today's production: 20 years.", 'Take as given:\n- No superintelligence exists before 2100.']) {
    assert.ok(state.includes(expected), `the state lacks: ${expected}\n${state}`)
  }
  const asked = forms({ question: yesNo, chains: [mock], extra: [], model: 'mock/model' })
  assert.deepEqual(asked.map((form) => form.name), ['plain', 'facts reversed', 'opposite'])
  assert.deepEqual(asked.map((form) => form.read({ q: { type: 'noul', noul: 0.2 } })), [[0.2], [0.2], [0.8]])
  assert.equal(asked[0].read({ q: { type: 'refusal' } }), undefined)
  const stored = combine({ question: yesNo, readings: [{ name: 'plain', value: [0.2] }, { name: 'opposite', value: [0.3] }], facts: 5 })
  assert.deepEqual([stored.value, stored.spread], [[0.25], 0.1])
  const scale: Question = { id: 's', kind: 'score', chains: ['materials'], assume: [], ask: 'How bad?', criteria: ['none', 'some', 'all'] }
  const scaled = forms({ question: scale, chains: [mock], extra: [], model: 'mock/model' })
  assert.deepEqual(scaled[2].body.questions.q.criteria, ['all', 'some', 'none'])
  const rounded = (shares: number[] | undefined): number[] => (shares ?? []).map((share) => Number(share.toFixed(6)))
  assert.deepEqual(rounded(scaled[0].read({ q: { type: 'score', score: 0.4, probabilities: { '0': 0.7, '1': 0.2, '2': 0.1 } } })), [0.7, 0.2, 0.1])
  assert.deepEqual(rounded(scaled[2].read({ q: { type: 'score', score: 1.6, probabilities: { '0': 0.1, '1': 0.2, '2': 0.7 } } })), [0.7, 0.2, 0.1])
  assert.deepEqual(rounded(scaled[0].read({ q: { type: 'score', score: 1.25 } })), [0, 0.75, 0.25])

  // Danger levels, for all causes at once: five yes/no questions in one request per form, read back as six levels. A chance that rises
  // from one level to the next (0.3 then 0.5) is averaged with the level below; the opposite form is turned back.
  const levels = questions.find((question) => question.id === 'levels_with') as Question
  const leveled = forms({ question: levels, chains: [{ ...mock, id: 'war' }], extra: [], model: 'mock/model' })
  assert.deepEqual(leveled.map((form) => form.name), ['plain', 'facts reversed', 'opposite'])
  assert.deepEqual(Object.keys(leveled[0].body.questions), ['level_1', 'level_2', 'level_3', 'level_4', 'level_5'])
  assert.equal(leveled[0].body.questions.level_2.instructions, 'Between 2026 and 2100, will there actually be a catastrophe, whatever its cause, that kills or lastingly ruins the lives of at least 1% of humanity? Answer with the chance that there is one, not with how bad it would be.')
  assert.ok(leveled[2].body.questions.level_5.instructions.startsWith('Will the years 2026 to 2100 actually pass without any catastrophe that ends humanity'))
  const said = (chances: number[]): Record<string, { type: string; noul: number }> => Object.fromEntries(chances.map((noul, index) => [`level_${index + 1}`, { type: 'noul', noul: noul }]))
  assert.deepEqual(rounded(leveled[0].read(said([0.6, 0.3, 0.5, 0.1, 0.05]))), [0.4, 0.2, 0, 0.3, 0.05, 0.05])
  assert.deepEqual(rounded(leveled[2].read(said([0.4, 0.7, 0.8, 0.9, 0.95]))), [0.4, 0.3, 0.1, 0.1, 0.05, 0.05])
  assert.equal(leveled[0].read({ level_1: { type: 'noul', noul: 0.5 } }), undefined)
  assert.deepEqual(saidTo({ body: leveled[0].body, answers: said([0.6, 0.3, 0.5, 0.1, 0.05]) }), [0.6, 0.3, 0.5, 0.1, 0.05])
  assert.deepEqual(saidTo({ body: asked[0].body, answers: { q: { type: 'noul', noul: 0.2 } } }), [])
  const kept = combine({ question: levels, readings: [{ name: 'plain', value: [0.4, 0.2, 0, 0.3, 0.05, 0.05], said: [0.6, 0.3, 0.5, 0.1, 0.05] }], facts: 3 })
  assert.deepEqual(kept.forms[0].said, [0.6, 0.3, 0.5, 0.1, 0.05])

  // Where the worst catastrophe starts: one pick among the seven causes, read back by name whatever the order sent.
  const where = questions.find((question) => question.id === 'cause_5_without') as Question
  assert.ok(where.assume.includes('Between 2026 and 2100 there is a catastrophe that ends humanity or leaves it with no recovery within a century.'))
  const picked = forms({ question: where, chains: [mock], extra: [], model: 'mock/model' })
  assert.deepEqual(picked.map((form) => form.name), ['plain', 'facts reversed', 'options reversed'])
  const sent = (form: number): string[] => Object.keys(picked[form].body.questions.q.criteria as Record<string, string>)
  assert.deepEqual(sent(2), [...sent(0)].reverse())
  const probabilities = { climate: 0.2, resources: 0.1, war: 0.4, civil: 0, disease: 0.1, ai: 0.15, natural: 0.05 }
  assert.deepEqual(rounded(picked[2].read({ q: { type: 'choice', probabilities: probabilities } })), [0.2, 0.1, 0.4, 0, 0.1, 0.15, 0.05])

  // The overall chance of each level, split between the causes: together they reach each level as often as the
  // overall answer says, and a cause with no share never reaches it.
  const split = splitLevels({ overall: [0.2, 0.3, 0.3, 0.1, 0.05, 0.05], shares: [1, 2, 3, 4, 5].map(() => probabilities) })
  for (const [level, overall] of [[2, 0.5], [5, 0.05]]) {
    const none = Object.values(split).reduce((product, shares) => product * (1 - shares.slice(level).reduce((a, b) => a + b, 0)), 1)
    assert.ok(Math.abs(1 - none - overall) < 1e-9, `level ${level}: ${1 - none}`)
  }
  assert.deepEqual(rounded(split.civil), [1, 0, 0, 0, 0, 0])
  assert.ok(split.war[5] > split.ai[5] && split.ai[5] > split.natural[5])
})

test('mock answers: every question has an answer the simulation can use', () => {
  assert.equal(new Set(questions.map((question) => question.id)).size, questions.length)
  assert.deepEqual(missingAnswers({ stored: mockStored, plan: plan }), [])
  assert.equal(missingAnswers({ stored: {}, plan: plan }).length, questions.length)
  for (const question of questions) {
    assert.ok(question.chains.length > 0 && question.chains.every((id) => chainIds.includes(id)), question.id)
    assert.equal(mockStored[question.id].value.length, question.kind === 'noul' ? 1 : question.kind === 'levels' ? 6 : question.kind === 'choice' ? (question.options ?? []).length : (question.criteria ?? []).length, question.id)
    if (question.kind === 'levels') assert.equal(question.thresholds?.length, 5, question.id)
  }
  const perCause = causeLevels({ stored: mockStored, plan: plan, regime: 'with' })
  const doomFromAll = 1 - Object.values(perCause).reduce((product, shares) => product * (1 - shares[5]), 1)
  assert.ok(Math.abs(doomFromAll - 0.03) < 1e-9, `doom from all causes: ${doomFromAll}`)
  const summary = summarize({ model: buildModel({ answers: toAnswers({ stored: mockStored, plan: plan }), futures: 2000, rounds: 5 }), futures: 5000 })
  assert.ok(Math.abs(summary.si - 0.82) < 0.04, `superintelligence in ${summary.si}`)
  assert.ok(summary.outcomes.doom > 0.01 && summary.outcomes.doom < 0.1 && summary.outcomes.abundance > 0.02)
})

test('real data: every chain on the site is sound', () => {
  const directory = join(import.meta.dirname, '..', 'src', 'data', 'chains')
  const files = readdirSync(directory).filter((name) => name.endsWith('.json'))
  assert.deepEqual([...files].sort(), chainIds.map((id) => `${id}.json`).sort())
  for (const name of files) {
    const chain = JSON.parse(readFileSync(join(directory, name), 'utf8')) as Chain
    assert.equal(`${chain.id}.json`, name)
    // The quotes are checked against Wikipedia by `npm run chain`; here the text is taken as read.
    const problems = chainProblems({ chain: chain, textOf: (asked) => chain.facts.filter((fact) => fact.source.article === asked.article).map((fact) => `${fact.quote}\n${fact.header ?? ''}`).join('\n'), places: isoCodes, minimumNodes: 8, minimumFacts: 20 })
    assert.deepEqual(problems, [], name)
    for (const fact of chain.facts) assert.ok(fact.source.revision > 1_000_000, `${name}: ${fact.id}`)
  }
})
