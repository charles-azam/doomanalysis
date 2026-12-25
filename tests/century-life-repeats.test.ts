import assert from 'node:assert/strict'
import { test } from 'node:test'
import { century } from '../src/model/century/engine.ts'
import { freshLife, lifeOf, sentencesIn, shapesOf, type Life } from '../src/model/century/life.ts'
import { visited } from '../src/model/century/life-places.ts'
import { sentencesOf } from '../src/model/century/life-words.ts'
import { loadOdds } from '../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'

const setup = loadSetup({ from: 2025 }), words = loadWords()
/** A death or an age is a fact of a life, and two lives can share it. */
const fact = /^(Your|One of your|The one) [^.]* (died|was killed|dies|is killed)\b[^.]*\.$|^(He|She|They|You) (was|were) \d+\.$|^You (were|are) \S+\.$|^You die\b|^You were .{0,20}(years old|aged)/
/** The sentences of a life that speak of the reader, and those of its end after the date of it. */
function personal(life: Life): Set<string> {
  const own = [...life.moments.flatMap(({ you, turn }) => [you, turn]), ...life.own.map(({ text }) => text), life.quiet?.text ?? '', life.first.text].flatMap((text) => sentencesOf({ text: text })).filter((text) => /\b(you|your)\b/i.test(text))
  return new Set([...own, ...sentencesOf({ text: life.last.close }).slice(1)].filter((text) => text.split(' ').length > 3 && !fact.test(text)))
}
const scatter = (text: string): number => { let hash = 2166136261; for (let k = 0; k < text.length; k++) hash = Math.imul(hash ^ text.charCodeAt(k), 16777619); return (hash ^ (hash >>> 15)) >>> 0 }

test('two people who type their births on one day hardly ever read the same line about themselves', () => {
  const run = century({ setup: setup, seed: 379, to: 2100 }), said = new Map<string, number>()
  const lives = Array.from({ length: 200 }, (_, k) => ({ iso3: visited[k % visited.length], born: 1940 + (scatter(`${k} ${visited[k % visited.length]}`) % 73) }))
    .map((person) => personal(lifeOf({ person: person, century: run, setup: setup, words: words, odds: loadOdds({ iso3: person.iso3 }) })))
  for (const lines of lives) for (const line of lines) said.set(line, (said.get(line) ?? 0) + 1)
  let pairs = 0, shared = 0, some = 0
  for (const [k, lines] of lives.entries()) for (const others of lives.slice(k + 1)) { const both = [...lines].filter((line) => others.has(line)).length; pairs++; shared += both; some += Number(both > 0) }
  const often = [...said].filter(([, times]) => times > 4).sort((a, b) => b[1] - a[1])
  console.log(`${said.size} lines in ${lives.length} lives, ${often.length} of them in more than 2 of 100 lives; two lives share ${(shared / pairs).toFixed(2)} lines, and ${Math.round((100 * some) / pairs)} pairs in 100 share any`)
  assert.ok(often.length / said.size < 0.04, often.slice(0, 20).map(([line, times]) => `${times} ${line}`).join('\n'))
  assert.ok(often.every(([, times]) => times <= 14), often.slice(0, 5).map(([line, times]) => `${times} ${line}`).join('\n'))
  assert.ok(some / pairs < 0.15 && shared / pairs < 0.2, `${some} of ${pairs} pairs, ${shared} lines`)
})

test('ten futures for one birth hold no line twice', () => {
  const births = { FRA: 1988, COL: 2001, NGA: 1988, IND: 1991, USA: 1970, CHN: 1990, MAR: 1995, POL: 1985, JPN: 1975, BRA: 1995 }, seeds = [379, 5176, 1483, 2444, 242, 5540, 900, 3127, 7777, 9001]
  const runs = seeds.map((seed) => century({ setup: setup, seed: seed, to: 2100 })), twice: string[] = []
  for (const [iso3, born] of Object.entries(births)) {
    const known = new Set<string>(), met = new Set<string>(), odds = loadOdds({ iso3: iso3 })
    for (const [k, run] of runs.entries()) {
      const life = freshLife({ person: { born: born, iso3: iso3 }, century: run, setup: setup, words: words, odds: odds, seen: { lives: k, has: (text) => known.has(text) } })
      const lines = new Set([...sentencesIn({ life: life }), ...sentencesOf({ text: life.last.close })].filter((text) => text.split(' ').length > 3 && !fact.test(text)))
      for (const line of lines) if (met.has(line)) twice.push(`${iso3}: ${line}`); else met.add(line)
      // What the browser keeps of a life that was read.
      for (const line of [...sentencesIn({ life: life }), ...shapesOf({ life: life })]) known.add(line)
    }
  }
  // Two lines in the hundred lives may tell the same fact in the same words.
  assert.ok(twice.length <= 2, twice.join('\n'))
})
