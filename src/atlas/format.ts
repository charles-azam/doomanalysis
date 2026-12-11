export type Point = [number, number]
export type Indicator = {
  id: string
  name: string
  unit: string
  definition: string
  source: string
  url: string
  group: string
  code?: string
  license?: string
  provider?: string
  limitations?: string
  originalName?: string
}
export type Country = { name: string; region: string; series: Record<string, Point[]> }
export type Location = { iso: string; name: string; url: string; numeric?: string; point?: Point }
export const groups: Record<string, string> = {
  people: 'Population',
  geography: 'Land & geography',
  living: 'Living standards',
  women: 'Women & girls',
  health: 'Health',
  food: 'Food & farming',
  water: 'Water',
  energy: 'Energy',
  materials: 'Materials',
  economy: 'Economy & work',
  finance: 'Public finances',
  trade: 'Trade & transfers',
  infrastructure: 'Infrastructure & technology',
  institutions: 'Institutions',
  climate: 'Climate & environment',
  security: 'Safety & displacement',
}
export const numberText = (value: number): string => value.toLocaleString('en-US', { maximumSignificantDigits: 5 })
export const short = (value: number): string =>
  Math.abs(value) >= 1e4
    ? value.toLocaleString('en-US', { notation: 'compact', maximumSignificantDigits: 3 })
    : value.toLocaleString('en-US', { maximumSignificantDigits: 3 })
export const indicatorURL = (id: string): string => '/indicator/' + id.replaceAll('_', '-') + '/'
export const groupURL = (id: string): string => '/systems/' + id + '/'
export function pathData({ points, width, height }: { points: Point[]; width: number; height: number }) {
  const values = points.map((p) => p[1])
  const min = Math.min(...values)
  const max = Math.max(...values)
  const from = points[0][0]
  const to = points[points.length - 1][0]
  const xy = points.map(([year, value]) => [
    Number((2 + ((year - from) / Math.max(1, to - from)) * (width - 4)).toFixed(2)),
    Number((max === min ? height / 2 : 3 + ((max - value) / (max - min)) * (height - 6)).toFixed(2)),
  ])
  return {
    d: xy.map(([x, y], i) => (i > 0 && points[i][0] === points[i - 1][0] + 1 ? 'L' : 'M') + x + ',' + y).join(''),
    xy,
    min,
    max,
    from,
    to,
  }
}

export const isWaterShare = (id: string) => ['water_industry', 'water_households', 'water_agriculture'].includes(id)
export function reported({ id, value, compact = false }: { id: string; value: number; compact?: boolean }) {
  if (id === 'undernourishment' && value === 2.5) return '≤2.5'
  if (isWaterShare(id) && (value > 100 || value < 0)) return 'Flagged'
  return compact ? short(value) : numberText(value)
}

/** Use equal widths when repeated quantiles would give distinct values identical colours. */
export function legend({ values }: { values: number[] }) {
  if (!values.length) return { cuts: [], kind: 'No mapped values' }
  const ordered = [...values].sort((a, b) => a - b)
  const low = ordered[0]
  const high = ordered[ordered.length - 1]
  if (low === high) return { cuts: [low], kind: 'One reported value' }
  const quantiles = Array.from({ length: 6 }, (_, i) => ordered[Math.floor((ordered.length * i) / 6)])
  if (new Set(quantiles).size === 6 && new Set(quantiles.map(short)).size === 6) return { cuts: quantiles, kind: 'Sixths by place' }
  const distinct = [...new Set(ordered)]
  if (distinct.length <= 6) return { cuts: distinct, kind: 'Reported values' }
  return { cuts: quantiles.map((_, i) => low + ((high - low) * i) / 6), kind: 'Equal intervals' }
}
