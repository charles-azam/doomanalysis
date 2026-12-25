/**
 * Every random number of a century is a hash of the seed, the process, the place and the year. Nothing depends on the order of
 * the draws, so taking one event out leaves every other draw as it was, and two runs differ only by consequences.
 */
const processes = new Map<string, number>()

/** A stable number for a word. */
export function wordHash(word: string): number {
  const known = processes.get(word)
  if (known !== undefined) return known
  let hash = 2166136261
  for (let at = 0; at < word.length; at++) hash = Math.imul(hash ^ word.charCodeAt(at), 16777619)
  processes.set(word, hash >>> 0)
  return hash >>> 0
}

function mix(value: number): number {
  let h = value
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

export type Draws = {
  /** Between 0 and 1, never 0 or 1. */
  uniform: (process: string, place: string | number, year: number) => number
  /** A bell curve around 0 with spread 1. */
  normal: (process: string, place: string | number, year: number) => number
  /** A bell curve with long tails: Student's t with this many degrees of freedom. */
  tails: (process: string, place: string | number, year: number, freedom: number) => number
  /** One of the entries, by weight. */
  pick: <T>(process: string, place: string | number, year: number, entries: readonly T[], weight: (entry: T) => number) => T | undefined
}

/** Takes some processes from another seed and leaves the rest: what changes between two such runs is due to them. */
export type Swap = { seed: number; takes: (process: string, place: string | number, year: number) => boolean }

/**
 * Draws held at a chosen place, by 'process|place'. The number is a chance between 0 and 1: 0.9 holds a draw where only one century in ten goes higher.
 * A draw made once (year 0) takes that place. A bell-curve draw made every year keeps its ups and downs, and its sum over the century takes that place.
 */
export type Held = Record<string, number>
const nothing: Held = {}

/** `years` holds the first and last year in which the yearly draws are made. It is only read for held draws. */
export function drawsOf({ seed, swap, held = nothing, years = [0, 0] }: { seed: number; swap?: Swap; held?: Held; years?: [number, number] }): Draws {
  const rootOf = (from: number): number => mix(Math.imul(from + 1, 0x9e3779b1) | 0)
  const root = rootOf(seed), other = swap ? rootOf(swap.seed) : root
  const raw = (process: string, place: string | number, year: number): number => {
    const where = typeof place === 'number' ? place : wordHash(place)
    let h = mix((swap?.takes(process, place, year) ? other : root) ^ Math.imul(wordHash(process), 0x27d4eb2f))
    h = mix(h ^ Math.imul(where + 0x165667b1, 0x9e3779b1))
    h = mix(h ^ Math.imul(year + 7919, 0x85ebca77))
    return (h + 0.5) / 4294967296
  }
  const free: Draws = {
    uniform: raw,
    normal: (process, place, year) => Math.sqrt(-2 * Math.log(raw(process, place, year))) * Math.cos(2 * Math.PI * raw(process, place, year + 100003)),
    tails: (process, place, year, freedom) => {
      const u = raw(process, place, year)
      return Math.sqrt(freedom * (Math.pow(u, -2 / freedom) - 1)) * Math.cos(2 * Math.PI * raw(process, place, year + 100003))
    },
    pick: (process, place, year, entries, weight) => {
      const weights = entries.map((entry) => Math.max(0, weight(entry)))
      const total = weights.reduce((sum, value) => sum + value, 0)
      if (total <= 0) return undefined
      let left = raw(process, place, year) * total
      for (let at = 0; at < entries.length; at++) {
        left -= weights[at]
        if (left < 0) return entries[at]
      }
      return entries[entries.length - 1]
    },
  }
  if (Object.keys(held).length === 0) return free
  const count = years[1] - years[0] + 1
  const shifts = new Map<string, number>()
  const shiftOf = (process: string, place: string | number): number => {
    const id = `${process}|${place}`
    const known = shifts.get(id)
    if (known !== undefined) return known
    let sum = 0
    if (held[id] !== undefined) for (let year = years[0]; year <= years[1]; year++) sum += free.normal(process, place, year)
    const shift = held[id] === undefined ? 0 : (inverseNormal(held[id]) * Math.sqrt(count) - sum) / count
    shifts.set(id, shift)
    return shift
  }
  return {
    ...free,
    uniform: (process, place, year) => (year === 0 ? (held[`${process}|${place}`] ?? raw(process, place, year)) : raw(process, place, year)),
    normal: (process, place, year) => {
      if (year !== 0) return free.normal(process, place, year) + shiftOf(process, place)
      const at = held[`${process}|${place}`]
      return at === undefined ? free.normal(process, place, year) : inverseNormal(at)
    },
  }
}

export const clamp = (value: number, low: number, high: number): number => (value < low ? low : value > high ? high : value)
export const logistic = (value: number): number => 1 / (1 + Math.exp(-value))
/** A value at a uniform draw, given its 10th, 50th and 90th hundredths, straight on a bell-curve scale and continued beyond them. */
export function fromQuantiles({ u, p10, p50, p90 }: { u: number; p10: number; p50: number; p90: number }): number {
  const z = inverseNormal(u) / 1.2815515655446
  return z < 0 ? p50 + z * (p50 - p10) : p50 + z * (p90 - p50)
}
/** The bell curve's inverse (Acklam's approximation, error under 1.2e-9 of the value). */
export function inverseNormal(p: number): number {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239]
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572]
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783]
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416]
  if (p < 0.02425 || p > 0.97575) {
    const q = Math.sqrt(-2 * Math.log(p < 0.5 ? p : 1 - p))
    const value = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    return p < 0.5 ? value : -value
  }
  const q = p - 0.5
  const r = q * q
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
}
