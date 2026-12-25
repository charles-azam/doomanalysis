import { readFileSync, writeFileSync } from 'node:fs'
import { century } from '../../src/model/century/engine.ts'
import { loadSetup } from '../../src/model/century/load.ts'
import { valueOf, type History } from '../../src/model/century/replay.ts'
import type { Century, Setup } from '../../src/model/century/setup.ts'
import { stamped } from './stamp.ts'

/**
 * Is the engine too kind or too hard to sub-Saharan Africa? Starts it in 1980, 1990 and 2000 and holds the region against what happened, beside all other countries,
 * then says what it expects for the region to 2100, beside what others expect and beside the record (src/data/century/world/africa-others.json). Writes research/century/africa.md.
 * node --experimental-strip-types scripts/century/africa.ts [runs]
 */
const runs = Number(process.argv[2] ?? 400)
const history = JSON.parse(readFileSync('src/data/century/history.json', 'utf8')) as History
type Source = { title: string; publisher: string; url: string; date: string; how: string }
/** Income per person by year, or only the growth its author states. The first year of a path is the one it starts from. */
type Outlook = { said: string; dollars?: string; path?: Record<string, number>; stated?: number; source: string }
type Others = {
  record: { said: string; path: Record<string, number>; best: { from: number; to: number; growth: number }; source: Source }
  outlooks: Outlook[]; sources: Record<string, Source>; critic: { said: string; source: Omit<Source, 'how'> }
  cereals: { grown: { before: number; now: number }; pace: { past: number; needed: number }; rows: { said: string; cells: string[]; source: string }[]; sources: Record<string, Source> }
}
const others = JSON.parse(readFileSync('src/data/century/world/africa-others.json', 'utf8')) as Others
type Name = 'pop' | 'gdp' | 'life' | 'child' | 'fertility'
const region = 'Sub-Saharan Africa'
const measures: { name: Name; said: string; digits: number }[] = [
  { name: 'gdp', said: 'Income a person, $', digits: 0 }, { name: 'life', said: 'Life expectancy, years', digits: 1 }, { name: 'child', said: 'Child deaths per 1,000 births', digits: 0 },
  { name: 'fertility', said: 'Births per woman', digits: 2 }, { name: 'pop', said: 'People, millions', digits: 0 },
]
const at = (iso3: string, name: string, year: number): number | null => valueOf({ history: history, iso3: iso3, name: name, year: year })
const place = (values: number[], share: number): number => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(share * values.length))]
const said = (value: number, digits: number): string => value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const range = (values: number[], digits: number): string => {
  const [low, middle, high] = [0.1, 0.5, 0.9].map((share) => said(place(values, share), digits))
  return low === high ? middle : `${middle} (${low} to ${high})`
}
const table = (rows: string[][]): string => [rows[0], rows[0].map(() => '---'), ...rows.slice(1)].map((row) => `| ${row.join(' | ')} |`).join('\n')
/** The countries of the region and all others, by their place in the start file. */
function sides({ setup }: { setup: Setup }): { here: number[]; elsewhere: number[] } {
  const every = setup.start.countries.map((_, k) => k), inside = (k: number): boolean => setup.rates.areas[setup.start.countries[k].region] === region
  return { here: every.filter(inside), elsewhere: every.filter((k) => !inside(k)) }
}
/** A figure of a group of countries in one year of a run, each country counted by its people. */
function figure({ run, group, name, year }: { run: Century; group: number[]; name: Name; year: number }): number {
  const row = (year - run.from) * run.ids.length, people = group.reduce((sum, k) => sum + run.series.pop[row + k], 0)
  return name === 'pop' ? people / 1e6 : group.reduce((sum, k) => sum + run.series.pop[row + k] * run.series[name][row + k], 0) / people
}
const recorded = ({ ids, name, year }: { ids: string[]; name: Name; year: number }): number => {
  const held = ids.filter((iso3) => at(iso3, name, year) !== null), people = held.reduce((sum, iso3) => sum + at(iso3, 'pop', year)!, 0)
  return name === 'pop' ? people / 1e6 : held.reduce((sum, iso3) => sum + at(iso3, 'pop', year)! * at(iso3, name, year)!, 0) / people
}
/** Growth in per cent a year, compounded. */
const pace = ({ before, after, years }: { before: number; after: number; years: number }): number => 100 * ((after / before) ** (1 / years) - 1)
const listed = (sources: Omit<Source, 'how'>[]): string => sources.map((source) => `[${source.title}](${source.url}), ${source.publisher}, ${source.date}`).join('; ')

/** The middle income the engine gave each past start, over the record of the same year. */
const missed: { from: number; ratio: number }[] = []
const past = [1980, 1990, 2000].map((from) => {
  const setup = loadSetup({ from: from }), { here, elsewhere } = sides({ setup: setup })
  const done = Array.from({ length: runs }, (_, seed) => century({ setup: setup, seed: seed, to: 2025, quiet: true }))
  const rows = measures.map(({ name, said: label, digits }) => [label, ...[here, elsewhere].flatMap((group) => [range(done.map((run) => figure({ run: run, group: group, name: name, year: 2023 })), digits), said(recorded({ ids: group.map((k) => setup.start.countries[k].iso3), name: name, year: 2023 }), digits)])])
  missed.push({ from: from, ratio: place(done.map((run) => figure({ run: run, group: here, name: 'gdp', year: 2023 })), 0.5) / recorded({ ids: here.map((k) => setup.start.countries[k].iso3), name: 'gdp', year: 2023 }) })
  const fought = here.reduce((sum, k) => sum + Array.from({ length: 2025 - from }, (_, y) => Number((at(setup.start.countries[k].iso3, 'civil', from + 1 + y) ?? 0) > 0)).reduce((a, b) => a + b, 0), 0)
  const fighting = done.map((run) => here.reduce((sum, k) => { for (let year = from + 1; year <= 2025; year++) sum += Number(run.series.civil[(year - from) * run.ids.length + k] > 0); return sum }, 0))
  return `## Started in ${from}, held against 2023\n\n${table([['', `${region}: engine, 80% range`, 'Record', 'All others: engine, 80% range', 'Record'], ...rows])}\n\nCountry-years with fighting in ${region} up to 2025: ${range(fighting, 0)} in the engine, ${fought} in the record.`
})

const setup = loadSetup({ from: 2025 }), { here } = sides({ setup: setup }), years = [2025, 2050, 2075, 2100]
const futures = Array.from({ length: runs }, (_, seed) => century({ setup: setup, seed: seed, to: 2100, quiet: true })).filter((run) => run.stopped === null)
const world = setup.start.countries.map((_, k) => k)
const outlook = [
  ...measures.map(({ name, said: label, digits }) => [label, ...years.map((year) => range(futures.map((run) => figure({ run: run, group: here, name: name, year: year })), digits))]),
  ['Income against the world’s', ...years.map((year) => range(futures.map((run) => figure({ run: run, group: here, name: 'gdp', year: year }) / figure({ run: run, group: world, name: 'gdp', year: year })), 2))],
  ['Countries with fighting, in 100', ...years.map((year) => range(futures.map((run) => (100 * here.filter((k) => run.series.civil[(year - 2025) * run.ids.length + k] > 0).length) / here.length), 0))],
]
const under = (income: number): string => said((100 * futures.filter((run) => figure({ run: run, group: here, name: 'gdp', year: 2100 }) < income).length) / futures.length, 0)

// Income beside the record and what others expect.
const ids = here.map((k) => setup.start.countries[k].iso3), first = 1960, today = 2025
const was = (from: number, to: number): number => pace({ before: recorded({ ids: ids, name: 'gdp', year: from }), after: recorded({ ids: ids, name: 'gdp', year: to }), years: to - from })
const spans = Array.from({ length: today - 25 - first + 1 }, (_, k) => ({ from: first + k, growth: was(first + k, first + k + 25) })), best = spans.reduce((top, span) => (span.growth > top.growth ? span : top))
const grown = ({ runs: some, to }: { runs: Century[]; to: number }): number[] => some.map((run) => pace({ before: figure({ run: run, group: here, name: 'gdp', year: today }), after: figure({ run: run, group: here, name: 'gdp', year: to }), years: to - today }))
const percent = (value: number): string => `${said(value, 1)}%`
const paces = (values: number[]): string => { const [low, middle, high] = [0.1, 0.5, 0.9].map((share) => said(place(values, share), 1)); return `${middle}% (${low} to ${high})` }
const own = ({ label, runs: some }: { label: string; runs: Century[] }): string[] => {
  const level = (year: number): string => said(place(some.map((run) => figure({ run: run, group: here, name: 'gdp', year: year })), 0.5), 0)
  return [label, '2021', level(today), level(2050), paces(grown({ runs: some, to: 2050 })), level(2100), paces(grown({ runs: some, to: 2100 }))]
}
const stalled = futures.filter((run) => run.path === 'stall')
const outsider = ({ said: label, dollars, path, stated }: Outlook): string[] => {
  if (!path) return [label, '–', '–', '–', stated === undefined ? '–' : percent(stated), '–', '–']
  const held = Object.entries(path).map(([year, value]) => ({ year: Number(year), value: value })), [start, middle, end] = held
  const growth = (point: { year: number; value: number }): string => percent(pace({ before: start.value, after: point.value, years: point.year - start.year }))
  const level = ({ point, usual }: { point: { year: number; value: number }; usual: number }): string => `${said(point.value, 0)}${point.year === usual ? '' : ` (${point.year})`}`
  return [label, dollars ?? '–', level({ point: start, usual: today }), level({ point: middle, usual: 2050 }), growth(middle), ...(end ? [level({ point: end, usual: 2100 }), growth(end)] : ['–', '–'])]
}
const bank = others.record, banked = (from: number, to: number): string => percent(pace({ before: bank.path[from], after: bank.path[to], years: to - from }))
const middle = { near: place(grown({ runs: futures, to: 2050 }), 0.5), far: place(grown({ runs: futures, to: 2100 }), 0.5) }
/** The scenario whose growth to 2100 lies nearest to the engine's middle. */
const scenarios = others.outlooks.flatMap(({ said: label, path }) => (path?.[2050] && path[2100] ? [{ name: label.split(',')[0], near: pace({ before: path[today], after: path[2050], years: 2050 - today }), far: pace({ before: path[today], after: path[2100], years: 2100 - today }) }] : []))
const nearest = scenarios.reduce((top, one) => (Math.abs(one.far - middle.far) < Math.abs(top.far - middle.far) ? one : top))
const faster = (100 * grown({ runs: futures, to: 2050 }).filter((value) => value > best.growth).length) / futures.length
const recent = was(2000, today), now = recorded({ ids: ids, name: 'gdp', year: today }), carriedOn = (year: number): string => said(now * (1 + recent / 100) ** (year - today), 0)
const judged = middle.near > best.growth ? '**The engine is more hopeful than the record.**' : middle.near > recent ? '**The engine is more hopeful than the last 25 years, and within what the region has done.**' : '**The engine is no more hopeful than the record.**'
const cereals = others.cereals, kept = Math.abs(cereals.grown.now - cereals.grown.before) < 2

const text = `# ${region} from past starts, and to 2100

Written by \`scripts/century/africa.ts\`. ${runs} runs from each start. Each country counts by its people. Incomes are in 2021 dollars.

${past.join('\n\n')}

## What the engine expects from 2025

${table([['Middle (80% range)', ...years.map(String)], ...outlook])}

In ${under(10_000)} of 100 futures the region’s income a person is under $10,000 in 2100, about twice today’s. In ${under(20_000)} of 100 it is under $20,000.
Futures that end before 2100 are left out. What AI adds to growth is in these figures. The harvest is one number for the world: no country has its own, nor its own land or water.

## Its income beside the record and other outlooks

${table([['Growth of income a person, a year', `${today - 60}–${today}`, `2000–${today}`, `2015–${today}`, 'Best 25 years'],
  [`The engine’s record, ${here.length} countries (worked out)`, percent(was(today - 60, today)), percent(recent), percent(was(2015, today)), `${percent(best.growth)} (${best.from}–${best.from + 25})`],
  [`${bank.said} (worked out)`, banked(today - 60, today), banked(2000, today), banked(2015, today), `${percent(bank.best.growth)} (${bank.best.from}–${bank.best.to})`]])}

${table([['Outlook', 'Dollars of', String(today), '2050', 'Growth a year', '2100', 'Growth a year'],
  own({ label: '**The engine**, middle (80% range)', runs: futures }), ...(stalled.length >= 20 ? [own({ label: `The engine, the ${stalled.length} futures where AI stalls`, runs: stalled })] : []),
  ...others.outlooks.map(outsider)])}

${judged} Its middle future grows by ${percent(middle.near)} a year to 2050 and ${percent(middle.far)} to 2100. The region grew by ${percent(was(today - 60, today))} a year over the last 60 years, ${percent(recent)} over the last 25 and ${percent(best.growth)} in its best 25.
In ${said(faster, 0)} of 100 futures it grows faster to 2050 than in those best 25 years. At the pace of the last 25 years its income would be $${carriedOn(2050)} in 2050 and $${carriedOn(2100)} in 2100.
Of the five scenarios of the climate studies, ${nearest.name} lies nearest (${percent(nearest.near)} and ${percent(nearest.far)}). ${others.critic.said} ([study](${others.critic.source.url})).
From past starts, the engine’s middle income for 2023 was ${missed.map(({ from, ratio }) => `${said(ratio, 1)} times the record from ${from}`).join(', ')}.

The growth of the scenarios and of African Futures is worked out from their incomes. The other growth is stated by its authors. Levels in dollars of different years do not compare; growth does.
${others.outlooks.map(({ source }) => source).filter((id, k, all) => all.indexOf(id) === k).map((id) => `- ${listed([others.sources[id]])}. ${others.sources[id].how}`).join('\n')}
- ${listed([bank.source])}. ${bank.source.how}

## Its cereals

${region} grows ${said(cereals.grown.now, 0)} of every 100 tonnes of cereals it uses, ${kept ? 'as in 2010: harvests have kept pace with what it uses, and no more' : `against ${said(cereals.grown.before, 0)} in 2010`}.
To feed itself in 2050 on today’s fields, ten of its countries would have to add ${cereals.pace.needed} kilograms a hectare every year, against ${cereals.pace.past} from 2010 to 2020; the engine counts none of this.
Whether scarce land, scarce water and hunger come before conflict is tested in [pressure.md](pressure.md).

${table([['Cereals', 'Around 2010', 'Latest', '2050'], ...cereals.rows.map((row) => [row.said, ...row.cells])])}

${Object.values(cereals.sources).map((source) => `- ${listed([source])}. ${source.how}`).join('\n')}
`
writeFileSync('research/century/africa.md', text)
stamped({ results: ['africa.md'] })
console.log(text)
