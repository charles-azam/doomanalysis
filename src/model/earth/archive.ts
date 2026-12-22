// Build only. No country downloads the full archive.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { Archive, Snapshot, SeriesBook } from './observations.ts'
export const datasets = ['water', 'land', 'forest', 'wood', 'emissions'] as const
export function loadBook(key: (typeof datasets)[number]): Archive {
  return JSON.parse(gunzipSync(readFileSync('src/data/atlas/earth/' + key + '.json.gz')).toString('utf-8'))
}
export function assetRows(key: (typeof datasets)[number]) {
  const book = loadBook(key)
  const dates: Record<string, Snapshot> = {}
  for (const [id, variables] of Object.entries(book)) {
    for (const [code, years] of Object.entries(variables)) {
      for (const [year, entry] of Object.entries(years)) {
        const annual = (dates[year] ??= {})
        const country = (annual[id] ??= {})
        country[code] = entry
      }
    }
  }
  const both: Record<string, SeriesBook | Snapshot> = { ...book, ...dates }
  return Object.entries(both).map(([row, content]) => ({ params: { key, row }, props: { content } }))
}
