import type { Chapter } from './atlas-sections.ts'
import { chapterPath } from './atlas-sections.ts'
import { yearSuffix } from './atlas-period.ts'
import type { Metric } from './society/population.ts'

type Pair = 'population' | 'water' | 'land' | 'forests'
type Connection = { label: string; href: string }
// Keep the two institutions' estimates on their own axes. These are links,
// never extensions of a WDI series, even for apparently identical measures.
const demography: Record<string, [Metric, Metric?]> = {
  'SP.POP.TOTL': ['population'],
  'EN.POP.DNST': ['density'],
  'SP.POP.GROW': ['growthRate', 'growth'],
  'SP.POP.65UP.TO.ZS': ['olderShare', 'older'],
  'SP.POP.0014.TO.ZS': ['childrenShare', 'children'],
  'SP.DYN.TFRT.IN': ['fertility'],
  'SM.POP.NETM': ['migration'],
  'SP.DYN.LE00.IN': ['life'],
  'SP.DYN.LE00.FE.IN': ['femaleLife'],
  'SH.DYN.MORT': ['childMortality', 'underFive'],
}
const resources: Record<string, [Exclude<Pair, 'population'>, string, string?]> = {
  'AG.LND.TOTL.K2': ['land', 'land'],
  'AG.LND.ARBL.ZS': ['land', 'arableShare', 'arable'],
  'AG.LND.FRST.ZS': ['forests', 'landShare', 'area'],
  'ER.H2O.FWST.ZS': ['water', '4550', '4263'],
  'ER.H2O.INTR.PC': ['water', '4158', '4157'],
}
const labels: Record<Pair, string> = {
  population: 'UN estimates · 1950–2023',
  land: 'FAO land use · 1961–2024',
  forests: 'FAO forest inventories · 1990–2025',
  water: 'FAO water accounts · 1961–2023',
}
const anchors = { water: 'water-comparison', land: 'land-comparison', forests: 'forest-comparison' }

export function statisticLink({
  id,
  rate,
  code,
  year,
  other,
}: {
  id: string
  rate: string
  code: string
  year: number
  other?: { id: string; name: string }
}): Connection | undefined {
  const total = rate !== code
  const compare = other && other.id !== id ? other : undefined
  const path = (key: Chapter) => chapterPath({ key, id })
  const population = demography[rate]
  if (population) {
    const key = total && population[1] ? population[1] : population[0]
    return {
      label: labels.population,
      href:
        path('population') +
        '&metric=' +
        key +
        (compare ? '&partner=' + compare.id : '') +
        yearSuffix({ to: 'population', year }) +
        '#population',
    }
  }
  if (rate === 'SP.URB.TOTL.IN.ZS')
    return {
      label: 'UN settlement types · 1950–2025',
      href: path('population') + '&urbanYear=' + year + '#urban',
    }
  const resource = resources[rate]
  if (resource) {
    const [key, relative, absolute] = resource
    return {
      label: labels[key],
      href:
        path(key) +
        '&measure=' +
        (total && absolute ? absolute : relative) +
        (compare ? '&compare=' + compare.id : '') +
        yearSuffix({ to: key, year }) +
        '#' +
        anchors[key],
    }
  }
  if (rate === 'SG.GEN.PARL.ZS')
    return {
      label: 'IPU · Women in parliament, 2021–2026',
      href:
        path('politics') +
        '&measure=womenShare' +
        (year >= 2021 && year <= 2026 ? '&year=' + year : '') +
        '#representation',
    }
  if (/^(NY\.GDP\.|NV\.|SL\.(AGR|IND)\.EMPL)/.test(rate))
    return {
      label: 'Value added & employment by industry',
      href: '/economy/profile/?country=' + id + '#structure',
    }
  if (/^(TX\.|TM\.|NE\.(EXP|IMP)\.)/.test(rate)) {
    const flow = /^(TX\.|NE\.EXP\.)/.test(rate) ? 'exports' : 'imports'
    if (compare)
      return {
        label: 'Goods trade with ' + compare.name + ' · ' + year,
        href: path('relations') + '&partner=' + compare.id + '&flow=' + flow + '&year=' + year,
      }
    return { label: 'Goods ' + flow + ' by partner', href: '/economy/?country=' + id + '&flow=' + flow }
  }
}

// Include the exact World indicator when there is a direct counterpart.
// For a proxy (per resident vs total, for instance), return the country only.
export function worldSelection({
  chapter,
  query,
  id,
  countries,
}: {
  chapter: Chapter
  query: URLSearchParams
  id: string
  countries: readonly { id: string }[]
}) {
  const annual = chapter === 'population'
  const other = query.get(annual || chapter === 'migration' || chapter === 'relations' ? 'partner' : 'compare')
  const pair = other && other !== id && countries.some((c) => c.id === other) ? '&compare=' + other : ''
  const key = annual ? (query.get('metric') ?? query.get('trend')) : query.get('measure')
  if (!key) return pair
  const choices = annual
    ? Object.entries(demography)
    : Object.entries(resources)
        .filter(([, v]) => v[0] === chapter)
        .map(([rate, [, relative, absolute]]) => [rate, [relative, absolute]] as const)
  for (const [rate, [relative, absolute]] of choices) {
    if (key === relative || key === absolute)
      return '&metric=' + rate + (key === absolute ? '&units=absolute' : '') + pair
  }
  return pair
}

const activity: Record<string, [string, string]> = {
  energy: ['territorial', 'Fossil & industrial CO₂'],
  oil: ['oil', 'CO₂ from oil'],
  coal: ['coal', 'CO₂ from coal'],
  'natural-gas': ['gas', 'CO₂ from gas'],
  cement: ['cement', 'Process CO₂ from cement'],
  fertilizers: ['n2o.3.C.4', 'Direct N₂O from managed soils'],
  rice: ['ch4.3.C.7', 'Rice methane'],
}
export function activityLink({ slug, id, year }: { slug: string; id: string; year: number }): Connection | undefined {
  if (!activity[slug] || !id || id === 'WLD') return
  const [measure, label] = activity[slug]
  return {
    label,
    href:
      chapterPath({ key: 'emissions', id }) +
      '&measure=' +
      measure +
      yearSuffix({ to: 'emissions', year }) +
      '#by-source',
  }
}
