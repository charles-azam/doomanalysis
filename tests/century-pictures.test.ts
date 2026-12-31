import assert from 'node:assert/strict'
import { test } from 'node:test'
import { volumeOf } from '../src/components/century/film.ts'
import { crowdsOf } from '../src/components/century/pictures/tones.ts'
import { coloursIn, reachOf, struckIn } from '../src/components/century/tolls.ts'
import { century } from '../src/model/century/engine.ts'
import { blank, grades } from '../src/model/century/grades.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { tell } from '../src/model/century/telling.ts'

test('the pictures of a century show its people, its dead and its colours as the record has them', () => {
  // Two countries, three years: 80 points, then 60, then the record stops. The second one is at war all along and has 20.
  const bytes = Uint8Array.from([80, 128 + 20, 60, 128 + 20, 127, 127]), pop = [1e9, 2e9, 1.5e9, 2e9, 1e8, 2e8]
  assert.deepEqual(crowdsOf({ bytes: bytes, pop: pop, count: 2, stops: 2027 }), [[1, 0, 0], [0, 0, 0], [0, 1.5, 0.1], [0, 0, 0], [2, 2, 0.2]], 'whoever is left stands where the country stood')
  const at = (year: number, struck: [number, number, number][] = []): string[] => coloursIn({ shades: Uint8Array.from([...bytes.slice(0, 4), 60, 20]), struck: struck, count: 2, year: year, stops: 2028 }).map(({ color }) => color)
  assert.deepEqual(at(2025), [grades[0].color, grades[4].color])
  assert.deepEqual(coloursIn({ shades: bytes, struck: [], count: 2, year: 2025, stops: 2027 }).map(({ war }) => war), [false, true])
  const dark = at(2026, [[1, 0, 400]]), after = at(2027, [[1, 0, 400]])
  assert.ok(dark[0] !== grades[2].color && dark[1] === grades[4].color, 'only the country that is struck goes dark')
  assert.ok(after[0] !== dark[0] && after[0] !== grades[2].color, 'and it lifts over the years after')
  assert.deepEqual(coloursIn({ shades: bytes, struck: [[1, 0, 400]], count: 2, year: 2027, stops: 2027 }).map(({ color, war }) => [color, war]), [[blank, false], [blank, false]], 'from the year in which civilisation ends, every country is black')
  const whole = Uint8Array.from([127, 40])
  assert.equal(coloursIn({ shades: whole, struck: [], count: 2, year: 2025, stops: null })[0].color, blank)
  // Four times the dead, twice the ring; and no ring is wider than the world.
  assert.ok(Math.abs(reachOf({ dead: 4e7 }) / reachOf({ dead: 1e7 }) - 2) < 1e-9 && reachOf({ dead: 9e9 }) < 1)

  const run = century({ setup: loadSetup({ from: 2025 }), seed: 1093, to: 2100 }), volume = volumeOf({ run: run, data: tell({ century: run, words: loadWords() }), words: loadWords() })
  volume.crowds[0].forEach((_, k) => {
    const alive = volume.crowds.reduce((sum, row) => sum + row[k], 0)
    assert.ok(Math.abs(alive - run.world[k].pop / 1e9) < 0.04, `${2025 + k}: ${alive} of ${run.world[k].pop / 1e9} billion`)
  })
  assert.equal(volume.crowds[0].length, (run.stopped ?? 2100) - 2024)
  for (const [, i, lost] of struckIn({ run: run })) assert.ok(i < run.ids.length && lost >= 2 && lost <= 1000)
})

