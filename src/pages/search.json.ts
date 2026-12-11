import { places, indicators, balances, trade } from '../atlas/data.ts'
import { indicatorURL } from '../atlas/format.ts'
const entries = [
  { url: '/trade-history/', name: 'Did other suppliers fill the gap?', tag: 'Trade history' },
  { url: '/scenarios/', name: 'Alternative futures for trade', tag: 'Simulation' },
  { url: '/stress/', name: 'Food and energy import shocks', tag: 'Scenarios' },
  { url: '/conflict/', name: 'Internal conflict, political power and religious freedom', tag: 'History' },
  { url: '/conflict-test/', name: 'Economic decline and internal fighting', tag: 'Historical test' },
  { url: '/life-expectancy/', name: 'Why did life expectancy fall during COVID-19?', tag: 'History' },
  { url: '/supply-test/', name: 'Food supply declines', tag: 'Historical test' },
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
