import { geoAzimuthalEqualArea, geoCentroid } from 'd3-geo'
import { clamp, type Coordinate, type View } from '../earth/field.ts'
export function hydroCamera({
  width,
  height,
  k,
  pivot,
}: {
  width: number
  height: number
  k: number
  pivot: Coordinate
}): View {
  const scale = clamp(k, 1, 16)
  function offset(value: number, size: number) {
    return clamp(size / 2 - value * scale, size * (1 - scale), 0)
  }
  return { k: scale, x: offset(pivot[0], width), y: offset(pivot[1], height) }
}
export function nearbyDot<T extends { x: number; y: number }>({
  dots,
  view,
  coords,
}: {
  dots: T[]
  view: View
  coords: Coordinate
}): T | undefined {
  let best: T | undefined
  let nearest = 16 * 16
  for (const dot of dots) {
    const norm = (dot.x * view.k + view.x - coords[0]) ** 2 + (dot.y * view.k + view.y - coords[1]) ** 2
    if (norm < nearest) {
      best = dot
      nearest = norm
    }
  }
  return best
}

export function stationProjection({
  rows,
  width,
  height,
}: {
  rows: { point?: Coordinate }[]
  width: number
  height: number
}) {
  const pins = rows.flatMap((r) => (r.point ? [r.point] : []))
  if (!pins.length) return
  const center = geoCentroid({ type: 'MultiPoint', coordinates: pins })
  // Keep a minimum regional context even if the country has a single record.
  const edge: Coordinate = [center[0] + 1.5, center[1] + 1]
  const projection = geoAzimuthalEqualArea()
    .rotate([-center[0], -center[1]])
    .clipAngle(115)
    .fitExtent(
      [
        [26, 20],
        [width - 26, height - 20],
      ],
      { type: 'MultiPoint', coordinates: [...pins, edge, [center[0] - 1.5, center[1] - 1]] },
    )
    .clipExtent([
      [0, 0],
      [width, height],
    ])
  return projection
}
