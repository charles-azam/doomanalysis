// Figures read by hand in the US EIA tables linked beside them. The oil and natural gas pages take their bars and their
// sentences from here, so a number is written once. When a new edition comes out, replace the whole table and its date.

/** Million barrels a day of crude oil and petroleum liquids. Table 1 of the page updated on 3 March 2026. */
export const passages = {
  source: 'https://www.eia.gov/international/analysis/special-topics/World_Oil_Transit_Chokepoints',
  years: [2023, 2024],
  straits: [
    ['Malacca', 24, 22.5],
    ['Hormuz', 21.8, 20.7],
    ['Danish straits', 5, 4.9],
    ['Suez & SUMED', 8.8, 4.8],
    ['Bab el-Mandeb', 9.3, 4.1],
    ['Turkish straits', 3.5, 3.6],
    ['Panama', 2.2, 2],
  ] as [name: string, before: number, after: number][],
  /** The way around Africa, a row of the same table. */
  cape: [6.2, 9.3],
}

/** Saudi and UAE pipeline capacity the EIA says could bypass Hormuz in a disruption, million barrels a day. */
export const bypass = [
  { date: 'June 2025', flow: 2.6, source: 'https://www.eia.gov/todayinenergy/detail.php?id=65504' },
  { date: 'March 2026', flow: 4.7, source: passages.source },
]

/** Operable atmospheric crude distillation capacity, barrels per calendar day. Refinery Capacity Report, Table 5. */
export const refining = {
  source: 'https://www.eia.gov/petroleum/refinerycapacity/archive/2026/table5.pdf',
  date: '1 Jan 2026',
  total: 18160493,
  firms: [
    ['Marathon Petroleum', 2986000],
    ['Valero', 2231300],
    ['ExxonMobil', 1967000],
    ['Phillips 66', 1219700],
    ['Chevron', 1060181],
  ] as [name: string, capacity: number][],
}

type Terminal = { operator: string; site: string; rows: number; each: number }
/**
 * US liquefaction trains in commercial operation or commissioning, in the edition released on 1 October 2026.
 * A row of the file is one train or one block of small trains. `each` is its baseload nameplate capacity in million
 * tonnes of LNG a year, the output of a year of normal operation. The peak column is left out: this edition gives 16.22
 * for Corpus Christi Stage 3, and its own note gives seven trains of 1.64, which is 11.5.
 */
export const liquefaction = {
  source: 'https://www.eia.gov/naturalgas/importsexports/liquefactioncapacity/U.S.liquefactioncapacity_2026_Q3.xlsx',
  date: 'Q3 2026',
  terminals: [
    { operator: 'Cheniere', site: 'Sabine Pass', rows: 6, each: 4.5 },
    { operator: 'Cheniere', site: 'Corpus Christi', rows: 3, each: 4.52 },
    { operator: 'Cheniere', site: 'Corpus Christi', rows: 1, each: 10 }, // Stage 3
    { operator: 'Venture Global', site: 'Calcasieu Pass', rows: 2, each: 5 },
    { operator: 'Venture Global', site: 'Plaquemines', rows: 2, each: 9.9 },
    { operator: 'Freeport LNG', site: 'Freeport', rows: 3, each: 5 },
    { operator: 'Sempra', site: 'Cameron', rows: 3, each: 4.5 },
    { operator: 'BHE', site: 'Cove Point', rows: 1, each: 5.25 },
    { operator: 'Golden Pass LNG', site: 'Golden Pass', rows: 1, each: 5.2 }, // QatarEnergy and ExxonMobil
    { operator: 'Kinder Morgan', site: 'Elba Island', rows: 2, each: 1.25 },
  ] as Terminal[],
}

/** One row per operator, the largest first, with the sites it runs and its share of the listed capacity. */
export function operators({ terminals }: { terminals: Terminal[] }) {
  const total = terminals.reduce((sum, t) => sum + t.rows * t.each, 0)
  return [...new Set(terminals.map((t) => t.operator))]
    .map((operator) => {
      const own = terminals.filter((t) => t.operator === operator)
      const capacity = own.reduce((sum, t) => sum + t.rows * t.each, 0)
      return { operator, sites: [...new Set(own.map((t) => t.site))], capacity, share: (100 * capacity) / total }
    })
    .sort((a, b) => b.capacity - a.capacity)
}
