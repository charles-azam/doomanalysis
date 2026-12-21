import { readFileSync } from 'node:fs'
import { boem } from '../../../../model/resources/offshore.ts'
import { fuelSources as sources, seriesId } from '../../../../model/resources/fuels.ts'

const publications = {
  basins: {
    source: 'USGS DS 69-FF · 2012 world conventional resource assessment',
    url: sources.province,
    grid: 'Gzip · WGS84 4320 × 2160 · unsigned 16-bit little-endian · row-major, first cell at NW · 65535 missing. Each grid code indexes cells, each member indexes areas. Non-associated gas grid masks units without an estimate.',
    oil: 'Oil in oil fields · million barrels',
    gas: 'Gas in gas fields · billion cubic feet',
    associated: 'Gas in oil fields · billion cubic feet',
    distribution: 'F95, F50, F5, mean. Empty array means missing. Values are risked.',
    minimum: 'Minimum field size in million barrels of oil equivalent',
    pin: 'Longitude, latitude · one cell within the unit',
  },
  boem: {
    source:
      'BOEM National Assessment 2026, tables 7–8, 10–11, 13–14 and 16–17. Technical assessment as of 1 January 2024.',
    url: boem.report,
    boundaries: 'BOEM planning areas simplified for display. Shape order follows D3 spherical winding conventions.',
    geography: boem.gis,
    pairs:
      'Oil dollars per barrel, gas dollars per thousand cubic feet. Pair each oil value with the gas value at the same index, using alaska for Alaska and gas for the rest.',
    scope: 'Area rows only where group is false. Regional totals overlap the areas they contain.',
    units:
      'Oil in billion barrels, gas in trillion cubic feet. Technical means and F95/F5 as low/high. Economic means at the five published price pairs.',
  },
  hydrocarbons: {
    eia: {
      source: sources.international,
      seriesId,
      startYear: 1980,
      endYear: 2025,
      oil: 'Million bbl/day including lease condensate',
      gas: 'Billion cubic metres per year of dry natural gas',
      coal: 'Million metric tonnes per year. Coal types and coal reserves are 2025 only in million metric tonnes.',
    },
    shale: {
      source: sources.shale,
      oil: 'Billion barrels · unproved tight oil',
      gas: 'Trillion cubic feet · unproved wet shale gas',
    },
    dallas: {
      source: sources.prices,
      years: '2016–26, Q1',
      unit: 'WTI USD per barrel. Survey mean for operating an existing well or profitably drilling a new well.',
    },
  },
  norway: {
    source:
      'Adapted from Norwegian Offshore Directorate FactPages, Norwegian share, 31 December 2025 field accounts · NLOD',
    license: sources.nlod,
    url: sources.fields,
    pin: 'Discovery well, longitude and latitude in WGS84 (converted from ED50) where available · water depth in metres',
    oil: 'In place, million standard m³',
    liquids: 'Associated liquids in place, million standard m³',
    capital: 'Sum of historical investment through 2024, million nominal NOK',
    plan: 'Expected investment from 2025, million 2025 NOK',
    accounts: [
      'year',
      'oil sales volume',
      'gas sales volume',
      'produced water',
      'original recoverable oil',
      'remaining oil',
      'original recoverable gas',
      'remaining gas',
    ],
    units:
      'Oil and water in million standard m³. Natural gas in billion standard m³. Annual net volumes can include small negative corrections.',
  },
}
export function getStaticPaths() {
  return Object.keys(publications).map((data) => ({ params: { data } }))
}
export function GET({ params }: { params: { data: keyof typeof publications } }) {
  const key = params.data
  if (!Object.hasOwn(publications, key)) return new Response(null, { status: 404 })
  const data = JSON.parse(readFileSync('src/data/atlas/resources/' + key + '.json', 'utf8')) as unknown
  return Response.json({ metadata: publications[key], data })
}
