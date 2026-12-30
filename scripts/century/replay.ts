import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { Worker, isMainThread, parentPort } from 'node:worker_threads'
import { century } from '../../src/model/century/engine.ts'
import { fixed, remaining } from '../../src/model/century/limits.ts'
import { loadSetup, untuned } from '../../src/model/century/load.ts'
import { calibration, holdsIn, outsideOf, quantities, scoreOf, surprises, walked, type Duel, type EnergyRecord, type Famines, type History, type Part, type Replay, type Risk, type Rivals, type Score, type Sorting, type UnCountries, type UnThen } from '../../src/model/century/replay.ts'
import { added, against, bestOf, everywhere, fitted, formNames, heldOf, lost, outranged, ownRule, paced, partNames, ranges, shared, soonNames, steps, taught, versions, without } from '../../src/model/century/replay-words.ts'
import type { Setup, Tuned } from '../../src/model/century/setup.ts'
import { groupOf, groups, type Group } from '../../src/model/century/widen.ts'
import { share } from './pool.ts'
import { stamped } from './stamp.ts'

/**
 * Starts the engine in the past with what was known then, runs it to 2025 many times and scores it against four simple forecasts, with one more each for people, income and warming (`ruleIds` in replay.ts):
 * "nothing changes" (the last value stays), "the trend goes on" (the change of the last 20 years repeats), "the typical pace" (every country moves at the median pace
 * of the last 20 years) and "the pace of its peers" (every country moves as fast as countries at its level did: a line fitted on the 20 years before the start).
 * The last two come with a range, made of what they missed before the start. New conflicts are scored against the formula of rival.py, which must run first.
 *
 * node --experimental-strip-types scripts/century/replay.ts --runs 1000 --write
 *   runs all seven starts. Writes src/data/century/replay.json and research/century/replay.md (1980, 1990 and 2000) and fresh.json and fresh.md (1985, 1995, 2005 and 2010).
 * --starts 1985,2010   only these. With --write the other starts of the two files stay as they are.
 * --workers 3          each worker holds the runs of one start in memory, about a gigabyte for 1,000 runs.
 * --folder <path>      writes the four files there instead.
 * --words              runs nothing: writes the two reports again from the stored scores, after a change of their words.
 *
 * Every start also runs a quarter as many times with other corrections: with nothing learned from the past, with the widths alone, with the shifts of tune.ts that the
 * engine does not use (all together, then one by one), and with the widths of 2025.
 */
const { values: options } = parseArgs({
  args: isMainThread ? process.argv.slice(2) : [],
  options: { runs: { type: 'string', default: '200' }, starts: { type: 'string', default: '1980,1985,1990,1995,2000,2005,2010' }, write: { type: 'boolean', default: false }, words: { type: 'boolean', default: false }, workers: { type: 'string', default: '3' }, folder: { type: 'string' } },
})
/** The starts of the page. The others share most of their years with these and are kept apart. */
const main = [1980, 1990, 2000]
const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as T
const shifted = ['growth', 'carbon', 'child', 'births', 'life', 'onset', 'rise'] as const

type Task = { from: number; /** null for the start as the engine runs it. */ part: string | null; runs: number }
function tunedFor({ setup, part }: { setup: Setup; part: string }): Tuned {
  const { tuned } = setup, chosen = shifted.filter((name) => part === 'shifts' || part === name)
  if (part === 'none') return { ...tuned, widen: untuned.widen }
  if (part === 'today') return { ...tuned, widen: loadSetup({ from: 2025 }).tuned.widen }
  return { ...tuned, lean: { ...tuned.lean, ...Object.fromEntries(chosen.map((name) => [name, tuned.shifts![name]])) } }
}
function scored({ from, part, runs: count }: Task): Score | Part {
  const setup = loadSetup({ from: from }), used = part === null ? setup : { ...setup, tuned: tunedFor({ setup: setup, part: part }) }
  const runs = Array.from({ length: count }, (_, seed) => century({ setup: used, seed: seed, to: 2025, quiet: true }))
  const { projections } = read<{ projections: UnThen[] }>('world/un-then')
  const score = scoreOf({
    start: setup.start, runs: runs, history: read<History>('history'), rival: read<Rivals>('rival')[from], to: 2025, past: setup.pairs.past[String(from)] ?? {},
    un: projections.find((entry) => entry.start === from), unCountries: read<UnCountries>('world/un-2000'), famines: read<Famines>('famines'), takeovers: setup.pairs.takeovers,
    energy: read<{ record: EnergyRecord }>('energy').record, outside: outsideOf({ setup: setup }),
  })
  return part === null ? score : {
    id: part, runs: count, misses: Object.fromEntries(score.quantities.map(({ id, engine, cloud, inside }) => [id, { engine: engine, cloud: cloud, inside: inside }])) as Part['misses'],
    conflict: score.conflict.brier.engine, war: score.war.brier.engine, totals: Object.fromEntries(score.totals.map((total) => [total.id, total.middle])), held: Object.fromEntries(groups.map((group) => [group, score.totals.filter((total) => groupOf({ id: total.id }) === group && holdsIn(total)).length])) as Record<Group, number>,
  }
}
async function run({ runs, froms, workers }: { runs: number; froms: readonly number[]; workers: number }): Promise<Record<string, Score>> {
  const began = Date.now(), learned = (from: number): string[] => (loadSetup({ from: from }).tuned.shifts ? ['none', 'widths', 'shifts', ...shifted] : [])
  const tasks = froms.flatMap((from): Task[] => [{ from: from, part: null, runs: runs }, ...[...learned(from), 'today'].map((part) => ({ from: from, part: part, runs: Math.ceil(runs / 4) }))])
  const pool = Array.from({ length: Math.min(workers, tasks.length) }, () => new Worker(new URL(import.meta.url)))
  const answers = await share<Task, Score | Part>({ pool: pool, tasks: tasks, name: 'starts and their parts', began: began })
  await Promise.all(pool.map((worker) => worker.terminate()))
  console.log(`${runs} runs from ${froms.length} starts: ${Math.round((Date.now() - began) / 1000)} s`)
  return Object.fromEntries(froms.map((from): [number, Score] => {
    const mine = answers.filter((_, at) => tasks[at].from === from), score = mine.find((entry): entry is Score => 'quantities' in entry)!, parts = mine.filter((entry): entry is Part => 'misses' in entry)
    const today = parts.find((part) => part.id === 'today')!, tried = parts.filter((part) => part !== today)
    return [from, { ...score, asNow: quantities.map(({ id }) => ({ id: id, inside: today.misses[id].inside })), ...(tried.length > 0 ? { parts: tried } : {}) }]
  }))
}

const percent = (value: number): string => `${Math.round(100 * value)}%`
const row = (cells: readonly (string | number)[]): string => `| ${cells.join(' | ')} |`
const table = (head: readonly string[], rows: readonly (readonly (string | number)[])[]): string[] => ['', row(head), row(head.map(() => '---')), ...rows.map(row)]
const came = (risk: Risk): string => (risk.began === null ? 'nothing' : `${risk.began}${risk.war ? ', war' : ''}`)
const nameOf = (id: string): string => { const entry = quantities.find((quantity) => quantity.id === id)!; return `${entry.name}${entry.log ? ' (log)' : entry.unit ? ` (${entry.unit})` : ''}` }
const withUnit = ({ name, unit }: { name: string; unit: string }): string => `${name}${unit ? ` (${unit})` : ''}`
/** A trend held for decades can run off to any size. */
const large = (value: number): string => (value >= 1e5 ? 'over 100,000' : String(value))
const held = (entry: { truth: number; low: number; high: number }): string => (holdsIn(entry) ? 'yes' : 'no')

const conflictRow = (name: string, sorting: Sorting, duel?: Duel): (string | number)[] => [
  name, sorting.countries, sorting.happened, sorting.expected.toFixed(1), duel?.rival.expected.toFixed(1) ?? '–', sorting.auc.engine.toFixed(3), duel?.rival.auc.toFixed(3) ?? '–', sorting.auc.past.toFixed(3), sorting.auc.poor.toFixed(3),
  `${sorting.top.engine} of ${sorting.happened}`, duel?.rival.top ?? '–', sorting.top.past, sorting.top.poor, sorting.brier.engine.toFixed(3), duel?.rival.brier.toFixed(3) ?? '–', sorting.brier.flat.toFixed(3),
]
const leadRow = (name: string, lead: Duel['lead']['auc']): (string | number)[] => [name, lead.gain.toFixed(3), `${lead.low.toFixed(3)} to ${lead.high.toFixed(3)}`, `${(100 * lead.behind).toFixed(1)} in 100`, lead.low > 0 ? 'yes' : 'no']

function told({ score }: { score: Score }): string[] {
  const { unseen, silent } = surprises({ risk: score.risk }), { famine, takeovers } = score
  return [
    '', `## Started in ${score.from}, ${score.runs} runs`,
    ...table(['Quantity', 'Year', 'Countries', 'Engine, typical miss', 'Nothing changes', 'Trend goes on', 'Typical pace', 'Pace of its peers', 'Made for this quantity', 'Best', 'Engine'], score.quantities.map((miss) => [nameOf(miss.id), miss.until, miss.countries, miss.engine.toFixed(3), ...everywhere.map(({ id }) => miss[id]?.toFixed(3) ?? '–'), ownRule({ of: miss, write: (value) => value.toFixed(3) }), miss.engine <= miss[bestOf({ miss: miss }).id]! ? 'engine' : bestOf({ miss: miss }).name, against({ miss: miss })])),
    ...table(['Whole range', 'Miss (CRPS): engine', 'Typical pace', 'Pace of its peers', 'Engine', 'Truth inside the 80% range: engine', 'Typical pace', 'Pace of its peers', 'Engine with the widths of 2025'], score.quantities.map((miss) => [nameOf(miss.id), miss.cloud.toFixed(3), miss.rival.cloud.toFixed(3), miss.peer.cloud.toFixed(3), ranges({ miss: miss }), percent(miss.inside), percent(miss.rival.inside), percent(miss.peer.inside), percent(score.asNow!.find((entry) => entry.id === miss.id)!.inside)])),
    ...(score.un ? table([`Against the United Nations of ${score.from}, by country`, 'Countries', 'Engine, typical miss', 'United Nations'], score.un.map((entry) => [nameOf(entry.id), entry.countries, entry.engine.toFixed(3), entry.un.toFixed(3)])) : []),
    ...table(['Fighting inside countries', 'Countries', 'Happened', 'Engine expected', 'Formula expected', 'AUC engine', 'AUC formula', 'AUC record of 20 years', 'AUC poorest first', 'As many named as happened: engine', 'Formula', 'Record', 'Poorest', 'Brier engine', 'Brier formula', 'Brier, true rate for all'], [
      conflictRow('A new conflict in a state at peace', score.conflict, score.conflict),
      conflictRow('The same, with countries that were not states yet', score.withUnborn, score.withUnborn),
      conflictRow('Any year of civil war, all states', score.war),
    ]),
    ...table([`The engine’s lead over the better formula, ${score.conflict.regions} regions drawn again ${score.conflict.redraws} times`, 'Fitted on', 'Lead', '95 redraws in 100', 'Engine not ahead', 'Established'], ([['Share of the conflicts among as many countries named', 'top'], ['AUC', 'auc'], ['Brier', 'brier']] as const).map(([name, id]) => { const [head, ...rest] = leadRow(name, score.conflict.lead[id]); return [head, formNames[score.conflict.form[id]], ...rest] })),
    ...table(['Every version of the formula', 'Expected', 'AUC', 'As many named as happened', 'Brier', 'The engine’s lead in Brier', '95 redraws in 100', 'Engine not ahead', 'Established'], [
      ...score.conflict.faced.map((form) => { const [, ...rest] = leadRow('', form.lead.brier); return [formNames[form.id], form.expected.toFixed(1), form.auc.toFixed(3), form.top, form.brier.toFixed(3), ...rest] }),
      ...score.conflict.tried.map((form) => { const [, ...rest] = leadRow('', form.lead); return [`tried: ${form.name}`, form.expected.toFixed(1), form.auc.toFixed(3), '–', form.brier.toFixed(3), ...rest] }),
    ]),
    ...table(['Chance given', 'Countries', 'Average chance', 'Happened'], [...calibration({ risk: score.risk }).map((bin) => [`${percent(bin.from)}–${percent(bin.to)}`, bin.countries, percent(bin.chance), `${bin.happened} (${percent(bin.happened / bin.countries)})`]), ['All', score.conflict.countries, `${score.conflict.expected.toFixed(1)} countries expected`, `${score.conflict.happened} countries`]]),
    ...table(['World total', `In ${score.from}`, 'Happened', 'Engine, middle', '80% range', 'Inside', ...everywhere.map(({ name }) => name), 'Made for this total', 'As often as in the 20 years before', `United Nations of ${score.from}, moved to today’s figure for that year`, 'As printed'], score.totals.map((total) => [withUnit(total), total.start ?? '–', total.truth, total.middle, `${total.low}–${total.high}`, held(total), ...everywhere.map(({ id }) => (total.rules?.[id] === undefined ? '–' : large(total.rules[id]))), ownRule({ of: total.rules ?? {}, write: large }), total.rate ?? '–', total.un ?? '–', total.printed ?? '–'])),
    ...table(['The world year by year', 'Years', 'Inside the 80% range', 'Record below it', 'Record above it', 'Average miss: engine', 'Nothing changes', ...steps.map((years) => `After ${years} years: record; engine`)], score.paths.map((path) => {
      const went = walked({ path: path }), at = (k: number): { truth: number; low: number; middle: number; high: number } => ({ truth: path.truth[k], low: path.low[k], middle: path.middle[k], high: path.high[k] })
      return [withUnit(path), went.years, went.inside, went.below, went.above, Number(went.miss.toPrecision(3)), Number(went.still.toPrecision(3)), ...steps.map((k) => `${at(k).truth}; ${at(k).middle} (${at(k).low}–${at(k).high})${holdsIn(at(k)) ? '' : ', outside'}`)]
    })),
    ...table([`The first three years, ${score.from + 1} to ${score.from + 3}`, 'Happened', 'Engine, middle', '80% range', 'Inside', 'Miss (CRPS)', 'Simple rule, middle', '80% range', 'Inside', 'Miss (CRPS)'], score.soon.map((entry) => [soonNames[entry.id], entry.truth, entry.middle, `${entry.low} to ${entry.high}`, held(entry), entry.miss.toPrecision(3), entry.simple.middle, `${entry.simple.low} to ${entry.simple.high}`, held({ ...entry.simple, truth: entry.truth }), entry.simple.miss.toPrecision(3)])),
    ...table(['How long fighting inside countries lasts', 'Happened', 'Engine'], [['Conflicts over within their first year', percent(score.lasts.brief.truth), percent(score.lasts.brief.engine)], ['Countries at war that still are three years later', percent(score.lasts.stillWar.truth), percent(score.lasts.stillWar.engine)]]),
    '', `Moved to the engine’s own number of conflicts, the formula scores ${Math.abs(score.level.gain).toFixed(4)} ${score.level.gain > 0 ? 'worse' : 'better'} than the engine (Brier). The rest of the lead above is the level, not the ranking.`,
    ...table(['Two states that came to fight', 'Year', 'Chance given', 'Rank among all pairs'], score.pairs.came.map((entry) => [entry.pair, entry.year, percent(entry.chance), entry.rank || 'never'])),
    '', `Of the ${score.pairs.came.length} likeliest pairs, ${score.pairs.named} fought. Of the ${score.pairs.came.length} pairs that had fought most by then, each fight counting less the longer ago it began, ${score.pairs.lately} did.${score.pairs.brier ? ` The squared misses over all pairs add up to ${score.pairs.brier.engine.toFixed(1)} for the engine, ${score.pairs.brier.lately.toFixed(1)} for that count taken as a forecast and ${score.pairs.brier.nobody} for “nobody fights”.` : ''}`,
    '', `Rebels took power in a country ${takeovers.came} times up to ${takeovers.until}, ${takeovers.expected.toFixed(1)} times expected (80% range ${takeovers.range.join(' to ')}).`,
    '', `Famines of 100,000 deaths or more up to ${famine.until}: ${famine.came.length} began, ${famine.expected.toFixed(1)} expected (80% range ${famine.range.join(' to ')}). They killed ${(famine.came.reduce((sum, entry) => sum + entry.dead, 0) / 1e6).toFixed(1)} million, against ${(famine.dead / 1e6).toFixed(1)} million expected. Of the ${famine.places} likeliest countries, ${famine.named} had one. Of the ${famine.places} poorest, ${famine.poorest} did.`,
    ...table(['A famine began in', 'Year', 'Deaths', 'Chance given', 'Rank'], famine.came.map((entry) => [entry.iso3, entry.year, entry.dead, percent(entry.chance), entry.rank])),
    '', `Given under 50%, and one came: ${unseen.map((risk) => `${risk.name} ${came(risk)} (${percent(risk.chance)})`).join('; ') || 'none'}.`,
    '', `Given over 50%, and none came: ${silent.map((risk) => `${risk.name} (${percent(risk.chance)})`).join('; ') || 'none'}.`,
    '', `Not scored, because they were not states yet: ${score.unborn.map((risk) => `${risk.name} (${percent(risk.chance)}, ${came(risk)})`).join('; ') || 'none'}.`,
    ...table(['Rank', 'Country', 'Chance of a new conflict', 'What came'], score.risk.slice(0, 40).map((risk, at) => [at + 1, risk.name, percent(risk.chance), came(risk)])),
  ]
}
/** What each correction does from one start: the misses for the countries, then the world totals beside what happened. */
function tried({ score }: { score: Score }): string[] {
  const world = ['people', 'income', 'life', 'births', 'child', 'carbon'], parts = score.parts ?? []
  return parts.length === 0 ? [] : table([`Started in ${score.from}, ${parts[0].runs} runs each`, ...quantities.map(({ id }) => nameOf(id)), 'New conflicts (Brier)', 'Wars (Brier)', ...groups.map((group) => `${group === 'violence' ? 'Violence' : 'The rest'}: totals of the world inside, of ${score.totals.filter((total) => groupOf({ id: total.id }) === group).length}`), ...world.map((id) => withUnit(score.totals.find((total) => total.id === id)!))], [
    ...parts.map((part) => [partNames[part.id], ...quantities.map(({ id }) => part.misses[id].engine.toFixed(3)), part.conflict.toFixed(3), part.war.toFixed(3), ...heldOf({ part: part }), ...world.map((id) => part.totals[id])]),
    ['What happened', ...quantities.map(() => '–'), '–', '–', '–', '–', ...world.map((id) => score.totals.find((total) => total.id === id)!.truth)],
  ])
}
/** `all`: the scores of both files, for the rule of the shifts, which counts every start that has earlier ones to learn from. */
function report({ scores, all, fresh }: { scores: readonly Score[]; all: readonly Score[]; fresh: boolean }): string {
  return [
    fresh ? '# Other starts, the same outcomes' : '# The engine started in the past', '',
    'Written by `scripts/century/replay.ts`. A typical miss is the average distance between the middle of the runs and what happened.',
    ...(fresh ? ['Every start ends in 2025, so these share most of their years and outcomes with the starts of 1980, 1990 and 2000. They are no blind test. The last correction of the engine was made with these scores in view.'] : []),
    `The formula is a logistic regression on income, population, years of conflict in the last 20 and liberal democracy (\`scripts/century/rival.py\`). ${fitted({ scores: scores })} ${versions({ scores: scores })}`,
    'A new conflict is a year with 25 battle deaths or more after a year without. Income and carbon are compared as logarithms: a miss of 0.4 is a factor of 1.5.',
    'The typical pace: the middle country’s yearly change over the 20 years before the start (10 where the record is shorter). The pace of its peers: a straight line through all countries, from where each stood 20 years before the start to how fast it moved since, stepped forward each year. The range of both: how far each country’s own change lay from the forecast, growing with the square root of time (for the typical pace of democracy, from no change). They read nothing after the start.',
    'Three more simple forecasts are each made for one quantity. For people the ages of the start go on (“its people grow older”). For income every country grows by the average since 1870. For warming the world emits as much carbon every year as at the start, and carbon warms it as the engine has it (IPCC 2021). The last two get what the engine reads from outside the record about where incomes and warming go.',
    'The United Nations worked from the figures of their day. Their projection is moved to today’s figure for the start: people and child deaths by the ratio they expected, births and years of life by the difference (`un-then.json`, `un-2000.json`).',
    'The simple rule for the first three years is made of every stretch of three years within the 25 before the start.',
    'CRPS is the average distance between a range and what happened, less half the average distance inside the range. For a single figure it is the typical miss. Lower is better. Level: less than 3% better.',
    '', without({ scores: scores }),
    '', '## Wins and losses', '', `Middles, against the best of the simple forecasts. ${lost({ scores: scores })}`, ...(shared({ scores: scores }) === undefined ? [] : ['', shared({ scores: scores })!]), '', `Whole ranges, against the better of the two simple forecasts with a range. ${outranged({ scores: scores })}`,
    '', added({ scores: scores }), '', paced({ scores: scores }),
    '', 'New conflicts among the first countries named, engine / formula. The page leads with as many as really happened.',
    ...table(['Countries named', ...scores.map((score) => `From ${score.from}`)], [...scores[0].conflict.cuts.map(({ cut }, at) => [cut, ...scores.map((score) => `${score.conflict.cuts[at].engine} / ${score.conflict.cuts[at].rival}`)]), ['As many as happened', ...scores.map(({ conflict }) => `${conflict.top.engine} / ${conflict.rival.top} of ${conflict.happened}`)]]),
    '', '## What the corrections do', '', taught({ scores: all }), ...scores.flatMap((score) => tried({ score: score })),
    ...scores.flatMap((score) => told({ score: score })),
    '', '## What could carry later knowledge', '', 'Found in the checks of 23 December 2026 and corrected:', '', ...fixed.map((line) => `- ${line.text} ${line.detail}`), '', 'Still there:', '', ...remaining.map((line) => `- ${line.text} ${line.detail}`), '',
  ].join('\n')
}

if (isMainThread) {
  // The stored scores hold everything the reports say.
  const froms = options.words ? [] : options.starts.split(',').map(Number), made = options.words ? {} : await run({ runs: Number(options.runs), froms: froms, workers: Number(options.workers) })
  const sets = (['replay', 'fresh'] as const).map((name) => {
    const mine = Object.entries(made).filter(([from]) => main.includes(Number(from)) === (name === 'replay')), file = `${options.folder ?? 'src/data/century'}/${name}.json`
    // A few starts run again: the others stay, if they were run as often.
    const before = (options.write || options.words) && existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Replay) : null, runs = options.words && before ? before.runs : Number(options.runs)
    return { name: name, file: file, runs: runs, starts: { ...(before?.runs === runs ? before.starts : {}), ...Object.fromEntries(mine) } }
  }).filter((set) => Object.keys(set.starts).length > 0)
  const all = sets.flatMap((set) => Object.values(set.starts))
  for (const { name, file, runs, starts } of sets) {
    const scores = Object.values(starts), text = report({ scores: scores, all: all, fresh: name === 'fresh' })
    if (!options.write && !options.words) { console.log(text); continue }
    if (options.write) writeFileSync(file, `${JSON.stringify({ runs: runs, starts: starts } satisfies Replay)}\n`)
    writeFileSync(`${options.folder ?? 'research/century'}/${name}.md`, text)
    // Only a run of every start says that the whole file is of this engine.
    if (options.write && options.folder === undefined && Object.keys(starts).every((from) => from in made)) stamped({ results: [`${name}.json`], of: 'past' })
    console.log(`${name}: ${lost({ scores: scores })}\n${outranged({ scores: scores })}`)
  }
} else parentPort!.on('message', (task: Task) => { parentPort!.postMessage(scored(task)) })
