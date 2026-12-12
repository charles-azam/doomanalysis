import { places, countries, load, trade } from '../atlas/data.ts'
import { population } from '../atlas/population.ts'
import type { SupplyHistory } from '../atlas/supply-test.ts'
import type { Atlas, Channel, Place } from './model.ts'
import type { Plot } from './story.ts'
export function cinemaInputs({ plots }: { plots: Plot[] }): Atlas {
  const diets = load<SupplyHistory>('supply-history').countries
  const routes: Record<string, Channel> = {}
  const goods = trade.essentials!.products
  const panel: Record<string, Place> = {}
  for (const p of places) {
    const series = population.countries[p.iso]?.series
    const pop = [2024, 2030, 2040, 2050].flatMap((y) => series?.filter((r) => r.year === y).map((r) => r.population) ?? [])
    const growth = new Map(countries[p.iso].series.gdp_per_capita_growth ?? [])
    const food = diets[p.iso]?.series
    const income: number[] = [],
      diet: number[] = []
    for (let year = 2011; year <= 2024; year++) {
      const g = growth.get(year)
      if (g !== undefined) income.push(g)
      const now = Math.round(food?.[year]?.[0] * 100),
        then = Math.round(food?.[year - 1]?.[0] * 100)
      if (now > 0 && then > 0) diet.push((100 * (now - then)) / then)
    }
    panel[p.iso] = {
      ...p,
      ...(pop.length === 4 ? { pop } : {}),
      ...(income.length === 14 ? { income } : {}),
      ...(diet.length === 14 ? { diet } : {}),
    }
  }
  const totals: Record<string, number> = {}
  for (const [buyer, country] of Object.entries(trade.essentials!.countries))
    for (const [code, value] of country.imports.products) totals[buyer + code] = value
  for (const plot of plots)
    for (const [iso, , , , code] of plot.scenes) {
      if (!goods[code] || routes[iso + code]) continue
      const flows = load<{ exports: Record<string, [string, number][]> }>('trade/' + iso).exports[code] ?? []
      const buyers: [string, number, number][] = flows.map(([buyer, value]) => [buyer, value, totals[buyer + code]])
      routes[iso + code] = { code, origin: iso, total: flows.reduce((s, x) => s + x[1], 0), buyers }
    }
  return { places: panel, goods, routes, markets: trade.names }
}

export function jointCoverage() {
  const diets = load<SupplyHistory>('supply-history').countries
  const records = places.map(({ iso }) => {
    const series = diets[iso]?.series
    const rows = (countries[iso].series.gdp_per_capita_growth ?? []).flatMap(([year, growth]) => {
      if (year < 2011 || year > 2024) return []
      const before = series?.[year - 1]?.[0],
        after = series?.[year]?.[0]
      if (!before || !after) return []
      return [{ year, joint: growth <= -5 && 100 * Math.round(after * 100) <= 95 * Math.round(before * 100) }]
    })
    return { iso, rows }
  })
  const all = records.flatMap((r) => r.rows)
  return {
    n: all.length,
    joint: all.filter((r) => r.joint).length,
    omitted: records
      .filter((r) => r.rows.length !== 14)
      .flatMap((r) => r.rows.filter((row) => row.joint).map((row) => ({ year: row.year, iso: r.iso }))),
  }
}
