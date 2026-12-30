import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { stamp, stamps } from '../scripts/century/stamp.ts'

const read = <T>(name: string): T => JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as T

test('Every published result was made by the engine and the data of today', () => {
  const now = stamp(), made = stamps()
  const results = ['africa.md', 'ahead.json', 'apart.json', 'behind.json', 'bets.json', 'dangers-tests.json', 'ends.json', 'first-lives.json', 'fresh.json', 'futures.json', 'healing.json', 'heat.json', 'hinges-average', 'hinges.json', 'ifs.json', 'levels-without.json', 'levels.json', 'lucks.json', 'middle.json', 'parts.json', 'published.json', 'recalibrated.json', 'replay.json', 'shares.json', 'shelf.json', 'slope.json', 'spread.json', 'tests.json', 'titles.json', 'weights.json', 'worst.json']
  assert.deepEqual(results.filter((name) => made[name] !== now), [], `made by another engine than ${now}`)
})

test('The share of futures that stop is one number, wherever it is told', () => {
  const futures = read<{ futures: number; living: number[]; ending: string[] }>('futures'), shelf = read<{ futures: number; stopped: number }>('shelf'), lives = read<{ futures: number; stopped: number }>('first-lives'), weights = read<{ futures: number; stopped: number }>('weights')
  const stopped = futures.living.filter((value) => value === 0).length
  assert.deepEqual([shelf.futures, shelf.stopped, lives.futures, lives.stopped], [futures.futures, stopped, futures.futures, stopped])
  assert.ok(Math.abs(weights.stopped - stopped / futures.futures) < 4 * Math.sqrt((stopped / futures.futures) / weights.futures), `${weights.stopped} of the futures of weights.json stop`)
})
