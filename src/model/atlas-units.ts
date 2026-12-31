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
  'NY.GDP.PCAP.PP.CD': calculated('intl $', ['NY.GDP.PCAP.PP.CD', pop], 'GDP per person × population', (each, n) => each * n, 'GDP · PPP'),
  'SH.XPD.CHEX.PC.CD': calculated('USD', ['SH.XPD.CHEX.PC.CD', pop], 'Spending per person × population', (each, n) => each * n, 'Health spending'),
  'EG.USE.ELEC.KH.PC': calculated('TWh', ['EG.USE.ELEC.KH.PC', pop], 'Use per person × population ÷ 1 billion kWh per TWh', (each, n) => (each * n) / 1e9, 'Power use'),
  'ER.H2O.INTR.PC': calculated('km³', ['ER.H2O.INTR.PC', pop], 'Water per person × population ÷ 1 billion m³ per km³', (each, n) => (each * n) / 1e9, 'Renewable internal water'),
  'AG.CON.FERT.ZS': calculated('t', ['AG.CON.FERT.ZS', 'AG.LND.ARBL.HA'], 'Fertilizer per hectare × arable land ÷ 1,000 kg per tonne', (kg, area) => (kg * area) / 1000, 'Fertilizer use'),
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

const unitOf = (code: string): string | undefined => metrics.find(([key]) => key === code)?.[2]
/** Rates whose amount is a statistic of its own in the list. */
const listed: Record<string, string> = { 'NY.GDP.PCAP.CD': 'NY.GDP.MKTP.CD', 'EN.POP.DNST': pop, 'AG.YLD.CREL.KG': 'AG.PRD.CREL.MT', 'AG.LND.ARBL.HA.PC': 'AG.LND.ARBL.HA' }
/** A share, a figure per person, per hectare or per birth: small countries can have the largest. */
export const isRate = ({ code }: { code: string }): boolean => { const found = metrics.find(([key]) => key === code); return found !== undefined && (/^%|\//.test(found[2]) || found[1].includes(' per ')) }

export type Side = { code: string; unit: string; /** Worked out here from other figures, and not published as such. */ worked: boolean }
/** What a rate amounts to: the dollars behind a share of output, the people behind a share of a population. Every page that shows the rate shows it too. */
export const amountOf = ({ code }: { code: string }): Side | undefined => {
  const pair = absolute[code], own = listed[code]
  if (own !== undefined) return { code: own, unit: unitOf(own)!, worked: false }
  return pair === undefined ? undefined : { code: pair.code, unit: pair.unit, worked: pair.compute !== undefined }
}
/** The two ways to read a statistic, from the code of either. An amount behind two rates goes with the share of the whole. */
export const sidesOf = ({ code }: { code: string }): { rate: Side; amount: Side } | undefined => {
  const rate = amountOf({ code: code }) !== undefined ? code : (pairedRate(code) ?? Object.keys(listed).find((key) => listed[key] === code))
  return rate === undefined ? undefined : { rate: { code: rate, unit: unitOf(rate)!, worked: false }, amount: amountOf({ code: rate })! }
}

/** What a share is a share of, where its unit alone does not say it. */
const whole: Record<string, string> = {
  'NY.GDP.MKTP.KD.ZG': 'in a year', 'FP.CPI.TOTL.ZG': 'in a year', 'SP.POP.GROW': 'in a year', 'SL.UEM.TOTL.ZS': 'of the labour force', 'SP.URB.TOTL.IN.ZS': 'of people', 'SP.POP.65UP.TO.ZS': 'of people', 'SP.POP.0014.TO.ZS': 'of people',
  'SH.H2O.SMDW.ZS': 'of people', 'SH.STA.SMSS.ZS': 'of people', 'EG.ELC.ACCS.ZS': 'of people', 'IT.NET.USER.ZS': 'of people', 'SN.ITK.DEFC.ZS': 'of people', 'ER.H2O.FWST.ZS': 'of the fresh water available', 'EG.USE.COMM.FO.ZS': 'of energy use',
  'SL.TLF.CACT.FE.ZS': 'of women aged 15 and over', 'SP.M18.2024.FE.ZS': 'of women aged 20 to 24',
}
const spelled: Record<string, string> = {
  USD: 'dollars', 'intl $': 'dollars', '2015 US$': '2015 dollars', ha: 'hectares', t: 'tonnes', Mtoe: 'million tonnes of oil equivalent', '/10': 'out of 10', '/100': 'out of 100', '/1,000 births': 'per 1,000 births', '/100k births': 'per 100,000 births',
  '/100k': 'per 100,000 people', '/1,000 ages 15–19': 'per 1,000 women aged 15 to 19', 'people/km²': 'people per km²', 'births/woman': 'births per woman', 'kg/ha': 'kg per hectare',
}
/** The unit of a statistic in words: % of exports, dollars, dollars per person, per 1,000 births. */
export function wordsOf({ code, unit }: { code: string; unit: string }): string {
  if (unit.startsWith('%')) return whole[code] === undefined ? unit.replace('% ', '% of ') : `% ${whole[code]}`
  return (spelled[unit] ?? unit) + (metrics.some(([key, name]) => key === code && name.includes(' per person')) ? ' per person' : '')
}
/** An amount as it is read beside its share: $91.2B, 47.2M people, $3.42B of 2015. */
export function amountSaid({ value, unit }: { value: number; unit: string }): string {
  if (unit === '2015 US$') return `${amount({ value: value, unit: 'USD' })} of 2015`
  // A few hundred dollars of fuel in the exports of a year are not a share worth seven digits.
  if (unit.startsWith('%') && value > 0 && value < 0.005) return '<0.01%'
  const rounded = Math.abs(value) >= 100_000 || value === 0 ? value : Number(value.toPrecision(3))
  return amount({ value: rounded, unit: unit === 'intl $' ? 'USD' : unit }) + (unit === 'intl $' ? '' : unitAfter({ unit: unit }))
}
/** A rate as it is read beside its amount: 13.4%, $49,000 per person, 4.3 per 1,000 births. */
export function rateSaid({ value, code, unit }: { value: number; code: string; unit: string }): string {
  if (unit.startsWith('%')) return amountSaid({ value: value, unit: unit })
  return unit === 'USD' || unit === 'intl $' ? `${amountSaid({ value: value, unit: 'USD' })} per person` : `${amountSaid({ value: value, unit: '' }).trim()} ${wordsOf({ code: code, unit: unit })}`
}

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
