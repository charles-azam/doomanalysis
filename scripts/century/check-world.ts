import { readFileSync } from 'node:fs'
import { basename } from 'node:path'
import { worldProblems } from '../../src/model/century/world-files.ts'

/** Checks world files: node --experimental-strip-types scripts/century/check-world.ts src/data/century/world/technology-energy.json … (the name starts with its kind) */
let bad = 0
for (const path of process.argv.slice(2)) {
  const kind = basename(path).replace(/[-.].*$/, '') as Parameters<typeof worldProblems>[0]['kind']
  const entries = JSON.parse(readFileSync(path, 'utf8')) as unknown[]
  const found = worldProblems({ kind: kind, entries: entries })
  if (found.length > 0) bad++
  console.log(`${path}: ${entries.length} entries, ${found.length} problems`)
  for (const problem of found.slice(0, 30)) console.log(`  - ${problem}`)
}
process.exit(bad > 0 ? 1 : 0)
