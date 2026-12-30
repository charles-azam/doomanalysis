import { amount, unitAfter } from './atlas-present.ts'
import { firstYear, lastYear, metrics, type Series, type Economy } from '../data/atlas/metrics.ts'

type Pair = {
  code: string
  unit: string
  label?: string
  inputs?: string[]
  formula?: string
  compute?: (...values: number[]) => number | null
}
function direct(code: string, unit: string, label?: string): Pair {
  return { code, unit, label }
}
function calculated(
  unit: string,
  inputs: string[],
  formula: string,
  compute: NonNullable<Pair['compute']>,
  label?: string,
): Pair {
  return { code: '', unit, inputs, formula, compute, label }
}
const pop = 'SP.POP.TOTL',
  labour = 'SL.TLF.TOTL.IN',
  unemployment = 'SL.UEM.TOTL.ZS'
const people = (code: string) =>
  calculated('people', [code, pop], 'Share × population', (share, n) => (n * share) / 100)
const jobs = (code: string) =>
  calculated(
    'people',
    [code, labour, unemployment],
    'Employment share × labour force × (1 − unemployment rate)',
    (s, n, u) => (s * n * (100 - u)) / 10000,
  )
const energy = (code: string) =>
  calculated(
    'Mtoe',
    [code, 'EG.USE.PCAP.KG.OE', pop],
    'Share × energy use per person × population ÷ 1 billion kg per Mtoe',
    (s, use, n) => ((s / 100) * use * n) / 1e9,
  )
const difference = (code: string, unit: string, formula: string) =>
  calculated(unit, [code, 'prior:' + code], formula, (a, b) => a - b)
export const absolute: Record<string, Pair> = {
  'NY.GDP.MKTP.KD.ZG': difference('NY.GDP.MKTP.KD', '2015 US$', 'Annual GDP change at constant 2015 prices'),
  'SP.POP.GROW': difference(pop, 'people', 'Population minus the previous year’s population'),
  'SL.UEM.TOTL.ZS': calculated(
    'people',
    [unemployment, labour],
    'Unemployment rate × labour force',
    (s, n) => (s * n) / 100,
  ),
  'NE.GDI.TOTL.ZS': direct('NE.GDI.TOTL.CD', 'USD'),
  'BX.KLT.DINV.WD.GD.ZS': direct('BX.KLT.DINV.CD.WD', 'USD'),
  'NV.AGR.TOTL.ZS': direct('NV.AGR.TOTL.CD', 'USD'),
  'NV.IND.MANF.ZS': direct('NV.IND.MANF.CD', 'USD'),
  'NV.SRV.TOTL.ZS': direct('NV.SRV.TOTL.CD', 'USD'),
  'NE.EXP.GNFS.ZS': direct('NE.EXP.GNFS.CD', 'USD'),
  'NE.IMP.GNFS.ZS': direct('NE.IMP.GNFS.CD', 'USD'),
  'BN.CAB.XOKA.GD.ZS': direct('BN.CAB.XOKA.CD', 'USD'),
  'BX.TRF.PWKR.DT.GD.ZS': direct('BX.TRF.PWKR.CD.DT', 'USD'),
  'SP.URB.TOTL.IN.ZS': direct('SP.URB.TOTL', 'people'),
  'SP.POP.65UP.TO.ZS': direct('SP.POP.65UP.TO', 'people'),
  'SP.POP.0014.TO.ZS': direct('SP.POP.0014.TO', 'people'),
  'AG.LND.FRST.ZS': direct('AG.LND.FRST.K2', 'km²', 'Forest area'),
  'AG.LND.ARBL.ZS': direct('AG.LND.ARBL.HA', 'ha', 'Arable land'),
  'SL.AGR.EMPL.ZS': jobs('SL.AGR.EMPL.ZS'),
  'SL.IND.EMPL.ZS': jobs('SL.IND.EMPL.ZS'),
  'SH.H2O.SMDW.ZS': people('SH.H2O.SMDW.ZS'),
  'SH.STA.SMSS.ZS': people('SH.STA.SMSS.ZS'),
  'EG.ELC.ACCS.ZS': people('EG.ELC.ACCS.ZS'),
  'IT.NET.USER.ZS': people('IT.NET.USER.ZS'),
  'SN.ITK.DEFC.ZS': calculated(
    'people',
    ['SN.ITK.DEFC.ZS', pop],
    'Share × population · 2.5% may be a reporting floor and is omitted',
    (s, n) => (s === 2.5 ? null : (s * n) / 100),
  ),
  'SP.M18.2024.FE.ZS': calculated(
    'people',
    ['SP.M18.2024.FE.ZS', 'SP.POP.2024.FE.5Y', 'SP.POP.TOTL.FE.IN'],
    'Survey share × women aged 20–24 (age share × female population)',
    (share, age, n) => (share * age * n) / 10000,
    'Women aged 20–24 married before 18',
  ),
  'SL.TLF.CACT.FE.ZS': calculated(
    'people',
    ['SL.TLF.TOTL.FE.ZS', labour],
    'Women’s share of the labour force × total labour force',
    (s, n) => (s * n) / 100,
    'Women in the labour force',
  ),
  'SH.DYN.MORT': direct('SH.DTH.MORT', 'deaths', 'Under-five deaths'),
  'SH.STA.MMRT': direct('SH.MMR.DTHS', 'deaths', 'Maternal deaths'),
  'VC.IHR.PSRC.P5': calculated(
    'deaths',
    ['VC.IHR.PSRC.P5', pop],
    'Homicide rate × population ÷ 100,000',
    (s, n) => (s * n) / 1e5,
  ),
  'ER.H2O.FWST.ZS': direct('ER.H2O.FWTL.K3', 'km³', 'Annual freshwater withdrawals'),
  'EG.USE.COMM.FO.ZS': energy('EG.USE.COMM.FO.ZS'),
  'EG.IMP.CONS.ZS': energy('EG.IMP.CONS.ZS'),
  'EG.ELC.RNEW.ZS': calculated(
    'TWh',
    ['EG.ELC.RNEW.ZS', 'EG.ELC.RNWX.KH', 'EG.ELC.RNWX.ZS'],
    'Non-hydro renewable output × renewable share ÷ non-hydro renewable share',
    (s, kwh, part) => (part > 0 && s >= part ? (kwh * s) / part / 1e9 : null),
  ),
  'GB.XPD.RSDV.GD.ZS': calculated(
    'USD',
    ['GB.XPD.RSDV.GD.ZS', 'NY.GDP.MKTP.CD'],
    'R&D share × current GDP',
    (s, gdp) => (s * gdp) / 100,
  ),
}
for (const [key, , unit] of metrics) {
  if (unit === '% exports' || unit === '% imports') {
    const direction = unit === '% exports' ? 'exports' : 'imports'
    absolute[key] = calculated(
      'USD',
      [key, key.slice(0, 2) + '.VAL.MRCH.CD.WT'],
      'UN Comtrade share × WTO merchandise ' + direction + ' · Reporting coverage can differ',
      (s, amount) => (s * amount) / 100,
    )
  }
}
for (const [key, spec] of Object.entries(absolute)) if (spec.compute) spec.code = 'total:' + key

// Preserve direct World Bank series, including zero and negative values. A calculation
// requires every input for this country and year, except the explicit prior-year differences.
export type Supplement = Record<string, Record<string, Series>>
// Inputs in `extra` begin one year before the row, for the differences.
export function withTotals({
  row,
  extra,
  span = lastYear - firstYear + 1,
}: {
  row: Economy
  extra?: Record<string, Series>
  span?: number
}): Economy {
  const series = { ...row.series }
  if (extra) for (const [code, values] of Object.entries(extra)) series[code] ??= values.slice(1)
  for (const spec of Object.values(absolute)) {
    const { compute, inputs } = spec
    if (!compute || !inputs) continue
    series[spec.code] = Array.from({ length: span }, (_, i) => {
      const args: number[] = []
      for (const key of inputs) {
        const val = key.startsWith('prior:')
          ? i
            ? series[key.slice(6)]?.[i - 1]
            : extra?.[key.slice(6)]?.[0]
          : series[key]?.[i]
        if (val == null) return null
        args.push(val)
      }
      const result = compute(...args)
      if (result == null || !Number.isFinite(result)) return null
      return spec.unit === 'people' || spec.unit === 'deaths' ? Math.round(result) : result
    })
  }
  return { ...row, series }
}
export const extraCodes = [
  ...new Set(
    Object.values(absolute)
      .flatMap((spec) => spec.inputs ?? [spec.code])
      .map((k) => k.replace(/^prior:/, ''))
      .filter((key) => key === pop || !metrics.some(([code]) => code === key)),
  ),
]
export const pairedRate = (code: string) => Object.keys(absolute).find((key) => absolute[key].code === code)

/** What a share amounts to: the dollars behind a share of output, the people behind a share of a population. Every page that shows the share shows it too. */
export const amountOf = ({ code }: { code: string }): { code: string; unit: string; /** Worked out here from the share, and not published as such. */ worked: boolean } | undefined => {
  const pair = absolute[code], unit = metrics.find(([key]) => key === code)?.[2]
  return pair === undefined || !unit?.startsWith('%') ? undefined : { code: pair.code, unit: pair.unit, worked: pair.compute !== undefined }
}

/** An amount as it is read beside its share: $91.2B, 47.2M people, $3.42B of 2015. */
export const amountSaid = ({ value, unit }: { value: number; unit: string }): string =>
  unit === '2015 US$' ? `${amount({ value: value, unit: 'USD' })} of 2015` : amount({ value: Math.abs(value) >= 100_000 || value === 0 ? value : Number(value.toPrecision(3)), unit: unit }) + unitAfter({ unit: unit })

export function measurement({ metric, total }: { metric: string; total: boolean }) {
  const rate = pairedRate(metric) ?? metric
  const [, title, unit] = metrics.find(([code]) => code === rate)!
  const pair = absolute[rate]
  const active = total ? pair : undefined
  return {
    code: active?.code ?? rate,
    title: active?.label ?? title,
    unit: active?.unit ?? unit,
    source: active?.inputs?.[0] ?? active?.code ?? rate,
    rate,
    rateUnit: unit,
    pair,
    active,
  }
}
