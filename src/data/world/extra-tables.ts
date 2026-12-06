import type { TableSpec } from '../../model/tables.ts'

/**
 * Tables of companies that no chain quotes row by row: pointers to Wikipedia tables at a pinned revision, read whole
 * by `npm run tables`. Nothing here is a figure; the figures are the rows of the tables.
 */
export const extraTables: TableSpec[] = [
  {
    id: 'compute-foundries',
    boxes: ['compute/fabrication', 'robots/computer'],
    title: 'Chip foundries',
    line: 'Share of the revenue of the ten largest foundries, fourth quarter of 2023',
    source: { article: 'Foundry model', revision: 1386675317, date: '2026-11-19' },
    header: 'Rank | Company | Foundry type | Country/Territory of origin | Revenue (million USD)',
    after: '=== 2023 ===',
    form: 'table',
    name: 1,
    place: 3,
    value: 4,
    total: 'sum',
    unit: 'million US$ of revenue',
  },
  {
    id: 'compute-fabs',
    boxes: ['compute/fabrication'],
    title: 'Chip plants',
    line: 'Share of the open chip plants that Wikipedia lists, by country',
    source: { article: 'List of semiconductor fabrication plants', revision: 1386177784, date: '2026-11-17' },
    header: 'Company | Plant name | Plant location | Plant cost (in US$ billions) | Started production | Wafer size (mm) | Process technology node (nm) | Production capacity (Wafers/Month) | Technology / products',
    form: 'table',
    name: 2,
    value: 'count',
    total: 'sum',
    unit: 'plants',
  },
  {
    id: 'compute-dram',
    boxes: ['compute/memory'],
    title: 'Memory chip makers',
    line: 'Share of DRAM revenue, first quarter of 2026',
    source: { article: 'List of DRAM manufacturers', revision: 1361130517, date: '2026-06-25' },
    header: '== Largest DRAM manufacturers ==',
    form: 'list',
    name: 0,
    value: 0,
    total: 100,
    unit: '% of revenue',
    placesFrom: { header: 'Name | Based in | Type | CommodityDRAM | Low-powerDRAM | Graphics /HBM DRAM | Notes', name: 0, place: 1 },
  },
  {
    id: 'compute-hbm',
    boxes: ['compute/hbm'],
    title: 'AI memory (HBM) makers',
    line: 'Share of HBM revenue, first quarter of 2026',
    source: { article: 'List of DRAM manufacturers', revision: 1361130517, date: '2026-06-25' },
    header: '== Largest HBM manufacturers ==',
    form: 'list',
    name: 0,
    value: 0,
    total: 100,
    unit: '% of revenue',
    placesFrom: { header: 'Name | Based in | Type | CommodityDRAM | Low-powerDRAM | Graphics /HBM DRAM | Notes', name: 0, place: 1 },
  },
]
