import { places, indicators, balances, trade } from '../atlas/data.ts'
import { indicatorURL } from '../atlas/format.ts'
const entries = [
  { url: '/debt/', name: 'EU government debt', tag: 'Scenario' },
  { url: '/population/', name: 'Population projections to 2100', tag: 'United Nations' },
  ...places.map((p) => ({ url: p.url, name: p.name, tag: p.iso })),
  { url: '/abundance/', name: 'What would abundance take?', tag: 'Scenario' },
  { url: '/forecasts/', name: 'Real GDP per person in 2027', tag: 'Forecasts' },
  ...balances.systems.map((s) => ({ url: '/balance/' + s.id + '/', name: s.name, tag: 'Balance' })),
  ...Object.entries({ ...trade.products, ...trade.essentials?.products }).map(([code, name]) => ({
    url: '/goods/' + code + '/',
    name,
    tag: 'HS ' + code,
  })),
  ...indicators.map((i) => ({ url: indicatorURL(i.id), name: i.name, tag: i.group })),
]
export function GET() {
  return Response.json(entries)
}
