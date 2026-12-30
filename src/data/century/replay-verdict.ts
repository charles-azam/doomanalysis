import { valueOf, walked, type History, type Miss, type Risk, type Score, type Total } from '../../model/century/replay.ts'
import { against, apart, list, nameOf, outside, percent, simple, standing, summed } from '../../model/century/replay-words.ts'

/** The plain verdict of /century/2000/ and its short stories, for readers who know no statistics. Each sentence is chosen by the scores: where the engine loses or its lead could be luck, that is what is said. */

const small = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const word = (count: number): string => small[count] ?? String(count)

/** The engine names as many countries as really saw a conflict: another number would let the page choose its score. */
export const named = ({ score }: { score: Score }): string => `Started in ${score.from}, our simulation named ${score.conflict.top.engine} of the ${score.conflict.happened} countries where civil conflict began.`
/** The formula's count, for the starts that have one line each. */
export const versus = ({ score }: { score: Score }): string => `The formula named ${score.conflict.rival.top}.`
/** What simple forecasts did better, with its names, then what they did not. */
export function beaten({ score }: { score: Score }): string {
  const of = (result: 'wins' | 'level' | 'loses'): string[] => score.quantities.filter((miss: Miss) => against({ miss: miss }) === result).map((miss) => nameOf({ id: miss.id }).toLowerCase())
  const [lost, even, won] = [of('loses'), of('level'), of('wins')]
  const first = lost.length === 0 ? `No simple forecast beat it on ${word(score.quantities.length)} other measures.` : `Simple forecasts beat it on ${word(lost.length)} of ${word(score.quantities.length)} other measures: ${list(lost)}.`
  return [first, won.length > 0 && `It beat them on ${list(won)}.`, even.length > 0 && `On ${list(even)} it was level.`].filter(Boolean).join(' ')
}
/** How often the world totals fell inside the engine's ranges. */
export function ranges({ score }: { score: Score }): string {
  const { violence, rest } = outside({ scores: [score] })
  return `For ${word(violence.of + rest.of)} totals of the world it gave a range that should hold what came eight times in ten. On wars, conflicts and coups ${violence.of - violence.out} of ${violence.of} did, and on the rest ${rest.of - rest.out} of ${rest.of}.`
}
/** The same count for the formula and for chance alone. */
export function rivals({ score }: { score: Score }): string {
  const { rival, happened, countries } = score.conflict
  return `A simple formula that knows four things about each country (income, people, past conflict, democracy) named ${rival.top}. Names drawn from a hat would give about ${Math.round((happened * happened) / countries)}.`
}
/** How often the lead is gone when the regions of the world are drawn again. */
export function shaken({ score }: { score: Score }): string {
  const { lead, regions, rival, happened } = score.conflict
  const level = lead.brier.gain > 0 && score.level.gain < 0.5 * lead.brier.gain ? ` Most of its lead on the chances comes from the number of conflicts: the formula expected ${Math.round(rival.expected)}, and ${happened} came.` : ''
  const often = (share: number): string => (share < 0.005 ? 'in less than one' : `in ${Math.round(100 * share)}`)
  return `Could the engine’s lead be luck? Neighbours share their wars, so the test draws the world’s ${regions} regions again at random, thousands of times, and counts how often the engine would no longer lead. Of 100 draws that happens ${often(lead.top.behind)} for the countries named, ${often(lead.auc.behind)} for the order of all countries and ${often(lead.brier.behind)} for the chances themselves. A lead counts only when it is gone in fewer than 2.5.${level}`
}
/** Whether the engine did better than the formula, and whether that could be luck: on the countries named, then on the chances it gave to all of them. */
export function luck({ score }: { score: Score }): string {
  const { lead, top, rival, faced } = score.conflict, more = top.engine - rival.top, by = (count: number): string => word(Math.abs(count))
  const naming = more < 0 ? `The formula named ${by(more)} more.` : more === 0 ? 'So on the names it is a draw.' : standing({ lead: lead.top }) === 'leads' ? `The engine named ${by(more)} more, too many to be luck.` : `The engine named ${by(more)} more, which could be luck.`
  const chances = { leads: 'the engine’s chances lay closer to what came, by more than luck explains.', unsure: 'the engine’s chances lay a little closer to what came, which could be luck.', loses: 'the formula’s chances lay as close to what came or closer.' }[standing({ lead: lead.brier })]
  // The stronger way to fit the formula needs a span as long as the test before the start.
  const early = faced.length === 1 && standing({ lead: lead.brier }) === 'leads' ? ` From so early a start the formula can only be fitted one year at a time, which is the weaker way.` : ''
  return `${naming} Both also gave every country a chance: ${chances}${early}`
}
/** The world's totals: the engine's middle against the simple forecasts of every country, added up. */
export function summedUp({ score }: { score: Score }): string {
  const rows = summed({ scores: [score] }), closest = rows.filter((row) => simple.every(({ id }) => (row.rules[id] ?? Infinity) > row.engine)), closer = simple.map(({ id, name }) => ({ name: name, count: rows.filter((row) => (row.rules[id] ?? Infinity) < row.engine).length })).filter((entry) => entry.count > 0).sort((a, b) => b.count - a.count)
  return `For ${word(rows.length)} totals of the world the engine was closer than every simple forecast on ${word(closest.length)}${closest.length === 0 ? '' : ` (${list(closest.map((row) => figures[row.id] ?? row.id))})`}. ${closer.length === 0 ? 'None of them was closer on any.' : `Closer than the engine: ${list(closer.map(({ name, count }) => `${name} on ${word(count)}`))}.`}`
}

/** Who fought whom where a civil war came after 2000, as the Uppsala programme names the sides (UCDP/PRIO 26.1), in the first year with 1,000 battle deaths. */
export const fought: Record<string, string> = {
  AZE: 'the army fought the forces of the Republic of Artsakh, which Armenia backed',
  BFA: 'the army fought JNIM and the Islamic State',
  HTI: 'the police fought the armed gangs of Viv Ansanm',
  IRQ: 'the new government and the army of the United States fought the Mahdi Army and Ansar al-Islam',
  LBY: 'the army fought the forces of the National Transitional Council, which NATO backed from the air',
  MLI: 'the army fought JNIM and the Islamic State',
  NGA: 'the army fought Boko Haram',
  PAK: 'the army fought the Pakistani Taliban',
  SOM: 'the government and the army of Ethiopia fought the Islamic Courts Union and al-Shabaab',
  SYR: 'the army fought the Free Syrian Army',
  UKR: 'the army fought the Donetsk and Luhansk People’s Republics, which Russia armed and reinforced',
  YEM: 'the army fought the Houthis and al-Qaeda in the Arabian Peninsula',
}
export type Story = { kind: string; name: string; chance: string; text: string; came: boolean }
/** Three countries, picked by rule: of those where war came, the one it feared for most and the one it feared for least, and the quiet one it feared for most. */
export function stories({ score, history, names }: { score: Score; history: History; names: ReadonlyMap<string, string> }): Story[] {
  const name = (risk: Risk): string => names.get(risk.iso3) ?? risk.name
  const at = ({ iso3, name: key, year }: { iso3: string; name: string; year: number }): number => valueOf({ history: history, iso3: iso3, name: key, year: year }) ?? 0
  const years = Array.from({ length: score.to - score.from }, (_, k) => score.from + 1 + k)
  const people = (risk: Risk): number => at({ iso3: risk.iso3, name: 'pop', year: score.from })
  const wars = score.risk.filter((risk) => risk.war)
  const came = (risk: Risk): string => {
    const war = years.find((year) => at({ iso3: risk.iso3, name: 'civil', year: year }) >= 2)
    const who = fought[risk.iso3], said = who === undefined ? '' : `: ${who}`
    return war === risk.began ? `War began in ${war}${said}.` : `Fighting began in ${risk.began}. By ${war} it was a war${said}.`
  }
  const story = ({ kind, risk, text }: { kind: string; risk: Risk | undefined; text: (risk: Risk) => string }): Story[] => (risk === undefined ? [] : [{ kind: kind, name: name(risk), chance: percent(risk.chance), text: text(risk), came: risk.began !== null }])
  const least = [...wars].sort((a, b) => a.chance - b.chance || people(b) - people(a))[0]
  // A country that fought another state is no quiet country, though no civil conflict came.
  const quiet = score.risk.filter((risk) => risk.began === null && !years.some((year) => at({ iso3: risk.iso3, name: 'interstate', year: year }) > 0)).sort((a, b) => b.chance - a.chance)[0]
  return [
    ...story({ kind: 'It saw this one coming', risk: [...wars].sort((a, b) => b.chance - a.chance)[0], text: came }),
    ...story({ kind: 'It missed this one', risk: least, text: came }),
    ...story({ kind: 'It feared for this one', risk: quiet, text: () => `Nothing came. By ${score.to} it had seen no conflict at all.` }),
  ]
}
/** Countries it feared for that saw no civil conflict and yet fought another state: the page counts them as quiet, so it has to say so. */
export function abroad({ score, history, names }: { score: Score; history: History; names: ReadonlyMap<string, string> }): string {
  const rows = score.risk.filter((risk) => risk.began === null && risk.chance > 0.5).flatMap((risk) => {
    const fights = history.began.filter(([year, pair]) => year > score.from && year <= score.to && pair.split('-').includes(risk.iso3))
    const others = [...new Set(fights.map(([, pair]) => pair.split('-').find((iso3) => iso3 !== risk.iso3)!))]
    return others.map((other) => `${names.get(risk.iso3) ?? risk.name} fought ${names.get(other) ?? other} (${list(fights.filter(([, pair]) => pair.split('-').includes(other)).map(([year]) => String(year)))})`)
  })
  return rows.length === 0 ? '' : `Fights between states are counted apart: ${list(rows)}.`
}

/** How well it named the states that would fight each other: the chances it gave to the wars everybody knows. */
export function between({ score, names }: { score: Score; names: ReadonlyMap<string, string> }): string {
  const known = ['AFG-USA', 'IRQ-USA', 'RUS-UKR', 'IRN-ISR'].flatMap((pair) => score.pairs.came.filter((entry) => entry.pair === pair))
  if (known.length < 4) return ''
  const told = known.map(({ pair, year, chance }) => `${pair.split('-').map((iso3) => names.get(iso3) ?? iso3).join(' and ')} (${year}) ${Math.round(100 * chance)}%`)
  return `It did not see the wars between states. The chances it gave: ${list(told)}.`
}

/** Famines: how many it expected, and how many of the countries it named. */
export function starved({ score }: { score: Score }): string {
  if (!score.famine) return ''
  const { came, expected, named, places, until } = score.famine
  return `Famines that killed 100,000 people or more: it expected ${Math.round(expected)} by ${until}, and ${came.length} came. Of its ${places} likeliest countries, ${named} had one.`
}

const figures: Record<string, string> = { people: 'people', births: 'births per woman', life: 'life expectancy', child: 'child deaths', pop: 'people', fertility: 'births per woman', clean: 'the clean share of power', democracy: 'liberal democracy' }
/** Who came closer, by name. Two misses within 3% of each other are level. */
function closer({ rows }: { rows: readonly { id: string; engine: number; un: number }[] }): { engine: string[]; un: string[]; level: string[] } {
  const of = (test: (row: { engine: number; un: number }) => boolean): string[] => rows.filter(test).map((row) => figures[row.id])
  return { engine: of((row) => row.engine <= 0.97 * row.un), un: of((row) => row.un <= 0.97 * row.engine), level: of((row) => row.engine > 0.97 * row.un && row.un > 0.97 * row.engine) }
}
/** The engine and the United Nations on the change from the start: each total less what came, both counted from today's figure for the start. */
const worldwide = ({ score }: { score: Score }): { id: string; engine: number; un: number }[] =>
  score.totals.filter((total) => total.un !== undefined && total.id in figures).map((total) => ({ id: total.id, engine: Math.abs(total.middle - total.truth), un: Math.abs(total.un! - total.truth) }))
const sides = ({ rows, count }: { rows: ReturnType<typeof closer>; count: number }): string => {
  const { engine, un, level } = rows
  const all = count === 2 ? 'both' : `all ${word(count)}`
  if (count > 1 && engine.length === count) return `The engine came closer on ${all}.`
  if (count > 1 && un.length === count) return `The United Nations came closer on ${all}.`
  return [engine.length > 0 && `The engine came closer on ${list(engine)}.`, un.length > 0 && `The United Nations came closer on ${list(un)}.`, level.length > 0 && `On ${list(level)} they are level.`].filter(Boolean).join(' ')
}
/** The engine against the projections the United Nations made in the year of the start, on the change each side expected. */
export function nations({ score }: { score: Score }): string {
  const rows = worldwide({ score: score }), last = score.totals.find((total) => total.id === 'life')!, moved = (value: number): string => (value - last.start!).toFixed(1)
  return `The United Nations counted the world of ${score.from} a little wrong, as everyone did. So each side is scored on the change it expected, not on the level it reached. ${sides({ rows: closer({ rows: rows }), count: rows.length })} They expected lives to grow by ${moved(last.un!)} years and the engine by ${moved(last.middle)}. They grew by ${moved(last.truth)}. The United Nations did not know how it would go; the people who built the engine did.`
}
/** The same comparison for every single country, and from the starts before. */
export function nationsMore({ score, earlier }: { score: Score; earlier: readonly Score[] }): string {
  const own = score.un ?? [], before = earlier.flatMap((entry) => { const rows = worldwide({ score: entry }); return rows.length === 0 ? [] : [`Their projection of ${entry.from} gives ${word(rows.length)} of these figures, ${list(rows.map((row) => figures[row.id]))}. ${sides({ rows: closer({ rows: rows }), count: rows.length })}`] })
  return [own.length > 0 && `The same test on ${own[0].countries} single countries: ${sides({ rows: closer({ rows: own }), count: own.length }).replace('The', 'the')}`, ...before].filter(Boolean).join(' ')
}

/** The results as the page gives them before the fold: a heading and one plain sentence each. */
export function onNames({ score }: { score: Score }): { title: string; text: string } {
  const { lead, top, rival, happened, countries } = score.conflict, more = top.engine - rival.top
  const luck = more <= 0 || standing({ lead: lead.top }) === 'leads' ? '' : ` A lead of ${word(more)} could be luck.`
  return {
    title: `It named ${top.engine} of the ${happened}, and a simple formula ${more === 0 ? 'as many' : rival.top}`,
    text: `Started in ${score.from}, the engine named the ${happened} countries where it thought fighting most likely to begin. It began in ${top.engine} of them by ${score.to}. A formula that knows four things about each country got ${more === 0 ? `${rival.top} too` : rival.top}, and names drawn from a hat would get about ${Math.round((happened * happened) / countries)}.${luck}`,
  }
}
export function onNumber({ score }: { score: Score }): { title: string; text: string } {
  const { expected, happened } = score.conflict
  return { title: expected > 1.15 * happened ? 'It cried wolf too often' : expected < 0.85 * happened ? 'It feared too little' : 'It feared for about as many as came', text: `It expected a new conflict in ${Math.round(expected)} countries, and it came in ${happened}.` }
}
/** The lead on income, beside the one rule that gets the number the engine reads from outside the record. Nothing for scores made before that rule. */
export function onIncome({ scores }: { scores: readonly Score[] }): string {
  const rows = scores.flatMap((score) => score.quantities.filter((miss) => miss.id === 'gdp' && miss.since !== undefined))
  if (rows.length === 0) return ''
  const ahead = rows.filter((miss) => miss.engine <= 0.97 * miss.since!).length, sure = rows.filter((miss) => against({ miss: miss }) === 'wins' && miss.lead.low > 0).length
  const rule = `At every start it reads how fast incomes grew on average since 1870. A rule that gives every country that pace came as close or closer from ${ahead === rows.length ? 'none' : word(rows.length - ahead)} of ${word(rows.length)} starts.`
  return `On income ${sure === 0 ? 'the engine has no lead that is more than luck' : `the engine leads by more than luck from ${word(sure)} of ${word(rows.length)} starts`}. ${rule}`
}
/** How often the engine's middle lay closer than "nothing changes" to the number of countries with a conflict, year by year, over all starts. The page is about fighting, so this stands beside its other results. */
export function onStill({ scores }: { scores: readonly Score[] }): string {
  const went = scores.flatMap((score) => { const path = score.paths.find((entry) => entry.id === 'conflict'); return path === undefined ? [] : [walked({ path: path })] })
  const wins = went.filter((row) => row.miss < 0.97 * row.still).length, loses = went.filter((row) => row.miss > row.still).length, level = went.length - wins - loses
  if (went.length === 0) return ''
  const others = [loses > 0 && `“nothing changes” came closer from ${word(loses)}`, level > 0 && `from ${word(level)} the two were level`].filter((part) => part !== false).join(', and ')
  return `On the number of countries in conflict, year by year, it beat “nothing changes” from ${wins > 0 && 2 * wins < went.length ? 'only ' : ''}${wins === 0 ? 'none' : word(wins)} of ${word(went.length)} starts${others === '' ? '' : `: ${others}`}.`
}
/** The simple rules on a total of the world, where the scores hold them: each country's forecast by the rule, added up. */
export const ruled = ({ total }: { total: Total }): { name: string; value: number; closer: boolean }[] => simple.flatMap(({ id, name }) => {
  const value = total.rules?.[id]
  return value === undefined ? [] : [{ name: name, value: value, closer: apart({ total: total, value: value }) < apart({ total: total, value: total.middle }) }]
})
/** The simple rule that came closer than the engine on the most totals of the world, and of two such rules the one that lay nearer to what came over all of them. Null where the scores hold no rules. */
export function bestRule({ score }: { score: Score }): { id: (typeof simple)[number]['id']; name: string; count: number; of: number } | null {
  const rows = summed({ scores: [score] }), far = (value: number | undefined): number => value ?? Infinity
  return simple.map(({ id, name }) => ({ id: id, name: name, count: rows.filter((row) => far(row.rules[id]) < row.engine).length, of: rows.length, off: rows.reduce((sum, row) => sum + far(row.rules[id]), 0) })).sort((a, b) => b.count - a.count || a.off - b.off).map(({ off: _, ...rule }) => rule)[rows.length === 0 ? simple.length : 0] ?? null
}
/** The totals of the world where even "nothing changes" came closer than the engine. */
export function stood({ score }: { score: Score }): string {
  const lost = summed({ scores: [score] }).filter((row) => (row.rules.still ?? Infinity) < row.engine).map((row) => figures[row.id] ?? row.id)
  return lost.length === 0 ? '' : `Even “nothing changes” came closer on ${word(lost.length)}: ${list(lost)}.`
}
/** How near the middle run came on the totals of the world, in plain words: how many within a tenth of what came, and the one furthest off. */
export function onTotals({ rows }: { rows: readonly (Pick<Total, 'id' | 'middle' | 'truth'> & { unit: string; write: (value: number) => string })[] }): string {
  const off = (row: Pick<Total, 'middle' | 'truth'>): number => Math.abs((row.middle - row.truth) / row.truth)
  const near = rows.filter((row) => off(row) <= 0.1).length, worst = [...rows].sort((a, b) => off(b) - off(a))[0]
  const unit = worst.unit === '%' ? '%' : ''
  return `${near === rows.length ? `It came within a tenth on all ${word(rows.length)} counts.` : `It came within a tenth on ${word(near)} of ${word(rows.length)} counts.`} It was furthest off on ${figures[worst.id] ?? worst.id}: ${worst.write(worst.middle)}${unit}, where ${worst.write(worst.truth)}${unit} came.`
}
/** What the starts in the past say of the ranges of the engine, for a reader who knows no statistics. Violence and the rest are counted apart: together they hide that one is too narrow and the other too wide. */
export function onRanges({ scores }: { scores: readonly Score[] }): string {
  const { violence, rest } = outside({ scores: scores })
  const said = ({ out, of, due }: { out: number; of: number; due: number }): string => (out > 1.25 * due ? 'too sure of itself' : out < 0.75 * due ? 'more careful than it had to be' : 'about right')
  return `For each number the engine gives a range that should hold what comes eight times in ten. We started it in ${word(scores.length)} ${scores.length === 1 ? 'year' : 'years'} of the past and looked in ${scores[0].to}. On conflicts, wars and coups the range held ${violence.of - violence.out} times in ${violence.of}, so it was ${said(violence)}. On people, income, health, democracy, energy and warming it held ${rest.of - rest.out} times in ${rest.of}: ${said(rest)}.`
}
/** The large countries that grew richer than their range from most starts of the past. The others stayed inside it, so there is nothing to say of them. */
export function onRises({ scores }: { scores: readonly Score[] }): string {
  const above = new Map<string, number>()
  for (const { fans } of scores) for (const { name, lines } of fans) {
    const income = lines.find(({ id }) => id === 'gdp'), last = income === undefined ? 0 : income.high.length - 1
    if (income !== undefined && (income.truth[last] ?? 0) > income.high[last]) above.set(name, (above.get(name) ?? 0) + 1)
  }
  return [...above].filter(([, count]) => 2 * count > scores.length).map(([name, count]) => `It did not see ${name} rise: from ${word(count)} of ${word(scores.length)} starts, its people are richer in ${scores[0].to} than the range allowed.`).join(' ')
}
/** The totals of the world against the United Nations, and against the simple rule that came closer than the engine most often. */
export function onWorld({ score }: { score: Score }): string {
  const { engine, un, level } = closer({ rows: worldwide({ score: score }) })
  const parts = [engine.length > 0 && `closer than the United Nations’ projection of ${score.from} on ${list(engine)}`, level.length > 0 && `as close on ${list(level)}`, un.length > 0 && `less close${engine.length === 0 ? ` than the United Nations’ projection of ${score.from}` : ''} on ${list(un)}`].filter((part) => part !== false)
  const best = bestRule({ score: score })
  return [
    parts.length > 0 && `The engine came ${parts.join(', and ')}.`,
    best !== null && (best.count === 0 ? 'No simple rule came closer on any of them.' : `The best simple rule, ${best.name}, came closer than the engine on ${word(best.count)} of ${word(best.of)}.`),
  ].filter(Boolean).join(' ')
}
