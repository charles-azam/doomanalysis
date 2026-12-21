export type SectorData = Partial<Record<string, number>>
export type Structure = { id: string; iso2: string; release: string; years: Record<number, SectorData> }
export const sectors = [
  { code: 'AGR', name: 'Agriculture', color: '#936123' },
  { code: 'IND', name: 'Industry', color: '#025f56' },
  { code: 'SRV', name: 'Services', color: '#485583' },
].map(({ code, ...rest }) => ({
  ...rest,
  code,
  valueCode: 'NV.' + code + '.TOTL.CD',
  jobsCode: 'SL.' + code + '.EMPL.ZS',
  realCode: 'NV.' + code + '.EMPL.KD',
}))
export const labour = 'SL.TLF.TOTL.IN'
export const jobless = 'SL.UEM.TOTL.ZS'
export const structureCodes = [labour, jobless, ...sectors.flatMap((s) => [s.valueCode, s.jobsCode, s.realCode])]

// GDP includes net taxes on products. Use the three industries' combined value added as denominator.
export function structure(data: SectorData) {
  const total = sectors.every((s) => data[s.valueCode] != null)
    ? sectors.reduce((sum, s) => sum + data[s.valueCode]!, 0)
    : undefined
  const employed = data[labour] != null && data[jobless] != null ? data[labour] * (1 - data[jobless] / 100) : undefined
  return sectors.map((s) => {
    const value = data[s.valueCode],
      jobShare = data[s.jobsCode]
    const valueShare = total && value != null ? (value * 100) / total : undefined
    const workers = employed != null && jobShare != null ? (employed * jobShare) / 100 : undefined
    const perWorker = workers && value != null ? value / workers : undefined
    const relative = jobShare && valueShare != null ? valueShare / jobShare : undefined
    return { ...s, value, valueShare, jobShare, workers, perWorker, relative, real: data[s.realCode] }
  })
}

// Never splice different releases or substitute another year for a missing series.
export function structureYear({ years }: Structure) {
  const dates = Object.keys(years)
    .map(Number)
    .sort((a, b) => b - a)
  const complete = (year: number) => structure(years[year]).every((s) => s.value != null && s.workers != null)
  return (
    dates.find(complete) ??
    dates.find(
      (y) => sectors.every((s) => years[y][s.valueCode] != null) || sectors.every((s) => years[y][s.jobsCode] != null),
    ) ??
    dates[0]
  )
}

export const metrics = {
  real: 'Real value added per worker',
  valueShare: 'Share of value added',
  jobShare: 'Share of employment',
}
export type Measure = keyof typeof metrics
export function structureHistory({ years, measure }: { years: Structure['years']; measure: Measure }) {
  const dates = Object.keys(years)
    .map(Number)
    .sort((a, b) => a - b)
  const available = dates.filter((y) =>
    structure(years[y]).every((s) => s[measure] != null && (measure !== 'real' || s.real! > 0)),
  )
  if (available.length < 2) return
  const first = available[0],
    last = available.at(-1)!
  const base = structure(years[first])
  const rows = Array.from({ length: last - first + 1 }, (_, i) => structure(years[first + i] ?? {}))
  const lines = sectors.map((sector, i) => ({
    ...sector,
    source: measure === 'real' ? sector.realCode : measure === 'valueShare' ? sector.valueCode : sector.jobsCode,
    values: rows.map((r) => {
      const value = r[i][measure]
      return measure === 'real' && value != null ? (100 * value) / base[i].real! : value
    }),
  }))
  return { first, last, lines, measure }
}
