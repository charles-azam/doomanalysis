export const resourceNames = { wind: 'Onshore wind', pv: 'Utility PV' }
export const accessNames = { reference: 'Reference access', limited: 'Limited access', open: 'Open access' }
export type Resource = keyof typeof resourceNames
export type Access = keyof typeof accessNames
export type ConnectionView = { state: string; resource: Resource; access: Access; gate: number; block?: number }
type Columns = [
  id: number[],
  county: string[],
  ac: number[],
  cf: number[],
  site: number[],
  grid: number[],
  price: number[],
  spur: number[],
  route: number[],
  area: number[],
  resource: number[],
]
type Bounds = [number, number, number, number]
export type StateFile = {
  state: string
  path: string
  box: Bounds
  observed: { all: number; sales: number; pv?: number; wind?: number }
  points: Record<number, Bounds>
  curves: Record<Resource, Record<Access, Columns>>
}
export type Block = {
  id: number
  county: string
  x: number
  y: number
  lon: number
  lat: number
  mw: number
  cf: number
  twh: number
  site: number
  grid: number
  price: number
  spur: number
  reinforcement: number
  area: number
  intensity: number
}
export type CostStep = Block & { end: number; rank: number }
export type Curve = { rows: CostStep[]; total: number }
export type Basis = 'site' | 'price'

export function readConnection({
  query,
  states,
}: {
  query: URLSearchParams
  states: Record<string, string>
}): ConnectionView {
  const state = query.get('state')?.toUpperCase()
  const gate = query.get('gate')?.trim()
  const resource = query.get('resource')
  const access = query.get('access')
  const block = Number(query.get('block'))
  return {
    state: state && Object.hasOwn(states, state) ? state : 'TX',
    resource: resource === 'pv' ? 'pv' : 'wind',
    access: access === 'limited' || access === 'open' ? access : 'reference',
    gate: gate && Number(gate) >= 0 && Number(gate) <= 3000 ? Number(gate) : 40,
    block: Number.isSafeInteger(block) && block > 0 ? block : undefined,
  }
}
export function stateFile(state: string) {
  return '/atlas/resources/rev/' + state + '.bin'
}
export function annualTwh({ mw, cf }: { mw: number; cf: number }) {
  return (mw * cf * 8760) / 1e6
}
export function readBlocks({
  data,
  resource,
  access,
}: {
  data: StateFile
  resource: Resource
  access: Access
}): Block[] {
  const [ids, counties, capacity, factor, site, grid, prices, spurs, routes, areas, intensity] =
    data.curves[resource][access]
  return ids.map((id, i) => {
    const [lon, lat, x, y] = data.points[id]
    const mw = capacity[i],
      cf = factor[i]
    return {
      id,
      county: counties[i],
      x,
      y,
      lon: lon / 1e4,
      lat: lat / 1e4,
      mw,
      cf,
      twh: annualTwh({ mw, cf }),
      site: site[i] / 1e5,
      grid: grid[i] / 1e5,
      price: prices[i],
      spur: spurs[i] / 100,
      reinforcement: routes[i] / 100,
      area: areas[i] / 1e5,
      intensity: intensity[i] / 1000,
    }
  })
}

// Changing the cost basis can reorder sites. Build both staircases from the original rows.
export function priceCurve({ blocks, basis }: { blocks: Block[]; basis: Basis }): Curve {
  let total = 0
  const rows = [...blocks]
    .sort((a, b) => a[basis] - b[basis] || a.id - b.id)
    .map((b, rank) => {
      total += b.twh
      return { ...b, end: total, rank }
    })
  return { rows, total }
}

export function through({ curve, basis, gate }: { curve: Curve; basis: Basis; gate: number }) {
  const row = curve.rows.findLast((r) => r[basis] <= gate)
  return { twh: row?.end ?? 0, count: row ? row.rank + 1 : 0, row }
}
export function stepFor({ curve, twh }: { curve: Curve; twh: number }) {
  let a = 0,
    b = curve.rows.length - 1
  while (a < b) {
    const m = Math.floor((a + b) / 2)
    if (curve.rows[m].end < twh) a = m + 1
    else b = m
  }
  return curve.rows[a]
}

export function nearBlock({ curve, x, y }: { curve: Curve; x: number; y: number }) {
  let best = Infinity,
    rank = 0
  for (const block of curve.rows) {
    const d = (block.x - x) ** 2 + (block.y - y) ** 2
    if (d < best) {
      best = d
      rank = block.rank
    }
  }
  return curve.rows[rank]
}
export function keyboardBlock({ key, rank, length }: { key: string; rank: number; length: number }) {
  const end = length - 1
  const next = {
    Home: 0,
    End: end,
    ArrowDown: rank - 1,
    ArrowLeft: rank - 1,
    ArrowRight: rank + 1,
    ArrowUp: rank + 1,
    PageDown: rank - 10,
    PageUp: rank + 10,
  }[key]
  if (typeof next === 'number') return Math.max(0, Math.min(end, next))
}
export function plottedMap({ box, curve, gate }: { box: Bounds; curve: Curve; gate: number }) {
  let [west, north, east, south] = box
  const paths = ['', '', '']
  const energy = [0, 0, 0]
  for (const r of curve.rows) {
    west = Math.min(west, r.x)
    north = Math.min(north, r.y)
    east = Math.max(east, r.x)
    south = Math.max(south, r.y)
    const index = r.price <= gate ? 0 : r.site <= gate ? 1 : 2
    // Draw centroid dots with round line caps. They do not measure eligible area.
    paths[index] += 'M' + r.x + ',' + r.y + 'h0.1'
    energy[index] += r.twh
  }
  const edge = Math.max(east - west, south - north)
  const pad = Math.max(80, edge * 0.025)
  return {
    paths,
    energy,
    edge,
    box: [west - pad, north - pad, east - west + pad * 2, south - north + pad * 2].join(' '),
  }
}

export function axisFor({ high, low }: { high: number; low: number }) {
  const log = high > Math.max(150, low * 5)
  const interval = high - low < 48 ? 10 : high - low <= 100 ? 20 : high - low <= 250 ? 50 : 100
  const floor = log ? 20 : Math.max(0, Math.floor((low - 0.1) / interval) * interval)
  const top = log
    ? ([160, 200, 250, 300, 400, 500, 700, 1000, 1500, 2000, 3000].find((x) => x >= high) ?? 3000)
    : Math.ceil((high + 0.1) / interval) * interval
  const y = (n: number) => 100 * (log ? Math.log(top / n) / Math.log(top / floor) : (top - n) / (top - floor))
  const ticks = log
    ? [20, 30, 40, 60, 80, 120, 160, 200, 300, 400, 500, 700, 1000, 1500, 2000, 3000]
        .filter((v) => v < top && y(v) > 11)
        .reduce<number[]>((out, v) => {
          if (!out.length || y(out[out.length - 1]) - y(v) >= 12) out.push(v)
          return out
        }, [])
        .concat(top)
    : Array.from({ length: Math.round((top - floor) / interval) + 1 }, (_, i) => floor + interval * i)
  return { ticks, log, y, top, floor }
}

// Each horizontal segment spans this site's full annual generation.
// Source prices are retained, rounding is limited to SVG drawing coordinates.
export function drawCurve({ curve, basis, y }: { curve: Curve; basis: Basis; y: (price: number) => number }) {
  return curve.rows
    .map((r, i) => (i ? 'V' : 'M0,') + y(r[basis]).toFixed(3) + 'H' + ((100 * r.end) / curve.total).toFixed(5))
    .join('')
}
