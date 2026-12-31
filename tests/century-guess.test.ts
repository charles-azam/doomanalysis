import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import historyFile from '../src/data/century/history.json' with { type: 'json' }
import replayFile from '../src/data/century/replay.json' with { type: 'json' }
import rivalFile from '../src/data/century/rival.json' with { type: 'json' }
import { bestRule, onIncome, onNames, onNumber, onRanges, onRises, onStill, onTotals, onWorld, ruled, stood, stories } from '../src/data/century/replay-verdict.ts'
import { assumed } from '../src/data/century/method.ts'
import { growthSet, growthWords } from '../src/model/century/growth-words.ts'
import { remaining } from '../src/model/century/limits.ts'
import { cameBy, duel, guessOf } from '../src/model/century/replay-guess.ts'
import type { History, Replay, Risk, Rivals, Score, Total } from '../src/model/century/replay.ts'

const { starts } = replayFile as unknown as Replay, history = historyFile as unknown as History, rivals = rivalFile as unknown as Rivals

test('The visitor, the engine and the formula are held against the same record, by the rules of the test', () => {
  // Four countries at peace, one at war, one not yet a state.
  const risk = (iso3: string, chance: number, began: number | null): Risk => ({ iso3: iso3, name: iso3, chance: chance, began: began, war: false })
  const mock = { from: 2000, to: 2025, risk: [risk('AAA', 0.9, 2004), risk('BBB', 0.8, null), risk('CCC', 0.2, 2020), risk('DDD', 0.1, 2025)], fighting: ['EEE'], unborn: [{ ...risk('FFF', 0.5, 2011), since: 2011 }] } as unknown as Score
  const flat = (civil: number[], gdp: number): Record<string, number[]> => ({ civil: civil, gdp: civil.map(() => gdp) })
  const record: History = { from: 1998, began: [], wars: [], countries: { AAA: flat([1, 0, 0], 900), BBB: flat([0, 0, 0], 800), CCC: flat([0, 1, 0], 700), DDD: flat([0, 0, 0], 600), EEE: flat([0, 0, 2], 500), FFF: flat([0, 0, 0], 400) } }
  const spots = new Map([['AAA', { name: 'Aland', numeric: '001', point: [1, 2] as [number, number] }]])
  const mine = guessOf({ score: mock, rule: { AAA: 0.3, BBB: 0.3, CCC: 0.9, DDD: 0.1 }, history: record, spots: spots, count: 2 })
  assert.deepEqual([mine.from, mine.to, mine.since], [2000, 2025, 1998])
  assert.deepEqual(mine.engine, ['AAA', 'BBB'])
  assert.deepEqual(mine.formula, ['CCC', 'BBB'], 'a tie goes to the poorer country')
  assert.deepEqual(mine.places.map((place) => [place.iso3, place.name, place.state, place.began, place.last]), [['AAA', 'Aland', 'peace', 2004, 1998], ['BBB', 'BBB', 'peace', null, null], ['CCC', 'CCC', 'peace', 2020, 1999], ['DDD', 'DDD', 'peace', 2025, null], ['EEE', 'EEE', 'fighting', null, 2000], ['FFF', 'FFF', 'unborn', null, null]])
  assert.deepEqual([2003, 2004, 2020, 2025].map((year) => cameBy({ places: mine.places, names: ['AAA', 'CCC', 'EEE'], year: year })), [0, 1, 2, 2])

  // Every result has its own words, and the visitor's head start is always told.
  const words = ([you, engine, formula]: number[]): string => duel({ you: you, engine: engine, formula: formula, from: 2000 })
  for (const [scores, said] of [[[5, 4, 4], 'You beat them both.'], [[4, 4, 4], 'A draw between all three.'], [[5, 5, 4], 'You draw with the engine.'], [[4, 3, 4], 'You draw with the formula.'], [[2, 5, 4], 'They both beat you.'], [[2, 4, 4], 'They both beat you.'], [[4, 5, 4], 'The engine beats you, and you draw with the formula.'], [[3, 2, 4], 'The formula beats you.']] as const) {
    assert.ok(words([...scores]).startsWith(said), `${scores.join()}: ${words([...scores])}`)
    assert.match(words([...scores]), /You know what came after 2000/)
  }

  // The real start: the lists behind the test are the lists behind the scores of the page.
  const score = starts['2000'], whole = guessOf({ score: score, rule: rivals['2000'][score.conflict.form.top]!.chances, history: history, spots: new Map(), count: score.conflict.happened }), five = guessOf({ score: score, rule: rivals['2000'][score.conflict.form.top]!.chances, history: history, spots: new Map() })
  assert.equal(cameBy({ places: whole.places, names: whole.engine, year: score.to }), score.conflict.top.engine)
  assert.equal(cameBy({ places: whole.places, names: whole.formula, year: score.to }), score.conflict.rival.top)
  assert.deepEqual([five.engine, five.formula], [whole.engine.slice(0, 5), whole.formula.slice(0, 5)])
  assert.equal(whole.places.filter((place) => place.state === 'peace' && place.began !== null).length, score.conflict.happened)
  assert.equal(whole.places.length, score.risk.length + score.fighting.length + score.unborn.length)
  assert.ok(whole.places.every((place) => place.state !== 'fighting' || place.last === score.from))
})

test('The short results of 2000 say what the scores say, with the simple rules once the scores hold them', () => {
  for (const score of Object.values(starts)) {
    const names = onNames({ score: score }), number = onNumber({ score: score }), { top, rival, happened, expected } = score.conflict
    assert.equal(names.title, `It named ${top.engine} of the ${happened}, and a simple formula ${top.engine === rival.top ? 'as many' : rival.top}`)
    assert.ok(names.text.includes(`${happened} countries`) && names.text.includes(`It began in ${top.engine} of them`) && names.text.includes(` got ${rival.top}`), names.text)
    // A lead that other draws of the regions take away is told as luck, and nothing else is.
    assert.equal(/A lead of \w+ could be luck\.$/.test(names.text), top.engine > rival.top && score.conflict.lead.top.low <= 0, names.text)
    assert.equal(number.title === 'It cried wolf too often', expected > 1.15 * happened)
    assert.ok(onWorld({ score: score }) === '' || /^The engine came /.test(onWorld({ score: score })))
    for (const story of stories({ score: score, history: history, names: new Map() })) assert.doesNotMatch(story.text, /odds|%/)
  }
  const score = starts['2000'], given = (total: Total, rules: object): Total => ({ ...total, rules: rules }) as Total
  const plain: Score = { ...score, totals: score.totals.map((total) => { const { rules: _, ...rest } = total; return rest }) }
  assert.doesNotMatch(onWorld({ score: plain }), /simple rule/)
  assert.ok(plain.totals.every((total) => ruled({ total: total }).length === 0))
  const best: Score = { ...plain, totals: plain.totals.map((total) => (total.id === 'people' || total.id === 'life' ? given(total, { still: total.start, peers: total.truth }) : total)) }
  assert.match(onWorld({ score: best }), /The best simple rule, “the pace of its peers”, came closer than the engine on two of two\.$/)
  assert.deepEqual([bestRule({ score: best })?.id, bestRule({ score: plain })], ['peers', null])
  assert.deepEqual(best.totals.flatMap((total) => ruled({ total: total }).map((rule) => rule.closer)), [false, true, false, true])
  // The rule that the page draws is the one that its sentence names.
  for (const each of Object.values(starts)) { const rule = bestRule({ score: each }); if (rule !== null && rule.count > 0) assert.ok(onWorld({ score: each }).includes(rule.name)) }
  const worst: Score = { ...plain, totals: plain.totals.map((total) => (total.id === 'people' ? given(total, { still: 0 }) : total)) }
  assert.match(onWorld({ score: worst }), /No simple rule came closer on any of them\.$/)

  // The totals in one sentence: how many came within a tenth, and the one furthest off.
  const total = (id: string, middle: number): Parameters<typeof onTotals>[0]['rows'][number] => ({ id: id, middle: middle, truth: 100, unit: id === 'clean' ? '%' : '', write: (value) => value.toFixed(0) })
  assert.match(onTotals({ rows: [total('people', 99), total('life', 91), total('clean', 70)] }), /^It came within a tenth on two of three counts\. It was furthest off on .+: 70%, where 100% came\.$/)
  assert.match(onTotals({ rows: [total('people', 99), total('life', 104)] }), /^It came within a tenth on all two counts\. .+: 104, where 100 came\.$/)
})

test('Where the engine loses to the simplest rule, and where its ranges are too narrow or too wide, the pages say it', () => {
  const score = starts['2000'], path = score.paths.find((entry) => entry.id === 'conflict')!, still = path.truth.map(() => path.truth[0])
  const as = (middle: number[]): Score => ({ ...score, paths: [{ ...path, middle: middle }] })
  // From the first start the engine's middle is what came, from the others it stands still or lies far off.
  const right = as([...path.truth]), level = as(still), wrong = as(path.truth.map((truth) => truth + 60))
  assert.equal(onStill({ scores: [right, wrong, wrong, level] }), 'On the number of countries in conflict, year by year, it beat “nothing changes” from only one of four starts: “nothing changes” came closer from two, and from one the two were level.')
  assert.equal(onStill({ scores: [right, right] }), 'On the number of countries in conflict, year by year, it beat “nothing changes” from two of two starts.')
  assert.match(onStill({ scores: [wrong] }), /from none of one starts: “nothing changes” came closer from one\.$/)

  const kept = { ...score, totals: score.totals.map((total) => (total.id === 'people' ? { ...total, rules: { still: total.truth } } : { ...total, rules: undefined })) } as Score
  assert.equal(stood({ score: kept }), 'Even “nothing changes” came closer on one: people.')

  // The lead on income: closer than the rule by 3% from one start of three, and beyond luck from none or from that one.
  const gdp = score.quantities.find((miss) => miss.id === 'gdp')!, income = (engine: number, low: number, since?: number): Score => ({ ...score, quantities: [{ ...gdp, engine: engine, since: since, still: 0.6, trend: 0.6, pace: 0.6, peers: 0.6, lead: { ...gdp.lead, low: low, high: 0.2 } }] })
  assert.equal(onIncome({ scores: [income(0.3, -0.1, 0.4), income(0.4, -0.1, 0.4), income(0.5, -0.1, 0.4)] }), 'On income the engine has no lead that is more than luck. At every start it reads how fast incomes grew on average since 1870. A rule that gives every country that pace came as close or closer from two of three starts.')
  assert.match(onIncome({ scores: [income(0.3, 0.1, 0.4), income(0.4, -0.1, 0.4)] }), /^On income the engine leads by more than luck from one of two starts\..* from one of two starts\.$/)
  assert.equal(onIncome({ scores: [income(0.3, 0.1)] }), '', 'scores made before that rule say nothing')

  // The share its ranges held, in words anybody can check: violence and the rest, never together.
  const ranged = (truths: Record<string, number>): Score => ({ ...score, to: 2025, totals: Object.entries(truths).map(([id, truth]) => ({ id: id, name: id, unit: '', truth: truth, low: 1, middle: 2, high: 3 }) as Total) })
  const rising = (truth: number): Score => ({ to: 2025, fans: [{ iso3: 'AAA', name: 'Aland', continent: 'Asia', lines: [{ id: 'gdp', low: [1], quarter: [2], middle: [3], threeQuarters: [4], high: [5], truth: [truth] }] }] }) as unknown as Score
  assert.equal(onRises({ scores: [rising(6), rising(7), rising(4)] }), 'It did not see Aland rise: from two of three starts, its people are richer in 2025 than the range allowed.')
  assert.equal(onRises({ scores: [rising(6), rising(4), rising(4)] }), '')
  assert.equal(onRanges({ scores: [ranged({ war: 9, coups: 9, conflicts: 2, states: 2, stateWars: 2, people: 2, income: 2, oil: 2, life: 2, births: 2 })] }), 'For each number the engine gives a range that should hold what comes eight times in ten. We started it in one year of the past and looked in 2025. On conflicts, wars and coups the range held 3 times in 5, so it was too sure of itself. On people, income, health, democracy, energy and warming it held 5 times in 5: more careful than it had to be.')
})

test('The setting of growth is told in one direction, from the rule to the setting, whichever way it goes', () => {
  const rule = { growth: 1.34, income: 59_800 }, set = { growth: 1.82, income: 85_800 }, aims = [1.92, 2.04, 1.37]
  assert.equal(growthWords({ rule: rule, set: set, aims: aims }), 'The rule fitted on the past gives 1.34% growth a year in the middle of a separate set of futures, those that draw the year of AI and where it does not explode. Each century takes one of three published sources, from 1.37% to 2.04%. We raised it to 1.82% with them. That adds $26,000 to their middle income in 2100: $86,000 a person, not $60,000.')
  assert.match(growthWords({ rule: set, set: rule, aims: aims }), /gives 1\.82% growth a year .* We lowered it to 1\.34% with them\. That takes \$26,000 from their middle income in 2100: \$60,000 a person, not \$86,000\.$/)
  assert.match(growthWords({ rule: rule, set: { growth: 1.36, income: 60_400 }, aims: aims }), /That moves the middle little\.$/)
  // Both pages tell it in the same words.
  assert.ok(remaining.some((limit) => limit.text.endsWith(growthSet)) && (growthSet !== '' || (JSON.parse(readFileSync('src/data/century/middle.json', 'utf8')) as { tame?: unknown }).tame === undefined))
  assert.ok(readFileSync('src/pages/method/details.astro', 'utf8').includes('is set by hand. ${growthSet}'))
  assert.ok(assumed.find((entry) => entry.head === 'Long-run growth')!.text.startsWith('is set by hand.'))
})
