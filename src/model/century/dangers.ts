import data from '../../data/century/dangers.json' with { type: 'json' }
import where from '../../data/century/where.json' with { type: 'json' }
import { clamp } from './draws.ts'
import type { Response } from './engine.ts'

/** The dangers of research/century/dangers.md, as plain arithmetic: the engine draws, these say how much. */
const richness = ({ gdp, poorAt, richAt }: { gdp: number; poorAt: number; richAt: number }): number => clamp(Math.log(gdp / poorAt) / Math.log(richAt / poorAt), 0, 1)

/** Warming from 2001 to 2010 over 1850 to 1900, from which the source counts. */
export const heatFrom = 0.9
const { heat, slowEpidemic, nature, wells, sea } = data
const power = Math.log(heat.milder.left) / Math.log(heat.milder.at / heat.at)
/** The yearly temperature where the people of each country live. An average over land has China at 8 °C, for Tibet, and not at 15. */
export const warmthOf = (iso3: string): number => (where.countries as Record<string, { heat: number }>)[iso3].heat
/** More deaths a year per person from heat, less those that cold no longer causes. `over`: degrees above 2001 to 2010; `temperature`: that of `warmthOf`. */
export const heatDeaths = ({ temperature, richer, over }: { temperature: number; /** Income against that of 2025. */ richer: number; over: number }): number => {
  const rate = heat.low + ((heat.high - heat.low) * (heat.lowAt - Math.max(heat.coldest, temperature))) / (heat.lowAt - heat.highAt)
  return ((rate > 0 ? rate * clamp(heat.incomes / richer, 0.25, 1.5) : rate) / 1e5) * (Math.max(0, over) / heat.at) ** power
}

export const slowOften = slowEpidemic.yearly
/** The share of humanity that HIV had killed by 2025, on the 6.3 billion people alive in the middle of it. */
export const slowToll = slowEpidemic.dead / 6300
/** The part of its dead that a slow epidemic takes in its `age`th year: it peaks after 23 years, as AIDS did in 2004. */
export const slowPart = ({ age }: { age: number }): number => Math.exp(-(((age - slowEpidemic.peakAfter) / slowEpidemic.spread) ** 2) / 2) / (slowEpidemic.spread * Math.sqrt(2 * Math.PI))

const done = ({ year, by }: { year: number; by: number | null }): number => (by === null ? 0 : clamp((year - 2030) / (by - 2030), 0, 1))
const southOf = { 'Southern Asia': nature.southAsia, 'Middle Africa': nature.africa, 'Eastern Africa': nature.africa, 'Western Africa': nature.africa, 'Southern Africa': nature.africa } as Record<string, number>
/** The share of income gone by `year` with the services of nature. */
export const natureLoss = ({ gdp, region, year, response }: { gdp: number; region: string; year: number; response: Response }): number =>
  (southOf[region] ?? nature.low + (nature.high - nature.low) * richness({ gdp: gdp, poorAt: 3000, richAt: 30000 })) * done({ year: year, by: nature.by[response] })

/** The share of farm output gone by `year` as wells give out. */
export const farmLoss = ({ iso3, year, response }: { iso3: string; year: number; response: Response }): number => {
  const well = (wells.countries as Record<string, { drawn: number; used: number; crops: number }>)[iso3]
  return well === undefined ? 0 : (well.drawn / well.used) * well.crops * (response === 'mild' ? wells.canals : 1) * done({ year: year, by: wells.by[response] })
}
/** The same as a share of income: farming weighs less as a country grows richer. */
export const wellLoss = ({ iso3, gdp, gdpAtStart, year, response }: { iso3: string; gdp: number; gdpAtStart: number; year: number; response: Response }): number => {
  const loss = farmLoss({ iso3: iso3, year: year, response: response })
  return loss === 0 ? 0 : loss * ((wells.countries as Record<string, { farms: number }>)[iso3].farms / 100) * Math.min(1, Math.sqrt(gdpAtStart / gdp))
}
/** Metres by which the sea rises in a year. */
export const seaRise = ({ warming, warmingAtStart }: { warming: number; warmingAtStart: number }): number => sea.mmToday / 1000 + (sea.perDegree / 100) * Math.max(0, warming - warmingAtStart)
const named = sea.countries as Record<string, number[]>, lowOf = ({ low, people }: { low: number; people: number }): number => low * people
const others = Object.entries(where.countries).reduce((sum, [iso3, entry]) => sum + (named[iso3] ? 0 : lowOf(entry)), 0), left = [0, 1].map((at) => sea.world[at] - Object.values(named).reduce((sum, range) => sum + range[2 * at], 0))
/** Lowest, middle and highest of the scenarios for a country, in millions of people. */
const scenariosOf = (iso3: string): number[] => named[iso3] ?? [left[0], (left[0] + left[1]) / 2, left[1]].map((value) => (value * lowOf((where.countries as Record<string, { low: number; people: number }>)[iso3])) / others)
/** People who have had to move by the time the sea has risen by `risen` metres since 2025. */
export const movedBySea = ({ iso3, risen, response }: { iso3: string; risen: number; response: Response }): number => {
  const [, middle, most] = scenariosOf(iso3)
  return 1e6 * Math.min(most, middle * (risen / sea.middleRise) * sea.times[response])
}
