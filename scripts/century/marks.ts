import { writeFileSync } from 'node:fs'
import { claimsOf } from '../../src/model/century/subject.ts'
import type { Counter } from './counter.ts'

/**
 * In how many futures each claim about a century holds (src/model/century/subject.ts): that two states went to war, that a country had an uprising, that an epidemic killed a billion people.
 * One of them stands under the title of a told history, with this count behind it. What came in fewer than one future in two hundred is left out, and the page says “fewer than 1 of 100”.
 * pass.ts runs it on the first 2,000 futures, for finding the claims takes longer than playing the future. Writes src/data/century/telling/shares.json.
 */
const rare = 0.005, most = 2000
export const marks: Counter<Map<string, number>> = {
  needs: (futures) => ({ severe: Math.min(most, futures) }),
  open: () => {
    const times = new Map<string, number>()
    return { start: () => ({ run }) => { for (const id of new Set(claimsOf({ century: run }).map((claim) => claim.id))) times.set(id, (times.get(id) ?? 0) + 1) }, part: () => times }
  },
  write: ({ parts, futures: asked, folder }) => {
    const futures = Math.min(most, asked), times = new Map<string, number>()
    for (const part of parts) for (const [id, count] of part) times.set(id, (times.get(id) ?? 0) + count)
    const claims = Object.fromEntries([...times].filter(([, count]) => count / futures >= rare).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, count]) => [id, Number((count / futures).toFixed(4))]))
    writeFileSync(`${folder}/telling/shares.json`, `{\n "futures": ${futures},\n "claims": ${JSON.stringify(claims)}\n}\n`)
    return ['shares.json']
  },
}
