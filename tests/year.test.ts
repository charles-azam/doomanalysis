import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { chanceBy, expected, faults, fifths, said, scored, together, type Came, type Forecast, type Prediction } from '../src/model/year.ts'

const read = (name: string): string => readFileSync(`src/data/${name}.json`, 'utf8')

/** A made-up prediction. */
const made = ({ id, chance, ...rest }: Partial<Prediction> & { id: string; chance: number }): Prediction => ({
  id: id, topic: 'wars', says: 'It rains in the made-up town of Testing on the last day of the year.', chance: chance, read: [chance, chance], why: 'It often does.', now: 'It is dry.', decides: { title: 'The weather office', url: 'https://example.org/' }, known: 'January 2028',
  others: [], for: [{ fact: 'Clouds came.', publisher: 'The paper', url: 'https://example.org/a', date: '2026-12-30' }], against: [], ...rest,
})

test('predictions made up for the test are counted, scored beside the others and checked', () => {
  const forecast: Forecast = {
    year: 2027, made: '2026-12-31', futures: 10_000, topics: [{ id: 'wars', name: 'Wars' }],
    predictions: [
      made({ id: 'a', chance: 0.9, sim: { chance: 0.5, counts: 'Half of them.' } }), made({ id: 'b', chance: 0.2, sim: { chance: 0.4, counts: 'Fewer.' }, record: { chance: 0.1, says: '1 year in 10', url: 'https://example.org/b' } }),
      made({ id: 'c', chance: 0.25, others: [{ who: 'A panel', chance: 0.2, said: 'the same', date: '2026-12', url: 'https://example.org/c' }, { who: 'Another', chance: 0.4, said: 'the same', date: '2026-11-02', url: 'https://example.org/d' }] }), made({ id: 'd', chance: 0.5 }),
    ],
  }
  assert.deepEqual(faults({ forecast: forecast }), [])
  assert.ok(Math.abs(chanceBy({ of: forecast.predictions[2], side: 'others' })! - 0.3) < 1e-12)
  assert.deepEqual([chanceBy({ of: forecast.predictions[3], side: 'sim' }), chanceBy({ of: forecast.predictions[1], side: 'record' })], [null, 0.1])

  // By hand: a came, b did not. The reading misses by 0.1 and 0.2, the simulation by 0.5 and 0.4.
  const came: Came[] = [{ id: 'a', came: true, on: '2027-03-01', source: { title: 'x', url: 'https://example.org/x' } }, { id: 'b', came: false, on: '2027-12-31', source: { title: 'x', url: 'https://example.org/x' } }]
  const score = scored({ forecast: forecast, came: came, side: 'sim' })!
  assert.deepEqual([score.of, Number(score.side.toFixed(3)), Number(score.reading.toFixed(3))], [2, 0.205, 0.025])
  assert.deepEqual([scored({ forecast: forecast, came: came, side: 'record' })!.of, scored({ forecast: forecast, came: came, side: 'others' })], [1, null], 'only predictions that are decided, and on which that side spoke')
  assert.deepEqual(fifths({ forecast: forecast, came: came }), [{ from: 0.2, said: 0.2, came: 0, of: 1 }, { from: 0.8, said: 0.9, came: 1, of: 1 }])

  // One to nine and even odds meet at one to three.
  assert.ok(Math.abs(together({ read: [0.1, 0.5] }) - 0.25) < 1e-12)
  assert.deepEqual(faults({ forecast: { ...forecast, predictions: [made({ id: 'a', chance: 0.3, read: [0.1, 0.5] })] } }), ['a: the chance is not its two readings taken together'])

  // Ten fair coins give five, and eight times in ten three to seven. Certain ones give no spread.
  assert.deepEqual(expected({ chances: Array.from({ length: 10 }, () => 0.5) }), { middle: 5, low: 3, high: 7 })
  assert.deepEqual(expected({ chances: [1, 1, 0] }), { middle: 2, low: 2, high: 2 })
  assert.deepEqual([0.004, 0.23, 0.996].map(said), ['under 1%', '23%', 'over 99%'])

  const wrong = { ...forecast, predictions: [made({ id: 'a', chance: 1 }), made({ id: 'a', chance: 0.3, topic: 'none', says: 'No full stop', for: [{ fact: 'x', publisher: 'y', url: 'http://plain', date: '2027-01-02' }] })] }
  assert.deepEqual(faults({ forecast: wrong }), ['a: a chance is neither nothing nor certain', 'a: the chance is not its two readings taken together', 'a: twice', 'a: no such subject', 'a: one sentence of 32 words at most', 'a: not an address: http://plain', 'a: not a date before the forecast: 2027-01-02'])
})

test('the forecast of 2027 holds to its rules, and nobody has touched it since it was written', () => {
  const text = read('year-2027'), forecast = JSON.parse(text) as Forecast, came = JSON.parse(read('year-2027-came')) as Came[]
  assert.deepEqual(faults({ forecast: forecast }), [])
  assert.ok(forecast.made < '2027-01-01' && forecast.predictions.length >= 80)
  // What came goes into the other file. A chance changed after the fact would show here.
  assert.equal(createHash('sha256').update(text).digest('hex'), '3f50ebfa9c320e8d0eb750f6db40046d4476e7a32e990d7a5381426bb8259b1d')
  const ids = new Set(forecast.predictions.map(({ id }) => id))
  // The page gives each one in a few words, and five of each subject first.
  const { first, names } = JSON.parse(read('year-2027-names')) as { first: string[]; names: Record<string, string> }, topicOf = new Map(forecast.predictions.map(({ id, topic }) => [id, topic]))
  assert.deepEqual(new Set(Object.keys(names)), ids)
  for (const [id, name] of Object.entries(names)) assert.ok(name.length <= 60 && !/\.$/.test(name), id)
  for (const { id } of forecast.topics) assert.equal(first.filter((of) => topicOf.get(of) === id).length, 5, id)
  assert.equal(new Set(came.map(({ id }) => id)).size, came.length)
  for (const entry of came) assert.ok(ids.has(entry.id) && entry.on >= '2027-01-01' && /^https:\/\//.test(entry.source.url), entry.id)
})
