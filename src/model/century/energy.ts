/**
 * One account of the world's energy. What the world asks for, the share of it that goes through power stations and the share of power that is clean settle the rest:
 * the energy supplied, the fuels burned outside power stations, oil among them, and the carbon. Everything is counted against the year of the start, whose shares are in energy.json (scripts/century/energy_income.py).
 * Those of 2025 come from the International Energy Agency (World Energy Outlook 2026, tables A.1a, A.3a and A.4a). Fed with the demand and the power of its two scenarios in 2050, the account gives back their energy, oil and carbon (tests/century-climate.test.ts).
 */
export type Mix = { supply: number; fuels: number; carbon: number }
/**
 * How energy answers income, as the years before a start had it. `less`: the trend, the trend by income, the share of growth, the share by income. `alike`: the trend and the share, the same at every income.
 * The last number of each is the part of the distance to the line that a poor country under it makes up in a year. `line`: what countries use at an income, as ln(kilowatt-hours a person) at $8,100, its slope, and its yearly fall.
 */
export type Answers = { less: readonly number[]; alike: readonly number[]; line: readonly number[] }
export type Power = {
  /** The share of the world's energy that goes through power stations at the start, a clean kilowatt-hour counted as the fuel that would have made it, and its yearly pace in log-odds. */
  wired: number; wiredTrend: number
  /** The yearly pace of the clean share of power, in log-odds, and how far a century strays from it. */
  cleanTrend: number; cleanSpread: number
  /** The share of carbon that comes from power stations. */
  plants: number
  /** The parts of the energy supplied: fuels that never see a power station, fuels burned in one, and clean power. `added` is what all power would count for if it were clean. */
  fuels: number; burned: number; steady: number; added: number
}

/**
 * What the energy a person uses does in a year, in log points, when income grows by `growth`: from 2025 each 1% of growth brings about 0.6%.
 * The fit has the rich answer a little less and save more beyond growth, but its errors are as large as the effect. Across 99 countries from 1971 to 2010 energy went with income alike at every level, and rich
 * countries showed no general break between the two (Csereklyei, Rubio-Varas and Stern 2016). `levels` says where between the two a century lies: 0 is alike at every level, 1 is the whole of the fit.
 * Both ends have their trend set so that they give the world before the start back. `income` is ln(income) − 9.
 * A country under $25,000 a person that uses less than others at its income comes up towards them. Richer ones did not. `energy` is ln(kilowatt-hours a person), `years` counts from the start: the line falls with them.
 */
export function energyGrowth({ income, growth, levels, rule, energy = Infinity, years = 0 }: { income: number; growth: number; levels: number; rule: Answers; energy?: number; years?: number }): number {
  // No large country has been richer than the United States of today. Beyond that income the rule stays as it is there, and growth never saves energy.
  const known = Math.min(richest, income), [trend, byIncome, share, shareByIncome, rise] = rule.less, [flat, part, up] = rule.alike, [level, slope, fall] = rule.line
  const short = income < poor ? Math.max(0, level + slope * income - fall * years - energy) : 0
  const less = Math.max(0, share + shareByIncome * known) * growth + trend + byIncome * known + rise * short, alike = part * growth + flat + up * short
  return levels * less + (1 - levels) * alike
}
const richest = 2.25, poor = Math.log(25_000) - 9

/** The share of demand that power stations meet. In log-odds it rises at the pace of the years before the start, and by a third of what clean power gains beyond its usual pace: that is what sets the agency's two scenarios apart. */
export function wiredAt({ years, extra, power }: { years: number; extra: number; power: Power }): number {
  return 1 / (1 + Math.exp(-(Math.log(power.wired / (1 - power.wired)) + power.wiredTrend * years + 0.34 * extra)))
}

/** `demand` counts a clean kilowatt-hour as the fuel that would have made it, as the record does. `clean` is the clean share of power. */
export function mixOf({ demand, wired, clean, cleanAtStart, power }: { demand: number; wired: number; clean: number; cleanAtStart: number; power: Power }): Mix {
  const made = (demand * wired) / power.wired, fuels = (demand * (1 - wired)) / (1 - power.wired)
  const burned = (made * (1 - clean)) / (1 - cleanAtStart)
  // Coal closes first. A kilowatt-hour from gas carries 42% less carbon than the average one from fuel, so the last fossil power is that much lighter.
  const coal = 1 - 0.42 * Math.min(1, Math.max(0, (clean - cleanAtStart) / (1 - cleanAtStart)))
  return {
    // Of the 667 exajoules of 2025, 59% never saw a power station, 28% were burned in one and 12% were clean. A new clean kilowatt-hour counts as little more than itself: 1.4 exajoules for each one of power, where fuel takes 2.8.
    supply: power.fuels * fuels + power.burned * burned + power.steady + power.added * (made * clean - cleanAtStart),
    fuels: fuels, carbon: (1 - power.plants) * fuels + power.plants * burned * coal,
  }
}
