import type { Average, Change, Hinges, Levels, Line, Middle } from '../../src/model/century/hinges-file.ts'

const show = (value: number, digits = 2): string => (Math.abs(value) < 0.5 * 10 ** -digits ? '0' : `${value < 0 ? '−' : '+'}${Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`)
const plain = (value: number, digits = 1): string => value.toLocaleString('en-US', { maximumFractionDigits: digits })
const middle = (value: Middle, digits = 2): string => `${show(value.mean, digits)} ± ${value.error.toLocaleString('en-US', { maximumFractionDigits: 3 })} (${show(value.low, digits)} to ${show(value.high, digits)})`
const percent = (share: number): string => `${plain(100 * share)}%`

/** The findings in plain words and every number of the run, for a reader who wants to check them. Every figure is read from the file. */
export function report({ hinges, names }: { hinges: Hinges; names: Record<string, string> }): string {
  const { lines, spread } = hinges
  const name = (code: string): string => code.split('-').map((iso3) => names[iso3] ?? iso3).join(' and ')
  const most = (line: Line): string => [line.place && `${name(line.place.name)} (${percent(line.place.share)})`, line.decade && `${line.decade.name} (${percent(line.decade.share)})`].filter(Boolean).join(', ') || '–'
  const row = (cells: string[]): string => `| ${cells.join(' | ')} |`
  const table = ({ head, rows }: { head: string[]; rows: string[][] }): string => [row(head), row(head.map((_, at) => (at === 0 ? '---' : '---:'))), ...rows.map(row)].join('\n')
  const size = (line: Line): number => Math.abs(line.often * (line.all ?? line.change)!.pull.mean)
  const held = lines.filter((line) => line.change !== null), empty = lines.filter((line) => line.change === null)
  const events = held.filter((line) => line.family === 'event' || line.family === 'good').sort((a, b) => size(b) - size(a))
  const technologies = held.filter((line) => line.family === 'technology').sort((a, b) => Math.abs(b.change!.living.mean) - Math.abs(a.change!.living.mean))
  const slow = held.filter((line) => ['path', 'slow', 'growth'].includes(line.family))
  const places = held.filter((line) => line.family === 'country' || line.family === 'divide').sort((a, b) => size(b) - size(a))
  const cells = (change: Change): string[] => [String(change.replays), middle(change.living), middle(change.along), middle(change.dead, 1), show(change.income.mean, 1), show(change.people.mean, 1)]
  const base = spread[0], quiet = spread.find((entry) => entry.id === 'no violence'), calm = spread.find((entry) => entry.id === 'no events'), same = spread.find((entry) => entry.id === 'same shared')
  const sum = events.find((line) => line.all !== null), frequent = events.filter((line) => line.each >= 1 && line.change !== null)
  const biggest = [...frequent].sort((a, b) => Math.abs(b.change!.living.mean) - Math.abs(a.change!.living.mean))[0]
  const swings = [...new Set(slow.filter((line) => line.family !== 'growth').map((line) => line.title))].map((title) => { const values = slow.filter((line) => line.title === title).map((line) => line.change!.living.mean); return { title: title, swing: Math.max(...values) - Math.min(...values) } }).sort((a, b) => b.swing - a.swing)
  const range = (value: Average, digits = 1): string => `${show(value.mean, digits)} (${show(value.low, digits)} to ${show(value.high, digits)})`
  const moments = hinges.strongest.filter((moment) => moment.average !== undefined).sort((a, b) => Math.abs(b.average!.people.mean) - Math.abs(a.average!.people.mean))
  const leveled = lines.filter((line) => line.levels !== undefined), byHand = leveled.filter((line) => line.byHand), others = leveled.filter((line) => !line.byHand)
  const short = (value: Middle, digits: number): string => `${show(value.mean, digits)} ± ${value.error.toLocaleString('en-US', { maximumFractionDigits: 3 })}`
  const levelRow = (line: Line): string[] => { const levels: Levels = line.levels!; return [`${line.title}: ${(line.held ?? '').toLowerCase()}`, String(levels.replays), short(levels.people, 0), short(levels.births, 2), short(levels.income, 1), short(levels.warming, 2), short(levels.conflicts, 1)] }
  const levelTable = (rows: Line[]): string => table({ head: ['Held at', 'Futures', 'People, millions', 'Births a woman', 'Income, %', 'Warming, °C', 'Countries in conflict'], rows: rows.map(levelRow) })
  return `# What the century hinges on

Written by \`scripts/century/hinges.ts\` from ${plain(hinges.futures, 0)} futures and ${plain(hinges.runs, 0)} runs of the engine, with ${hinges.countryFiles} country files. Do not edit by hand.

## How it was measured

- A future is run, one event is taken out, and the same future is run again. Every other draw stays as it was and the replay keeps the world totals of the whole run, so the difference is the event's consequence and not a correlation.
- Checked in ${plain(hinges.far.futures, 0)} futures with one small conflict taken out: the record of fighting changed in ${plain(hinges.far.kept, 0)} countries more than two borders away. Were each replay to work out its own world totals, it would change in ${plain(hinges.far.own, 0)} of them, in ${plain(hinges.far.moved, 0)} of the futures.
- For each kind of event one event is drawn at random in each future that holds the kind, up to ${hinges.replays} futures (a quarter as many for shortages, single technologies, countries and divides). A second replay takes out every event of the kind at once.
- A kind can be common and still do nothing: what counts is how often it comes times how much one changes, which the second replay measures at once.
- A slow thing has no day on which it happens. It is held at the value that one century in ten stays under, and at the value that one in ten goes above, and compared with the same futures as they came. AI can do desk work by the end of 2027 in every future; how fast it spreads is held like the rest. A century held elsewhere is another world, which works out its own totals.
- Each century follows one of five separate readings or one of five panels of forecasters on what history cannot measure (AI, nuclear use, pandemics made by people, Taiwan) and one of 24 refits of the rates. Each reading is held in turn. Of the refits, half of the replays pick the third worst and the third best, and the other half measure them.
- The life score is the average over all people of the score of their country, out of 100, from six parts: health, safety, income, air, law and liberties. The engine stops a century in which more than half of all people die in a year; its score is 0 from then on.
- Each figure is an average ± its standard error, with the range that holds eight futures in ten. "On the way" is the same change on the average of all years.
- Taken out, a war, a coup or a pandemic does not happen. A world slump becomes a usual year, a country's slump a year of standing still, a shortage leaves the price alone, and a country that lost or gained its freedom goes back to where it stood.
- A large country has at least ${plain(hinges.large / 1e6, 0)} million people that year. A long civil war lasts at least ${hinges.longWar} years. Its replay takes out every start of fighting there in those years.
- Taking out every slump takes out bad luck and leaves good luck in, so that row says what bad years cost, not what a wiser world could save.
- What was already so in 2026 is no event of the century and is never taken out.
- Stories of single countries, elections and dates of the calendar feed nothing back into the world, so they cannot matter and are not listed.

## What came out

- An average future holds ${plain(hinges.events, 0)} events of the kinds below. Taken out alone, ${percent(hinges.still)} of them move the end by less than a tenth of a point and a million lives.
${biggest ? `- Of the kinds that come at least once a century, the strongest single event is "${biggest.title.toLowerCase()}": ${show(biggest.change!.living.mean)} points on average.\n` : ''}${sum ? `- Added up they count for more. Every event of the kind "${sum.title.toLowerCase()}" taken out at once: ${show(sum.all!.living.mean)} points in the futures that hold it.\n` : ''}${quiet && calm ? `- Without any war, coup, disaster, pandemic or escaped AI, the middle future has a life score of ${plain(quiet.middle)}, not ${plain(base.middle)}. Without any slump or shortage either, ${plain(calm.middle)}. The spread between futures goes from ${plain(base.deviation)} to ${plain(quiet.deviation)} and ${plain(calm.deviation)} points (standard deviation).\n` : ''}${same ? `- With AI, climate and every other shared slow thing the same, and all events left in, that spread is ${plain(same.deviation)} points.\n` : ''}${swings.slice(0, 4).map((entry) => `- ${entry.title}: ${plain(entry.swing)} points between its two ends.`).join('\n')}

## The spread between futures

Life score in 2100, out of 100.

${table({ head: ['', 'Futures', 'One in ten below', 'Middle', 'One in ten above', 'Standard deviation'], rows: spread.map((entry) => [entry.title, String(entry.replays), plain(entry.low), plain(entry.middle), plain(entry.high), plain(entry.deviation, 2)]) })}

## Events, one at a time

Ordered by how often times how much, with the life score and the people killed for every hundred counted together. Dead and people in millions, income in per cent.

${table({ head: ['Event', 'Futures that hold it', 'Each century', 'Replays', 'Life score, points', 'On the way, points', 'Dead', 'Income', 'People', 'At home, points', 'Changes elsewhere', 'Countries regraded', 'Most of it'], rows: events.map((line) => [line.title, percent(line.often), plain(line.each, 2), ...cells(line.change!), line.change!.home ? middle(line.change!.home) : '–', percent(line.change!.elsewhere), plain(line.change!.regraded), most(line)]) })}

${moments.length === 0 ? '' : `## The strongest single events, on average

One history of one event says little about the event: luck long after it can decide the end. So each future below was run again up to the year of its event as it was, with other luck after it, ${moments[0].average!.replays} times with the event and as often without, each pair with the same new luck. What is drawn once for a whole century stays as it was. Figures are with the event less without it: the average, and the range that holds the true average nine times in ten (bootstrap). “Own history” is the one future as it came.

${table({ head: ['Event', 'Future', 'People, millions', 'Own history', 'Pairs with fewer people', 'Dead, millions', 'Income, %', 'Life score, points', 'Its own'], rows: moments.map(({ label, year, seed, people, living, average }) => [`${label}, ${year}`, String(seed), `${range(average!.people)}${average!.people.low <= 0 && average!.people.high >= 0 ? ', may be nothing' : Math.sign(average!.people.mean) !== Math.sign(people) ? ', the other way round' : ''}`, show(people, 1), percent(average!.fewer), range(average!.dead), range(average!.income), range(average!.living, 2), show(living)]) })}

`}## Every event of a kind at once

${table({ head: ['Events', 'Replays', 'Life score, points', 'On the way, points', 'Dead', 'Income', 'People'], rows: events.filter((line) => line.all !== null).map((line) => [line.title, ...cells(line.all!)]) })}

## Slow things

${table({ head: ['Held at', 'Chance', 'Replays', 'Life score, points', 'On the way, points', 'Dead', 'Income', 'People'], rows: slow.map((line) => [`${line.title}: ${(line.held ?? '').replace(/^./, (first) => first.toLowerCase())}`, percent(line.chance ?? 0), ...cells(line.change!)]) })}

${byHand.length === 0 ? '' : `## Levels set by hand

No record and no published range gives these, so each century draws them. Each is held at the value that one century in ten stays under and at the value that one in ten goes above, against the same futures as they came. Figures are for 2100, over the futures that reach it both ways: an average ± its standard error.

${levelTable(byHand)}

## What else the slow things move

The same for the other slow things that all countries share.

${levelTable(others)}

`}## Technologies

Whole fields first: every arrival of the field taken out at once. Then each technology alone.

${table({ head: ['Technology', 'Futures that hold it', 'Replays', 'Life score, points', 'On the way, points', 'Dead', 'Income', 'People'], rows: [...held.filter((line) => line.family === 'area'), ...technologies].map((line) => [line.title, percent(line.often), ...cells(line.change!)]) })}

## Countries and divides

The twelve countries and the twelve divides with the most people under fighting. New fighting there is taken out for the whole century.

${table({ head: ['Fighting', 'Futures that hold it', 'Replays', 'Life score, points', 'On the way, points', 'Dead', 'Income', 'People', 'At home, points', 'Changes elsewhere'], rows: places.map((line) => [line.title, percent(line.often), ...cells(line.change!), line.change!.home ? middle(line.change!.home) : '–', percent(line.change!.elsewhere)]) })}

## Asked and never seen

${empty.length === 0 ? 'Every kind of event came up at least once.' : `No future held these, so nothing could be replayed: ${empty.map((line) => line.title).join('; ')}.`}
`
}
