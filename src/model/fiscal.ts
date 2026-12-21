export const firstFiscalYear = 2015
export const lastFiscalYear = 2025
export const fiscalYears = Array.from({ length: lastFiscalYear - firstFiscalYear + 1 }, (_, i) => firstFiscalYear + i)
export const weoFile =
  'https://data.imf.org/-/media/iData/External-Storage/Documents/0FA3DC49A04D446E9D69DBEB29979E1C/en/WEOOct2026all.xlsx'
export const weo = 'https://data.imf.org/Datasets/WEO'
export const weoNotes = weo + '/Frequently-Asked-Questions'
export const government = {
  GGR: 'Revenue',
  GGX: 'Expenditure',
  GGXCNL: 'Budget balance',
  GGXONLB: 'Primary balance',
  GGXWDG: 'Gross debt',
  GGXWDN: 'Net debt',
} as const
export const external = {
  'BN.CAB.XOKA.CD': 'Current account',
  'BN.GSR.MRCH.CD': 'Goods balance',
  services: 'Services balance',
  'BN.GSR.FCTY.CD': 'Primary income',
  'BN.TRF.CURR.CD': 'Secondary income',
  'FI.RES.TOTL.CD': 'Reserves incl. gold',
} as const
export const serviceExports = 'BX.GSR.NFSV.CD'
export const serviceImports = 'BM.GSR.NFSV.CD'
export const nominalGDP = 'NY.GDP.MKTP.CD'
export const bankIndicators = [
  ...Object.keys(external).filter((k) => k !== 'services'),
  serviceExports,
  serviceImports,
  nominalGDP,
]

export type FiscalData = {
  id: string
  iso2: string
  currency?: string
  scope?: string
  reportingPeriod?: string
  latestActual: Record<string, string>
  series: Record<string, (number | null)[]>
}
export const fiscalFile = (id: string) => '/atlas/fiscal/' + id + '.json'

// When the workbook reports a split fiscal year, stop at its earlier year. Never cross into a projection.
export function actualCutoff(period?: string) {
  const match = period?.match(/^(?:FY)?(\d{4})(?:\/\d{2})?$/)
  if (!match) return undefined
  return Math.min(lastFiscalYear, Number(match[1]))
}
export type FiscalPoint = { value: number | null; share: number | null }
export function fiscalValue({ data, code, index }: { data: FiscalData; code: string; index: number }): FiscalPoint {
  const at = (key: string) => data.series[key]?.[index] ?? null
  if (Object.hasOwn(government, code)) return { value: at(code), share: at(code + '_NGDP') }
  let value = at(code)
  if (code === 'services') {
    const sold = at(serviceExports),
      bought = at(serviceImports)
    value = sold == null || bought == null ? null : sold - bought
  }
  const gdp = at(nominalGDP)
  return { value, share: value != null && gdp != null && gdp > 0 ? (100 * value) / gdp : null }
}
