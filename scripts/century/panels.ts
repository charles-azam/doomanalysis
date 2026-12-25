import type { Open, Panel, Timing } from '../../src/model/century/panels-file.ts'
import type { Judgement } from '../../src/model/century/setup.ts'

/**
 * Five panels of forecasters, each written as a reading: the published medians, and what turns them into the numbers a century draws from.
 * Where a panel says nothing, the field takes the middle of the readings, and `silent` says so. No panel gives the billionth robot, a country taken over with AI, or a war over Taiwan.
 */
type Speeds = Record<'steady' | 'fast' | 'explosive', number>
type Asked = {
  panel: string; people: string; asked: string; timing: Timing
  /** The chance they give to rapid progress by 2030. */
  rapid: number
  /** Yearly growth of the output of the United States from 2045 to 2049, in per cent: in all, and if progress to 2030 is slow, moderate or rapid. The medians of Karger and others, table 13: economists in their first survey, experts and superforecasters in their second. */
  growth: Panel['says']['growth']
  /** The chance by 2100 that AI kills more than a tenth of people within five years: in all, and by the pace of progress to 2030. Only the ratios between the paces are used, so that the paths together give the chance in all. */
  catastrophe: { all: number; paces: Speeds }
  /** Of those catastrophes, the share that ends humanity. */
  terminal?: number
  nuclear?: { use: number; general: number }
  epidemic?: { now: number; later: number | null }
  reasons: string[]; sources: Panel['sources']
}

const quantiles = [0.05, 0.25, 0.5, 0.75, 0.95]
const timed = (before2100: number, years: number[]): Timing => ({ before2100: before2100, years: years.map((year, k) => [quantiles[k], year]) })
const timings = { experts: timed(0.8, [2030, 2039, 2050, 2065, 2090]), forecasters: timed(0.8, [2030, 2036, 2047, 2062, 2090]), economists: timed(0.6, [2030, 2040, 2052, 2069, 2091]) }
/** Growth without unusual AI: the two other forecasts of 2045 to 2049 that Karger and others print beside their own give 1.3% (OECD) and 1.6% (Congressional Budget Office). */
const without = 1.3

const wave8 = { title: 'LEAP, wave 8, April and May 2026, Forecasting Research Institute', url: 'https://leap.forecastingresearch.org/reports/wave8', quote: 'Most experts expect “AGI” before 2100' }
const wave9 = { title: 'LEAP, wave 9, May and June 2026, Forecasting Research Institute', url: 'https://leap.forecastingresearch.org/reports/wave9', quote: 'a probability of 0.3% by 2030, 2% by 2050, and 5% by 2100' }
const karger = { title: 'Karger and others 2026, Federal Reserve Bank of Chicago', url: 'https://doi.org/10.21033/wp-2026-07', quote: 'economists forecast GDP growth of 3.5%' }
const epidemic = { title: 'Forecasting the Risk of a Large-Scale Human-Caused Epidemic, Forecasting Research Institute', url: 'https://forecastingresearch.substack.com/p/forecasting-the-risk-of-a-large-scale', quote: 'The median expert forecasts a 3% chance of a large-scale human-caused epidemic' }
const tournament = (quote: string): Panel['sources'][number] => ({ title: 'Existential Risk Persuasion Tournament 2022, Forecasting Research Institute', url: 'https://forecastingresearch.org/pdf/existential-risk-persuasion-tournament.pdf', quote: quote })
/** Of the epidemics the engine makes, all of at least 10 million deaths, this share kills more than 1% of people. */
const onePercent = Math.pow(8.2, -0.6)
export const yearly = (chance: number, years: number): number => 1 - Math.pow(1 - chance, 1 / years)
/** The tournament of 2022 also asked for a nuclear catastrophe, a tenth of humanity killed, by 2030, 2050 and 2100 (superforecasters, and experts on nuclear risk). It asked for a weapon that kills over 1,000 people only by 2030. */
export const tenth = { forecasters: [0.005, 0.0183, 0.04], experts: [0.01, 0.034, 0.08] } as const
/** The yearly chance those answers leave for 2022 to 2030, 2030 to 2050, 2022 to 2050 and 2050 to 2100, and the last over the one before it. */
export function pathOf([by2030, by2050, by2100]: readonly [number, number, number]): { first: number; second: number; before: number; after: number; ratio: number } {
  const between = (from: number, to: number, years: number): number => yearly((to - from) / (1 - from), years), before = yearly(by2050, 28), after = between(by2050, by2100, 50)
  return { first: yearly(by2030, 8), second: between(by2030, by2050, 20), before: before, after: after, ratio: after / before }
}
/** What a year after 2050 holds of a year before it: the mean of the two panels. */
export const afterwards = (pathOf(tenth.forecasters).ratio + pathOf(tenth.experts).ratio) / 2
/** Those killed by the tenth and more are taken for a general war. Its share of all uses: the chance by 2100, over the uses that 28 years to 2050 and 50 after it hold. */
const generalOf = (asked: readonly [number, number, number], use: number): number => asked[2] / (use * (28 + 50 * pathOf(asked).ratio))

const asked: Asked[] = [
  {
    panel: 'AI experts of 2026', people: '205 to 330 experts', asked: '2026', timing: timings.experts, rapid: 0.23, growth: { all: 3, steady: 2.5, fast: 3.5, explosive: 5 },
    catastrophe: { all: 0.05, paces: { steady: 0.02, fast: 0.05, explosive: 0.1 } }, epidemic: { now: yearly(0.03, 19), later: null },
    reasons: ['They give 80 chances in 100 to AGI before 2100, half of that by 2050, and 23 in 100 to rapid progress by 2030.', 'Growth is that of the experts Karger and others asked on the same three paces.', 'Biosecurity experts asked in 2025 give 3 chances in 100 to a man-made epidemic of 10 million deaths before 2045.'],
    sources: [wave8, wave9, karger, epidemic],
  },
  {
    panel: 'Superforecasters of 2026', people: '54 to 59 superforecasters', asked: '2026', timing: timings.forecasters, rapid: 0.14, growth: { all: 2.5, steady: 2.4, fast: 2.8, explosive: 3.4 },
    catastrophe: { all: 0.024, paces: { steady: 0.02, fast: 0.03, explosive: 0.05 } }, epidemic: { now: yearly(0.02, 19), later: null },
    reasons: ['They give 80 chances in 100 to AGI before 2100, half of that by 2047, and 14 in 100 to rapid progress by 2030.', 'Superforecasters asked in 2025 give 2 chances in 100 to a man-made epidemic of 10 million deaths before 2045.'],
    sources: [wave8, wave9, karger, epidemic],
  },
  {
    panel: 'Economists of 2026', people: '49 to 69 economists', asked: '2025 and 2026', timing: timings.economists, rapid: 0.14, growth: { all: 2.5, steady: 2, fast: 2.8, explosive: 3.5 },
    catastrophe: { all: 0.03, paces: { steady: 0.015, fast: 0.04, explosive: 0.08 } },
    reasons: ['They give 60 chances in 100 to AGI before 2100, half of that by 2052, and 14 in 100 to rapid progress by 2030.', 'Their chance of a catastrophe if progress is rapid is not printed. It is taken as twice that of moderate progress, as for all experts.'],
    sources: [karger, wave8, wave9],
  },
  {
    panel: 'Superforecasters of 2022', people: '37 to 88 superforecasters', asked: '2022', timing: timings.forecasters, rapid: 0.14, growth: { all: 2.5, steady: 2.4, fast: 2.8, explosive: 3.4 },
    catastrophe: { all: 0.0213, paces: { steady: 0.02, fast: 0.03, explosive: 0.05 } }, terminal: 0.38 / 2.13,
    // 4 chances in 100 of a weapon that kills over 1,000 people from late 2022 to 2030. A tenth of humanity killed by 2100 has the same 4 in 100.
    nuclear: { use: yearly(0.04, 8), general: generalOf(tenth.forecasters, yearly(0.04, 8)) }, epidemic: { now: yearly(0.015 / onePercent, 28), later: yearly(0.025 / onePercent, 50) },
    reasons: ['Their chance that AI kills a tenth of people by 2100 is 2.13 in 100, and that it ends humanity 0.38.', 'A made pathogen kills over 1% of people by 2050 with 1.5 chances in 100, and by 2100 with 4.', 'Their dates for AI are from 2022: they put the gold medal of the mathematical olympiad in 2035, and AI took it in 2025. Dates, paces and growth are those of the superforecasters of 2026.'],
    sources: [tournament('predicted a 9% chance of catastrophe and a 1% chance of extinction'), wave8, wave9, karger],
  },
  {
    panel: 'Risk experts of 2022', people: '13 to 29 experts', asked: '2022', timing: timings.experts, rapid: 0.23, growth: { all: 3, steady: 2.5, fast: 3.5, explosive: 5 },
    catastrophe: { all: 0.12, paces: { steady: 0.02, fast: 0.05, explosive: 0.1 } }, terminal: 3 / 12,
    nuclear: { use: yearly(0.05, 8), general: generalOf(tenth.experts, yearly(0.05, 8)) }, epidemic: { now: yearly(0.08 / onePercent, 28), later: yearly(0.0225 / onePercent, 50) },
    reasons: ['Their chance that AI kills a tenth of people by 2100 is 12 in 100, and that it ends humanity 3.', 'A made pathogen kills over 1% of people by 2050 with 8 chances in 100, and by 2100 with 10.25.', 'Their dates for AI are from 2022 as well: dates, paces and growth are those of the experts of 2026.'],
    sources: [tournament('a 20% chance of catastrophe and a 6% chance of human extinction by 2100'), wave8, wave9, karger],
  },
]

/** The chance of a normal draw under z. */
const below = (z: number): number => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), tail = 0.3989423 * Math.exp((-z * z) / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - tail : tail }
/** The years and weights of the three paths that give a panel's dates back. The engine moves the year of a path by a draw, 30% either way on the distance from 2025, and the explosive path has the chance of rapid progress. */
export function pathsOf({ timing, rapid }: { timing: Timing; rapid: number }): { paths: Judgement['paths']; remoteWork: Speeds; worst: number } {
  const reached = (path: number, by: number): number => below(Math.log((by - 2025) / (path - 2025)) / 0.3)
  const first = rapid / timing.before2100
  let best = { off: Infinity, worst: 1, years: [0, 0, 0], fast: 0 }
  const range = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, k) => from + k)
  for (const explosive of range(2028, 2045)) for (const fast of range(explosive + 2, 2070)) for (const steady of range(fast + 2, 2110)) for (let k = 2; k <= 18; k++) {
    const share = ((1 - first) * k) / 20
    let off = 0, worst = 0
    for (const [at, year] of timing.years) { const miss = Math.abs(first * reached(explosive, year) + share * reached(fast, year) + (1 - first - share) * reached(steady, year) - at); off += miss * miss; worst = Math.max(worst, miss); if (off >= best.off) break }
    if (off < best.off) best = { off: off, worst: worst, years: [steady, fast, explosive], fast: share * timing.before2100 }
  }
  const of = (value: number): number => Number(value.toFixed(4))
  return { paths: { stall: of(1 - timing.before2100), steady: of(timing.before2100 - rapid - best.fast), fast: of(best.fast), explosive: of(rapid) }, remoteWork: { steady: best.years[0], fast: best.years[1], explosive: best.years[2] }, worst: best.worst }
}

/** The panels as readings, given the middle of the readings for what they leave open. */
export function panelsOf({ middle }: { middle: Judgement }): Panel[] {
  const of = (value: number, digits = 5): number => Number(value.toFixed(digits))
  return asked.map((entry) => {
    const { paths, remoteWork } = pathsOf({ timing: entry.timing, rapid: entry.rapid })
    const each = (value: (speed: keyof Speeds) => number): Speeds => ({ steady: value('steady'), fast: value('fast'), explosive: value('explosive') })
    const paced = paths.steady * entry.catastrophe.paces.steady + paths.fast * entry.catastrophe.paces.fast + paths.explosive * entry.catastrophe.paces.explosive
    const silent: Open[] = [...(entry.terminal === undefined ? ['terminal'] as const : []), ...(entry.nuclear ? [] : ['nuclear'] as const), ...(entry.epidemic === undefined ? ['made'] as const : entry.epidemic.later === null ? ['madeLater'] as const : []), 'robots', 'misuse', 'taiwan']
    const { few, regional } = middle.nuclearScale, small = 1 - (entry.nuclear?.general ?? 0)
    return {
      panel: entry.panel, people: entry.people, asked: entry.asked,
      paths: paths, remoteWork: remoteWork, growthBoost: { ...each((speed) => of(entry.growth[speed] - without, 1)), yearsToPeak: middle.growthBoost.yearsToPeak }, robots: middle.robots,
      lossOfControl: { ...each((speed) => of((entry.catastrophe.paces[speed] * entry.catastrophe.all) / paced, 4)), terminal: of(entry.terminal ?? middle.lossOfControl.terminal, 3), least: 0.1 },
      misuse: middle.misuse, nuclearUse: entry.nuclear ? of(entry.nuclear.use) : middle.nuclearUse,
      nuclearScale: entry.nuclear ? { few: of((small * few) / (few + regional), 4), regional: of((small * regional) / (few + regional), 4), general: of(entry.nuclear.general, 4) } : middle.nuclearScale,
      engineeredPandemic: { now: of(entry.epidemic?.now ?? middle.engineeredPandemic.now), later: of(entry.epidemic?.later ?? middle.engineeredPandemic.later) },
      taiwan: middle.taiwan, strait: middle.strait,
      says: { timing: entry.timing, growth: entry.growth, year: 2026 }, reasons: entry.reasons,
      silent: silent,
      sources: entry.sources,
    }
  })
}
