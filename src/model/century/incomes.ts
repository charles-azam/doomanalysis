import { clamp, inverseNormal } from './draws.ts'
import type { StartCountry } from './setup.ts'

/**
 * How incomes are spread inside a country at the start, on the curve that rises by the same share at each step (log-normal): the logarithm of the
 * middle income in dollars a day, and the width that goes with the Gini index. start.py writes the middle and says where it was bounded.
 */
export function incomesOf({ entry }: { entry: StartCountry }): { mu: number; spread: number } {
  const spread = Math.SQRT2 * inverseNormal((clamp((entry.gini ?? 38) / 100, 0.22, 0.65) + 1) / 2)
  // Before 1981 nothing says what households had: 55% of output is taken.
  return { mu: entry.median != null ? Math.log(entry.median) : Math.log((entry.gdp * 0.55) / 365) - spread ** 2 / 2, spread: spread }
}
