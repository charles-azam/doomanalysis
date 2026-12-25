import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { century } from '../src/model/century/engine.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { reasonOf, whyFight } from '../src/model/century/why-fight.ts'

const setup = loadSetup({ from: 2025 }), words = loadWords()
const pairs = new Set(Object.entries(setup.casts).flatMap(([iso3, cast]) => cast.rivals.map((rival) => [iso3, rival.iso3].sort().join('-'))))

test('every quarrel of the country files says what it is over, in words that stand behind “over”', () => {
  // Beside the quarrels of the country files stand those over islands and waters, from the list of claims.
  const over = new Set(Object.keys(words.over ?? {})), claimed = new Set((JSON.parse(readFileSync('src/data/century/claims.json', 'utf8')) as { rows: { pair: string }[] }).rows.map(({ pair }) => pair))
  assert.deepEqual([...pairs].filter((pair) => !over.has(pair)), [])
  assert.deepEqual([...over].filter((pair) => !pairs.has(pair) && !claimed.has(pair)), [])
  for (const [pair, over] of Object.entries(words.over ?? {})) assert.match(over, /^[^.;:]{3,95}$/, pair)
})

test('nearly every fight between two states has one sentence that says why, true to the record of its run', () => {
  let fights = 0, silent = 0
  for (const seed of [3, 9, 41, 64, 75, 242, 379, 5176]) {
    const run = century({ seed: seed, setup: setup, to: 2100 })
    for (const event of run.events) {
      if (event.type !== 'clash' && event.type !== 'interstate-war' && event.type !== 'interstate-rise') continue
      const why = whyFight({ run: run, event: event, setup: setup, words: words }), where = `future ${seed}, ${event.year}, ${event.places.join('-')}: ${why?.text}`
      fights++
      if (why === null) { silent++; continue }
      assert.match(why.text, /^[A-ZÀ-Þ][^{}]*\.$/, where)
      assert.doesNotMatch(why.text.slice(0, -1), /\. |undefined|null|NaN|\b[A-Z]{3}-[A-Z]{3}\b/, `one sentence, no code: ${where}`)
      if (why.of !== undefined) assert.ok(run.events[why.of].year <= event.year, `rests on something later: ${where}`)
      for (const [year] of why.text.matchAll(/\b20[2-9]\d\b|\b2100\b/g)) assert.ok(Number(year) <= event.year, `names a later year: ${where}`)
      if (why.kind === 'ally') assert.ok(why.text.includes(words.names[event.about ?? '']), where)
    }
  }
  assert.ok(silent / fights < 0.03, `${silent} of ${fights} fights have no reason`)
})

test('the reason that the engine gives comes before the one read from the causes', () => {
  const run = century({ seed: 379, setup: setup, to: 2060 }), event = run.events.find((one) => one.type === 'clash')
  assert.ok(event)
  assert.deepEqual(reasonOf({ run: run, event: { ...event, reason: { kind: 'border' } }, setup: setup }), { kind: 'border' })
})
