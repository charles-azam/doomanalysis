export type CopperBook = typeof import('../../data/atlas/resources/copper.json')
export type CopperRegion = CopperBook['regions'][number]
export type Mine = {
  id: string
  name: string
  output: number[]
  division?: boolean
  region?: number
  x?: number
  y?: number
  lat?: number
  lon?: number
  usgs?: number
  survey?: number
}
export type Pin = Mine & Required<Pick<Mine, 'region' | 'x' | 'y' | 'lat' | 'lon'>>
export function isPin(site: Mine): site is Pin {
  return site.region != null && site.x != null && site.y != null && site.lat != null && site.lon != null
}
export const cuYears = Array.from({ length: 26 }, (_, i) => 2025 - i)
export const regions = ['arica', 'tarapaca', 'antofagasta', 'atacama', 'coquimbo', 'valparaiso', 'santiago', 'ohiggins']
// COCHILCO table 6.1 reports external withdrawals for copper operations, in L/s.
// The workbook starts in 2000, but its water coverage starts in 2015.
export function waterIntake({ row, year }: { row: CopperRegion | CopperBook['national']; year: number }) {
  const i = year - 2000
  const raw = row.raw[i]
  const desal = row.desal[i]
  const sea = raw == null || desal == null ? null : raw + desal
  return { water: row.water[i], continental: row.continental[i], raw, desal, sea }
}
// Antofagasta reports the plant's capacity and the mine's own withdrawal mix
// separately. Neither can be derived from the regional survey.
export function pelambresWater({ book }: { book: CopperBook }) {
  const year = 2025
  const row = book.regions[regions.indexOf('coquimbo')]
  return {
    year,
    plant: { capacity: 400, target: 800 },
    mineSeaPercent: 44,
    region: { name: row.name, ...waterIntake({ row, year }) },
  }
}
export type CopperView = { mine: string; year: number; area?: number }
export function areaMines({ mines, area }: { mines: Mine[]; area?: number }) {
  return area == null ? mines : mines.filter((m) => m.region === area)
}
export function localFocus({
  mines,
  year,
  area,
  mine,
}: {
  mines: Mine[]
  year: number
  area?: number
  mine?: string | null
}): CopperView {
  const local = areaMines({ mines, area })
  const picked =
    local.find((m) => m.id === mine) ??
    local.reduce((top, m) => (m.output[year - 2000] > top.output[year - 2000] ? m : top))
  return { mine: picked.id, year, area }
}
export function readCopper({ mines, query }: { mines: Mine[]; query: URLSearchParams }): CopperView {
  const area = regions.indexOf(query.get('cuRegion') ?? '')
  const year = cuYears.find((y) => String(y) === query.get('cuYear')) ?? 2025
  return localFocus({ mines, mine: query.get('mine'), year, area: area >= 0 ? area : undefined })
}
export function copperQuery({ mine, year, area }: CopperView) {
  return { mine, cuYear: year, cuRegion: area == null ? null : regions[area] }
}
export function copperMap({ box }: { box?: number[] }) {
  // Same UTM origin and kilometre units for outlines, points and scale bars.
  if (!box) return { viewBox: '0 0 520 1970', span: 520, bar: 200 }
  const [x0, y0, x1, y1] = box
  const w = x1 - x0,
    h = y1 - y0
  const width = Math.max(w + Math.max(28, w * 0.17), h * 0.82)
  const height = Math.max(h + Math.max(28, h * 0.16), w * 0.96)
  const span = width
  return {
    viewBox: [(x0 + x1 - width) / 2, (y0 + y1 - height) / 2, width, height].join(' '),
    span,
    bar: width > 310 ? 100 : 50,
  }
}
export const oreReports = {
  escondida: 'Escondida',
  pelambres: 'Los Pelambres',
  centinela: 'Centinela · concentrate',
  cathodes: 'Centinela · cathodes',
  antucoya: 'Antucoya',
  zaldivar: 'Zaldívar',
}
export type OreReport = keyof typeof oreReports
export type Run = {
  year: number
  url: string
  ore: number
  grade: number
  recovery?: number
  metal?: number
  net?: number
  cost?: number
}
export function mineReport(site: string): OreReport | undefined {
  return Object.hasOwn(oreReports, site) ? (site as OreReport) : undefined
}
// Workbook columns start in 2000, five years before the index base.
// Use the same dated series for the trace, the readout and the sort.
export function producerCosts({ costs, year }: { costs: CopperBook['costs']; year: number }) {
  return Object.entries(costs).map(([name, series]) => {
    const values = series.slice(5)
    return { name, values, amount: values[year - 2005] }
  })
}
export function companyIndex({ costs, site }: { costs: CopperBook['costs']; site: Mine }) {
  if (site.division) return 'Codelco'
  if (site.id === 'mantoverde' || site.id === 'mantos-blancos') return 'Mantos Copper'
  if (site.id === 'bronces' || site.id === 'soldado') return 'Anglo American Sur'
  return Object.hasOwn(costs, site.name) ? (site.name as keyof typeof costs) : undefined
}

export function equivalents({ kt, intensity }: { kt: number; intensity: number }) {
  // Annual copper in a product (kt) divided by embedded kg/vehicle or kg/MW.
  return (kt * 1e6) / intensity
}
export function unitValue({ thousand, tonnes }: { thousand: number; tonnes: number }) {
  return tonnes > 0 ? (thousand * 1000) / tonnes : undefined
}
export function netReliance({ imports, exports, use }: { imports: number; exports: number; use: number }) {
  return (imports - exports) / use
}
export const copperSources = {
  series:
    'https://www.cochilco.cl/web/download/1036/2026/16850/base-de-datos-anuario-de-estadisticas-cochilco-2000-2025.xlsx',
  yearbook: 'https://www.cochilco.cl/web/anuario-de-estadisticas-del-cobre-y-otros-minerales/',
  pdf: 'https://www.cochilco.cl/web/download/1036/2026/16853/anuario-de-estadisticas-del-cobre-y-otros-minerales-2025.pdf',
  sites: 'https://doi.org/10.5066/F7MG7MM6',
  kozan: 'https://snifa.sma.gob.cl/General/Descargar/1104195272#page=5',
  pampa: 'https://snifa.sma.gob.cl/General/Descargar/1104217703#page=5',
  negro: 'https://www.sernageomin.cl/wp-content/uploads/2025/12/Boletin-66.-Distritos-mineros-Valparaiso.pdf#page=106',
  andina: 'https://www.codelco.com/operaciones/andina/andina',
  inca: 'https://www.codelco.com/proyectos/rajo-inca',
  areas: 'https://www.geoboundaries.org/api/current/gbOpen/CHL/ADM1/',
  terms: 'https://creativecommons.org/licenses/by/3.0/igo/',
  acid: 'https://www.cochilco.cl/web/download/1039/2026/17014/mercado-del-acido-sulfurico-en-chile-2026.pdf',
  cars: 'https://www.iea.org/data-and-statistics/charts/minerals-used-in-electric-cars-compared-to-conventional-cars',
  power:
    'https://www.iea.org/data-and-statistics/charts/minerals-used-in-clean-energy-technologies-compared-to-other-power-generation-sources',
}
export function locationSource(site: Mine) {
  return site.id === 'kozan'
    ? copperSources.kozan
    : site.id === 'pampa-camarones'
      ? copperSources.pampa
      : copperSources.sites
}
// The print edition splits the two producer tables. The spreadsheets carry the full series.
export function producerSource({ site, year }: { site: Mine; year: number }) {
  return year >= 2016 ? copperSources.pdf + '#page=' + (site.division ? 18 : 19) : copperSources.series
}
