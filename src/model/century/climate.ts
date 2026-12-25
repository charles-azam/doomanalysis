/**
 * Warming since the start, in °C, from all the carbon dioxide emitted since, from fuel, cement and land, in billion tonnes.
 * Carbon warms by `sensitivity` for each 1,000 billion tonnes, whenever they are emitted. Methane, nitrous oxide and clearer skies follow it: they add `each`
 * for each 1,000, and `most` at most, because a world that burns more leaks more methane and also hides part of it behind haze.
 * With the middle numbers of parameters.json this gives back the IPCC's best estimates for 2081 to 2100 of SSP1-2.6, SSP2-4.5 and SSP3-7.0 (tests/century-climate.test.ts).
 * `luck` is what the draw of this century adds to the other gases, over forty years.
 */
export function warmingFrom({ carbon, years, sensitivity, others }: { carbon: number; years: number; sensitivity: number; others: { each: number; most: number; luck: number } }): number {
  return (carbon * sensitivity) / 1000 + Math.min(others.most, (carbon * others.each) / 1000) + others.luck * Math.min(1, years / 40)
}

/** Warming over 1850 to 1900 in ten-year averages (IPCC 2021; 2025: Forster and others 2025), in °C. A year between two of them takes its place on the line that joins them. */
const measured = [[1970, 0.3], [1980, 0.45], [1990, 0.65], [2000, 0.8], [2010, 1], [2025, 1.37]] as const
export function warmingIn(year: number): number {
  const next = Math.min(measured.length - 1, Math.max(1, measured.findIndex(([at]) => at >= year))), [before, low] = measured[next - 1], [after, high] = measured[next]
  return low + ((high - low) * (year - before)) / (after - before)
}
