import { readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { chanceOf, enough, failedBy, hundredths, logScore, marksOf, missesOf, pace, questions, readCame, scoreBets, simpleWorld, soonOf, worldIds, worldTests, type Bets, type By, type Luck, type Marks, type Place, type Question, type Range, type WorldId } from '../../src/model/century/bets.ts'
import { drawsOf, logistic } from '../../src/model/century/draws.ts'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { brier, type Famines, type History, type Replay } from '../../src/model/century/replay.ts'
import type { Century } from '../../src/model/century/setup.ts'
import { countedIn, kindOf, moveOut, stretched, stretchOf, triedBefore } from '../../src/model/century/soon.ts'
import { share } from './pool.ts'
import { stamped } from './stamp.ts'

/**
 * The next test: what the simulation gives 2027, 2028 and 2029, beside a simple formula for the countries, simple rules for the world and VIEWS, written down before those years.
 *
 * nice node --experimental-strip-types scripts/century/bets.ts [--runs 10000] [--workers 5] [--folder <path>]
 *   writes src/data/century/bets.json and research/century/next-test.md. From 2027 on it writes only to another folder: the forecast is closed.
 *   To try a change: --runs 500 --folder <path>.
 * node --experimental-strip-types scripts/century/bets.ts --score <happened.csv> [--file <bets.json>]
 *   scores the forecast against a file of what happened, with the columns country,year,question (readCame in src/model/century/bets.ts).
 *
 * The ranges of the world are widened by what the past starts missed in their first three years: replay.ts must run first.
 * The weights of the formulas and the deaths that VIEWS expects are in bets-rivals.json (bets.py).
 */
const from = 2027, to = 2029
/** Futures of one task, and the last year they run to. */
const batch = 250, until = 2030
type Batch = { ever: Uint16Array; /** The same futures without the leans of the country files. */ bare: Uint16Array; world: Float64Array; /** Fighting inside each country and between states in 2026, the same in every future. */ civil: Uint8Array; interstate: Uint8Array }

function count({ run, ever, world, k }: { run: Century; ever: Uint16Array; world: Float64Array | null; k: number }): void {
  const n = run.ids.length, civil = (year: number, i: number): number => run.series.civil[(year - run.from) * n + i]
  const mark = (question: Question, i: number): void => { ever[questions.indexOf(question) * n + i]++ }
  const events = run.events.filter((event) => event.year >= from && event.year <= to && event.detail !== 'ally' && event.detail !== 'alarm')
  const placed = (types: readonly string[]): number[] => [...new Set(events.filter((event) => types.includes(event.type) && (event.type !== 'famine' || (event.size ?? 0) >= 1e5)).map((event) => `${event.places[0]} ${event.year}`))].map((entry) => run.ids.indexOf(entry.slice(0, 3)))
  for (let i = 0; i < n; i++) {
    if ([from, from + 1, to].some((year) => civil(year, i) > 0 && civil(year - 1, i) === 0)) mark('start', i)
    if (civil(to, i) > 0) mark('active', i)
    if (civil(to, i) === 2) mark('war', i)
  }
  for (const [question, types] of [['coup', ['coup', 'coup-failed']], ['famine', ['famine']]] as const) for (const i of new Set(placed(types))) mark(question, i)
  if (!world) return
  const numbers = countedIn({ run: run, first: from, base: run.from })
  worldIds.forEach((id, at) => { world[k * worldIds.length + at] = id === 'warming' ? run.world[to - run.from].warming : numbers[soonOf({ id: id })] })
}

const conflicts = 'UCDP/PRIO Armed Conflict Dataset', ucdp = 'https://ucdp.uu.se/downloads/'
/** Fixed before the years it is about. Every line of it goes into bets.json. */
const rules: Pick<Bets, 'note' | 'questions' | 'scoring'> = {
  note: 'Chances of three decimals, for 177 countries. `sim` is the simulation, `bare` the same without the leans that the country files give to conflicts, coups, democracy and growth, `rule` the simple formula, `views` the deaths VIEWS expects in 2027, 2028 and 2029. A chance below 0.002 is left out and counts as 0.001.',
  questions: [
    { id: 'start', asks: 'A conflict begins inside the country in 2027, 2028 or 2029: 25 battle deaths in a year between a government and an armed group, after a year without', decides: `${conflicts}, types 3 and 4`, out: 'each June; 2029 in June 2030', url: ucdp },
    { id: 'coup', asks: 'A coup is attempted in 2027, 2028 or 2029, whether or not it succeeds', decides: 'Powell and Thyne, Global Instances of Coups', out: 'updated during the year; read in June 2030', url: 'https://jonathanmpowell.com/coups/' },
    { id: 'active', asks: 'A conflict inside the country kills 25 people or more in battle in 2029', decides: `${conflicts}, types 3 and 4`, out: 'June 2030', url: ucdp },
    { id: 'war', asks: 'A conflict inside the country kills 1,000 people or more in battle in 2029', decides: `${conflicts}, types 3 and 4, intensity 2`, out: 'June 2030', url: ucdp },
    { id: 'famine', asks: 'A famine that kills 100,000 people or more begins in 2027, 2028 or 2029', decides: 'World Peace Foundation, historic famines', out: 'no fixed date; the first version that covers 2029', url: 'https://worldpeacefoundation.org/project/history-future-of-famine/' },
  ],
  scoring: {
    scores: [
      'Brier score: the squared distance between the chance and what came, 0 or 1, averaged over the 177 countries. Lower is better.',
      'Log score: minus the logarithm of the chance given to what came, averaged over the 177 countries. Lower is better. No chance counts as less than 0.001 or more than 0.999.',
      'Order: of all pairs of a country where it came and one where it did not, the share in which the first had the higher chance. Higher is better.',
      'World numbers, range: whether what came lies inside the 80% range, its ends included.',
      'World numbers, miss: the average distance between what came and the 1st, 3rd, 5th … 99th hundredth of a forecast, less half the average distance between these hundredths (CRPS). It is divided by the miss that the simple rule expects of itself, so that countries, per cent and degrees weigh the same, then averaged over the eleven numbers. Lower is better.',
      'World numbers, promise: the miss of the simulation divided by the miss it expects of itself, averaged over the eleven numbers. Right ranges give 1 on average. Ranges that are too narrow, or in the wrong place, give more.',
    ],
    against: [
      'A simple formula for each question: a logistic regression on income, people, democracy and the past 20 years, fitted on the record of 1975 to 2025. Brier score and log score.',
      'A simple rule for each number of the world, made from the record alone: what the last 25 years did, the next three may do. Miss.',
      'The same simulation without the leans of its country files. Brier score and log score. It shows whether the files help, and decides nothing.',
      'VIEWS, the forecasts of Uppsala University and the Peace Research Institute Oslo. It gives deaths and no chance of these questions, so only the order of the countries is compared, for the three questions on conflict.',
    ],
    fails: [
      'New conflicts: its Brier score or its log score is no better than the formula’s.',
      'Coups: its Brier score or its log score is no better than the formula’s.',
      `The world: fewer than ${enough} of the ${worldIds.length} numbers lie inside their ranges.`,
      'The world beside the simple rules: the simulation’s average miss is no smaller than theirs. It then counts as worse than the simple rules.',
    ],
  },
}
const worldTold: Record<WorldId, { name: string; unit: string; decides: string }> = {
  'active 2027': { name: 'Countries with a conflict inside them, 2027', unit: '', decides: conflicts },
  'active 2028': { name: 'Countries with a conflict inside them, 2028', unit: '', decides: conflicts },
  'active 2029': { name: 'Countries with a conflict inside them, 2029', unit: '', decides: conflicts },
  start: { name: 'New conflicts inside countries, 2027 to 2029', unit: '', decides: conflicts },
  coup: { name: 'Coup attempts, 2027 to 2029, one a year for each country at most', unit: '', decides: 'Powell and Thyne' },
  famine: { name: 'New famines of 100,000 deaths or more, 2027 to 2029', unit: '', decides: 'World Peace Foundation' },
  fights: { name: 'New fights between two states, 2027 to 2029: 25 battle deaths in a year, after a year without', unit: '', decides: `${conflicts}, type 2. A coalition counts once` },
  wars: { name: 'New wars between two states, 2027 to 2029: 1,000 battle deaths in a year, after a year with fewer', unit: '', decides: `${conflicts}, type 2, intensity 2` },
  growth: { name: 'Growth of world output, average of 2027 to 2029', unit: '% a year', decides: 'International Monetary Fund, World Economic Outlook of April 2030, at purchasing power' },
  carbon: { name: 'Carbon dioxide from fuel and cement, 2029 against 2025', unit: '%', decides: 'Global Carbon Budget of November 2030, without ships and aircraft between countries' },
  warming: { name: 'Warming caused by people, 2029', unit: '°C above 1850–1900', decides: 'Indicators of Global Climate Change, the yearly update of 2030' },
}

/** How the simple rule of each number is made (simpleWorld in src/model/century/bets.ts). */
const simpleTold = ({ fighting, warming, last }: { fighting: number; warming: number; last: number }): Record<WorldId, string> => {
  const active = (span: string): string => `The ${fighting} countries of 2026, plus the change over every ${span} from 2000 to 2025`, windows = 'in every three-year window from 2001 to 2025'
  return {
    'active 2027': active('year'), 'active 2028': active('two years'), 'active 2029': active('three years'),
    start: `New conflicts ${windows}`, coup: `Coup attempts ${windows}`, famine: `New famines in every three-year window from ${last - 24} to ${last}, where the list ends`, fights: `New fights ${windows}`, wars: `New wars ${windows}`,
    growth: `Average growth ${windows}`, carbon: 'The change over every four years from 2000 to 2025',
    warming: `${warming} °C in 2025, plus four years at the pace of 2016 to 2025: ${pace.value} °C in ten years, likely ${pace.low} to ${pace.high} (Indicators of Global Climate Change 2025)`,
  }
}

type Rivals = { fitted: [number, number]; formulas: Record<Question, { rows: number; yes: number; base: number; weights: Record<string, number> }>; views: { run: string; title: string; url: string; licence: string; months: string; deaths: Record<string, [number, number, number]> }; /** Deaths UCDP has counted in 2026 so far, provisional. They enter no chance. */ seen: { months: string; deaths: Record<string, number> } }

/** The chance each formula gives, from the record up to 2025 and the fighting of 2026 that the simulation also starts from. */
function ruled({ rivals, history, ids, civil }: { rivals: Rivals; history: History; ids: readonly string[]; civil: Uint8Array }): Record<string, Record<Question, number>> {
  const last = 2025
  return Object.fromEntries(ids.map((iso3, i) => {
    const own = history.countries[iso3], value = (name: string, year = last): number => own[name][year - history.from] ?? 0
    const years = Array.from({ length: 20 }, (_, k) => last - k)
    const facts: Record<string, number> = {
      income: Math.log(value('gdp')) - 9, size: Math.log(Math.min(1e8, value('pop'))) - 16, open: value('libdem') - 0.4,
      fought: (Number(civil[i] > 0) + years.slice(0, 19).filter((year) => value('civil', year) > 0).length) / 20,
      tried: years.filter((year) => value('coups', year) > 0).length / 20,
      now: Number(civil[i] > 0), war: Number(civil[i] === 2),
    }
    return [iso3, Object.fromEntries(questions.map((question) => { const { base, weights } = rivals.formulas[question]; return [question, logistic(Object.entries(weights).reduce((sum, [name, weight]) => sum + weight * facts[name], base))] })) as Record<Question, number>]
  }))
}

async function write({ runs, workers, folder }: { runs: number; workers: number; folder: string | undefined }): Promise<void> {
  const began = Date.now(), made = new Date(began).toISOString().slice(0, 10)
  if (folder === undefined && made >= `${from}-01-01`) throw new Error('The forecast is closed: 2027 has begun. Use --folder to write elsewhere.')
  const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as T
  const rivals = read<Rivals>('bets-rivals'), setup = loadSetup({ from: 2025 }), ids = setup.start.countries.map((country) => country.iso3), n = ids.length
  const names = new Map(setup.start.countries.map((country) => [country.iso3, country.name]))
  const pool = Array.from({ length: workers }, () => new Worker(new URL(import.meta.url)))
  const tasks = Array.from({ length: Math.ceil(runs / batch) }, (_, k) => 1 + k * batch)
  const parts = await share<number, Batch>({ pool: pool, tasks: tasks, name: 'futures', began: began })
  await Promise.all(pool.map((worker) => worker.terminate()))
  const futures = tasks.length * batch, { civil, interstate } = parts[0]
  if (parts.some((part) => part.civil.some((level, i) => level !== civil[i]))) throw new Error('The futures do not share one 2026, so no formula can start from it.')
  const history = read<History>('history'), rule = ruled({ rivals: rivals, history: history, ids: ids, civil: civil })
  const least = 0.002, kept = (chances: Record<Question, number>): Place['sim'] => Object.fromEntries(questions.map((question) => [question, Number(chances[question].toFixed(3))] as const).filter(([, chance]) => chance >= least))
  const plain = parts.flatMap((part) => Array.from({ length: batch }, (_, k) => Array.from(part.world.subarray(k * worldIds.length, (k + 1) * worldIds.length))))
  const fighting = ids.filter((_, i) => civil[i] > 0), famines = read<Famines>('famines'), warming = setup.numbers['warming-today'].value
  const simple = simpleWorld({ history: history, famines: famines, fighting: fighting.length, warming: warming, to: to }), told = simpleTold({ fighting: fighting.length, warming: warming, last: famines.last })
  const past = ['replay', 'fresh'].flatMap((name) => Object.values(read<Replay>(name).starts)).sort((a, b) => a.from - b.from), stretch = stretchOf({ past: past })
  const ranges = worldIds.map((_, at) => rangeOf({ sorted: plain.map((row) => row[at]).sort((a, b) => a - b) }))
  const rows = plain.map((row) => row.map((value, at) => (worldIds[at] === 'warming' ? value : moveOut({ id: worldIds[at], value: value, middle: ranges[at].middle, factor: stretch[kindOf({ id: worldIds[at] })].factor }))))
  const world = worldIds.map((id, at) => ({ id: id, ...worldTold[id], ...rangeOf({ sorted: rows.map((row) => row[at]).sort((a, b) => a - b) }), plain: { low: ranges[at].low, middle: ranges[at].middle, high: ranges[at].high }, simple: { how: told[id], ...rangeOf({ sorted: simple[id] }) } }))
  const { most, ...luck } = worldLuck({ world: world, rows: rows })
  const { deaths, ...views } = rivals.views
  const bets: Bets = {
    made: made, futures: futures, from: from, to: to, ...rules,
    scoring: { ...rules.scoring, fails: [...rules.scoring.fails, `The world beside its own ranges: the simulation’s average miss is more than ${most} times what its ranges promise.`] },
    least: least, floor: least / 2, stretch: stretch, world: world, most: most, luck: luck,
    views: { ...views, left: ids.filter((iso3, i) => ['HKG', 'PRI', 'PSE', 'ISR'].includes(iso3) || (interstate[i] > 0 && civil[i] === 0)) },
    fighting: fighting,
    countries: Object.fromEntries(ids.map((iso3, i) => [iso3, {
      ...Object.fromEntries((['sim', 'bare'] as const).map((by) => [by, kept(Object.fromEntries(questions.map((question, q) => [question, parts.reduce((sum, part) => sum + part[by === 'sim' ? 'ever' : 'bare'][q * n + i], 0) / futures])) as Record<Question, number>)])) as Pick<Place, 'sim' | 'bare'>,
      rule: kept(rule[iso3]), ...(deaths[iso3] ? { views: deaths[iso3] } : {}),
    }])),
  }
  writeFileSync(`${folder ?? 'src/data/century'}/bets.json`, `${JSON.stringify(bets).replace('"countries":{', '"countries":{\n').replaceAll(/("[A-Z]{3}":\{"sim")/g, '\n$1').replace('{\n\n', '{\n').replaceAll('{"id":"', '\n{"id":"')}\n`)
  writeFileSync(`${folder ?? 'research/century'}/next-test.md`, note({ bets: bets, rivals: rivals, names: names, tried: triedBefore({ past: past }), before: setup.start.countries.filter((country) => country.civil > 0).map((country) => country.iso3), broken: setup.pairs.broken['1990'],
    fought: Object.fromEntries(ids.map((iso3) => [iso3, history.countries[iso3].civil.findLastIndex((level) => (level ?? 0) > 0) + history.from] as const).filter(([, year]) => year >= history.from)) }))
  if (folder === undefined) stamped({ results: ['bets.json'] })
  console.log(`${futures} futures, ${Math.round((Date.now() - began) / 1000)} s`)
  for (const question of questions) console.log(`${question.padEnd(7)} ${likeliest({ bets: bets, question: question, by: 'sim' }).map(([iso3, chance]) => `${iso3} ${chance}`).join(', ')}\n${'formula'.padStart(9)} ${likeliest({ bets: bets, question: question, by: 'rule' }).map(([iso3, chance]) => `${iso3} ${chance}`).join(', ')}`)
  for (const { id, low, middle, high, simple: theirs } of bets.world) console.log(id.padEnd(12), middle, `(${low} to ${high}), simple rule ${theirs.middle} (${theirs.low} to ${theirs.high})`)
  console.log(`Most ${most}, stretch ${luck.stretch}, ranges hold ${luck.held}\n${Object.entries(luck.tests).map(([test, { right, narrow, beaten }]) => `${test}: fails when right ${right}, too narrow ${narrow}, simple rules right ${beaten}`).join('\n')}`)
}

function rangeOf({ sorted }: { sorted: readonly number[] }): Range {
  const at = (part: number): number => Number(sorted[Math.min(sorted.length - 1, Math.floor(part * sorted.length))].toFixed(2))
  return { low: at(0.1), middle: at(0.5), high: at(0.9), values: hundredths({ sorted: sorted }).map((value) => Number(value.toPrecision(4))) }
}

/**
 * How often each rule on the eleven numbers fails the simulation, over as many truths as there are futures. `rows`: the eleven numbers of each future, so that
 * numbers that move together still do. Ranges that are too narrow: the futures stretched around their middle, all by one factor. The simple rules: each number drawn on its own.
 */
function worldLuck({ world, rows }: { world: Bets['world']; rows: readonly (readonly number[])[] }): Bets['luck'] & Pick<Bets, 'most'> {
  const draws = drawsOf({ seed: 0 }), wider = (by: number): number[][] => rows.map((row) => row.map((value, at) => moveOut({ id: world[at].id, value: value, middle: world[at].middle, factor: by })))
  const marked = (truths: readonly (readonly number[])[]): ReturnType<typeof marksOf>[][] => truths.map((row) => row.map((truth, at) => marksOf({ entry: world[at], truth: truth })))
  const heldBy = (truths: readonly (readonly number[])[]): number => truths.reduce((sum, row) => sum + row.filter((truth, at) => truth >= world[at].low && truth <= world[at].high).length, 0) / (rows.length * world.length)
  let low = 1, high = 10
  for (let turn = 0; turn < 12; turn++) { const middle = (low + high) / 2; if (heldBy(wider(middle)) > 0.6) low = middle; else high = middle }
  const right = marked(rows)
  // Rounded up, so that a simulation that is right fails no more than once in twenty.
  const most = Math.ceil(100 * right.map((marks) => missesOf({ marks: marks }).promise).sort((a, b) => a - b)[Math.floor(0.95 * rows.length)]) / 100
  const cases = { right: right, narrow: marked(wider(high)), beaten: marked(rows.map((_, turn) => world.map(({ id, simple }) => simple.values[Math.floor(simple.values.length * draws.uniform(id, 0, turn))]))) }
  const failed = Object.fromEntries(Object.entries(cases).map(([name, truths]) => [name, truths.map((marks) => failedBy({ marks: marks, most: most }))])) as Record<keyof Luck, ReturnType<typeof failedBy>[]>
  const rate = (picked: (fails: ReturnType<typeof failedBy>) => boolean): Luck => { const of = (name: keyof Luck): number => Number((failed[name].filter(picked).length / rows.length).toFixed(3)); return { right: of('right'), narrow: of('narrow'), beaten: of('beaten') } }
  return { most: most, stretch: Number(high.toFixed(2)), held: Number(heldBy(rows).toFixed(2)), tests: { ...Object.fromEntries(worldTests.map((test) => [test, rate((fails) => fails.includes(test))])), any: rate((fails) => fails.length > 0) } as Bets['luck']['tests'] }
}

const likeliest = ({ bets, question, by }: { bets: Bets; question: Question; by: 'sim' | 'rule' }): [string, number][] =>
  Object.entries(bets.countries).map(([iso3, place]): [string, number] => [iso3, place[by][question] ?? 0]).sort((a, b) => b[1] - a[1]).slice(0, 10)

/** How often the simulation would beat the formula on both scores if the chances of one of them were exactly right: few countries see an event, so luck has a large part. */
function luck({ bets, question, right }: { bets: Bets; question: Question; right: 'sim' | 'rule' }): number {
  const draws = drawsOf({ seed: 0 }), times = 2000
  const [sim, rule] = (['sim', 'rule'] as const).map((by) => Object.keys(bets.countries).map((iso3) => chanceOf({ bets: bets, iso3: iso3, by: by, question: question })))
  const won = Array.from({ length: times }, (_, turn) => {
    const came = { sim: sim, rule: rule }[right].map((chance, i) => draws.uniform(`${question} ${right}`, i, turn) < chance)
    const [ours, theirs] = [sim, rule].map((chances) => { const cases = chances.map((chance, i) => ({ chance: chance, happened: came[i] })); return { brier: brier({ cases: cases }), log: logScore({ cases: cases, floor: bets.floor }) } })
    return Number(ours.brier < theirs.brier && ours.log < theirs.log)
  })
  return won.reduce((sum, value) => sum + value, 0) / times
}

const percent = (value: number): string => (value < 0.01 ? 'under 1%' : `${Math.round(100 * value)}%`)
const table = (head: readonly string[], rows: readonly (readonly (string | number)[])[]): string[] => ['', ...[head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`), '']
const list = (lines: readonly string[]): string[] => ['', ...lines.map((line) => `- ${line}`), '']

/** research/century/next-test.md: the rule, the numbers and how to score them. */
/** `before`: countries with a conflict in the record of 2025. */
/** `tried`: what such ranges held in the past. */
/** `broken`: new conflicts and years of peace since 1990, in the first, second and third year of a peace. `fought`: the last year of the record with a conflict. */
function note({ bets, rivals, names, tried, before, broken, fought }: { bets: Bets; rivals: Rivals; names: ReadonlyMap<string, string>; tried: string; before: readonly string[]; broken: readonly [number, number][]; fought: Record<string, number> }): string {
  const name = (iso3: string): string => names.get(iso3) ?? iso3, told = (places: readonly string[]): string => places.map(name).join(', ') || 'none'
  const deathsIn = (iso3: string): number => rivals.seen.deaths[iso3] ?? 0
  const seen = (picked: (iso3: string) => boolean): string => Object.keys(bets.countries).filter(picked).sort((a, b) => deathsIn(b) - deathsIn(a)).map((iso3) => `${name(iso3)} (${deathsIn(iso3).toLocaleString('en-US')})`).join(', ') || 'none'
  const expected = (question: Question, by: By): string => Object.keys(bets.countries).reduce((sum, iso3) => sum + chanceOf({ bets: bets, iso3: iso3, by: by, question: question }), 0).toFixed(1)
  const units = (value: number, unit: string): string => `${value}${unit === '' || unit.startsWith('%') ? unit : ` ${unit}`}`
  const expects = (iso3: string): string => bets.countries[iso3].views?.map((value) => value.toLocaleString('en-US')).join(', ') ?? '–', onFighting = (id: Question): boolean => id === 'start' || id === 'active' || id === 'war'
  const calm = likeliest({ bets: bets, question: 'start', by: 'sim' }).map(([iso3]) => iso3).filter((iso3) => (fought[iso3] ?? 0) > bets.from - 6 && Math.max(...(bets.countries[iso3].views ?? [Infinity])) < 25), kept = 1 - broken.slice(0, 3).reduce((left, [starts, years]) => left * (1 - starts / years), 1)
  const titles: Record<Question, string> = { start: 'New conflict', coup: 'Coup or attempt', active: 'Conflict in 2029', war: 'War in 2029', famine: 'New famine' }
  return [
    '# The next test: 2027 to 2029', '',
    `Written by \`scripts/century/bets.ts\` on ${bets.made}, from ${bets.futures.toLocaleString('en-US')} futures. The same numbers and the same rule are in \`src/data/century/bets.json\`.`,
    'The simulation knows the record up to 2025, the country files read in December 2026, and UCDP’s provisional count of the deaths of January to November 2026. The commit that adds the file dates the forecast. The script refuses to write it again once 2027 has begun.', '',
    '## What is asked of each country',
    ...table(['Question', 'Decided by', 'Out', 'Countries expected: simulation', 'Without the country files', 'Formula'], bets.questions.map(({ id, asks, decides, out, url }) => [asks, `[${decides}](${url})`, out, expected(id, 'sim'), expected(id, 'bare'), expected(id, 'rule')])),
    'Places are counted as in the record the simulation was fitted on (`placed` in `scripts/century/panel.py`): Israel’s fighting with Palestinian groups counts in Palestine and with Hezbollah in Lebanon, and the United States against al-Qaeda is left out.',
    'The monthly [UCDP Candidate Events](https://ucdp.uu.se/downloads/) show how it goes before June. They are provisional and decide nothing.', '',
    '## What is asked of the world',
    ...table(['Number', 'Middle', '80% range', 'Range of the futures as they are', 'Decided by'], bets.world.map(({ name: what, unit, low, middle, high, plain, decides }) => [what, units(middle, unit), `${low} to ${high}`, `${plain.low} to ${plain.high}`, decides])),
    `${tried} ${stretched({ stretch: bets.stretch })} Each factor is the smallest that holds eight in ten, and never under 1. Both are learned on ${bets.stretch.starts.join(', ')}, whose first three years do not overlap. Of its own futures such a range holds ${percent(bets.stretch.own)}, because a range of whole numbers cannot be cut finer. The past starts are asked about the three years after the last year of their record. This forecast starts one year later: of 2026 it knows the country files and a provisional count of the dead. Every start is in \`replay.md\` and \`fresh.md\`.`, '',
    '## The scores', ...list(bets.scoring.scores),
    '## What it is compared with', ...list(bets.scoring.against),
    'The formula starts from the same 2026 as the simulation: the conflicts it puts in 2026 count as the last year of its past. Its weights, fitted by `scripts/century/bets.py`:',
    ...table(['Question', 'Constant', 'Income (log)', 'People (log)', 'Democracy', 'Past conflict', 'Past coups', 'Conflict now', 'War now', 'Fitted on', 'It came'], questions.map((id) => { const { base, weights, rows, yes } = rivals.formulas[id]; return [titles[id], base, ...['income', 'size', 'open', 'fought', 'tried', 'now', 'war'].map((fact) => weights[fact] ?? '–'), rows.toLocaleString('en-US'), yes] })),
    `[${bets.views.title}](${bets.views.url}) is public under ${bets.views.licence} and covers ${bets.views.months}. The deaths it expects in each country and year are in the file.`,
    `It counts wars between states too, and deaths where they fall. Left out of the comparison: ${bets.views.left.map(name).join(', ')}. VIEWS has no figures for some of these, counts Israel and Palestine as one, and the others fought only another state in 2026.`,
    'For a new conflict, VIEWS is asked only about countries without one in 2026, by the deaths of its worst year.', '',
    'The simple rules for the world know neither the simulation nor the country files. Everything a rule saw on the record is equally likely to it; only warming is spread as a bell curve. The windows overlap, and 25 years hold only eight apart, so their ranges are rough:',
    ...table(['Number', 'Simple rule', 'Middle', '80% range'], bets.world.map(({ name: what, unit, simple }) => [what, simple.how, units(simple.middle, unit), `${simple.low} to ${simple.high}`])),
    'The hundredths of both sides are in the file (`values`).', '',
    '## Where it starts', '',
    `The record of 2026 comes out in June 2027. Until then UCDP’s provisional count stands for it (\`seen-2026.json\`): the deaths of January to November in a country’s deadliest conflict, taken for twelve months. With 25 it is a conflict, with 1,000 a war. That puts a conflict inside ${bets.fighting.length} countries. Against the record of 2025 it adds ${told(bets.fighting.filter((iso3) => !before.includes(iso3)))} and takes away ${told(before.filter((iso3) => !bets.fighting.includes(iso3)))}. Where the record of 2026 disagrees, the simulation and the formula both start from a wrong place, and that counts against them.`,
    `UCDP’s provisional count for ${rivals.seen.months} (as VIEWS passes it on: deaths in conflicts of any state, where they fell) shows where this start may be wrong. At peace in it, with 25 deaths or more, some of them in wars between states: ${seen((iso3) => !bets.fighting.includes(iso3) && !bets.views.left.includes(iso3) && deathsIn(iso3) >= 25)}. In conflict in it, with fewer than 25: ${seen((iso3) => bets.fighting.includes(iso3) && !bets.views.left.includes(iso3) && deathsIn(iso3) < 25)}.`,
    'If the record puts a conflict there in 2026, one in 2027 is no new conflict.', '',
    '## What counts as a failure', '', 'Any one of these, on the data of all three years:', ...list(bets.scoring.fails),
    'The other questions and the order of the countries are published beside it and decide nothing: too few cases.', '',
    '## How much is luck', '',
    'Three years hold few events. This is how often the simulation would beat the formula on both scores if the chances of one of the two were exactly right and countries were independent:',
    ...table(['Question', 'The simulation’s chances are right', 'The formula’s chances are right'], (['start', 'coup'] as const).map((id) => [titles[id], percent(luck({ bets: bets, question: id, right: 'sim' })), percent(luck({ bets: bets, question: id, right: 'rule' }))])),
    ...luckOfWorld({ bets: bets, others: (['start', 'coup'] as const).map((id) => luck({ bets: bets, question: id, right: 'sim' })) }), '',
    '## The ten likeliest countries', '',
    ...questions.flatMap((id) => [`**${titles[id]}**`, ...table(['Simulation', 'Chance', 'Formula gives it', ...(onFighting(id) ? ['Deaths VIEWS expects in 2027, 2028 and 2029'] : []), 'Formula’s own ten', 'Chance'], likeliest({ bets: bets, question: id, by: 'sim' }).map(([iso3, chance], at) => { const [other, theirs] = likeliest({ bets: bets, question: id, by: 'rule' })[at]; return [name(iso3), percent(chance), percent(chanceOf({ bets: bets, iso3: iso3, by: 'rule', question: id })), ...(onFighting(id) ? [expects(iso3)] : []), name(other), percent(theirs)] }))]),
    ...(calm.length === 0 ? [] : [`VIEWS expects fewer than 25 deaths in each of the three years in ${calm.map((iso3) => `${name(iso3)} (last conflict in ${fought[iso3]})`).join(', ')}. The simulation gives them a high chance because their peace is young: since 1990 ${percent(kept)} of the peaces on record broke within three years. The two cannot both be right, and this question will tell.`, '']),
    '## To score it', '',
    '```sh', 'node --experimental-strip-types scripts/century/bets.ts --score happened.csv', '```', '',
    'The file has one line for each thing that happened. A country and question without a line did not happen.', '',
    '```csv', 'country,year,question,value', 'AAA,2027,active,', 'AAA,2027,start,', 'AAA,2029,war,', 'BBB,2028,coup,', 'WORLD,2028,fights,2', 'WORLD,2029,warming,1.45', '```', '',
    'Country codes are ISO alpha-3. `active` is given for each of the three years, so that the world can be counted; only 2029 is scored by country. `fights` and `wars` are added over the years; `growth`, `carbon` and `warming` are given once.', '',
  ].join('\n')
}

/** `others`: how often a simulation that is right passes the rules on new conflicts and on coups. */
function luckOfWorld({ bets, others }: { bets: Bets; others: readonly number[] }): string[] {
  const { stretch, held, tests } = bets.luck, titles: Record<keyof typeof tests, string> = { world: `Fewer than ${enough} of ${worldIds.length} inside`, 'simple rules': 'Miss no smaller than the simple rules’', promise: `Miss more than ${bets.most} times what the ranges promise`, any: 'Any of the three' }
  return [
    'And this is how often each rule on the world would fail the simulation, over as many made-up outcomes as there are futures. In the first column the outcomes are the simulation’s own futures. '
      + `Its ranges hold these ${percent(held)} of the time, more than 80%, because a range of whole numbers cannot be cut finer. In the second the same futures spread ${stretch} times wider around their middle, so that the ranges hold only 60%. In the third they come from the simple rules, each number on its own:`,
    ...table(['Rule', 'The simulation is right', 'Its ranges hold only 60%', 'The simple rules are right'], [...worldTests, 'any' as const].map((test) => [titles[test], ...(['right', 'narrow', 'beaten'] as const).map((of) => percent(tests[test][of]))])),
    `The comparison with the simple rules shows whether the middles are in the wrong place. It shows little about ranges that are too narrow, because a surprise makes both sides miss. The last rule is there for these. All five rules together would fail a simulation that is right ${percent(1 - others.reduce((all, won) => all * won, 1 - tests.any.right))} of the time, if the three subjects were independent.`,
  ]
}

function printScore({ bets, text }: { bets: Bets; text: string }): void {
  const { questions: scored, world, misses, failed } = scoreBets({ bets: bets, came: readCame({ text: text, bets: bets }) })
  const said = ({ expected, brier, log, order }: Marks): string => `expected ${expected.toFixed(1)}, Brier ${brier.toFixed(4)}, log ${log.toFixed(4)}, order ${order === null ? '–' : order.toFixed(3)}`
  console.log(`Forecast of ${bets.made}, ${Object.keys(bets.countries).length} countries, ${bets.from} to ${bets.to}`)
  for (const { id, happened, sim, bare, rule, views } of scored) {
    console.log(`${id}: ${happened} happened\n  simulation ${said(sim)}\n  no files   ${said(bare)}\n  formula    ${said(rule)}`)
    if (views) console.log(`  order over the ${views.countries} countries of VIEWS: simulation ${views.sim.toFixed(3)}, formula ${views.rule.toFixed(3)}, VIEWS ${views.views.toFixed(3)}`)
  }
  for (const { id, low, high, truth, inside, sim, rule, promise } of world) console.log(`${id}: ${truth}, ${inside ? 'inside' : 'outside'} ${low} to ${high}, miss ${sim.toFixed(2)}, simple rule ${rule.toFixed(2)}, against its promise ${promise.toFixed(2)}`)
  console.log(`World numbers inside their range: ${world.filter((entry) => entry.inside).length} of ${world.length} given`)
  if (world.length > 0) console.log(`Average miss: simulation ${misses.sim.toFixed(3)}, simple rules ${misses.rule.toFixed(3)}. Against what its ranges promise: ${misses.promise.toFixed(3)}, at most ${bets.most}`)
  console.log(failed.length === 0 ? 'No test failed.' : `Failed: ${failed.join(', ')}.`)
}

if (!isMainThread) {
  const setup = loadSetup({ from: 2025 }), n = setup.start.countries.length
  const plain = { ...setup, casts: Object.fromEntries(Object.entries(setup.casts).map(([iso3, cast]) => [iso3, { ...cast, tilt: { civilWar: 1, coup: 1, autocracy: 1, growth: 1 } }])) }
  parentPort!.on('message', (first: number) => {
    const ever = new Uint16Array(questions.length * n), bare = new Uint16Array(questions.length * n), world = new Float64Array(batch * worldIds.length)
    let before: Pick<Batch, 'civil' | 'interstate'> = { civil: new Uint8Array(n), interstate: new Uint8Array(n) }
    for (let k = 0; k < batch; k++) {
      const run = century({ setup: setup, seed: first + k, to: until, quiet: true })
      count({ run: run, ever: ever, world: world, k: k })
      count({ run: century({ setup: plain, seed: first + k, to: until, quiet: true }), ever: bare, world: null, k: k })
      if (k === 0) before = { civil: run.series.civil.slice(n, 2 * n), interstate: run.series.interstate.slice(n, 2 * n) }
    }
    parentPort!.postMessage({ ever: ever, bare: bare, world: world, ...before } satisfies Batch)
  })
} else {
  const { values: options } = parseArgs({ options: { runs: { type: 'string', default: '10000' }, workers: { type: 'string', default: '5' }, folder: { type: 'string' }, score: { type: 'string' }, file: { type: 'string', default: 'src/data/century/bets.json' } } })
  if (options.score !== undefined) printScore({ bets: JSON.parse(readFileSync(options.file, 'utf8')) as Bets, text: readFileSync(options.score, 'utf8') })
  else await write({ runs: Number(options.runs), workers: Math.min(5, Number(options.workers)), folder: options.folder })
}
