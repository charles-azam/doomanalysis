import inputs from '../../data/atlas/resources/feed-inputs.json' with { type: 'json' }
import { groupNames } from './oceans.ts'
export const {
  history,
  origins,
  meal,
  oil,
  salmon,
  marine,
  farm,
  total: ingredientWeight,
  plant,
  other,
  report,
} = inputs
export const source = {
  report,
  journal: 'https://doi.org/10.1016/j.aqrep.2022.101316',
  project: 'https://www.fhf.no/prosjekter/prosjektbasen/901604/',
  future: 'https://www.fhf.no/prosjekter/prosjektbasen/910401/',
  list: report + '#page=24',
  ingredients: report + '#page=25',
  comparisons: report + '#page=26',
  geography: report + '#page=27',
  yields: report + '#page=16',
  production: report + '#page=34',
  checks: report + '#page=37',
}
type FeedSources = Partial<Record<'meal' | 'mealTrim' | 'oil' | 'oilTrim', number>>
function byArea({ id }: { id: string }) {
  const part: FeedSources = inputs.components[id as keyof typeof inputs.components]
  return {
    wholeMeal: part.meal,
    wholeOil: part.oil,
    mealTrim: part.mealTrim,
    oilTrim: part.oilTrim,
    meal: part.mealTrim == null ? part.meal : (part.meal ?? 0) + part.mealTrim,
    oil: part.oilTrim == null ? part.oil : (part.oil ?? 0) + part.oilTrim,
  }
}
export const regions = Object.entries(origins).map(([id, value]) => ({
  ...byArea({ id }),
  id,
  name: groupNames[id],
  value,
  share: value / marine,
  url: '/planet/oceans/?country=NOR&area=' + id + '&sea=catch&year=2020&fish=marine&sample=2020#grounds',
}))
export const unassigned = marine - farm - regions.reduce((sum, r) => sum + r.value, 0)
export const leadingPlant = [
  { name: 'Soy protein concentrate', tonnes: inputs.soy, crop: 'Soybeans', code: '1201' },
  { name: 'Rapeseed oil', tonnes: inputs.rape },
  { name: 'Wheat gluten', tonnes: inputs.wheat, crop: 'Wheat', code: '1001' },
]
// A single fish can yield both products. These two equivalents cannot be summed.
export function catchEquivalent({
  tonnes,
  yieldRate,
  harvest,
}: {
  tonnes: number
  yieldRate: number
  harvest: number
}) {
  if (
    [tonnes, yieldRate, harvest].some((n) => !Number.isFinite(n)) ||
    tonnes < 0 ||
    yieldRate <= 0 ||
    yieldRate > 1 ||
    harvest <= 0
  )
    return
  return tonnes / yieldRate / harvest
}
export const equivalents = [
  { product: 'Meal', ...meal },
  { product: 'Oil', ...oil },
].map((r) => ({
  ...r,
  value: catchEquivalent({ tonnes: r.whole, yieldRate: r.yield, harvest: salmon })!,
}))
