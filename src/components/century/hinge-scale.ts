/** Points of life score as the lists of the hinges draw them: one scale, zero in the middle. */
export const signed = (value: number): string => (Math.abs(value) < 0.05 ? '0' : `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(1)}`)
/** Standard errors on either side of an average that hold the true one nine times in ten. */
export const sure = 1.645
export function scaleOf({ reach }: { reach: number }): { at: (value: number) => number; bar: (low: number, high: number) => string; ticks: number[] } {
  const at = (value: number): number => 50 + (50 * Math.max(-reach, Math.min(reach, value))) / reach
  const step = reach > 6 ? 5 : reach > 3 ? 2 : 1
  return {
    at: at, ticks: Array.from({ length: 2 * Math.floor(reach / step) + 1 }, (_, k) => (k - Math.floor(reach / step)) * step),
    bar: (low, high) => `left:${at(Math.min(low, high)).toFixed(2)}%;width:${(at(Math.max(low, high)) - at(Math.min(low, high))).toFixed(2)}%`,
  }
}
