import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { problems, type Dossier } from '../../src/model/century/dossier.ts'

/**
 * Checks country files: node --experimental-strip-types scripts/century/check.ts COL FRA   (or none for all)
 *   --links   also opens every source and reports the addresses that do not answer
 */
const dir = join(resolve(import.meta.dirname, '../..'), 'src/data/century/countries')
const names = process.argv.slice(2).filter((name) => !name.startsWith('--'))
const codes = names.length > 0 ? names : readdirSync(dir).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, 3))
const agent = 'Mozilla/5.0 (compatible; doom-analysis-build/0.5; +https://doomanalysis.com)'
let bad = 0
for (const iso3 of codes) {
  const path = join(dir, `${iso3}.json`)
  if (!existsSync(path)) {
    console.log(`${iso3}: no file`)
    bad++
    continue
  }
  let dossier: Dossier
  try {
    dossier = JSON.parse(readFileSync(path, 'utf8')) as Dossier
  } catch (error) {
    console.log(`${iso3}: not valid JSON (${(error as Error).message})`)
    bad++
    continue
  }
  const found = problems({ dossier: dossier, iso3: iso3 })
  if (process.argv.includes('--links')) {
    const answers = await Promise.all(
      dossier.sources.map(async (source, at) => {
        try {
          const response = await fetch(source.url, { headers: { 'User-Agent': agent }, redirect: 'follow', signal: AbortSignal.timeout(20_000) })
          void response.body?.cancel()
          return response.status === 404 || response.status === 410 ? `source ${at} is gone (${response.status}): ${source.url}` : null
        } catch {
          return `source ${at} did not answer: ${source.url}`
        }
      }),
    )
    found.push(...answers.filter((answer): answer is string => answer !== null))
  }
  if (found.length > 0) bad++
  console.log(`${iso3}: ${found.length === 0 ? `ok · ${dossier.actors.length} actors, ${dossier.divides.length} divides, ${dossier.threads.length} threads, ${dossier.sources.length} sources` : `${found.length} problems`}`)
  for (const problem of found.slice(0, 40)) console.log(`  - ${problem}`)
}
process.exit(bad > 0 ? 1 : 0)
