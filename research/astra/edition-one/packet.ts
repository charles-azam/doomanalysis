import { readFileSync } from 'node:fs'
import { byISO, countries, indicatorMap, places } from '../../../src/atlas/data.ts'
const briefs = [
  [
    'fuel',
    'Freight & oil',
    'international',
    'energy',
    'oil_vehicle_share',
    'fuel_imports',
    'JPN',
    'Tankers lose insurance. 0 Reshape freight around rail and sail. 1 Hoard fuel, watch an empire of concessions rise and fracture. Follow cargo.',
  ],
  [
    'compute',
    'Machine intelligence',
    'international',
    'compute',
    'fab_build_years',
    'research_spending',
    'KOR',
    'Machine designers surpass humans in several fields. 0 Public access and its surprising costs. 1 An intelligence monopoly in crisis, then an escape. Explore dependence and who can still reason unaided.',
  ],
  [
    'harvest',
    'Harvests',
    'international',
    'materials',
    'nitrogen_feeds_half',
    'cereal_yield',
    'IND',
    'A nitrogen price shock. 0 A seed commons and risky new crops. 1 Forward sales of future harvests, rationing and a revolt over ownership.',
  ],
  [
    'exile',
    'Borders & refuge',
    'international',
    'war',
    'displaced_2024',
    'refugees_hosted',
    'UGA',
    'Two different worlds of border crossings after regional conflicts. 0 Pact for portable rights. 1 Temporary status becomes hereditary. Include peace efforts, smuggling fallout, generational fights and unexpected alliances.',
  ],
  [
    'care',
    'Medicine',
    'domestic',
    'pandemics',
    'covid_deaths_reported',
    'physicians',
    'BRA',
    'What happens to care after a hospital staffing crisis? 0 The return of home medicine. 1 Life extension sold by subscription. Bring us inside the clinic.',
  ],
  [
    'labour',
    'Work & power',
    'domestic',
    'robots',
    'robots_stock',
    'unemployment',
    'FRA',
    'Robots change who owns the workplace. 0 Unions win ownership stakes. 1 The end of wages for many workers triggers a bitter political struggle over income.',
  ],
  [
    'water',
    'Water & settlement',
    'domestic',
    'climate',
    'water_insecure',
    'water_stress',
    'EGY',
    'Reservoirs fail and coastal water rises. 0 Retreat and resettlement. 1 Contest for water rights, monumental engineering, fires and an unexpected inheritance.',
  ],
  [
    'grid',
    'Electricity',
    'domestic',
    'nature',
    'quebec_1989_people',
    'electricity_per_capita',
    'CAN',
    'A blackout exposes a weak grid. 0 People build islands of power. 1 Cities bet on central generation, fight over the last mile. How does a day at home feel?',
  ],
]
const threads = Object.fromEntries(
  briefs.map(([id, label, scope, chain, key, metric, iso, premise], i) => {
    const fact = JSON.parse(readFileSync('src/data/chains/' + chain + '.json', 'utf8')).facts.find((f: { id: string }) => f.id === key)
    const { name, unit, source, url } = indicatorMap[metric]
    const [year, value] = countries[iso].series[metric].filter(([year]) => year <= 2023).at(-1)!
    return [
      id,
      {
        label,
        scope,
        premise,
        include: places.filter((_, k) => k % briefs.length === i).map((p) => p.iso),
        context: { chain, key, quote: fact.quote, source: fact.source },
        stat: { iso, place: byISO[iso].name, metric, name, value, unit, year, source, url },
      },
    ]
  }),
)
console.log(JSON.stringify({ places: places.map((p) => p.iso).join(' '), threads }, null, 2))
