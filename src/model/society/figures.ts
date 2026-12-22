import { mapScale, type MagnitudeScale } from '../map-scale.ts'

const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
export function figure({
  value,
  decimals = 0,
  abbreviated = false,
  signed = false,
  suffix = '',
}: {
  value?: number | null
  decimals?: number
  abbreviated?: boolean
  signed?: boolean
  suffix?: string
}) {
  if (value == null || !Number.isFinite(value)) return '—'
  const sign = value < 0 ? '−' : value > 0 && signed ? '+' : ''
  const n = Math.abs(value)
  if (n > 0 && n < 10 ** -decimals / 2) return (value < 0 ? '>−' : '<') + 10 ** -decimals + suffix
  if (abbreviated && n >= 10000) return sign + compact.format(n) + suffix
  if (decimals <= 0) return sign + integer.format(n) + suffix
  return sign + n.toLocaleString('en-US', { maximumFractionDigits: decimals }) + suffix
}

export function share({ count, total }: { count?: number | null; total?: number | null }) {
  return count == null || total == null || total <= 0 ? undefined : (100 * count) / total
}

// Keep the first and last labels. Intermediate dates can be very unevenly
// spaced, as with UK regional figures in 1981, 1985, …, 2020 and 2021.
export function dateTicks({
  dates,
  position,
  text,
}: {
  dates: number[]
  position: (date: number) => number
  text: (date: number) => string
}) {
  const labels = dates.map((date) => ({ date, at: position(date), text: text(date) })).filter((t) => t.text)
  const fits = (width: number) => {
    let previous = labels[0]
    const end = labels.at(-1)!
    // At 0.83 rem type, allow 0.46 rem per character and half a rem of space.
    const clear = (a: typeof end, b: typeof end) =>
      (width * (b.at - a.at)) / 100 >= 0.5 + 0.23 * (a.text.length + b.text.length)
    return new Set(
      labels.filter((tick) => {
        if (tick === end || tick === labels[0]) return true
        if (!clear(previous, tick) || !clear(tick, end)) return false
        previous = tick
        return true
      }),
    )
  }
  const small = fits(11),
    medium = fits(18),
    large = fits(30)
  return labels
    .filter((tick) => small.has(tick) || medium.has(tick) || large.has(tick))
    .map((tick) => ({ ...tick, small: small.has(tick), medium: medium.has(tick), large: large.has(tick) }))
}

// Exact numeric breaks occupy equal parts of the key, linearly within each part.
// Retain the atlas palette and fixed breaks across all available dates.
export function keyedScale({ breaks, unit }: { breaks: number[]; unit: string }): MagnitudeScale {
  if (breaks.length < 2 || breaks.some((v, i) => i && v <= breaks[i - 1])) throw Error('Invalid map scale')
  const signed = breaks[0] < 0
  const palette = mapScale({ values: signed ? [-1, 1] : [0, 100], unit: '%' })
  const position = (v: number) => {
    for (let i = 1; i < breaks.length; i++) {
      if (v > breaks[i]) continue
      return Math.max(0, i - 1 + (v - breaks[i - 1]) / (breaks[i] - breaks[i - 1])) / (breaks.length - 1)
    }
    return 1
  }
  return {
    position,
    unit,
    gradient: palette.gradient,
    ticks: breaks.map((value) => ({
      value,
      at: position(value),
      label: figure({ value, decimals: 3, abbreviated: true, suffix: unit.startsWith('%') ? '%' : '' }),
    })),
    shade(value) {
      if (value == null) return palette.shade()
      const p = position(value)
      const distance = 2 * p - 1
      // Inverse of the atlas symmetric log scale with unit step and peak 1.
      return palette.shade(signed ? Math.sign(distance) * Math.expm1(Math.abs(distance) * Math.LN2) : p * 100)
    },
  }
}
