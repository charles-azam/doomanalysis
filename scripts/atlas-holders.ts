import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { atlasCategories, type AtlasSource } from '../src/model/atlas.ts'
import { chainIds, type Chain } from '../src/model/chain.ts'
import { subjectAt } from '../src/model/subjects.ts'
import type { WorldTable } from '../src/model/tables.ts'
import type { MapPlace } from '../src/model/world.ts'

/**
 * Who controls each link of the supply chains, by subject page. Every ranking comes from a Wikipedia table or from
 * sentences pinned to a revision (`src/data/chains/`, `src/data/world/tables.json`). Each category that
 * `atlasCategories` returns is either moved to one page or dropped below, and the script stops on one without a decision.
 * Usage: node --experimental-strip-types scripts/atlas-holders.ts
 */

export type HolderRow = {
  country: string | null
  /** The company, where the holder is one. */
  company: string | null
  /** Share of what `measure` names, 0 to 1. Null where Wikipedia names the holder without a share. */
  share: number | null
  /** The figure behind the share in `unit`, where a table gives one. */
  value: number | null
}
export type Ranking = { title: string; measure: string; unit: string | null; rows: HolderRow[]; sources: AtlasSource[] }

/** `companies` leaves out the countries of a box that mixes both, and `measure` then says what the companies' shares are of. */
export type Move = { key: string; title: string; companies?: { measure: string } }
/** The rankings of each page, in the order shown. */
export type Moves = Record<string, Move[]>
/** The reason, then the categories dropped for it. */
export type Drops = Record<string, string[]>

const mostRows = 12

export const moves: Moves = {
  '/industries/defense/': [
    { key: 'war-nuclear_great', title: 'Who holds the nuclear warheads' },
    { key: 'war-deployed', title: 'Whose warheads are deployed' },
  ],
  '/industries/semiconductors/': [
    { key: 'compute-euv', title: 'Who builds EUV lithography machines' },
    { key: 'compute-fabrication', title: 'Who makes the most advanced chips', companies: { measure: 'Most advanced generation of chips, early 2020s (TSMC: over 90%)' } },
    { key: 'compute-fabs', title: 'Where the chip plants are' },
  ],
  '/industries/nuclear/': [{ key: 'energy-enrichment', title: 'Who enriches uranium' }],
  '/industries/critical-minerals/': [
    { key: 'robots-magnets', title: 'Who makes neodymium magnets' },
    { key: 'materials-silicon', title: 'Who makes silicon metal' },
    { key: 'materials-germanium', title: 'Who refines germanium' },
    { key: 'materials-indium', title: 'Who produces indium' },
    { key: 'materials-helium', title: 'Who produces helium' },
    { key: 'materials-zinc', title: 'Who smelts zinc' },
  ],
  '/industries/fertilizers/': [{ key: 'energy-fertiliser', title: 'Who makes ammonia' }],
}

const oneHolder = 'one holder only'
export const drops: Drops = {
  [oneHolder]: [
    'compute-gallium', 'compute-polysilicon', 'compute-process_chemicals', 'compute-accelerators', 'compute-quartz', 'compute-data_centres', 'compute-capital', 'compute-neon', 'compute-grid_equipment',
    'robots-dysprosium', 'robots-rare_earths', 'robots-graphite', 'robots-computer', 'robots-sensors', 'robots-reducers',
    'energy-storage', 'energy-hormuz', 'energy-wafers', 'energy-solar',
    'materials-gallium', 'materials-magnets', 'materials-ree_refining', 'materials-polysilicon', 'materials-graphite_anodes', 'materials-cathodes', 'materials-tungsten', 'materials-lithium_refining', 'materials-quartz', 'materials-cobalt_refining', 'materials-hormuz',
    'ai-compute', 'ai-self_improvement', 'ai-robots',
    'nature-winter', 'nature-grid', 'nature-eruptions',
  ],
  'names without shares, so no ranking': ['robots-software', 'energy-fusion', 'materials-sulfur', 'climate-harvests', 'pandemics-livestock', 'pandemics-travel', 'ai-agents', 'ai-training', 'ai-laboratories', 'ai-weapons', 'ai-safety_research'],
  'one share, the other holders named for something else': ['pandemics-labs', 'ai-capability'],
  'three products under one title': ['compute-packaging'],
  'the largest maker has no share, and the other is from 2013': ['compute-wafers'],
  'one forest split by borders, no link of a supply chain': ['climate-amazon'],
  'two sites of one stock each: the 50% is our count': ['pandemics-engineered'],
  'a hazard or its harm, nothing people make or run': [
    'climate-heat', 'climate-sea_level', 'climate-ice_sheets', 'war-civil', 'pandemics-leaks', 'pandemics-watch', 'ai-misaligned_goals',
    'nature-supervolcanoes', 'nature-el_nino', 'nature-floods_storms', 'nature-earthquakes', 'nature-tsunamis',
  ],
  'the same sentence as energy-fertiliser, with one country less': ['materials-ammonia'],
  'semiconductors has it from TrendForce, 2026': ['compute-foundries', 'compute-dram'],
  'semiconductors has this very table': ['compute-hbm'],
  'electricity has it from the UN': ['compute-electricity'],
  'planet/energy has it from IRENA': ['energy-hydro'],
  'wind has it from IRENA': ['energy-wind'],
  'nuclear has it from the UN and USGS': ['energy-nuclear', 'energy-uranium'],
  'oil, natural-gas and coal have it from the UN': ['energy-oil', 'energy-gas', 'energy-coal', 'climate-coal'],
  'steel has it from worldsteel and USGS': ['materials-steel', 'materials-iron_ore'],
  'copper has it from USGS': ['energy-copper', 'materials-copper_refining'],
  'aluminium has it from USGS': ['energy-aluminium', 'robots-structure', 'materials-alumina', 'materials-bauxite'],
  'cement has it from USGS': ['materials-cement'],
  'critical-minerals has it from USGS': ['robots-cobalt', 'materials-cobalt_mine', 'robots-nickel', 'materials-nickel', 'materials-lithium_mine', 'materials-graphite', 'materials-ree_mine'],
  'planet/minerals has it from USGS': ['materials-pgm', 'materials-phosphate', 'materials-phosphate_reserves'],
  'fertilizers has it from FAO': ['materials-potash'],
  'batteries has it from the IEA and SNE Research': ['robots-battery'],
  'automotive has it from OICA': ['robots-factories'],
  'robotics has the makers from their own reports': ['robots-assembly'],
  'medicine has it from the WHO': ['pandemics-vaccines'],
  'defense has it from SIPRI': ['war-military_spending', 'war-taiwan'],
  'agriculture has it from the World Bank': ['materials-land'],
  'water has this very table': ['materials-water'],
  'planet/forests has it by country': ['pandemics-wild'],
  'planet/emissions has it from the Global Carbon Budget': ['climate-emissions'],
  'societies/migration has it from IDMC': ['war-displaced'],
}

const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

/** The rankings of each page. Throws on a category without a decision, a decision without a category, a page that is in no subject, or a ranking of fewer than two holders. */
export function holderPages({ chains, tables, placeOf, moves, drops }: { chains: Chain[]; tables: WorldTable[]; placeOf: (iso3: string) => MapPlace | undefined; moves: Moves; drops: Drops }): Record<string, Ranking[]> {
  const moved = Object.values(moves).flat()
  const companiesOnly = new Set(moved.flatMap((move) => (move.companies === undefined ? [] : [move.key])))
  const chosen = chains.map((chain): Chain => ({ ...chain, nodes: chain.nodes.map((node) => (companiesOnly.has(`${chain.id}-${node.id}`) ? { ...node, holders: node.holders.filter((holder) => holder.who !== undefined) } : node)) }))
  const nameOf = new Map<string, string>()
  const categories = atlasCategories({
    chains: chosen,
    tables: tables,
    placeOf: (iso3) => {
      const place = placeOf(iso3)
      if (place !== undefined) nameOf.set(place.numeric, place.name)
      return place
    },
  })
  const keys = categories.map((category) => category.key), decided = [...moved.map((move) => move.key), ...Object.values(drops).flat()]
  const problems = [
    ...keys.filter((key) => !decided.includes(key)).map((key) => `${key} has no decision`),
    ...decided.filter((key) => !keys.includes(key)).map((key) => `${key} is no category`),
    ...decided.filter((key, index) => decided.indexOf(key) !== index).map((key) => `${key} is decided twice`),
    ...Object.keys(moves).filter((page) => subjectAt({ path: page })?.page.href !== page).map((page) => `${page} is no page of a subject`),
  ]
  if (problems.length > 0) throw new Error(problems.join('\n'))

  const byKey = new Map(categories.map((category) => [category.key, category]))
  const ranking = ({ move }: { move: Move }): Ranking[] => {
    const category = byKey.get(move.key)
    if (category === undefined) return []
    // A holder whose figure is zero holds nothing.
    const rows = category.rows.filter((row) => row.share !== 0).slice(0, mostRows).map((row): HolderRow => {
      const company = row.country !== null || (row.numeric === null && category.companies) ? row.name : null
      // Tables spell countries their own way ("Russian Federation"), the site one way.
      const country = company !== null ? row.country : ((row.numeric === null ? undefined : nameOf.get(row.numeric)) ?? row.name)
      return { country: country, company: company, share: row.share === null ? null : Number(row.share.toPrecision(4)), value: row.value }
    })
    if (rows.length < 2) throw new Error(`${move.key} has fewer than two holders`)
    return [{ title: move.title, measure: move.companies?.measure ?? capital(category.line.replace(/^Share of (the )?/, '')), unit: category.unit === '' ? null : category.unit, rows: rows, sources: category.sources }]
  }
  return Object.fromEntries(Object.entries(moves).map(([page, list]) => [page, list.flatMap((move) => ranking({ move: move }))]))
}

const data = resolve(import.meta.dirname, '..', 'src', 'data')
const readJson = <T>({ file }: { file: string }): T => JSON.parse(readFileSync(resolve(data, file), 'utf8')) as T

export const holdersFile = resolve(data, 'atlas', 'holders.json')

/** The whole file as text, from the chains and the tables in the repository. */
export function holdersText(): string {
  const places = new Map(readJson<{ rows: { id: string; numeric: string; name: string; point: [number, number] }[] }>({ file: 'atlas/observations.json' }).rows.map((row) => [row.id, { iso3: row.id, numeric: row.numeric, name: row.name, point: row.point }]))
  const pages = holderPages({
    chains: chainIds.map((id) => readJson<Chain>({ file: `chains/${id}.json` })),
    tables: readJson<{ tables: WorldTable[] }>({ file: 'world/tables.json' }).tables,
    placeOf: (iso3) => places.get(iso3),
    moves: moves,
    drops: drops,
  })
  return `${JSON.stringify(pages, null, 1)}\n`
}

if (import.meta.main) {
  const text = holdersText()
  writeFileSync(holdersFile, text)
  for (const [page, rankings] of Object.entries(JSON.parse(text) as Record<string, Ranking[]>)) for (const ranking of rankings) console.log(`${page} ${ranking.title} · ${ranking.measure}\n  ${ranking.rows.map((row) => `${row.company ?? row.country} ${row.share === null ? '–' : `${(row.share * 100).toFixed(1)}%`}`).join(', ')}`)
  for (const [why, keys] of Object.entries(drops)) console.log(`dropped ${keys.length}: ${why}`)
  console.log(`${Object.values(moves).flat().length} moved, ${Object.values(drops).flat().length} dropped`)
}
