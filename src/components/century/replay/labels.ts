import { geoContains, geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import geography from 'world-atlas/countries-110m.json' with { type: 'json' }

/** The map of the replay page: its shapes, and a place for each name where it covers no other country. */
export const [width, height] = [1144, 520]
/** The Pacific west of Alaska holds no country of the 177. */
export const edge = 84
type Point = [x: number, y: number]
export type Shape = { code: string; name: string; d: string }
export type Box = { left: number; right: number; top: number; bottom: number }
export type Spot = { id: string; text: string; at: Point }
export type Label = Spot & { box: Box; /** Where the line from the dot ends. */ to: Point }

export function atlas(): { shapes: Shape[]; spotOf: (point: Point) => Point; landAt: (point: Point) => string | null } {
  const world = geography as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
  const land = feature(world, world.objects.countries)
  land.features = land.features.filter((shape) => String(shape.id) !== '010')
  const projection = geoNaturalEarth1().fitExtent([[0, 4], [width, height - 4]], land), path = geoPath(projection).digits(1)
  const boxes = land.features.map((shape) => ({ code: String(shape.id), shape: shape, bounds: path.bounds(shape) }))
  // Asked for the same squares again and again: one answer for every three units each way.
  const known = new Map<string, string | null>()
  const landAt = ([x, y]: Point): string | null => {
    const [column, line] = [Math.round(x / 3), Math.round(y / 3)], key = `${column} ${line}`, kept = known.get(key)
    if (kept !== undefined) return kept
    const spot: Point = [column * 3, line * 3], place = projection.invert!(spot)
    const found = place === null ? undefined : boxes.find(({ shape, bounds: [[left, top], [right, bottom]] }) => spot[0] >= left && spot[0] <= right && spot[1] >= top && spot[1] <= bottom && geoContains(shape, place))
    known.set(key, found?.code ?? null)
    return found?.code ?? null
  }
  return { shapes: land.features.map((shape) => ({ code: String(shape.id), name: shape.properties?.name ?? '', d: path(shape) ?? '' })), spotOf: (point) => projection(point) ?? [0, 0], landAt: landAt }
}

const meets = (a: Box, b: Box): boolean => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
const turn = (a: Point, b: Point, c: Point): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const crosses = ([a, b]: [Point, Point], [c, d]: [Point, Point]): boolean => turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0

/** The points of a box that must not lie on another country. */
export const pointsOf = ({ box }: { box: Box }): Point[] => {
  const across = Math.ceil((box.right - box.left) / 6), down = Math.ceil((box.bottom - box.top) / 6)
  return Array.from({ length: across + 1 }, (_, i) => i).flatMap((i) => Array.from({ length: down + 1 }, (_, j): Point => [box.left + ((box.right - box.left) * i) / across, box.top + ((box.bottom - box.top) * j) / down]))
}
/** How far a point lies from a stretch of line. */
const away = (point: Point, [from, to]: [Point, Point]): number => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]], along = Math.max(0, Math.min(1, ((point[0] - from[0]) * dx + (point[1] - from[1]) * dy) / Math.max(1e-9, dx * dx + dy * dy)))
  return Math.hypot(point[0] - from[0] - along * dx, point[1] - from[1] - along * dy)
}
/** What a line over another country costs, as so many times its length. */
const foreign = 1.5
/**
 * Each name takes the cheapest free place around its dot: near, by a line that crosses as little of other countries as it can.
 * A place is free when it lies inside the map, on the sea or on its own country, clear of every dot, name and line. A name without one is left out. `most`: stop after so many.
 */
export function placed({ spots, dots, letter, line, dot, longest, landAt, most = Infinity }: { spots: readonly (Spot & { code: string })[]; dots: readonly Point[]; /** Width of a letter and height of a line of text. */ letter: number; line: number; /** Half the size of a dot. */ dot: number; /** The longest line from a dot to its name. */ longest: number; landAt: (point: Point) => string | null; most?: number }): Label[] {
  const labels: Label[] = [], round = dots.map(([x, y]): Box => ({ left: x - dot, right: x + dot, top: y - dot, bottom: y + dot }))
  for (const { id, text, at, code } of spots) {
    if (labels.length >= most) break
    const [x, y] = at, long = text.length * letter
    const tries = Array.from({ length: Math.ceil(longest / 6) }, (_, k) => dot + 2 + 6 * k).flatMap((far) => Array.from({ length: 72 }, (_, k) => (Math.PI * k) / 36).map((angle): { box: Box; to: Point; cost: number } => {
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)], left = x + far * cos - (long * (1 - cos)) / 2, top = y + far * sin - (line * (1 - sin)) / 2
      const box = { left: left, right: left + long, top: top, bottom: top + line }, to: Point = [Math.min(box.right, Math.max(box.left, x)), Math.min(box.bottom, Math.max(box.top, y))]
      const length = Math.hypot(to[0] - x, to[1] - y), points = Math.ceil(length / 6)
      const over = Array.from({ length: points }, (_, i) => landAt([x + ((to[0] - x) * i) / points, y + ((to[1] - y) * i) / points])).filter((under) => under !== null && under !== code).length
      return { box: box, to: to, cost: length + foreign * 6 * over }
    })).sort((a, b) => a.cost - b.cost)
    const free = tries.find(({ box, to }) =>
      box.left > edge + 2 && box.right < width - 2 && box.top > 2 && box.bottom < height - 8
      && !round.some((other) => meets(box, other)) && !labels.some((other) => meets(box, other.box) || crosses([at, to], [other.at, other.to]))
      && dots.every((other) => (other[0] === x && other[1] === y) || away(other, [at, to]) > dot)
      && labels.every((other) => pointsOf({ box: box }).every((point) => away(point, [other.at, other.to]) > 3) && pointsOf({ box: other.box }).every((point) => away(point, [at, to]) > 3))
      && pointsOf({ box: box }).every((point) => { const under = landAt(point); return under === null || under === code }))
    if (free !== undefined) labels.push({ id: id, text: text, at: at, box: free.box, to: free.to })
  }
  return labels
}
