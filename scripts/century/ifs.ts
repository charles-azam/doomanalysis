import { writeFileSync } from 'node:fs'
import { hingesOf, type Hinge } from '../../src/model/century/hinge.ts'
import { loadSetup, loadWords } from '../../src/model/century/load.ts'
import { writtenBooks } from '../../src/model/century/published.ts'
import { cited } from '../../src/model/century/telling.ts'
import { stamped } from './stamp.ts'

/**
 * The moments each written history turns on: its weightiest events are taken out one at a time, and the century runs again without them. Only events the book
 * tells are kept: nobody misses one they have not read of. The marks of the books must therefore fit the engine first. The five
 * that move the most lives come first, then those that move the life score. What moves less than a million lives and two tenths of a point is left out,
 * and so is an event whose absence leaves the same century as that of another one: of the two, the later one stays, which killed.
 * Writes src/data/century/ifs.json, by the number of the future. node --experimental-strip-types scripts/century/ifs.ts
 */
const setup = loadSetup({ from: 2025 }), words = loadWords()
/** The lives an event moves, in whole millions: the dead, or else the people alive at the end. */
const livesOf = ({ spared = 0, alive = 0 }: Hinge): number => { const most = Math.abs(spared) >= 1e6 ? spared : alive; return Math.round(Math.abs(most) / 1e6) }
const alike = (a: Hinge, b: Hinge): boolean => a.year === b.year && Math.abs(a.change - b.change) < 0.02 && Math.abs((a.spared ?? 0) - (b.spared ?? 0)) <= 0.01 * Math.abs(a.spared ?? 0)
const ifs = Object.fromEntries(writtenBooks().map((book) => {
  const told = new Set(cited({ book: book }))
  const all = hingesOf({ setup: setup, words: words, seed: book.seed, most: 40 }).filter((hinge) => told.has(hinge.n))
  const kept = all.filter((hinge) => (livesOf(hinge) >= 1 || Math.abs(hinge.change) >= 0.2) && !all.some((other) => other.n > hinge.n && alike(hinge, other)))
  return [book.seed, kept.sort((a, b) => livesOf(b) - livesOf(a) || Math.abs(b.change) - Math.abs(a.change)).slice(0, 5).map((hinge) => ({ ...hinge, change: Math.round(100 * hinge.change) / 100 }))]
}))
writeFileSync('src/data/century/ifs.json', `${JSON.stringify(ifs)}\n`)
stamped({ results: ['ifs.json'] })
for (const [seed, hinges] of Object.entries(ifs)) console.log(seed, hinges.map((hinge) => `${hinge.year} ${hinge.label}: ${((hinge.spared ?? 0) / 1e6).toFixed(1)} m fewer killed, ${((hinge.alive ?? 0) / 1e6).toFixed(1)} m more alive, ${hinge.change.toFixed(1)}`).join(' · '))
