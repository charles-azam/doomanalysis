import { inWords } from './measure.ts'
import { holdsIn, quantities, ruleIds, surprises, walked, type FormId, type Lead, type Miss, type Part, type Path, type Quantity, type Risk, type Rule, type Score, type Total } from './replay.ts'
import type { SoonId } from './soon.ts'
import { blind, groupOf, groups, scaleOf, stretches, type Group } from './widen.ts'

/** Sentences and figures of the replay page. Each one reads the scores and stays true for others: where the engine loses, it says so. */
export const percent = (share: number): string => `${Math.round(100 * share)}%`
const plain = (value: number, digits: number): string => value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
export const list = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)
const many = ({ count, one, more }: { count: number; one: string; more: string }): string => `${count} ${count === 1 ? one : more}`

/** The engine names as many countries as really had a new conflict: a shorter or longer list would let the page choose the score. */
export const headline = ({ score }: { score: Score }): string =>
  `Of the ${score.conflict.happened} countries the engine called most at risk in ${score.from}, ${score.conflict.top.engine === 0 ? 'none' : score.conflict.top.engine} saw a new conflict by ${score.to}.`
/** The facts the formula of scripts/century/rival.py is fitted on, in its order. */
export const facts = 'income, population, years of conflict in the last 20, democracy'
/** The two ways to fit it. */
export const formNames: Record<FormId, string> = { yearly: 'one year at a time', whole: 'the whole span at once' }
/** How the formula is fitted, and what it could not be fitted on. */
export function fitted({ scores }: { scores: readonly Score[] }): string {
  const none = scores.filter((score) => score.conflict.faced.length === 1), spans = none.map((score) => score.to - score.from)
  return `The formula is fitted in two ways: one year at a time, with the chance held to the end, and on whole spans as long as the test that end by the start. ${none.length === 0 ? '' : `From ${list(none.map((score) => String(score.from)))} the second has nothing to learn from: the record holds no earlier span of ${list(spans.map(String))} years. `}On every score the engine meets the better of the two.`
}
/** The versions of the formula that were tried beside the two, and what the best of all of them does to the engine's lead. */
export function versions({ scores }: { scores: readonly Score[] }): string {
  const names = [...new Set(scores.flatMap((score) => score.conflict.tried.map((entry) => entry.name)))]
  const best = scores.map(({ from, conflict }) => ({ from: String(from), engine: conflict.brier.engine, ...[...conflict.tried, ...conflict.faced.map((form) => ({ brier: form.brier, lead: form.lead.brier }))].reduce((low, entry) => (entry.brier < low.brier ? entry : low)) }))
  const on = (result: ReturnType<typeof standing>): string[] => best.filter((entry) => standing({ lead: entry.lead }) === result).map((entry) => entry.from)
  const [sure, unsure, lost] = [on('leads'), on('unsure'), on('loses')], last = best.at(-1)!, shown = best.find((entry) => entry.from === '2000') ?? last
  return `${inWords(names.length).replace(/^./, (letter) => letter.toUpperCase())} more versions were tried. Against the best of all versions, chosen after the fact, the engine’s chances are ${[sure.length > 0 && `closer beyond luck from ${list(sure)}`, unsure.length > 0 && `closer from ${list(unsure)}, which could be luck`, lost.length > 0 && `no closer from ${list(lost)}`].filter(Boolean).join(', ')}. From ${shown.from} the best version scores ${shown.brier.toFixed(3)} and the engine ${shown.engine.toFixed(3)}, where 0 is perfect.`
}
export function beside({ score }: { score: Score }): string {
  const { rival, happened, countries } = score.conflict
  return `${happened} did in all. A formula fitted on four facts (${facts}), in the better of two ways, gets ${rival.top === 0 ? 'none' : rival.top} right, chance alone about ${Math.round((happened * happened) / countries)}.`
}
/** A lead is established when the engine keeps it in at least 97.5 redraws of the regions in 100. */
export const standing = ({ lead }: { lead: Lead }): 'leads' | 'unsure' | 'loses' => (lead.low > 0 ? 'leads' : lead.gain > 0 ? 'unsure' : 'loses')
/** Whether the engine beats the formula: on the first countries each names, on the order of all (AUC), and on the size of the chances (Brier). */
export function established({ score }: { score: Score }): string {
  const { lead, happened, countries } = score.conflict
  const tests = [{ name: `these ${happened}`, lead: lead.top }, { name: `the order of all ${countries} countries`, lead: lead.auc }, { name: 'the size of the chances', lead: lead.brier }]
  const on = (result: ReturnType<typeof standing>): string => list(tests.filter((entry) => standing({ lead: entry.lead }) === result).map((entry) => `on ${entry.name}`))
  const [sure, unsure, none] = [on('leads'), on('unsure'), on('loses')]
  return [sure && `The engine leads ${sure}.`, unsure && `The engine’s lead ${unsure} is not established.`, none && `The engine does no better ${none}.`].filter(Boolean).join(' ')
}
/** How often the lead is gone when the regions of the world are drawn again. */
export function redrawn({ score }: { score: Score }): string {
  const { lead, regions } = score.conflict
  const often = (share: number): string => (share < 0.005 ? 'less than once in 100' : many({ count: Math.round(100 * share), one: 'time in 100', more: 'times in 100' }))
  return `Neighbours share their wars, so the test draws the world’s ${regions} regions again at random. From ${score.from} the engine then fails to lead ${often(lead.top.behind)} on the countries named, ${often(lead.auc.behind)} on the order of all and ${often(lead.brier.behind)} on the size of the chances. Under 2.5 in 100, a lead is established.`
}
/** Countries expected to see a new conflict, and countries that did. */
export const counted = ({ score }: { score: Score }): string => `${Math.round(score.conflict.expected)} countries expected, ${score.conflict.happened} seen`
/** How well the engine sorts countries, in cases of a hundred. */
export function sorting({ score }: { score: Score }): string {
  const { auc, rival } = score.conflict
  const hundred = (value: number): number => Math.round(100 * value)
  return `Take one country where a conflict began and one where none did. The engine gave the first the higher chance ${hundred(auc.engine)} times in 100, the formula ${hundred(rival.auc)}, the years of conflict before ${hundred(auc.past)}, poverty alone ${hundred(auc.poor)}.`
}
export function expected({ score }: { score: Score }): string {
  const { expected: guess, happened, countries } = score.conflict
  const verdict = guess > happened * 1.15 ? ' It expected too many.' : guess < happened * 0.85 ? ' It expected too few.' : ''
  return `Of ${countries} states at peace in ${score.from}, it expected ${Math.round(guess)} to see a new conflict. ${happened} did.${verdict}`
}
export function surprised({ score }: { score: Score }): string {
  const { unseen, silent } = surprises({ risk: score.risk })
  return `${many({ count: unseen.length, one: 'conflict came', more: 'conflicts came' })} where it gave less than even odds. ${many({ count: silent.length, one: 'country', more: 'countries' })} it gave more than even odds stayed quiet.`
}
/** What the published futures have and a start in the past does not. */
export function without({ scores }: { scores: readonly Score[] }): string {
  const spans = scores.map((score) => score.to - score.from)
  return `Not in this test: AI, technologies, hazards, traded goods, the country files. It runs ${Math.min(...spans)} to ${Math.max(...spans)} years, the futures 75.`
}
/** The simple forecasts. The typical pace and the pace of the peers also have a range. The last three are each made for one quantity: people, whose ages one knows, income, and the warming of the world. */
export const simple = [
  { id: 'still', name: '“nothing changes”' },
  { id: 'trend', name: '“the trend goes on”' },
  { id: 'pace', name: '“the typical pace”' },
  { id: 'peers', name: '“the pace of its peers”' },
  { id: 'ages', name: '“its people grow older”' },
  { id: 'since', name: '“the average since 1870”' },
  { id: 'burnt', name: '“as much carbon as at the start”' },
] as const
type Simple = (typeof simple)[number]
/** The four that speak of every quantity have a column each in a table. The others, made for one quantity each, share the last. */
export const everywhere = simple.slice(0, 4), special = simple.slice(4)
/** What the forecast made for this quantity gives, with its name, or a dash where there is none. */
export function ownRule({ of, write }: { of: Partial<Record<Simple['id'], number>>; write: (value: number) => string }): string {
  const rule = special.find(({ id }) => of[id] !== undefined)
  return rule === undefined ? '–' : `${write(of[rule.id]!)}, ${rule.name}`
}
/** The simple forecast that came closest. */
export const bestOf = ({ miss }: { miss: Miss }): Simple => simple.reduce<Simple>((best, entry) => ((miss[entry.id] ?? Infinity) < (miss[best.id] ?? Infinity) ? entry : best), simple[0])
type Result = 'wins' | 'level' | 'loses'
/** Worse by any amount is a loss. Better by less than 3% is no win: another draw of the runs could turn it. */
const meet = ({ engine, rival }: { engine: number; rival: number }): Result => (engine > rival ? 'loses' : engine > 0.97 * rival ? 'level' : 'wins')
/** The engine's middle meets the best of them. */
export const against = ({ miss }: { miss: Miss }): Result => meet({ engine: miss.engine, rival: miss[bestOf({ miss: miss }).id] ?? Infinity })
/** The engine's whole range meets the better of the two simple forecasts with a range: the typical pace and the pace of the peers. */
export const ranges = ({ miss }: { miss: Miss }): Result => meet({ engine: miss.cloud, rival: Math.min(miss.rival.cloud, miss.peer.cloud) })
export const nameOf = ({ id }: { id: Quantity }): string => quantities.find((entry) => entry.id === id)!.name
type Case = { from: number; miss: Miss; result: Result }
const casesOf = ({ scores, test }: { scores: readonly Score[]; test: (entry: { miss: Miss }) => Result }): Case[] => scores.flatMap((score) => score.quantities.map((miss) => ({ from: score.from, miss: miss, result: test({ miss: miss }) })))
/** The quantities of some cases, each with its starts. */
const places = (kept: readonly Case[]): string[] => quantities.flatMap(({ id, name }) => {
  const from = kept.filter((entry) => entry.miss.id === id).map((entry) => entry.from)
  return from.length === 0 ? [] : [`${name.toLowerCase()} (${from.join(', ')})`]
})
/** What a count of wins over several starts does not say by itself. */
export const overlapping = ({ scores }: { scores: readonly Score[] }): string => (scores.length < 2 ? 'The rules were chosen after these scores were seen.' : `The ${inWords(scores.length)} starts overlap, and the rules were chosen after these scores were seen.`)
/**
 * On income, the engine beside every country at the average since 1870, a number it reads at every start, and beside every country at its own pace of the world: what is left is what it knows of single countries.
 */
export function shared({ scores }: { scores: readonly Score[] }): string | undefined {
  const rows = scores.flatMap((score) => score.quantities.filter((miss) => miss.id === 'gdp').map((miss) => ({ from: score.from, miss: miss })))
  if (rows.length === 0 || rows.some(({ miss }) => miss.since === undefined || miss.shared === undefined)) return undefined
  const met = (rival: (miss: Miss) => number): Record<Result, number> => { const results = rows.map(({ miss }) => meet({ engine: miss.engine, rival: rival(miss) })); return { wins: results.filter((result) => result === 'wins').length, level: results.filter((result) => result === 'level').length, loses: results.filter((result) => result === 'loses').length } }
  const said = ({ wins, level, loses }: Record<Result, number>): string => list([`closer from ${wins === 0 ? 'none' : inWords(wins)} of ${inWords(rows.length)} starts`, ...(level > 0 ? [`level from ${inWords(level)}`] : []), ...(loses > 0 ? [`further off from ${inWords(loses)}`] : [])])
  const [known, own, others] = [met((miss) => miss.since!), met((miss) => miss.shared!), met((miss) => Math.min(miss.still, miss.trend, miss.pace, miss.peers))], sure = rows.filter(({ miss }) => against({ miss: miss }) === 'wins' && miss.lead.low > 0).length
  return `On income ${sure === 0 ? 'no lead of the engine is beyond luck' : `the lead of the engine is beyond luck from ${inWords(sure)} of ${inWords(rows.length)} starts`}. At every start it reads one number that the other simple forecasts do not get, the average growth of the world since 1870. Beside a forecast that gives every country that average, the engine is ${said(known)}. Beside the others alone it is ${said(others)}. Beside every country at the engine’s own pace of the world it is ${said(own)}: that is what its rules for single countries add.`
}
/** On people, the engine beside the one simple forecast that knows how old they are, and beside the best of the others. */
export function older({ scores }: { scores: readonly Score[] }): string | undefined {
  const rows = scores.flatMap((score) => score.quantities.filter((miss) => miss.id === 'pop')).flatMap((miss) => (miss.ages === undefined ? [] : [{ ages: miss.engine / miss.ages, others: miss.engine / Math.min(miss.still, miss.trend, miss.pace, miss.peers) }]))
  if (rows.length === 0) return undefined
  const span = (id: 'ages' | 'others'): string => { const [low, high] = [Math.min, Math.max].map((end) => plain(end(...rows.map((row) => row[id])), 2)); return low === high ? low : `${low} to ${high}` }
  return `On people the engine’s typical miss is ${span('ages')} times that of the forecast that knows how old they are, and ${span('others')} times that of the best of the others.`
}
/** Where the engine does no better than a simple forecast, which one, and the starts it happened from. */
export function lost({ scores }: { scores: readonly Score[] }): string {
  const every = casesOf({ scores: scores, test: against })
  const losses = simple.map(({ id, name }) => ({ name: name, id: id, where: places(every.filter((entry) => entry.result === 'loses' && bestOf({ miss: entry.miss }).id === id)) })).filter((entry) => entry.where.length > 0)
    .map((entry) => ` ${entry.name.charAt(0)}${entry.name.charAt(1).toUpperCase()}${entry.name.slice(2)} beats it on ${list(entry.where)}.`)
  const level = places(every.filter((entry) => entry.result === 'level'))
  return `The engine beats every simple forecast ${every.filter((entry) => entry.result === 'wins').length} times out of ${every.length} and loses ${every.filter((entry) => entry.result === 'loses').length}.${losses.join('')}${level.length > 0 ? ` It is level on ${list(level)}.` : ''} ${overlapping({ scores: scores })}`
}
/** Wins and losses of the engine's whole range against the better of the two simple forecasts that have one. */
export function outranged({ scores }: { scores: readonly Score[] }): string {
  const every = casesOf({ scores: scores, test: ranges })
  const of = (result: Result): Case[] => every.filter((entry) => entry.result === result)
  const [losses, level] = [of('loses'), of('level')]
  return `The engine wins ${of('wins').length} times out of ${every.length} and loses ${losses.length}${losses.length === 0 ? '' : `: ${list(places(losses))}`}.${level.length === 0 ? '' : ` It is level on ${list(places(level))}.`}`
}
/** A typical miss in words: a factor for what is compared as a ratio, else its own unit. */
export function missed({ id, value }: { id: Quantity; value: number }): string {
  const quantity = quantities.find((entry) => entry.id === id)!
  if (quantity.log) return `×${plain(Math.exp(value), 2)}`
  return id === 'life' ? `${plain(value, 1)} years` : plain(value, id === 'libdem' ? 3 : 2)
}
export function held({ scores }: { scores: readonly Score[] }): string {
  const every = scores.flatMap((score) => score.quantities.map((miss) => ({ from: score.from, name: nameOf({ id: miss.id }).toLowerCase(), inside: miss.inside, pace: miss.rival.inside, peers: miss.peer.inside })))
  const narrow = every.filter((entry) => entry.inside < 0.7).length, [pace, peers] = (['pace', 'peers'] as const).map((id) => every.filter((entry) => entry[id] < 0.7).length)
  const worst = every.reduce((low, entry) => (entry.inside < low.inside ? entry : low))
  return `The truth should fall inside 80 times in 100. ${narrow === 0 ? 'It never fell inside less than 70 times.' : `It did so less than 70 times in ${narrow} of ${every.length} cases: there the engine was too sure of itself.`} Worst: ${worst.name} from ${worst.from}, ${percent(worst.inside)}. The range of the typical pace fell below 70 in ${pace}, that of the pace of its peers in ${peers}.`
}
/** What the simple forecasts of every country add up to for the world, against the engine's middle: for each total and start, how far each lies from what came. */
export type Summed = { id: string; from: number; engine: number; rules: Partial<Record<Rule, number>> }
/** How far a figure lies from what came, on the scale of its quantity. */
export const apart = ({ total, value }: { total: Total; value: number }): number => (scaleOf({ id: total.id }) === 'plain' ? Math.abs(value - total.truth) : Math.abs(Math.log(Math.max(1e-6, value) / Math.max(1e-6, total.truth))))
export const summed = ({ scores }: { scores: readonly Score[] }): Summed[] => scores.flatMap((score) => score.totals.flatMap((total) => (total.rules === undefined ? [] : [{
  id: total.id, from: score.from, engine: apart({ total: total, value: total.middle }), rules: Object.fromEntries(Object.entries(total.rules).map(([rule, value]) => [rule, apart({ total: total, value: value })])),
}])))
const worldNames: Record<string, string> = { people: 'people', income: 'income', life: 'life expectancy', births: 'births', child: 'child deaths', carbon: 'carbon', energy: 'energy', oil: 'oil', clean: 'clean power', warming: 'warming', democracy: 'democracy' }
/** How often each simple forecast is closer than the engine on the totals of the world, and where one of them is so from nearly every start. */
export function added({ scores }: { scores: readonly Score[] }): string {
  const every = summed({ scores: scores }), won = (rule: Rule, rows: readonly Summed[]): number => rows.filter((row) => (row.rules[rule] ?? Infinity) < row.engine).length
  const best = every.filter((row) => ruleIds.every((rule) => (row.rules[rule] ?? Infinity) > row.engine)).length, ids = [...new Set(every.map((row) => row.id))]
  const counts = simple.map(({ id, name }) => ({ name: name, count: won(id, every), of: every.filter((row) => row.rules[id] !== undefined).length })).filter((entry) => entry.of > 0).sort((a, b) => b.count - a.count)
  // A rule that is closer from all starts but one, or from all.
  const ahead = scores.length < 3 ? [] : ids.flatMap((id) => { const rows = every.filter((row) => row.id === id), top = simple.map((rule) => ({ ...rule, count: won(rule.id, rows) })).sort((a, b) => b.count - a.count)[0]; return top.count >= rows.length - 1 ? [`${top.name} is closer on ${worldNames[id] ?? id} from ${top.count === rows.length ? `all ${inWords(top.count)}` : `${inWords(top.count)} of ${inWords(rows.length)}`} starts`] : [] })
  return `On the world’s totals the simple forecasts are added up over countries and set against the engine’s middle, ${every.length} times. Closer than the engine: ${list(counts.map(({ name, count, of }) => `${name} in ${count}${of === every.length ? '' : ` of ${of}`}`))}. The engine is closer than each of them in ${best}.${ahead.length === 0 ? '' : ` ${ahead.map((text) => `${text.charAt(0)}${text.charAt(1).toUpperCase()}${text.slice(2)}`).join('. ')}.`}`
}
/** The same for what is counted in events: as many a year as over the 20 years before the start. */
export function paced({ scores }: { scores: readonly Score[] }): string {
  const rows = scores.flatMap((score) => score.totals.flatMap((total) => (total.rate === undefined || total.id === 'coups' ? [] : [{ engine: Math.abs(total.middle - total.truth), rate: Math.abs(total.rate - total.truth) }])))
  const [closer, further] = [rows.filter((row) => row.engine < row.rate).length, rows.filter((row) => row.rate < row.engine).length]
  return `Conflicts and wars are set against a count that goes on as over the 20 years before the start, and countries in conflict against the number at the start. The engine is closer ${closer} times out of ${rows.length}, the simple count ${further}. Coups are left out: the rule that sets their level was kept after seeing these totals.`
}
export const caught = ({ total }: { total: Total }): boolean => holdsIn(total)
/** What a range of 80 runs in 100 should miss. */
const due = (count: number): number => Math.round(0.2 * count)
/** The counts of violence by kind: the engine draws each from its own rates. */
const violent = [
  { name: 'fights and wars between states', ids: ['states', 'stateWars'] },
  { name: 'coups', ids: ['coups'] },
  { name: 'conflicts inside countries', ids: ['conflicts', 'countries', 'now', 'war'] },
]
export type Outside = { out: number; of: number; due: number }
/** How many totals of the world fell outside their range at the end of the runs, and how many should have. Violence and the rest are counted apart: together, what is too narrow and what is too wide add up to a share that looks right. */
export function outside({ scores }: { scores: readonly Score[] }): Record<Group, Outside> & { kinds: (Outside & { name: string })[] } {
  const every = scores.flatMap((score) => score.totals), count = (rows: readonly Total[]): Outside => ({ out: rows.filter((total) => !caught({ total: total })).length, of: rows.length, due: due(rows.length) })
  const of = (group: Group): Outside => count(every.filter((total) => groupOf({ id: total.id }) === group))
  return { violence: of('violence'), rest: of('rest'), kinds: violent.map(({ name, ids }) => ({ name: name, ...count(every.filter((total) => ids.includes(total.id))) })) }
}
/** The totals that a correction holds, violence first. A file written before they were counted apart has no answer. */
export const heldOf = ({ part }: { part: Part }): string[] => groups.map((group) => (typeof part.held === 'number' ? '–' : String(part.held[group])))
/** The two counts in a sentence, which is the only way they are given. */
export function parted({ scores }: { scores: readonly Score[] }): string {
  const { violence, rest, kinds } = outside({ scores: scores })
  return `Of the counts of violence, ${violence.out} of ${violence.of} fell outside their 80% range, where ${violence.due} would be right: ${list(kinds.map((kind) => `${kind.out} of ${kind.of} on ${kind.name}`))}. Of the other totals ${rest.out} of ${rest.of} did, where ${rest.due} would be right.`
}
/** How often the record of the world lay inside the range of a year, and what the widths that earlier starts ask for do to years they never saw. */
export function trusted({ scores }: { scores: readonly Score[] }): string {
  const rows = stretches({ starts: scores }).sort((a, b) => a.inside / a.years - b.inside / b.years), unseen = blind({ starts: scores })
  const of = (group: Group): { share: string; lines: string } => {
    const mine = rows.filter((row) => groupOf({ id: row.id }) === group), all = (value: (row: (typeof rows)[number]) => number): number => mine.reduce((sum, row) => sum + value(row), 0), [worst, best] = [mine[0], mine.at(-1)!]
    return { share: percent(all((row) => row.inside) / all((row) => row.years)), lines: `from ${percent(worst.inside / worst.years)} for ${worst.name.toLowerCase()} to ${percent(best.inside / best.years)} for ${best.name.toLowerCase()}` }
  }
  const [violence, rest] = [of('violence'), of('rest')], held = (group: Group): string => `${percent(unseen[group].after / unseen[group].years)}, against ${percent(unseen[group].before / unseen[group].years)} as they are`
  return `From ${inWords(scores.length)} starts in the past, the 80% ranges held the record of fighting in ${violence.share} of the years, ${violence.lines}. They held the other lines in ${rest.share}, ${rest.lines}. Made as wide as earlier starts alone asked for, the ranges of the ${inWords(unseen.from.length)} starts from ${unseen.from[0]} hold fighting in ${held('violence')}, and the other lines in ${held('rest')}.`
}
export function totalled({ scores }: { scores: readonly Score[] }): string {
  const last = scores[scores.length - 1], { violence, rest } = outside({ scores: scores })
  const missedLast = last.totals.filter((total) => !caught({ total: total })).map((total) => `${total.name.charAt(0).toLowerCase()}${total.name.slice(1)} (too ${total.truth < total.low ? 'high' : 'low'})`)
  return `At the end of the runs ${violence.out} of ${violence.of} counts of violence lay outside their range, where ${violence.due} would be right, and ${rest.out} of the ${rest.of} other totals, where ${rest.due} would be. From ${last.from} it missed ${missedLast.length === 0 ? 'none' : list(missedLast)}.`
}
export function amount({ value, unit }: { value: number; unit: string }): string {
  if (unit === '$') return `$${plain(Math.round(value / 100) * 100, 0)}`
  return plain(value, unit === 'births' ? 2 : unit === 'billion' || unit === 'years' ? 1 : 0)
}
/** A year of a path is one of these after the start. */
export const steps = [3, 5, 10] as const
/** The number of countries with a conflict inside, year by year: how long the record stayed in the range, and where it went when it left. */
export function followed({ score }: { score: Score }): string {
  const path = score.paths.find((entry) => entry.id === 'conflict')!, { years, inside, below, above, miss, still } = walked({ path: path }), countries = (value: number): string => (value < 9.95 ? plain(value, 1) : plain(value, 0))
  const out = [below > 0 && `below it in ${below}`, above > 0 && `above it in ${above}`].filter((part) => part !== false)
  const verdict = miss < 0.97 * still ? 'closer than' : miss > still ? 'further off than' : 'about as far off as'
  return `From ${score.from} the record lay inside the range in ${inside} of ${years} years${out.length === 0 ? '' : `, ${out.join(' and ')}`}. The middle was ${countries(miss)} countries off in an average year, ${verdict} “nothing changes” with ${countries(still)}.`
}
/** The same over several starts: the share of all their years inside, against the 80% that would be right. */
export function kept({ scores }: { scores: readonly Score[] }): string {
  const went = scores.map((score) => walked({ path: score.paths.find((entry) => entry.id === 'conflict')! })), sum = (of: (row: (typeof went)[number]) => number): number => went.reduce((all, row) => all + of(row), 0)
  const years = sum((row) => row.years), share = sum((row) => row.inside) / years, better = went.filter((row) => row.miss < 0.97 * row.still).length
  return `From ${scores.length} starts the record lay inside the range in ${percent(share)} of the years. ${share < 0.75 ? 'That is too seldom: 80% would be right.' : share > 0.85 ? 'That is too often: 80% would be right.' : 'About 80% is right.'} The middle beat “nothing changes” from ${better === 0 ? 'none' : better} of them.`
}
/**
 * What the last two starts made of the number of countries in conflict, beside the fall that the futures hold: the figure of 2100 if it is missed in the same proportion.
 * No correction: two starts that share fifteen years are one case. It says how much a reader may lean on the fall.
 */
export function fallen({ scores, middle, none }: { scores: readonly Score[]; /** Countries in conflict in 2100 in the middle of the futures, and where riches bring no peace. */ middle: number; none: number }): string {
  const last = [...scores].sort((a, b) => a.from - b.from).slice(-2).map((score) => ({ from: score.from, to: score.to, total: score.totals.find((total) => total.id === 'now')! })), truth = last[0].total.truth
  const times = last.reduce((sum, { total }) => sum + total.truth / total.middle / last.length, 0), said = last.map(({ total }) => String(Math.round(total.middle)))
  return `The starts of ${list(last.map(({ from }) => String(from)))} foresaw ${said[0] === said[1] ? said[0] : list(said)} for ${last[0].to}, and ${truth} came. Missed in the same proportion, the ${middle} of 2100 would be ${Math.round(middle * times)}. If riches brought no peace, it would be ${none}.`
}
/** Whether a range held the record at the end and on the way, for a row that shows only the last year. */
export function wayTo({ path }: { path: Path }): string {
  const { years, inside } = walked({ path: path }), at = path.truth.length - 1
  return `${holdsIn({ truth: path.truth[at], low: path.low[at], high: path.high[at] }) ? 'inside' : 'outside'} at the end, inside in ${inside} of ${years} years`
}
/** The numbers of the first three years after a start. */
export const soonNames: Record<SoonId, string> = {
  'active 1': 'Countries with a conflict inside, 1st year', 'active 2': 'The same, 2nd year', 'active 3': 'The same, 3rd year', start: 'New conflicts', coup: 'Coup attempts', famine: 'New famines of 100,000 deaths', fights: 'New fights between states', wars: 'New wars between states',
  growth: 'Growth of the world, % a year', carbon: 'Carbon dioxide, % more than at the start',
}
/** The corrections that replay.ts tries from every start. */
export const partNames: Record<string, string> = {
  none: 'Nothing learned from the past', widths: 'Wider ranges, as the engine runs', shifts: 'Wider ranges and all seven shifts', growth: 'Wider ranges and the shift of growth', carbon: 'of carbon', child: 'of child deaths', births: 'of births', life: 'of life expectancy', onset: 'of new conflicts', rise: 'of conflicts that become wars',
}
/** What each shift is judged by. */
const measures: Record<string, { name: string; of: (part: Part) => number }> = {
  growth: { name: 'growth', of: (part) => part.misses.gdp.engine }, carbon: { name: 'carbon', of: (part) => part.misses.co2.engine }, child: { name: 'child deaths', of: (part) => part.misses.child.engine }, births: { name: 'births', of: (part) => part.misses.fertility.engine },
  life: { name: 'life expectancy', of: (part) => part.misses.life.engine }, onset: { name: 'new conflicts', of: (part) => part.conflict }, rise: { name: 'conflicts that become wars', of: (part) => part.war },
}
export type Shift = { id: string; name: string; starts: { from: number; with: number; without: number }[]; /** How much the shift adds to the miss, as a share, over all starts and without the start it helps most. */ all: number; rest: number; passes: boolean }
/**
 * The rule for a shift learned from past misses: it has to lower the miss of what it shifts by 3% or more, the start that it helps most left out. A gain that rests on one start is no gain.
 * No shift is used in the engine. A test fails if one passes, so that the choice is made again (tune.ts).
 */
export function shiftsOf({ scores }: { scores: readonly Score[] }): Shift[] {
  const tested = scores.filter((score) => score.parts)
  return Object.entries(measures).map(([id, { name, of }]) => {
    const starts = tested.map((score) => { const part = (wanted: string): number => of(score.parts!.find((entry) => entry.id === wanted)!); return { from: score.from, with: part(id), without: part('widths') } })
    const added = (rows: typeof starts): number => rows.reduce((sum, row) => sum + row.with, 0) / rows.reduce((sum, row) => sum + row.without, 0) - 1
    const helped = starts.reduce((best, row) => (row.with / row.without < best.with / best.without ? row : best), starts[0]), rest = starts.length < 2 ? Number.NaN : added(starts.filter((row) => row !== helped))
    return { id: id, name: name, starts: starts, all: starts.length === 0 ? Number.NaN : added(starts), rest: rest, passes: rest < -0.03 }
  })
}
/** What the corrections learned from earlier starts do to later years. */
export function taught({ scores }: { scores: readonly Score[] }): string {
  const tested = scores.filter((score) => score.parts), shifts = shiftsOf({ scores: tested })
  if (tested.length < 2) return 'Too few of these starts have an earlier one to learn from.'
  const average = (id: string, value: (entry: Part['misses'][Quantity]) => number): number => { const rows = tested.flatMap((score) => Object.values(score.parts!.find((part) => part.id === id)!.misses).map(value)); return rows.reduce((sum, one) => sum + one, 0) / rows.length }
  const grew = tested.flatMap((score) => quantities.map(({ id }) => { const miss = (part: string): number => score.parts!.find((entry) => entry.id === part)!.misses[id].engine; return miss('widths') / miss('none') })).reduce((sum, value, _, all) => sum + value / all.length, 0) - 1
  const signed = (value: number): string => `${value < -0.0005 ? '−' : value > 0.0005 ? '+' : ''}${plain(Math.abs(100 * value), 1)}%`
  const passing = shifts.filter((shift) => shift.passes)
  return `The engine uses the wider ranges and no shift. The wider ranges take the share of countries inside from ${percent(average('none', (entry) => entry.inside))} to ${percent(average('widths', (entry) => entry.inside))} and change the typical miss by ${signed(grew)}. What each shift adds to the miss of what it shifts, over ${tested.length} starts, and without the start it helps most: ${list(shifts.map((shift) => `${shift.name} ${signed(shift.all)} and ${signed(shift.rest)}`))}. A shift would have to take 3% off without that start. ${passing.length === 0 ? 'None does.' : `${list(passing.map((shift) => shift.name))} would.`}`
}
/** How long fighting inside countries lasts. */
type Lasts = Record<'brief' | 'stillWar', { truth: number; engine: number }>
export const lastsIn = ({ score }: { score: Score & { lasts?: Lasts } }): Lasts | null => score.lasts ?? null
/** What a total was in the year of the start, for the totals that can stand still. */
export const atStart = ({ total }: { total: Total }): number | null => (total.id === 'now' ? (total.start ?? null) : null)
export const lengths = [
  { id: 'brief', name: 'New conflicts over within a year' },
  { id: 'stillWar', name: 'Wars still wars three years on' },
] as const
/** Where the fighting of the engine lasts too long or too short, by more than a tenth of all cases. */
export function lasted({ scores }: { scores: readonly Score[] }): string {
  const every = scores.flatMap((score) => { const lasts = lastsIn({ score: score }); return lasts === null ? [] : lengths.map(({ id }) => ({ id: id, from: score.from, gap: lasts[id].engine - lasts[id].truth })) })
  const far = every.filter((entry) => Math.abs(entry.gap) > 0.1)
  const said = lengths.flatMap(({ id }) => [1, -1].flatMap((side) => {
    const from = far.filter((entry) => entry.id === id && Math.sign(entry.gap) === side).map((entry) => String(entry.from))
    return from.length === 0 ? [] : [`${id === 'brief' ? 'new conflicts end within a year' : 'wars go on'} too ${side > 0 ? 'often' : 'seldom'} (from ${list(from)})`]
  }))
  return `The engine comes within 10 points of the record ${many({ count: every.length - far.length, one: 'time', more: 'times' })} out of ${every.length}.${said.length === 0 ? '' : ` In the engine, ${list(said)}.`}`
}
export const came = ({ risk }: { risk: Risk }): string => (risk.began === null ? 'nothing' : `${risk.began}${risk.war ? ', war' : ''}`)
