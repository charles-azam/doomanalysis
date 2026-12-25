import snapshot from '../data/atlas/defense.json' with { type: 'json' }
export const sources = {
  spend: snapshot.source,
  summary: 'https://www.sipri.org/publications/2026/sipri-fact-sheets/trends-world-military-expenditure-2025',
  firms: 'https://www.sipri.org/sites/default/files/2026-12/fs_2612_top_100_2025.pdf#page=9',
  trade: 'https://www.sipri.org/sites/default/files/2026-03/fs_2603_at_2025.pdf#page=',
}
export const measures = {
  spend: ['Military spending', 'USD', 'Military expenditure · current US dollars'],
  gdp: ['Share of GDP', '%', 'Military expenditure as a share of GDP'],
  person: ['Per person', 'USD', 'Annual military expenditure per resident'],
  growth: ['Real change, 2015–25', '%', 'Cumulative change in military expenditure · 2015–25 · constant 2024 US dollars'],
}
export type Measure = keyof typeof measures
export const worldDefense = { spend: snapshot.world, gdp: 2.5, person: 352, growth: snapshot.growth }
export const spending: Record<string, Partial<Record<Measure, number>>> = snapshot.countries
export const flags: Record<string, Partial<Record<Measure, string>>> = snapshot.flags
// SIPRI Annex 1. Revenue in current dollars, change in real terms, defence share of company sales.
export const contractors = [
  {
    name: 'Lockheed Martin',
    id: 'USA',
    role: 'Aircraft overhaul',
    url: 'https://www.lockheedmartin.com/en-us/products/hologram-products/approved-repair-centers.html',
    revenue: 68290000000,
    growth: 2.8,
    defense: 91,
    uncertain: false,
  },
  {
    name: 'RTX',
    id: 'USA',
    role: 'Military engines',
    url: 'https://www.rtx.com/en/prattwhitney/products/military-engines',
    revenue: 46070000000,
    growth: 2.9,
    defense: 52,
    uncertain: false,
  },
  {
    name: 'Rostec',
    id: 'RUS',
    role: 'Aircraft and engines',
    url: 'https://www.rostec.ru/en/directions/aviation/',
    revenue: 40320000000,
    growth: 24,
    defense: 75,
    uncertain: true,
  },
  {
    name: 'BAE Systems',
    id: 'GBR',
    role: 'Naval shipbuilding',
    url: 'https://www.royalnavy.mod.uk/news/2025/june/26/20250626-hall-of-duty-frigate-construction-will-speed-up-thanks-to-assembly-facility',
    revenue: 37700000000,
    growth: 4.7,
    defense: 96,
    uncertain: false,
  },
  {
    name: 'Northrop Grumman',
    id: 'USA',
    role: 'Airborne electronics',
    url: 'https://cdn.northropgrumman.com/-/media/Project/Northrop-Grumman/ngc/who-we-are/corporate-responsibility/2025-Annual-Report-Northrop-Grumman.pdf?rev=6725192060ff4fd79c041d38cc4b842b#page=11',
    revenue: 37180000000,
    growth: -4.4,
    defense: 89,
    uncertain: false,
  },
  {
    name: 'General Dynamics',
    id: 'USA',
    role: 'Shipyards and submarines',
    url: 'https://www.gd.com/our-businesses/marine-systems/',
    revenue: 36560000000,
    growth: 5.8,
    defense: 70,
    uncertain: false,
  },
  {
    name: 'Boeing',
    id: 'USA',
    role: 'Tankers and transports',
    url: 'https://www.boeing.com/defense/tankers-and-transports',
    revenue: 34170000000,
    growth: 8.9,
    defense: 38,
    uncertain: false,
  },
  {
    name: 'AVIC',
    id: 'CHN',
    role: 'Aircraft manufacturing',
    url: 'https://english.www.gov.cn/news/202506/11/content_WS684935f7c6d0868f4e8f343f.html',
    revenue: 21270000000,
    growth: 4.6,
    defense: 25,
    uncertain: true,
  },
  {
    name: 'CETC',
    id: 'CHN',
    role: 'Electronic systems',
    url: 'https://en.cetc.com.cn/zgdk/1593037/jtjj/index.html',
    revenue: 20330000000,
    growth: 0,
    defense: 35,
    uncertain: true,
  },
  {
    name: 'L3Harris',
    id: 'USA',
    role: 'Satellite communications',
    url: 'https://www.l3harris.com/all-capabilities/tactical-satcom-radios',
    revenue: 16400000000,
    growth: -1.5,
    defense: 75,
    uncertain: false,
  },
]
export const topHundredSales = 766e9
// Selected rows from SIPRI tables 1 and 2. First share is of global transfer volume.
// Partner shares use only this country's outward or inward volume as denominator.
type Direction = [
  country: string,
  share: number,
  first: string,
  a: number,
  second: string,
  b: number,
  third: string,
  c: number,
]
export const suppliers: Direction[] = [
  ['USA', 42, 'SAU', 12, 'UKR', 9.4, 'JPN', 8.9],
  ['FRA', 9.8, 'IND', 24, 'EGY', 11, 'GRC', 10],
  ['RUS', 6.8, 'IND', 48, 'CHN', 13, 'BLR', 13],
  ['DEU', 5.7, 'UKR', 24, 'EGY', 14, 'ISR', 10],
  ['CHN', 5.6, 'PAK', 61, 'SRB', 6.8, 'THA', 4.7],
  ['ITA', 5.1, 'QAT', 26, 'KWT', 17, 'IDN', 12],
  ['ISR', 4.4, 'IND', 29, 'DEU', 21, 'USA', 7.8],
  ['GBR', 3.4, 'QAT', 31, 'USA', 14, 'UKR', 13],
  ['KOR', 3, 'POL', 58, 'PHL', 18, 'ARE', 9.5],
  ['ESP', 2.3, 'SAU', 28, 'TUR', 16, 'BEL', 12],
]
export const recipients: Direction[] = [
  ['UKR', 9.7, 'USA', 41, 'DEU', 14, 'POL', 9.4],
  ['IND', 8.2, 'RUS', 40, 'FRA', 29, 'ISR', 15],
  ['SAU', 6.8, 'USA', 77, 'ESP', 9.5, 'FRA', 4.6],
  ['QAT', 6.4, 'USA', 48, 'ITA', 21, 'GBR', 17],
  ['PAK', 4.2, 'CHN', 80, 'TUR', 7, 'NLD', 4.6],
  ['JPN', 3.9, 'USA', 95, 'GBR', 3.4, 'NOR', 0.9],
  ['POL', 3.6, 'KOR', 47, 'USA', 44, 'ITA', 2.2],
  ['USA', 2.9, 'GBR', 17, 'FRA', 14, 'ITA', 13],
  ['KWT', 2.8, 'USA', 62, 'ITA', 31, 'FRA', 5.7],
  ['AUS', 2.8, 'USA', 85, 'ESP', 6.5, 'DEU', 4],
]
