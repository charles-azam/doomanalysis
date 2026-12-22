import { readFileSync } from 'node:fs'
import { datasets, loadBook } from '../../../model/earth/archive.ts'
import { emissionLink, carbonSource } from '../../../model/earth/carbon.ts'
import { assessment, forestry } from '../../../model/earth/forests.ts'
import { landSource } from '../../../model/earth/land.ts'
import type { Edition } from '../../../model/earth/observations.ts'
import { waterData } from '../../../model/earth/water.ts'

type Book = (typeof datasets)[number]
const base = 'https://doomanalysis.com/atlas/earth/'
const sources = { land: landSource, water: waterData, forest: assessment, wood: forestry }

function dictionary({ key }: { key: Book }) {
  const { flags, original, variables }: Edition = JSON.parse(
    readFileSync('src/data/atlas/earth/' + key + '.json', 'utf8'),
  )
  const book = loadBook(key)
  const series = Object.fromEntries(
    Object.entries(variables).map(([code, [name, unit, firstYear, lastYear, reportingAreas, observations]]) => {
      const byYear: Record<string, number> = {}
      for (const country of Object.values(book)) {
        for (const year of Object.keys(country[code] ?? {})) byYear[year] = (byYear[year] ?? 0) + 1
      }
      const source = key === 'emissions' ? emissionLink(code) : sources[key]
      const inputs = key === 'emissions' && code === 'gap' ? [source, carbonSource.fossil] : [source]
      return [code, { name, unit, firstYear, lastYear, reportingAreas, observations, byYear, sources: inputs }]
    }),
  )
  return {
    areaFile: base + key + '/{area}.json',
    yearFile: base + key + '/{year}.json',
    areas: original,
    flags,
    series,
  }
}

export function GET() {
  const content = {
    guide: base + 'readme.txt',
    areaFile: 'Replace {area} with a code from areas. Look up [variable code][year] to get [value, flag].',
    yearFile: 'Replace {year} with a year from byYear. Look up [area][variable code] to get [value, flag].',
    coverage:
      'byYear counts reporting areas with a stored value, including zero, estimates and derived values. Missing keys mean unavailable. A flag can specify a joint reporting area.',
    units: 'The series give file units. The maps may rescale values or combine several series.',
    books: Object.fromEntries(datasets.map((key) => [key, dictionary({ key })])),
  }
  return new Response(JSON.stringify(content), { headers: { 'Content-Type': 'application/json' } })
}
