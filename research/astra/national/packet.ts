import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { countries, indicatorMap, places, release } from '../../../src/atlas/data.ts'
import { baseline, baselineEnd, precedent } from '../../../src/chronicle/threshold.ts'
import history from './history.json' with { type: 'json' }
import source from '../edition-one/packet.json' with { type: 'json' }

const fields = [
  'population',
  'health_coverage',
  'child_mortality',
  'hiv',
  'severe_food_insecurity',
  'gdp_per_capita',
  'displaced',
  'battle_deaths',
]
const { count, total, matches, places: n } = precedent({ history })
const wiki = source.threads.care.context
const common = {
  id: 'national-health-2050-2026-12-12',
  asOf: '2026-12-12',
  question:
    'For each listed place, what is the probability that period life expectancy at birth will be at least ten years below its 2020–2024 mean in each of five consecutive calendar years wholly within 2027–2050?',
  definition:
    'One unconditional judgment per place across all causes. Count a sustained decline even if the place later recovers. The latest possible first year is 2046. Ignore declines that last fewer than five consecutive years. Count both sexes together. Use the same geographic area as the frozen World Bank series. Human extinction, political change, loss of statehood and migration do not by themselves resolve this question.',
  resolution:
    'Keep the original unrounded threshold. Use the first World Development Indicators release dated on or after 1 January 2053. Require all 24 comparable annual SP.DYN.LE00.IN estimates for the area. If the series, territory or year coverage is incompatible, leave it unresolved. Compare each forecast and the pooled historical rate using mean squared probability error on exactly the resolved places. Count each place once, equally. Report missing places. Correlated events can affect many places.',
  comparison: {
    count,
    total,
    places: n,
    affected: matches.map((m) => [m.iso, m.count]),
    note: 'Revised historical series. Five-year baseline ending in 1964 through 1998, two-year gap, then 24 years. Require complete baseline and target periods. Windows overlap, so the count is not independent events. Country coverage changes. The pooled rate is context, not a calibrated forecast.',
  },
  source: {
    publisher: 'World Bank · World Development Indicators',
    ...release,
    historySHA256: createHash('sha256').update(readFileSync('research/astra/national/history.json')).digest('hex'),
  },
  commonContext: {
    ...wiki,
    attribution: 'English Wikipedia contributors, CC BY-SA 4.0',
    url: 'https://en.wikipedia.org/w/index.php?oldid=' + wiki.source.revision,
  },
  data: 'life gives annual life expectancy for 2020 to 2024 in order. Other values are [year, value], latest available in 2020–2025. Null means missing or older, never zero. These series can include estimates and interpolated values. National averages do not identify individual risks. Numbers from Wikipedia describe an earlier global shock, with no numerical conversion to future country risk.',
  measures: Object.fromEntries(
    ['life_expectancy', ...fields].map((id) => {
      const { name, unit, code, url } = indicatorMap[id]
      return [id, { name, unit, code, url }]
    }),
  ),
}
const rows = places.map(({ iso, name }) => {
  const series = countries[iso].series
  const life = series.life_expectancy.filter(([y]) => y >= 2020 && y <= baselineEnd).map(([, v]) => v)
  const b = baseline({ series: Object.fromEntries(series.life_expectancy), end: baselineEnd })!
  return {
    iso,
    name,
    life,
    ...b,
    ...Object.fromEntries(fields.map((id) => [id, series[id]?.filter(([y]) => y >= 2020 && y <= 2025).at(-1) ?? null])),
  }
})
console.log(JSON.stringify(common, null, 2).slice(0, -2) + ',\n"places":[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]}')
