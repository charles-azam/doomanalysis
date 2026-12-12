import { places, indicators, balances, trade } from '../atlas/data.ts'
import { indicatorURL } from '../atlas/format.ts'
import { chainMenu, diagram } from '../atlas/chains.ts'
import { companySearch } from '../atlas/companies.ts'
const entries = [
  ...companySearch,
  { url: '/trade/', name: 'Bilateral trade · Compare exports and imports between countries', tag: 'Trade' },
  { url: '/coverage/', name: 'Coverage · Missing data by country and indicator', tag: 'Sources' },
  { url: '/p-doom/', name: 'P(doom) · Human extinction by 2100 · Wikipedia and GPT-6.3 Astra', tag: 'Judgment' },
  { url: '/pressure/', name: 'Food supply declines, elite divisions and political activity', tag: 'Evidence' },
  { url: '/simulate/', name: 'Play a future through 2050', tag: 'Futures' },
  { url: '/oil/', name: 'A world without petrol · motor gasoline, jet fuel and petroleum use', tag: 'Energy' },
  { url: '/simulate/?future=14', name: 'A world without crude oil imports', tag: 'Futures' },
  { url: '/atlas/', name: 'World atlas · How the world works', tag: 'Atlas' },
  { url: '/lab/', name: 'Build a future · food, medicine, chips, energy and trade through 2050', tag: 'Simulation' },
  { url: '/doom/', name: 'P(doom) and global grain stress', tag: 'Risk' },
  { url: '/replacement/', name: 'Can new suppliers replace lost imports?', tag: 'Evidence' },
  { url: '/power/', name: 'Electricity and data centre demand through 2050', tag: 'Power' },
  { url: '/reserves/', name: 'Rice, wheat and maize stocks by country', tag: 'Grain' },
  { url: '/society/', name: 'Do elite divisions predict anti-system movements?', tag: 'Politics' },
  { url: '/aspirants/', name: 'Elite competition and US House primary candidates', tag: 'Politics' },
  { url: '/mobilization/', name: 'Predicting anti-system activity', tag: 'Evidence' },
  { url: '/analogues/', name: 'Historical export changes', tag: 'Trade' },
  { url: '/disputes/', name: 'WTO trade disputes, 1995–2011', tag: 'Struggles' },
  { url: '/outlooks/', name: '100 futures through 2050', tag: 'Fiction' },
  { url: '/struggles/', name: 'Struggles between states, armed groups and communities', tag: 'Map' },
  { url: '/frequencies/', name: 'One-year event frequencies', tag: 'Evidence' },
  { url: '/tests/', name: 'Evidence and forecasts', tag: 'Tests' },
  { url: '/systems/', name: 'All indicators and balances', tag: 'Systems' },
  { url: '/goods/', name: 'Trade and merchandise', tag: 'Goods' },
  ...chainMenu.map(({ slug, title }) => ({ url: '/chains/' + slug + '/', name: title, tag: 'Supply chain' })),
  ...chainMenu.flatMap(({ slug, title }) =>
    diagram({ slug }).nodes.map((n) => ({ url: '/chains/' + slug + '/?stage=' + n.id, name: n.name, tag: title })),
  ),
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
