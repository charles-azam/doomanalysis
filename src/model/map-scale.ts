// A single sequential ramp from pale leaf green through teal to ink.
// Interpolate in sRGB to match the key.
const stops = [
  [228, 240, 195],
  [144, 206, 164],
  [53, 164, 152],
  [24, 117, 140],
  [32, 73, 118],
  [19, 31, 66],
]

const diverging = [
  [121, 43, 33],
  [191, 90, 54],
  [227, 158, 103],
  [243, 205, 158],
  [247, 242, 211],
  [144, 206, 190],
  [53, 164, 152],
  [27, 99, 134],
  [19, 31, 66],
]
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
export const missingColor = '#e5e5e2'

function ramp({
  palette,
  unit,
  position,
  values,
}: {
  palette: number[][]
  unit: string
  position: (value: number) => number
  values: number[]
}) {
  const colors = palette.map((rgb) => 'rgb(' + rgb.join(',') + ')')
  const shade = (value?: number) => {
    if (value == null) return missingColor
    const scaled = position(value) * (palette.length - 1)
    const left = Math.min(Math.floor(scaled), palette.length - 2)
    const fraction = scaled - left
    const rgb = palette[left].map((c, j) => Math.round(c + (palette[left + 1][j] - c) * fraction))
    return 'rgb(' + rgb.join(',') + ')'
  }
  const prefix = unit.includes('US$') || unit === 'USD' ? '$' : ''
  const suffix = unit.startsWith('%') ? '%' : ''
  const ticks = values.map((value) => ({
    value,
    at: position(value),
    label: (value < 0 ? '−' : '') + prefix + compact.format(Math.abs(value)) + suffix,
  }))
  return { position, shade, ticks, unit, gradient: 'linear-gradient(to right,' + colors.join(',') + ')' }
}
export type MagnitudeScale = ReturnType<typeof ramp>

// Round the label first, then place the tick at that exact quantity.
function roundedTick({ target, at, position }: { target: number; at: number; position: (value: number) => number }) {
  const base = 10 ** Math.floor(Math.log10(target))
  for (const step of [5, 2, 1, 0.5, 0.1]) {
    const rounded = Number((Math.round(target / (step * base)) * step * base).toPrecision(3))
    if (Math.abs(position(rounded) - at) <= 0.035) return rounded
  }
  return Number(target.toPrecision(3))
}

/** `middle` is the figure of the country in the middle of the ranking. Where the first is hundreds of times that,
 * a square root leaves all the others in the palest tones, so the root goes up to a fourth one. */
export function magnitudeScale({ peak, middle, unit }: { peak: number; middle?: number; unit: string }) {
  if (!(peak > 0) || !Number.isFinite(peak)) throw Error('Missing map maximum')
  const power = middle && middle < peak ? Math.min(0.5, Math.max(0.25, Math.log(0.25) / Math.log(middle / peak))) : 0.5
  const position = (value: number) => Math.min(1, Math.max(0, value / peak)) ** power
  const fractions = unit === 'current US$' || unit === 'USD' ? [0.18, 0.4, 0.58, 0.8] : [0.25, 0.5, 0.75]
  const ticks = fractions.map((at) => roundedTick({ at, position, target: peak * at ** (1 / power) }))
  return ramp({ unit, palette: stops, position, values: [0, ...ticks, peak] })
}

function signedScale({ peak, unit }: { peak: number; unit: string }) {
  // Symmetric log1p keeps small changes visible even in years of extreme inflation.
  const step = unit.startsWith('%') ? 1 : 1000
  const extent = Math.log1p(peak / step)
  const position = (value: number) => 0.5 + 0.5 * Math.sign(value) * Math.min(1, Math.log1p(Math.abs(value) / step) / extent)
  const mid = roundedTick({ at: 0.725, position, target: step * Math.expm1(extent * 0.45) })
  return ramp({ unit, position, palette: diverging, values: [-peak, -mid, 0, mid, peak] })
}

export function mapScale({ values, unit }: { values: number[]; unit: string }) {
  const high = Math.max(0, ...values)
  const low = Math.min(0, ...values)
  const peak = Math.max(high, -low)
  if (low < 0) return signedScale({ peak, unit })
  // Bounded indices and percentages use a linear key. Never cap a ratio at 100%.
  if (values.length && (unit === '/10' || unit === '/100' || unit === 'years' || (unit.startsWith('%') && peak <= 100))) {
    let max = 100
    if (unit === '/10') max = 10
    else if (unit === 'years') max = Math.ceil(high / 10) * 10
    else if (unit.startsWith('%') && high <= 75) {
      const interval = high > 40 ? 20 : 4
      max = Math.max(1, Math.ceil(high / interval)) * interval
    }
    const min = unit === 'years' ? Math.floor(Math.min(...values) / 10) * 10 : 0
    const range = max - min || 1
    const position = (value: number) => Math.min(1, Math.max(0, (value - min) / range))
    return ramp({ unit, palette: stops, position, values: [0, 0.25, 0.5, 0.75, 1].map((t) => min + range * t) })
  }
  const some = values.filter((value) => value > 0).sort((a, b) => a - b)
  return magnitudeScale({ peak: peak || 1, middle: some[Math.floor(some.length / 2)], unit })
}
