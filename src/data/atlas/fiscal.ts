import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { FiscalData } from '../../model/fiscal.ts'
export const { countries, releases } = JSON.parse(
  gunzipSync(readFileSync('src/data/atlas/fiscal.json.gz')).toString(),
) as {
  countries: Record<string, FiscalData>
  releases: Record<string, string>
}
