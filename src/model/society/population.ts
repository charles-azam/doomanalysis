import { figure, keyedScale } from './figures.ts'

export const firstYear = 1950
export const lastYear = 2023
export const years = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index)
export const censusSeries = 'https://population.un.org/wpp/'
export const populationMethod = 'https://population.un.org/wpp/assets/Files/WPP2024_Methodology.pdf'
const files = 'https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_'
export const populationFile = files + 'Demographic_Indicators_Medium.csv.gz'
export const ageFile = files + 'PopulationByAge5GroupSex_Medium.csv.gz'

// Each pair has a count and a rate when the UN reports both. The five-year
// age-group shares are the only calculated indicators in the country maps.
export const metrics = {
  density: ['Population density', 'people/km²', 'PopDensity'],
  population: ['Population', 'people', 'TPopulation1July'],
  median: ['Median age', 'years', 'MedianAgePop'],
  childrenShare: ['Under 15', '% of residents', 'PopTotal · 0–14'],
  children: ['Under 15', 'people', 'PopTotal · 0–14'],
  workingShare: ['Ages 15–64', '% of residents', 'PopTotal · 15–64'],
  working: ['Ages 15–64', 'people', 'PopTotal · 15–64'],
  olderShare: ['Ages 65 and over', '% of residents', 'PopTotal · 65+'],
  older: ['Ages 65 and over', 'people', 'PopTotal · 65+'],
  sexRatio: ['Sex ratio', 'males per 100 females', 'PopSexRatio'],
  fertility: ['Total fertility', 'births per woman', 'TFR'],
  births: ['Births', 'people', 'Births'],
  birthRate: ['Births', 'per 1,000 people', 'CBR'],
  deaths: ['Deaths', 'people', 'Deaths'],
  deathRate: ['Deaths', 'per 1,000 people', 'CDR'],
  natural: ['Births less deaths', 'people', 'NatChange'],
  naturalRate: ['Births less deaths', 'per 1,000 people', 'NatChangeRT'],
  migration: ['Net migration', 'people', 'NetMigrations'],
  migrationRate: ['Net migration', 'per 1,000 people', 'CNMR'],
  growth: ['Population change', 'people', 'PopChange'],
  growthRate: ['Population growth', '% per year', 'PopGrowthRate'],
  life: ['Life expectancy at birth', 'years', 'LEx'],
  femaleLife: ['Female life expectancy at birth', 'years', 'LExFemale'],
  maleLife: ['Male life expectancy at birth', 'years', 'LExMale'],
  infants: ['Deaths under age 1', 'people', 'InfantDeaths'],
  infantMortality: ['Infant mortality', 'per 1,000 live births', 'IMR'],
  underFive: ['Deaths under age 5', 'people', 'Under5Deaths'],
  childMortality: ['Under-five mortality', 'per 1,000 live births', 'Q5'],
} as const
export type Metric = keyof typeof metrics
export const metricIds = Object.keys(metrics) as Metric[]
export const metricPairs: [Metric, Metric][] = [
  ['children', 'childrenShare'],
  ['working', 'workingShare'],
  ['older', 'olderShare'],
  ['births', 'birthRate'],
  ['deaths', 'deathRate'],
  ['natural', 'naturalRate'],
  ['migration', 'migrationRate'],
  ['growth', 'growthRate'],
  ['infants', 'infantMortality'],
  ['underFive', 'childMortality'],
]

const countBreaks = [0, 1000, 10000, 100000, 1000000, 10000000]
const eventBreaks = [-25000000, -1000000, -10000, 0, 10000, 1000000, 25000000]
const rates = [-750, -50, -5, 0, 5, 50, 750]
const ages = [0, 10, 20, 35, 50, 70]
const lifespan = [10, 40, 55, 65, 75, 90]
const mortality = [0, 5, 20, 50, 150, 700]
const people = [0, 100000, 1000000, 10000000, 100000000, 1500000000]
const breaks: Record<Metric, number[]> = {
  population: people,
  children: people,
  working: people,
  older: people,
  density: [0, 10, 50, 200, 1000, 30000],
  median: ages,
  childrenShare: ages,
  olderShare: ages,
  workingShare: [30, 45, 55, 65, 75, 90],
  fertility: [0, 1.5, 2, 3, 5, 9],
  sexRatio: [60, 90, 100, 110, 150, 320],
  births: [...countBreaks.slice(0, -1), 35000000],
  deaths: [...countBreaks.slice(0, -1), 20000000],
  birthRate: [0, 10, 20, 30, 40, 60],
  deathRate: [0, 5, 10, 15, 30, 160],
  natural: eventBreaks,
  growth: eventBreaks,
  migration: eventBreaks,
  naturalRate: rates,
  migrationRate: rates,
  growthRate: [-75, -5, -0.5, 0, 0.5, 5, 75],
  life: lifespan,
  maleLife: lifespan,
  femaleLife: lifespan,
  infants: countBreaks,
  underFive: countBreaks,
  infantMortality: mortality,
  childMortality: mortality,
}

export function populationScale({ metric }: { metric: Metric }) {
  return keyedScale({ breaks: breaks[metric], unit: metrics[metric][1] })
}

export function description({
  metric,
  value,
  full = false,
}: {
  metric: Metric
  value?: number | null
  full?: boolean
}) {
  const unit = metrics[metric][1]
  return figure({
    value,
    decimals: unit === 'people' ? 0 : full ? 4 : metric === 'density' && value != null && value >= 100 ? 1 : 2,
    suffix: unit.startsWith('%') ? '%' : '',
    abbreviated: !full,
  })
}

export type PopulationTable = {
  name: string
  region: string
  boundary: string
  code: number
  stats: Record<Metric | 'january', number[]>
  ages: number[][]
}
export type PopulationProfile = { local: PopulationTable; region: PopulationTable }
export type PopulationBook = Record<string, PopulationTable>
export type PopulationSeries = Record<string, number[]>

type Country = { id: string; name: string }

// An explicit year or region takes precedence over a partner carried from
// trade or migration. Keep the pair in the URL for the return journey.
export function ageComparison({
  id,
  countries,
  query,
}: {
  id: string
  countries: readonly Country[]
  query: URLSearchParams
}) {
  const ages = query.get('ages')
  const prior = years.find((y) => String(y) === ages)
  const partner = query.get('partner')
  const peer =
    ages !== 'region' && prior == null && partner !== id ? countries.find((c) => c.id === partner) : undefined
  return { peer, prior, value: peer?.id ?? String(prior ?? 'region') }
}

export function ageChoice({ value }: { value: string }) {
  return /^[A-Z]{3}$/.test(value) ? { partner: value, ages: null } : { ages: value }
}

export function comparisonTables({
  selection,
  profile,
  peer,
  year,
  trend,
}: {
  selection: ReturnType<typeof ageComparison>
  profile: PopulationProfile
  peer?: PopulationProfile
  year: number
  trend: Metric
}) {
  if (selection.peer) {
    // Missing or loading country data must never be shown as a regional line.
    const country = peer && { table: peer.local, label: selection.peer.name, year }
    return { age: country, series: country }
  }
  const region = { table: profile.region, label: profile.region.name, year }
  const previous = selection.prior
  return {
    age: previous == null ? region : { table: profile.local, label: String(previous), year: previous },
    series: metrics[trend][1] === 'people' ? undefined : region,
  }
}

export function isMetric(value?: string | null): value is Metric {
  return !!value && Object.hasOwn(metrics, value)
}

export function yearIn({ requested, available }: { requested: string | null; available: number[] }) {
  const parsed = Number(requested)
  return available.includes(parsed) ? parsed : available[available.length - 1]
}

export function populationAccount({ local, year }: { local: PopulationTable; year: number }) {
  const index = year - firstYear
  const value = (metric: Metric | 'january') => local.stats[metric][index]
  const births = value('births')
  const deaths = value('deaths')
  const migration = value('migration')
  const change = value('growth')
  return {
    births,
    deaths,
    migration,
    change,
    natural: births - deaths,
    residual: change - (births - deaths + migration),
    january: value('january'),
  }
}

export function ageRows({ table, year }: { table: PopulationTable; year: number }) {
  const row = table.ages[year - firstYear]
  const total = table.stats.population[year - firstYear]
  return Array.from({ length: 21 }, (_, group) => {
    const male = row[group * 2]
    const female = row[group * 2 + 1]
    return {
      label: group === 20 ? '100+' : group * 5 + '–' + (group * 5 + 4),
      male,
      female,
      maleShare: (100 * male) / total,
      femaleShare: (100 * female) / total,
    }
  }).reverse()
}
