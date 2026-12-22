export const landingFile = '/atlas/resources/norway-landings.json'
export const routeLabels = {
  ports: 'Landed in Norway',
  fleet: 'Norwegian fleet',
  local: 'Norwegian fleet · in Norway',
  visitors: 'Foreign vessels · in Norway',
  abroad: 'Norwegian fleet · abroad',
}
export const groupLabels = {
  species: 'Species',
  place: 'Landing place',
  flag: 'Vessel flag',
  ground: 'Fishing ground',
}
export type Route = keyof typeof routeLabels
export type Group = keyof typeof groupLabels
export type Landing = [
  flag: string,
  place: string,
  ground: string,
  species: string,
  unknown: number,
  food: number,
  meal: number,
  other: number,
]
export type LandingBook = {
  counts: Record<2024 | 2025, Landing[]>
  counties: Record<string, string>
  seaweed: string[]
  sources: { register: string; methods: string; codebook: string; 2024: string; 2025: string }
  krill: number
}
export type LandingView = {
  year: 2024 | 2025
  plants: boolean
  route: Route
  group: Group
  focus?: { field: Group; key: string }
}
const position = { flag: 0, place: 1, ground: 2, species: 3 } as const
export function routing(row: Landing) {
  if (row[1].startsWith('NO-')) return row[0] === 'NOR' ? 'local' : 'visitors'
  return row[0] === 'NOR' ? 'abroad' : undefined
}
export function fits({ route, row }: { route: Route; row: Landing }) {
  const way = routing(row)
  if (!way) return false
  return route === 'ports' ? way !== 'abroad' : route === 'fleet' ? way !== 'visitors' : route === way
}
export function purpose(rows: Landing[]) {
  const sum = (i: 4 | 5 | 6 | 7) => rows.reduce((s, r) => s + r[i], 0)
  const unknown = sum(4)
  const food = sum(5)
  const meal = sum(6)
  const other = sum(7)
  return { unknown, food, meal, other, all: unknown + food + meal + other }
}
function forYear({ book, view }: { book: LandingBook; view: LandingView }) {
  return book.counts[view.year].filter((row) => book.seaweed.includes(row[3]) === view.plants)
}
export function landingView({ book, query }: { book: LandingBook; query: URLSearchParams }): LandingView {
  const path = query.get('landing')
  const by = query.get('by')
  const plants = query.get('catchtype') === 'seaweed'
  const view: LandingView = {
    year: query.get('catchyear') === '2024' ? 2024 : 2025,
    plants,
    route:
      path && Object.hasOwn(routeLabels, path) && (!plants || path === 'ports' || path === 'fleet' || path === 'local')
        ? (path as Route)
        : 'ports',
    group: by && Object.hasOwn(groupLabels, by) ? (by as Group) : 'species',
  }
  const [field, key] = query.get('focus')?.split('.') ?? []
  if (
    field &&
    key &&
    Object.hasOwn(position, field) &&
    forYear({ book, view }).some((row) => fits({ row, route: view.route }) && row[position[field as Group]] === key)
  )
    view.focus = { field: field as Group, key }
  return view
}
export function splitLandings({ book, view }: { book: LandingBook; view: LandingView }) {
  const pool = forYear({ book, view })
  const sum = (route: Route) => purpose(pool.filter((row) => fits({ row, route }))).all
  const matrix = {
    ports: sum('ports'),
    fleet: sum('fleet'),
    local: sum('local'),
    visitors: sum('visitors'),
    abroad: sum('abroad'),
  }
  const { focus } = view
  const chosen = pool.filter(
    (row) => fits({ row, route: view.route }) && (!focus || row[position[focus.field]] === focus.key),
  )
  const groups = new Map<string, Landing[]>()
  for (const row of chosen) {
    const key = row[position[view.group]]
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(row)
  }
  const rows = Array.from(groups.entries(), ([key, records]) => ({ key, ...purpose(records) }))
  const mismatch = purpose(chosen.filter((r) => r[2] === '27' && r[3] === 'KRI')).all
  return { matrix, rows, total: purpose(chosen), mismatch }
}
