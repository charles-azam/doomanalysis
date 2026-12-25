/** Checks the sentences written for each country: `node --experimental-strip-types scripts/century/check-telling.ts COL FRA`, or `general`, `world` or `called-off`, or nothing for all. */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import type { Dossier } from '../../src/model/century/dossier.ts'
import { generalFaults, tellingFaults, worldFaults, type General, type Telling, type WorldTelling } from '../../src/model/century/local.ts'

const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(`../../src/data/century/${path}`, import.meta.url), 'utf8')) as T
const has = (path: string): boolean => existsSync(new URL(`../../src/data/century/${path}`, import.meta.url))
const asked = process.argv.slice(2)
const all = readdirSync(new URL('../../src/data/century/countries', import.meta.url)).filter((file) => file.endsWith('.json')).map((file) => file.slice(0, 3))
let faults = 0
for (const name of asked.length > 0 ? asked : [...all, 'general', 'world', 'called-off']) {
  if (!has(`telling/${name}.json`)) { console.log(`${name}: not written`); faults++; continue }
  const found = name === 'general' ? generalFaults({ general: read<General>('telling/general.json') })
    : name === 'called-off' ? worldFaults({ told: read<WorldTelling>('telling/called-off.json'), ids: readdirSync(new URL('../../src/data/century/world', import.meta.url)).filter((file) => file.startsWith('scheduled')).flatMap((file) => read<{ id: string; certainty: string }[]>(`world/${file}`).filter((entry) => entry.certainty !== 'sky').map((entry) => entry.id)) })
    : name === 'world' ? worldFaults({ told: read<WorldTelling>('telling/world.json'), ids: readdirSync(new URL('../../src/data/century/world', import.meta.url)).filter((file) => /^(technology|hazards|scheduled)/.test(file)).flatMap((file) => read<{ id: string }[]>(`world/${file}`).map((entry) => entry.id)) })
      : tellingFaults({ telling: read<Telling>(`telling/${name}.json`), dossier: read<Dossier>(`countries/${name}.json`) })
  faults += found.length
  console.log(`${name}: ${found.length === 0 ? 'clean' : `${found.length} faults\n  ${found.join('\n  ')}`}`)
}
process.exitCode = faults > 0 ? 1 : 0
