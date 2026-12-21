import { geoNaturalEarth1, geoPath } from 'd3-geo'
import { wide, tall, clamp, type View, type Coordinate } from './field.ts'
export const fieldProjection = geoNaturalEarth1().fitExtent(
  [
    [6, 4],
    [wide - 6, tall - 4],
  ],
  { type: 'Sphere' },
)
export const fieldPath = geoPath(fieldProjection).digits(2)
export function mapToPixel({ point, view }: { point: Coordinate; view: View }): Coordinate {
  const pixel = fieldProjection(point)!
  return [pixel[0] * view.k + view.x, pixel[1] * view.k + view.y]
}
export function pixelToMap({ pixel, view }: { pixel: Coordinate; view: View }): Coordinate | undefined {
  const x = (pixel[0] - view.x) / view.k,
    y = (pixel[1] - view.y) / view.k
  const pos = fieldProjection.invert!([x, y])
  if (!pos || !Number.isFinite(pos[0]) || !Number.isFinite(pos[1]) || Math.abs(pos[1]) > 90) return
  const proj = fieldProjection(pos)!
  if (Math.hypot(x - proj[0], y - proj[1]) > 0.001) return
  return [Math.round(pos[0] * 1e5) / 1e5, Math.round(pos[1] * 1e5) / 1e5]
}
// Natural Earth has straight parallels. Project a whole raster row with one inverse.
// Nearest-cell sampling keeps the colour on a coast or national boundary literal.
export function paint({
  canvas,
  data,
  shade,
  width,
  colors,
  view,
}: {
  canvas: HTMLCanvasElement
  data: Uint16Array
  shade?: Int8Array
  width: number
  colors: Uint8ClampedArray
  view: View
}) {
  const context = canvas.getContext('2d')
  if (!context) return
  const w = canvas.width,
    h = canvas.height,
    frame = context.createImageData(w, h),
    pixels = frame.data
  const scale = (view.k * w) / wide,
    mid = ((view.x + wide * 0.5 * view.k) * w) / wide
  for (let j = 0; j < h; j++) {
    const y = (((j + 0.5) * tall) / h - view.y) / view.k
    const lat = fieldProjection.invert!([wide / 2, y])?.[1]
    if (lat === undefined || !Number.isFinite(lat) || Math.abs(lat) > 90) continue
    const e = fieldProjection([180, lat])!
    if (Math.abs(e[1] - y) > 0.001) continue
    const half = (e[0] - wide / 2) * scale,
      left = mid - half
    const end = Math.min(w, Math.ceil(mid + half - 0.5)),
      start = Math.max(0, Math.ceil(left - 0.5))
    const v = (90 - lat) / 360,
      base = clamp(Math.floor(v * width), 0, width / 2 - 1) * width,
      light = clamp(Math.floor(v * 2160), 0, 1079) * 2160
    for (let i = start; i < end; i++) {
      const u = (i + 0.5 - left) / (2 * half)
      const raw = data[base + Math.min(width - 1, Math.floor(u * width))]
      if (raw === 65535) continue
      const l = shade?.[light + Math.min(2159, Math.floor(u * 2160))] ?? 0
      const offset = (j * w + i) * 4
      pixels[offset] = colors[raw * 3] + l
      pixels[offset + 1] = colors[raw * 3 + 1] + l
      pixels[offset + 2] = colors[raw * 3 + 2] + l
      pixels[offset + 3] = 255
    }
  }
  context.putImageData(frame, 0, 0)
}
