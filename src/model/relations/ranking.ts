import type { MagnitudeScale } from '../map-scale.ts'

// Keep lengths comparable as years, reporting populations and visible rows
// change. A map that starts at 60% still has bars that start at zero.
export function rankingScale({ scale, logarithmic = false }: { scale: MagnitudeScale; logarithmic?: boolean }) {
  const values = scale.ticks.map((t) => t.value)
  const peak = Math.max(...values.map(Math.abs))
  const signed = values.some((v) => v < 0)
  return {
    signed,
    length(value: number) {
      if (logarithmic) return scale.position(value)
      const portion = peak ? Math.min(1, Math.abs(value) / peak) : 0
      return portion * (signed ? 0.5 : 1)
    },
  }
}
