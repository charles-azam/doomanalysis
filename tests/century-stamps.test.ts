import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { stamp, stamps, type Made } from '../scripts/century/stamp.ts'

const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as T

test('Every published result was made by the engine and the data of today', () => {
  const made = stamps(), ahead = ['africa.md', 'ahead.json', 'ai.json', 'behind.json', 'bets.json', 'dangers-tests.json', 'ends.json', 'first-lives.json', 'futures.json', 'healing.json', 'heat.json', 'hinges-average', 'hinges.json', 'ifs.json', 'levels-without.json', 'levels.json', 'lucks.json', 'middle.json', 'parts.json', 'shares.json', 'shelf.json', 'slope.json', 'spread.json', 'tests.json', 'titles.json', 'weights.json', 'worst.json']
  // The futures by which growth was set draw the year of AI, and what started in the past knows no assumption on AI.
  const results: Record<Made, string[]> = { ahead: ahead, drawn: ['apart.json', 'middle-drawn.json'], past: ['fresh.json', 'published.json', 'recalibrated.json', 'replay.json'] }
  for (const kind of ['ahead', 'drawn', 'past'] as const) { const now = stamp({ of: kind }); assert.deepEqual(results[kind].filter((name) => made[name] !== now), [], `made by another engine than ${now}`) }
  assert.deepEqual(Object.keys(made).filter((name) => !Object.values(results).flat().includes(name)), [], 'every stamped file is checked')
})

test('The share of futures that stop is one number, wherever it is told', () => {
  const futures = read<{ futures: number; living: number[]; ending: string[] }>('futures'), shelf = read<{ futures: number; stopped: number }>('shelf'), lives = read<{ futures: number; stopped: number }>('first-lives'), weights = read<{ futures: number; stopped: number }>('weights')
  const stopped = futures.living.filter((value) => value === 0).length
  assert.deepEqual([shelf.futures, shelf.stopped, lives.futures, lives.stopped], [futures.futures, stopped, futures.futures, stopped])
  assert.ok(Math.abs(weights.stopped - stopped / futures.futures) < 4 * Math.sqrt((stopped / futures.futures) / weights.futures), `${weights.stopped} of the futures of weights.json stop`)
})
