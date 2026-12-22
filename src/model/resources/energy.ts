import { mapScale } from '../map-scale.ts'
import { amount, total } from './format.ts'
export const energySources = {
  study: 'https://datacatalog.worldbank.org/search/dataset/0038379/global-photovoltaic-power-potential-by-country',
  workbook:
    'https://datacatalogfiles.worldbank.org/ddh-published/0038379/1/DR0046831/solargis_pvpotential_countryranking_2020_data.xlsx',
  book: 'https://documents1.worldbank.org/curated/en/466331592817725242/pdf/Global-Photovoltaic-Power-Potential-by-Country.pdf',
  solar: 'https://globalsolaratlas.info/download/world',
  terms: 'https://globalsolaratlas.info/support/terms-of-use',
  offshore: 'https://datacatalog.worldbank.org/search/dataset/0037787/global-offshore-wind-technical-potential',
  zoneSource:
    'https://datacatalogfiles.worldbank.org/ddh-published/0037787/3/DR0045697/technicalpotential_countrylevel_wbg_esmap.xlsx',
  windMethod: 'https://datacatalogfiles.worldbank.org/ddh-published/0037787/3/DR0045698/metadata.xlsx',
  statistics: 'https://www.irena.org/-/media/Files/IRENA/Agency/Publication/2026/Jul/IRENA_DAT_RE_Statistics_2026.pdf',
  costs: 'https://www.irena.org/-/media/Files/IRENA/Agency/Publication/2026/Jul/IRENA_TEC_RPGC_in_2025_2026.pdf',
  dlr: 'https://doi.org/10.5281/zenodo.18599752',
  dlrParams: 'https://zenodo.org/api/records/18599752/files/EnDAT_Para_NoRaLock_20250407.xlsx/content',
  dlrMetadata: 'https://zenodo.org/api/records/18599752/files/oemetadata.json/content',
  rte: 'https://odre.opendatasoft.com/explore/dataset/eco2mix-national-cons-def/information/',
  storage:
    'https://assets.rte-france.com/prod/public/2026-04/RTE-Reactualisation-FE-2050-consultation-publique-2026-propositions-detaillees.pdf#page=65',
  geo: 'https://www.iea.org/files/cbe6ad3a-eb3e-463f-8b2a-5d1fa4ce39bf/TheFutureofGeothermal.pdf',
  heat: 'https://doi.org/10.5880/fidgeo.2024.014',
  heatFields:
    'https://datapub.gfz-potsdam.de/download/10.5880.FIDGEO.2024.014-VEueRf/GHFDB-R2024_v.2026.03_data_description.pdf',
  nve: 'https://www.nve.no/energi/energisystem/vannkraft/oversikt-over-vannkraft/',
  hydro: 'https://doi.org/10.1038/s41560-017-0006-y',
  hydroData:
    'https://static-content.springer.com/esm/art%3A10.1038%2Fs41560-017-0006-y/MediaObjects/41560_2017_6_MOESM1_ESM.pdf',
  cc: 'https://creativecommons.org/licenses/by/4.0/',
}
export const technology = {
  pv: 'Solar PV',
  offshore: 'Offshore wind',
  onshore: 'Onshore wind',
  hydro: 'Hydropower',
  pumped: 'Pumped storage',
  geothermal: 'Geothermal',
  marine: 'Marine power',
  csp: 'Solar thermal (CSP)',
}
export type Technology = keyof typeof technology
export const technologies = Object.keys(technology) as Technology[]
export type SolarProfile = {
  area: number
  fraction: number
  ghi: number
  yield: number
  cost: number
  season: number
  months: number[]
  distribution: number[]
  scope?: string
}
export type SolarProfiles = Record<string, SolarProfile>
export type WindZone = {
  id?: string
  pin?: number[]
  name: string
  sheet: string
  row: number
  fixed?: number
  floating?: number
  floatingGIS?: number
}
export type Form = 'mw' | 'gwh'
export type DeploymentSeries = [values: (number | null)[], flags: string, page: number]
export type DeploymentRow = Partial<Record<Form, DeploymentSeries>>
export type Deployment = Record<Technology, Record<string, DeploymentRow>>
export const quality: Record<string, string> = {
  q: 'IRENA questionnaire',
  u: 'Unofficial source',
  e: 'IRENA estimate',
  o: 'Official source',
}
export const units = { mw: 'GW', gwh: 'TWh' }
export const lastYear = { mw: 2025, gwh: 2024 }
export function annualReading({ series, form, year }: { series?: DeploymentSeries; form: Form; year: number }) {
  const value = series?.[0][year - 2016]
  if (value == null || !series) return
  return {
    number: value / 1000,
    label: value === 0 ? '~0' : value < 100 ? total(value / 1000) : amount(value / 1000),
    source: energySources.statistics + '#page=' + series[2],
    note:
      (value === 0 ? 'Below 0.5' : total(value)) +
      ' ' +
      (form === 'mw' ? 'MW' : 'GWh') +
      ' · ' +
      year +
      ' · ' +
      (quality[series[1][year - 2016]] ?? 'IRENA'),
  }
}
export const charges: Partial<Record<Technology, [number, number, number]>> = {
  // 2025 global weighted averages by technology. USD/MWh, USD per kW and percent capacity factor.
  onshore: [33, 976, 36],
  pv: [44, 667, 16],
  offshore: [78, 2931, 41],
  csp: [115, 2418, 22],
  hydro: [62, 2079, 43],
  geothermal: [89, 5997, 85],
}

export const potentials = {
  ground: 'Ground-mounted PV',
  roof: 'Rooftop PV',
  onshore: 'Onshore wind',
  fixed: 'Fixed offshore wind',
  floating: 'Floating offshore wind',
}
export type Pathway = keyof typeof potentials
export const pathways = Object.keys(potentials) as Pathway[]
export type Block = [mw: number, mwh: number]
export type Potential = {
  capex: number
  fixed: number
  variable: number
  years: number
  annuity: number
  rows: Record<string, number[][]>
}
export type PotentialBook = Record<Pathway, Potential>
export type Step = { mw: number; mwh: number; cost: number; annual: number; start: number; end: number }
export const pathwayDetails: Record<Pathway, string> = {
  ground:
    'Fixed tilt toward the equator. DLR allows 12% of cropland, 16% of grassland and 20% of bare land at 71 MW/km². The screen omits protected classes I–V, steep slopes and selected wetlands.',
  roof: 'DLR applies 214 MW/km² to 5% of urban area and models a mix of roof orientations. Building structure and local grid limits need site surveys.',
  onshore:
    '100 m hub height. DLR allows 10% of forests, 15% of crops and 16% of grassland at 14.5 MW/km². It screens out steep slopes, settlements and selected protected areas.',
  fixed:
    'Up to 50 m depth, 5–115 km offshore. DLR uses a 155 m hub, 5 m/s wind floor, 40% availability of suitable area and 5.82 MW/km². It assumes the same unit costs for both foundations.',
  floating:
    'Over 50 m to 200 m depth, 5–115 km offshore. DLR uses a 155 m hub, 5 m/s wind floor, 40% availability of suitable area and 5.82 MW/km². It assumes the same unit costs for both foundations.',
}
export function annualCost({ tech, mw, mwh }: { tech: Potential; mw: number; mwh: number }) {
  return 1000 * (mw * tech.capex * (tech.annuity + tech.fixed) + mwh * tech.variable)
}
export function supplyCurve({ tech, id }: { tech: Potential; id: string }) {
  const rows = tech.rows[id] ?? []
  let start = 0
  return rows
    .map(([mw, mwh]) => {
      const annual = annualCost({ tech, mw, mwh })
      return { mw, mwh, annual, cost: annual / mwh }
    })
    .sort((a, b) => a.cost - b.cost)
    .map((r) => {
      const step = { ...r, start, end: start + r.mwh }
      start = step.end
      return step
    })
}
export function withinBudget({ curve, ceiling }: { curve: Step[]; ceiling: number }) {
  if (curve.length === 0 || !(ceiling >= 0)) return
  const eligible = curve.filter((step) => step.cost <= ceiling)
  const mw = eligible.reduce((sum, row) => sum + row.mw, 0)
  const mwh = eligible.reduce((sum, row) => sum + row.mwh, 0)
  const annual = eligible.reduce((sum, row) => sum + row.annual, 0)
  const all = curve[curve.length - 1].end
  return {
    gw: mw / 1000,
    twh: mwh / 1e6,
    average: mwh > 0 ? annual / mwh : undefined,
    count: eligible.length,
    all: all / 1e6,
    share: mwh / all,
  }
}
export function budgetMap({ tech, ceiling }: { tech: Potential; ceiling: number }) {
  const data = new Map(
    Object.keys(tech.rows).map((id) => [id, withinBudget({ curve: supplyCurve({ tech, id }), ceiling })]),
  )
  // The full technical resource fixes the scale even when no sites pass the price test.
  const values = [...data.values()].flatMap((row) => (row ? [row.all] : []))
  return { data, scale: mapScale({ values, unit: 'TWh/year' }) }
}
export function price(raw: string | null) {
  const n = Number(raw)
  return raw?.trim() && Number.isFinite(n) && n >= 0 && n <= 10000 ? n : 50
}
export function scopeNote({ id, path }: { id: string; path: Pathway }) {
  if (path !== 'fixed' && path !== 'floating') return
  const omitted: Record<string, string> = {
    USA: 'Alaska and Hawaii',
    ESP: 'the Canary Islands and Ceuta',
    PRT: 'the Azores and Madeira',
    CHL: 'Easter Island and San Félix',
    NOR: 'Svalbard and Jan Mayen',
    IND: 'the Andaman and Nicobar Islands',
  }
  return omitted[id] ? 'The DLR row excludes separately listed zones such as ' + omitted[id] + '.' : undefined
}
export function regionStyle(index: number) {
  return ['7–8 m/s · Fixed', '>8 m/s · Fixed', '7–8 m/s · Floating', '>8 m/s · Floating'][index - 1]
}
export function zoneReading(raw: number) {
  const kind = Math.floor(raw / 256)
  return { kind, index: raw % 256, style: regionStyle(kind) }
}
export function landScreen(raw: number) {
  return { clear: Math.floor(raw / 101), remaining: raw % 101 }
}
