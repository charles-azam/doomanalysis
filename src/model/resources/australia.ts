export type AustralianBook = typeof import('../../data/atlas/resources/australia.json')
export type AustralianSite = AustralianBook['mines']['places'][number]
export type AustralianSurvey = 'mines' | 'critical'
export type Access = {
  id: string
  name: string
  unit: string
  economic: number
  accessible: number
  reserve: number | null
  production: number | string | null
  limited: number | string | null
  major: number | string | null
  inferred: number | string | null
  operating?: number
  operatingReserves?: number | null
  operatingShare?: number
  reserveShare?: number
  mineShare?: number
  otherShare?: number
  edrDeposits?: number
  edrOperatingMines?: number
  allMines?: number
  deposits?: number
  top10?: number
  top20?: number
}
export const ausSources = {
  resources: 'https://www.ga.gov.au/scientific-topics/minerals/aimr/2026-preliminary-tables',
  guide: 'https://www.ga.gov.au/aimr2025/appendices',
  terms: 'https://www.ga.gov.au/copyright',
  mines: 'https://doi.org/10.26186/150821',
  critical: 'https://doi.org/10.26186/150802',
  minesLayers: 'https://services.ga.gov.au/gis/rest/services/AustralianOperatingMines/MapServer',
  criticalLayers:
    'https://services.ga.gov.au/gis/rest/services/AustralianCriticalMineralsOperatingMinesAndDeposits/MapServer',
  boundaries: 'https://www.geoboundaries.org/api/current/gbOpen/AUS/ADM1/',
  closure:
    'https://www.bhp.com/es/news/media-centre/releases/2024/07/western-australia-nickel-to-temporarily-suspend-operations',
  bhp: 'https://www.bhp.com/-/media/documents/investors/annual-reports/2026/260818_bhpannualreport2026.pdf',
  igo: 'https://igo.com.au/site/operations/lithium-holdco-joint-venture',
  results:
    'https://igo.com.au/site/pdf/b9d0d845-e359-434f-8b00-734825165318/Platform/ListPage/September-2026-Quarterly-Presentation.pdf',
}
export const surveyNames = { mines: 'Mine groups', critical: 'Critical mineral groups' }
export const states: Record<string, string> = {
  ACT: 'Australian Capital Territory',
  NSW: 'New South Wales',
  NT: 'Northern Territory',
  QLD: 'Queensland',
  SA: 'South Australia',
  TAS: 'Tasmania',
  VIC: 'Victoria',
  WA: 'Western Australia',
  IOT: 'Christmas Island',
}
export const statuses = ['operating', 'developing', 'suspended', 'deposit'] as const
export const statusNames = {
  operating: 'Operating',
  developing: 'Development',
  suspended: 'Care & maintenance',
  deposit: 'Deposit',
}
export type Status = (typeof statuses)[number]
export function statusOf(site: AustralianSite) {
  return site.status as Status
}
export function coverage({ value, economic }: { value?: number | null; economic: number }) {
  return value == null || economic <= 0 ? undefined : (value / economic) * 100
}
export function reserveCoverage(item: Access) {
  return item.reserveShare ?? coverage({ value: item.reserve, economic: item.economic })
}
export function resourceShares(item: Access) {
  if (item.operatingShare == null || item.mineShare == null || item.otherShare == null) return
  return { operating: item.operatingShare, otherMines: item.mineShare - item.operatingShare, deposits: item.otherShare }
}

type Focus = { metal: string; survey: AustralianSurvey; state?: string; site?: number }
type Request = { metal: string; survey?: AustralianSurvey; state?: string; site?: number }
export function related({ data, metal, survey }: { data: AustralianBook; metal: string; survey: AustralianSurvey }) {
  const collection = data[survey]
  const groups = collection.groups.map((g) => g.related.includes(metal))
  return collection.places.filter((p) => groups[p.group])
}
export function viewAustralia({ data, request }: { data: AustralianBook; request: Request }) {
  const item: Access =
    data.resources.find((m) => m.id === request.metal) ?? data.resources.find((m) => m.id === 'nickel')!
  const metal = item.id
  const mines = related({ data, metal, survey: 'mines' })
  const critical = related({ data, metal, survey: 'critical' })
  const survey =
    (request.survey === 'critical' && critical.length > 0) || (!mines.length && critical.length > 0)
      ? 'critical'
      : 'mines'
  const all = survey === 'critical' ? critical : mines
  const choices = [...new Set(all.map((p) => p.state))].sort()
  const state = request.state && choices.includes(request.state) ? request.state : undefined
  const sites = (state ? all.filter((p) => p.state === state) : all).sort(
    (a, b) => statuses.indexOf(statusOf(a)) - statuses.indexOf(statusOf(b)) || a.name.localeCompare(b.name, 'en'),
  )
  const active = sites.find((p) => p.id === request.site) ?? sites.at(0)
  const focus: Focus = { metal, survey, state, site: active?.id }
  const counts = statuses.map((status) => ({ status, n: sites.filter((s) => s.status === status).length }))
  return { item, sites, active, choices, counts, dual: !!mines.length && !!critical.length, focus }
}
export type AustralianView = ReturnType<typeof viewAustralia>
export function readAustralia({
  data,
  query,
  mineral,
}: {
  data: AustralianBook
  query: URLSearchParams
  mineral: string
}) {
  const raw = query.get('auMineral')
  const metal = raw && data.resources.some((r) => r.id === raw) ? raw : mineral
  return viewAustralia({
    data,
    request: {
      metal,
      survey: query.get('auSurvey') === 'critical' ? 'critical' : 'mines',
      site: Number(query.get('auSite')),
      state: query.get('auState') ?? undefined,
    },
  })
}
export function australiaQuery({ metal, survey, site, state }: Focus) {
  return { auMineral: metal, auSurvey: survey, auSite: site ?? null, auState: state ?? null }
}
export function operationMap({ data, view }: { data: AustralianBook; view: AustralianView }) {
  const { focus, sites } = view
  const state = focus.state
  let left = sites.some((p) => p.state === 'IOT') ? -50 : 1020
  let top = 28
  let width = 5260 - left
  let height = 4020
  if (state && Object.hasOwn(data.paths, state)) {
    const path = data.paths[state as keyof typeof data.paths]
    const positions = [...path.matchAll(/([0-9]+),([0-9]+)/g)]
    const x = positions.map((m) => Number(m[1])),
      y = positions.map((m) => Number(m[2]))
    const minX = Math.min(...x),
      maxX = Math.max(...x),
      minY = Math.min(...y),
      maxY = Math.max(...y)
    width = Math.max(360, 1.14 * (maxX - minX), 1.42 * (maxY - minY))
    height = width / 1.26
    left = (minX + maxX - width) / 2
    top = (minY + maxY - height) / 2
  }
  const bar = width > 2500 ? 500 : width > 1200 ? 250 : width > 600 ? 100 : 50
  return { viewBox: [left, top, width, height].join(' '), kmPerUnit: width / 470, width, height, bar }
}
