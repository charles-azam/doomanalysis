// A single sequential ramp from pale leaf green through teal to ink.
// Interpolate in sRGB to match the key. Only non-negative measures use this scale.
const stops = [
  [228, 240, 195],
  [144, 206, 164],
  [53, 164, 152],
  [24, 117, 140],
  [32, 73, 118],
  [19, 31, 66],
]
const colors = stops.map((rgb) => 'rgb(' + rgb.join(',') + ')')
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
export const missingColor = '#e5e5e2'
export function magnitudeScale({ peak, unit }: { peak: number; unit: string }) {
  if (!(peak > 0) || !Number.isFinite(peak)) throw Error('Missing map maximum')
  const position = (value: number) => Math.sqrt(Math.min(1, Math.max(0, value / peak)))
  const shade = (value?: number) => {
    if (value == null) return missingColor
    const scaled = position(value) * (stops.length - 1)
    const left = Math.min(Math.floor(scaled), stops.length - 2)
    const fraction = scaled - left
    const rgb = stops[left].map((c, j) => Math.round(c + (stops[left + 1][j] - c) * fraction))
    return 'rgb(' + rgb.join(',') + ')'
  }
  // Round the interior labels first, then place each tick at its actual value.
  function tick(t: number) {
    const target = peak * t * t
    const base = 10 ** Math.floor(Math.log10(target))
    // Prefer simple numbers, leaving enough room between adjacent labels on phones.
    for (const step of [5, 2, 1, 0.5, 0.1]) {
      const rounded = Number((Math.round(target / (step * base)) * step * base).toPrecision(3))
      if (Math.abs(position(rounded) - t) <= 0.035) return rounded
    }
    return Number(target.toPrecision(3))
  }
  const ticks = [0, ...[0.25, 0.5, 0.75].map(tick), peak].map((value) => ({
    value,
    at: position(value),
    label: compact.format(value),
  }))
  return { position, shade, ticks, unit, gradient: 'linear-gradient(to right,' + colors.join(',') + ')' }
}
export type MagnitudeScale = ReturnType<typeof magnitudeScale>
