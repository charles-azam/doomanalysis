import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import type { Dossier, Source } from './dossier.ts'
import { today } from './clock.ts'
import { middleIncome } from './life.ts'
import { countryFiles, loadSetup, worldFile } from './load.ts'
import { nowOf } from './now.ts'
import type { Odds, Range } from './odds.ts'
import type { Fact, Facts } from './words.ts'
import type { Parameter } from './world-files.ts'

const root = pathToFileURL(`${process.cwd()}/src/data/century/`)
const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, root), 'utf8')) as T
type Spread = { futures: number; decades: number[]; countries: Record<string, { gdp: Range[]; life: Range[]; share: Range[]; ever: Record<string, number[]> } | undefined> }
type History = { from: number; countries: Record<string, { life: number[] } | undefined> }

const setup = loadSetup({ from: 2025 })
const present = nowOf({ setup: setup })
let kept: { spread: Spread; history: History; files: Map<string, Dossier> } | null = null
const data = (): NonNullable<typeof kept> => (kept ??= { spread: read<Spread>('spread.json'), history: read<History>('history.json'), files: new Map(countryFiles().map((file) => [file.iso3, file])) })

/** Every country a life can be lived in. */
export const oddsFiles = (): string[] => setup.start.countries.map((country) => country.iso3)
const vdem = { title: 'Liberal democracy index, V-Dem', url: 'https://www.v-dem.net/' }
const ucdp = { title: 'Uppsala Conflict Data Program', url: 'https://ucdp.uu.se/' }
const bank = { title: 'GDP per person, World Bank', url: 'https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.KD' }
const cited = ({ source }: { source: Source | undefined }): Fact['source'] => (source ? { title: `${source.title}, ${source.publisher}`, url: source.url } : null)

export function loadOdds({ iso3 }: { iso3: string }): Odds {
  const { spread, history, files } = data()
  const at = present.ids.indexOf(iso3)
  const entry = setup.start.countries[at]
  const file = files.get(iso3)
  const held = spread.countries[iso3]
  const now = {
    income: middleIncome({ entry: entry, gdp: present.of({ series: 'gdp', at: at }) }), life: present.of({ series: 'life', at: at }),
    well: Math.round(100 * present.of({ series: 'score', at: at })) / 100,
  }
  const same = (value: number): Range => [value, value, value]
  const neat = (range: Range, digits: number): Range => range.map((value) => Number(value.toPrecision(digits))) as Range
  const state = ['no armed conflict inside the country', 'an armed conflict inside the country, with fewer than 1,000 battle deaths in the year', 'a war inside the country, with 1,000 battle deaths or more in the year'][present.of({ series: 'civil', at: at })]
  const facts: Facts = {
    freedom: { today: `${entry.name} scored ${entry.libdem.toFixed(2)} in 2025 on an index of liberal democracy that runs from 0 to 1.`, source: vdem },
    fighting: { today: `By the count of January to November, ${today} held ${state}${present.of({ series: 'interstate', at: at }) > 0 ? ', and fighting with another state' : ''}.`, source: ucdp },
    ...(entry.change === null ? {} : { growth: { today: `Output per person ${entry.change < 0 ? 'fell' : 'grew'} by ${Math.abs(entry.change * 100).toFixed(1)} per cent in the last year measured.`, source: bank } }),
  }
  for (const rival of file?.rivals ?? []) facts[`with:${rival.iso3}`] = { today: rival.about, source: cited({ source: file?.sources[rival.source] }) }
  return {
    futures: spread.futures, years: [today, ...(held ? spread.decades : [])],
    income: [same(now.income), ...(held?.gdp ?? []).map((range) => range.map((gdp) => middleIncome({ entry: entry, gdp: gdp })) as Range)].map((range) => neat(range, 3)),
    life: [same(now.life), ...(held?.life ?? [])].map((range) => neat(range, 3)),
    well: [same(now.well), ...(held?.share ?? [])].map((range) => neat(range, 3)),
    ever: Object.fromEntries(Object.entries(held?.ever ?? {}).map(([kind, shares]) => [kind, [0, ...shares]])),
    lives: (history.countries[iso3]?.life ?? []).map((value) => Number(value.toFixed(1))),
    facts: facts,
  }
}

/** The facts of today behind the prices of scarce goods, which stand in no file of a country or of the world. */
export function loadWorldOdds(): Facts {
  const name = new Map(setup.start.countries.map((country) => [country.iso3, country.name]))
  const shortages = setup.goods.goods.map((good): [string, Fact] => {
    const sellers = good.sellers.slice(0, 3).map(([iso3, share]) => `${name.get(iso3) ?? iso3} (${Math.round(share * 100)} per cent)`)
    return [`shortage:${good.id}`, { today: `In ${setup.goods.year} the largest sellers of ${good.name} abroad were ${sellers.slice(0, -1).join(', ')} and ${sellers.at(-1)}.`, source: { title: 'BACI trade data, CEPII', url: 'https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37' } }]
  })
  const published = worldFile<Parameter>({ kind: 'parameters' })
  const figure = (id: string): Parameter => { const found = published.find((entry) => entry.id === id); if (!found) throw new Error(`No ${id} in parameters.json`); return found }
  const from = (entry: Parameter): Fact['source'] => ({ title: `${entry.source.title}, ${entry.source.publisher}`, url: entry.source.url })
  // What no record holds was read five times by Claude and put to five panels of forecasters. The page gives the lowest and the highest of these voices.
  const readings = setup.readings ?? [], between = (value: (reading: (typeof readings)[number]) => number): [number, number] => [Math.min(...readings.map(value)), Math.max(...readings.map(value))]
  const read = { title: 'Five readings by Claude and five panels of forecasters, on the method page', url: '/method/details/#judged' }, cent = (share: number): number => Math.round(share * 100)
  const desk = between((entry) => entry.remoteWork.fast), lost = between((entry) => entry.lossOfControl.explosive), warm = figure('warming-today'), natural = figure('pandemic-covid-size-yearly')
  return Object.fromEntries([...shortages,
    ['warming', { today: `In 2025 people had warmed the world by ${warm.value} °C.`, source: from(warm) }],
    ['pace', { today: `Every future here assumes AI that can do most office work by the end of 2027. The readings and the panels put it later: between ${desk[0]} and ${desk[1]} if progress is fast.`, source: read }],
    ['escape', { today: `Nobody can count this. If AI comes as soon as is assumed here, the readings and the panels give it a chance of ${cent(lost[0])} to ${cent(lost[1])} per cent to escape human control by 2100.`, source: read }],
    ['engineered', { today: `A natural pandemic as harsh as COVID-19 came about once in ${Math.round(1 / natural.value)} years at the pace of 2000 to 2019.`, source: from(natural) }]] as [string, Fact][])
}
