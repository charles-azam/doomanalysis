/** The colours of the world map: five classes with round edges, the same in every year, so that a colour keeps its meaning as time runs. */
export type Sense = /** More of it is a better life. */ 'better' | /** More of it is a worse one. */ 'worse' | /** Neither: the darker, the more. */ 'more'
export type Step = { /** The lowest figure of the class; the first class has none. */ from: number; color: string }
/** From the worst life to the best: the colours of the globe of the front page. */
const lives = ['#a8322c', '#e39a6a', '#efe0b9', '#8db8ea', '#2f6fbf']
const amounts = ['#dcebe6', '#a9d0c5', '#6ba99a', '#2f7d6f', '#0d4a41']
export const noFigure = '#e6e6e0'

/** The round number next to a figure: 1, 2 or 5 times a power of ten. */
export function round({ value }: { value: number }): number {
  if (value === 0) return 0
  const size = 10 ** Math.floor(Math.log10(Math.abs(value))), head = Math.abs(value) / size
  return Math.sign(value) * Number(((head < 1.5 ? 1 : head < 3.5 ? 2 : head < 7.5 ? 5 : 10) * size).toPrecision(1))
}
/** Four edges between the bulk of the figures: even steps where they lie close together, multiples where the largest are many times the smallest, and zero as an edge where some are negative. */
export function edgesOf({ values }: { values: readonly number[] }): number[] {
  const sorted = [...values].sort((a, b) => a - b), at = (share: number): number => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))]
  const distinct = (edges: number[]): number[] => [...new Set(edges)].sort((a, b) => a - b)
  if (at(0.08) < 0) {
    const sizes = sorted.map(Math.abs).sort((a, b) => a - b), near = round({ value: sizes[Math.floor(0.5 * sizes.length)] }), far = round({ value: sizes[Math.floor(0.85 * sizes.length)] })
    return distinct([-near, 0, near, far])
  }
  const low = Math.max(0, at(0.12)), high = at(0.9)
  if (low === 0 || high / low > 8) {
    const least = low > 0 ? low : Math.max(high / 200, sorted.find((value) => value > 0) ?? high), ratio = (high / least) ** (1 / 3)
    return distinct([0, 1, 2, 3].map((k) => round({ value: least * ratio ** k })))
  }
  const step = round({ value: (high - low) / 3 }) || 1, first = Math.ceil(low / step) * step
  return distinct([0, 1, 2, 3].map((k) => Number((first + k * step).toPrecision(6))))
}
export function stepsOf({ edges, sense }: { edges: readonly number[]; sense: Sense }): Step[] {
  const colors = sense === 'more' ? amounts : sense === 'better' ? lives : [...lives].reverse(), many = edges.length + 1
  return [Number.NEGATIVE_INFINITY, ...edges].map((from, at) => ({ from: from, color: colors[many === 1 ? 2 : Math.round((at * (colors.length - 1)) / (many - 1))] }))
}
export const colorIn = ({ steps, value }: { steps: readonly Step[]; value: number | null | undefined }): string => (value == null ? noFigure : steps.findLast((step) => value >= step.from)!.color)
