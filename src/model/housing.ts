import snapshot from '../data/atlas/housing.json' with { type: 'json' }

const eurostat = (code: string) => 'https://ec.europa.eu/eurostat/databrowser/view/' + code + '/default/table?lang=en'
export const sources = {
  bis: 'https://data.bis.org/topics/RPP',
  oecdPrices:
    'https://data-explorer.oecd.org/vis?df[ds]=dsDisseminateFinalDMZ&df[id]=DSD_AN_HOUSE_PRICES%40DF_HOUSE_PRICES&df[ag]=OECD.ECO.MPD',
  costs: 'https://webfs.oecd.org/els-com/Affordable_Housing_Database/HC1-2-Housing-costs-over-income.xlsx',
  space: 'https://webfs.oecd.org/els-com/Affordable_Housing_Database/HC2-1-Living-space.xlsx',
  burden: eurostat('ilc_lvho07a'),
  crowd: eurostat('ilc_lvho05a'),
  slum: 'https://unstats.un.org/sdgs/metadata/files/Metadata-11-01-01.pdf',
  jobs: 'https://ilostat.ilo.org/topics/employment/',
  output: 'https://unstats.un.org/unsd/snaama/',
  nahb: 'https://www.nahb.org/-/media/NAHB/news-and-economics/docs/housing-economics-plus/special-studies/2025/special-study-cost-of-constructing-a-home-2024-january-2025.pdf#page=3',
  months: 'https://www.census.gov/construction/nrc/data/time.html',
}
type Definition = {
  title: string
  unit: string
  line: string
  base: string
  source: [string, string]
  trend: [string, string]
}
// `base` names the area behind the figure shown while no country is selected.
export const measures = {
  price: {
    title: 'House prices',
    unit: '% change',
    line: 'Change in house prices after inflation · 2015 to 2025',
    base: 'World',
    source: ['BIS', sources.bis],
    trend: ['House prices after inflation', 'change since 2015'],
  },
  income: {
    title: 'Price to income',
    unit: '% change',
    line: 'Change in house prices relative to disposable income per person · 2015 to 2025',
    base: 'OECD',
    source: ['OECD', sources.oecdPrices],
    trend: ['House prices relative to income', 'change since 2015'],
  },
  rents: {
    title: 'Rents',
    unit: '% change',
    line: 'Change in rents after inflation · 2015 to 2025',
    base: 'OECD',
    source: ['OECD', sources.oecdPrices],
    trend: ['Rents after inflation', 'change since 2015'],
  },
  rent: {
    title: 'Rent burden',
    unit: '% of income',
    line: 'Rent as a share of the disposable income of the median tenant',
    base: 'OECD',
    source: ['OECD', sources.costs],
    trend: ['', ''],
  },
  burden: {
    title: 'Cost overburden',
    unit: '% of people',
    line: 'People whose household spends over 40% of its disposable income on housing',
    base: 'EU',
    source: ['Eurostat', sources.burden],
    trend: ['Housing cost overburden', 'share of people'],
  },
  crowd: {
    title: 'Overcrowding',
    unit: '% of people',
    line: 'People in a home with too few rooms for their household',
    base: 'EU',
    source: ['Eurostat', sources.crowd],
    trend: ['People in overcrowded homes', 'share of people'],
  },
  slum: {
    title: 'Slum housing',
    unit: '% of city residents',
    line: 'City residents lacking at least one of safe water, a toilet, enough space, a durable home and secure tenure',
    base: 'World',
    source: ['UN-Habitat', sources.slum],
    trend: ['City residents in slum housing', 'share of city residents'],
  },
  built: {
    title: 'Homes completed',
    unit: 'per 1,000 people',
    line: 'Homes completed in the year per 1,000 residents',
    base: 'Median',
    source: ['National statistics', '#completions'],
    trend: ['Homes completed', 'residents of the same year'],
  },
  jobs: {
    title: 'Construction jobs',
    unit: '% of employment',
    line: 'Construction as a share of all employment · homes, other buildings and civil works',
    base: 'World',
    source: ['ILO', sources.jobs],
    trend: ['Construction jobs', 'share of employment'],
  },
  output: {
    title: 'Construction output',
    unit: '% of value added',
    line: 'Construction as a share of value added · homes, other buildings and civil works',
    base: 'World',
    source: ['UN', sources.output],
    trend: ['Construction output', 'share of value added'],
  },
} satisfies Record<string, Definition>
export type Measure = keyof typeof measures
export const measureKeys = Object.keys(measures) as Measure[]
export const isChange = (key: Measure) => measures[key].unit === '% change'

type Observation = [value: number, year: number]
const latest = snapshot.latest as unknown as Record<Measure, Record<string, Observation>>
const totals = snapshot.totals as unknown as Partial<Record<Measure, Observation>>
export const own = snapshot.own as unknown as Record<string, Observation>
export const counts = snapshot.counts as unknown as Record<string, [year: number, homes: number]>

export function median(values: number[]) {
  const sorted = values.toSorted((a, b) => a - b)
  const middle = sorted.length / 2
  return (sorted[Math.ceil(middle) - 1] + sorted[Math.floor(middle)]) / 2
}
export function observation({ id, key }: { id: string; key: Measure }): { value: number; year: number } | undefined {
  if (id === 'WLD' && key === 'built')
    return { value: median(Object.values(latest.built).map((row) => row[0])), year: 2025 }
  const row = id === 'WLD' ? totals[key] : latest[key][id]
  return row && { value: row[0], year: row[1] }
}
export const coverage = (key: Measure) => Object.keys(latest[key])

// Shares by fifth of the income distribution, from two sheets of the OECD Affordable Housing Database.
type Gap = { id: string; year: number; low: number; high: number }
export const rentGaps: Gap[] = (snapshot.rentGroups as [string, number, number, number][]).map(
  ([id, year, low, high]) => ({ id, year, low, high }),
)
export const roomGaps: Gap[] = (snapshot.roomGroups as [string, number, number, number, number, number][]).map(
  ([id, year, low, , high]) => ({ id, year, low, high }),
)

// Series worth reading next to one another. Rent burden has no yearly series.
const companions: Record<Measure, Measure[]> = {
  price: ['income', 'rents'],
  income: ['price', 'rents'],
  rents: ['price', 'income'],
  rent: ['rents', 'price', 'income'],
  burden: ['crowd', 'rents'],
  crowd: ['burden', 'rents'],
  slum: ['jobs', 'output'],
  built: ['price', 'jobs'],
  jobs: ['output', 'built'],
  output: ['jobs', 'built'],
}
export const firstYear = 2010
export type History = Partial<Record<Measure, (number | null)[]>>
export function trends({ key, history }: { key: Measure; history: History }) {
  return [key, ...companions[key]]
    .flatMap((metric) => {
      const values = history[metric]
      if (!values) return []
      const from = values.findIndex((v) => v != null),
        to = values.findLastIndex((v) => v != null)
      if (to - from < 2) return []
      // An index at 100 in 2015 reads as the change since that year.
      const base = isChange(metric) ? 100 : 0
      const vals = values.slice(from, to + 1).map((v) => (v == null ? undefined : v - base))
      return [{ metric, vals, years: vals.map((_, i) => firstYear + from + i) }]
    })
    .slice(0, 2)
}

// What each statistics office counts. The figures behind `counts` come from the same pages.
export const offices: Record<string, [counted: string, source: string]> = {
  AUS: [
    'Dwelling units completed',
    'https://www.abs.gov.au/statistics/industry/building-and-construction/building-activity-australia/latest-release',
  ],
  AUT: [
    'Dwellings completed, conversions and extensions included · provisional',
    'https://www.statistik.at/fileadmin/announcement/2026/11/20261106Baufertigstellungen2025EN.pdf',
  ],
  CAN: [
    'Housing completions, last year of the series',
    'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3410012601',
  ],
  CHE: [
    'Newly built dwellings',
    'https://www.pxweb.bfs.admin.ch/pxweb/de/px-x-0904030000_107/px-x-0904030000_107/px-x-0904030000_107.px',
  ],
  DEU: [
    'Dwellings completed, conversions included',
    'https://www.destatis.de/DE/Presse/Pressemitteilungen/2026/05/PD26_174_31121.html',
  ],
  DNK: ['Dwellings in completed residential construction', 'https://www.statbank.dk/BYGV05A'],
  EST: [
    'Dwellings in completed new buildings',
    'https://andmed.stat.ee/en/stat/majandus__ehitus__ehitus-ja-kasutusload/EH04',
  ],
  FIN: ['New dwellings in completed buildings', 'https://pxdata.stat.fi/PxWeb/pxweb/en/StatFin/StatFin__raku/156f.px/'],
  GBR: [
    'Permanent dwellings completed',
    'https://www.ons.gov.uk/peoplepopulationandcommunity/housing/datasets/ukhousebuildingpermanentdwellingsstartedandcompleted',
  ],
  HRV: [
    'Dwellings in completed residential buildings',
    'https://web.dzs.hr/PXWeb/pxweb/en/Gra%C4%91evinarstvo/Gra%C4%91evinarstvo__Zavr%C5%A1ene%20zgrade%20i%20stanovi/PX7.px/',
  ],
  HUN: ['Dwellings built', 'https://www.ksh.hu/stadat_files/lak/en/lak0001.html'],
  IRL: ['New dwelling completions', 'https://data.cso.ie/table/NDA02'],
  LTU: ['Dwellings completed', 'https://osp.stat.gov.lt/statistiniu-rodikliu-analize?indicator=S8R047'],
  LVA: ['New dwellings commissioned', 'https://data.stat.gov.lv/pxweb/en/OSP_PUB/START__NOZ__BU__BUE/BUE021/'],
  NLD: ['Newly built dwellings', 'https://opendata.cbs.nl/statline/#/CBS/nl/dataset/82235NED/table'],
  NOR: ['Dwellings completed', 'https://www.ssb.no/en/statbank/table/06512'],
  POL: [
    'Dwellings completed · preliminary',
    'https://stat.gov.pl/en/topics/industry-construction-fixed-assets/construction/residential-construction-in-the-period-of-january-december-2025,3,163.html',
  ],
  PRT: [
    'Dwellings completed in new family housing',
    'https://www.ine.pt/xportal/xmain?xpid=INE&xpgid=ine_indicadores&indOcorrCod=0008321&contexto=bd&selTab=tab2&xlang=en',
  ],
  SVN: ['Dwellings completed', 'https://pxweb.stat.si/SiStatData/pxweb/en/Data/-/1906901S.px/'],
  SWE: [
    'Dwellings in newly constructed buildings',
    'https://www.statistikdatabasen.scb.se/pxweb/en/ssd/START__BO__BO0101__BO0101A/LghReHustypAr/',
  ],
  USA: ['Privately owned housing units completed', 'https://www.census.gov/construction/nrc/data/series.html'],
}

// NAHB survey of 41 US builders, 2024. Shares of the sale price and of construction cost.
export const salePrice: [string, number][] = [
  ['Construction', 64.4],
  ['Finished lot', 13.7],
  ['Builder’s profit', 11],
  ['Overhead', 5.7],
  ['Sales commission', 2.8],
  ['Financing', 1.5],
  ['Marketing', 0.8],
]
export const construction: [string, number][] = [
  ['Interior finishes', 24.1],
  ['Pipes, wires, heating', 19.2],
  ['Framing', 16.6],
  ['Exterior finishes', 13.4],
  ['Foundations', 10.5],
  ['Site work and permits', 7.6],
  ['Final steps', 6.5],
  ['Other', 2.1],
]
// US Census survey of construction, average months from start to completion in 2025.
export const months: [string, number][] = [
  ['Single house', 7.4],
  ['2–4 homes', 12.7],
  ['5–9 homes', 19],
  ['10–19 homes', 16.3],
  ['20 homes or more', 19.1],
]
