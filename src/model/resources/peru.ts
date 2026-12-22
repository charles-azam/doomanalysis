import peru from '../../data/atlas/resources/peru.json' with { type: 'json' }

type LandingMonth = [tonnes: number, surface: number, anomaly: number]
type Shipment = [usd: number, tonnes: number, price: number]
type Season = [biomass: number, limit: number, percent: number, catchMt: number]
export type Exports = [meal: Shipment, oil: Shipment]
export type FishingYear = {
  year: number
  tonnes: number
  months: LandingMonth[]
  fao?: number
  sales?: Exports
  monthlySales?: Exports[]
  seasons?: Season[]
}
type Market = {
  year: number
  world: number
  peru: number
  flows: number
  buyers: Record<string, [usd: number, tonnes: number | null, total: number]>
}
export const fishProducts = {
  '230120': 'Aquatic meals',
  '150420': 'Fish oils',
}
export type FishProduct = keyof typeof fishProducts
export const { series, markets } = peru as unknown as { series: FishingYear[]; markets: Record<FishProduct, Market[]> }
const bcrp = 'https://estadisticas.bcrp.gob.pe/estadisticas/series/'
const reports = 'https://www.bcrp.gob.pe/docs/Publicaciones/Memoria/'
export const peruSources = {
  annual: bcrp + 'anuales/resultados/PM05116AA/html',
  monthly: bcrp + 'mensuales/resultados/PN01848AM/html/2005-1/2025-12',
  exports: bcrp + 'anuales/resultados/PM40070BA-PM40071BA-PM40072BA-PM40073BA-PM40074BA-PM40075BA/html/2012/2025',
  monthlyExports:
    bcrp + 'mensuales/resultados/PN38764BM-PN38765BM-PN38766BM-PN38767BM-PN38768BM-PN38769BM/html/2012-1/2025-12',
  terms: bcrp + 'ayuda/condiciones-de-uso',
  statistics:
    'https://m.inei.gob.pe/media/MenuRecursivo/boletines/02-informe-tecnico-produccion-nacional-diciembre-2025.pdf#page=5',
  log23: reports + '2023/memoria-bcrp-2023.pdf#page=28',
  log24: reports + '2024/memoria-bcrp-2024-1.pdf#page=13',
  log25: reports + '2025/memoria-bcrp-2025.pdf#page=29',
  quota: reports + '2025/memoria-bcrp-2025.pdf#page=30',
  sea: 'https://www.cpc.ncep.noaa.gov/data/indices/sstoi.indices',
  climatology: 'https://www.cpc.ncep.noaa.gov/data/indices/',
}
export const monthNames = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
export const calendars = { catch: 'Industrial anchoveta · tonnes', temperature: 'Niño 1+2 · °C anomaly' }
export type Calendar = keyof typeof calendars

const scales = {
  catch: [
    [0, '#f3f5f4', '0'],
    [0.001, '#dae9e4', '>0'],
    [10_000, '#b3d5ca', '10k'],
    [100_000, '#7cb3a4', '100k'],
    [500_000, '#3f8877', '500k'],
    [1_000_000, '#1b6354', '1M'],
    [2_000_000, '#07392e', '2M+'],
  ],
  temperature: [
    [-Infinity, '#2d617d', '<−1'],
    [-1, '#93b7c8', '−1'],
    [-0.5, '#dae4e9', '−0.5'],
    [0, '#eee8df', '0'],
    [0.5, '#dbbd9d', '+0.5'],
    [1, '#bb7952', '+1'],
    [2, '#883f2b', '≥2'],
  ],
} as const
export function calendarScale(mode: Calendar) {
  return scales[mode]
}
export function monthColour({ mode, reading }: { mode: Calendar; reading: LandingMonth }) {
  const value = mode === 'temperature' ? reading[2] : reading[0]
  const steps = calendarScale(mode)
  return steps.findLast(([threshold]) => value >= threshold)?.[1]
}
export function monthCode(index: number) {
  return series[Math.floor(index / 12)].year + '-' + String((index % 12) + 1).padStart(2, '0')
}
export function readMonth(raw: string | null) {
  const year = Number(raw?.slice(0, 4)),
    month = Number(raw?.slice(5))
  const index = (year - series[0].year) * 12 + month - 1
  if (Number.isInteger(index) && index >= 0 && index < series.length * 12 && monthCode(index) === raw) return index
  // August 2023 is the largest reported warm anomaly in this window.
  return (2023 - series[0].year) * 12 + 7
}
export function monthMove({ index, key }: { index: number; key: string }) {
  const destination = {
    Home: index - (index % 12),
    End: index - (index % 12) + 11,
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    ArrowUp: index - 12,
    ArrowDown: index + 12,
    PageUp: index - 60,
    PageDown: index + 60,
  }[key]
  if (destination == null || typeof destination !== 'number') return
  return Math.max(0, Math.min(series.length * 12 - 1, destination))
}
export function partnerList({ product, place }: { product: FishProduct; place: (id: string) => string }) {
  const history = markets[product]
  const partners = new Set(history.flatMap((m) => Object.keys(m.buyers)))
  return Array.from(partners, (id) => {
    const values = history.map((m) => {
      const row = m.buyers[id]
      if (!row) return
      const [usd, tonnes, total] = row
      return { usd, tonnes, total, share: usd / total }
    })
    return { id, name: place(id), values }
  })
}
export function peruSalesLink({ product, partner }: { product: FishProduct; partner?: string }) {
  const params = new URLSearchParams({ country: 'PER', flow: 'exports', product: product.slice(0, 4) })
  if (partner && partner !== 'S19') params.set('partner', partner)
  return '/economy/?' + params.toString()
}
