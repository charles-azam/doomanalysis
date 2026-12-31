import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import endsFile from '../src/data/century/ends.json' with { type: 'json' }
import futuresFile from '../src/data/century/futures.json' with { type: 'json' }
import levelsFile from '../src/data/century/levels.json' with { type: 'json' }
import partsFile from '../src/data/century/parts.json' with { type: 'json' }
import { ahead, nations } from '../src/data/century/nations.ts'
import { catastrophesOf, endGroups, endOf, endsOf, groupsOf, squaresOf, type EndsFile } from '../src/model/century/ends.ts'
import { gradeOf } from '../src/model/century/grades.ts'
import type { LevelsFile } from '../src/model/century/levels.ts'
import type { PartsFile } from '../src/model/century/parts-file.ts'
import type { Century } from '../src/model/century/setup.ts'

const sum = (counts: number[]): number => counts.reduce((total, count) => total + count, 0)

test('mock futures: each is read once by how it ends, and a catastrophe on the way is kept beside it', () => {
  type Told = Parameters<typeof endOf>[0]['run']
  const year = (at: number, living: number, killed10: number) => ({ year: at, living: living, killed10: killed10, dead: 0 }) as unknown as Century['world'][number]
  const calm = { world: [year(2025, 0.46, 0), year(2026, 0.47, 0), year(2100, 0.7, 0.01)], stopped: null, ending: null, events: [] } as unknown as Told
  const calmer = endOf({ run: calm })
  assert.deepEqual([calmer.grade, calmer.better, calmer.catastrophe], [1, true, null])
  const row = endsOf({ ends: [calmer, { grade: 2, better: true, catastrophe: { year: 2055, cause: 'war' } }, { grade: null, better: false, catastrophe: { year: 2071, cause: 'machines' } }] })
  assert.deepEqual([row.grades, row.ended, row.struck, row.better], [[0, 1, 1, 0, 0], 1, [0, 0, 1, 0, 0], 2])
  assert.deepEqual([row.causes, row.by], [{ war: 1, machines: 1, disease: 0 }, [0, 0, 0, 1, 1, 2, 2, 2]])
  assert.deepEqual([catastrophesOf({ row: row }), groupsOf({ row: row }).map(({ count, struck }) => [count, struck])], [2, [[1, 0], [1, 1], [0, 0], [1, 0]]])
  assert.deepEqual(squaresOf({ counts: [1, 1, 1] }), [34, 33, 33])
  assert.deepEqual(squaresOf({ counts: [1246, 6496, 1729, 529] }), [13, 65, 17, 5])
})

test('the front page counts every future once, and the same futures as the other pages', () => {
  const { rows, later, futures } = endsFile as unknown as EndsFile, levels = levelsFile as unknown as LevelsFile
  assert.equal(futures, 10000)
  for (const response of ['mild', 'severe', 'extreme'] as const) {
    const row = rows[response]
    assert.equal(sum(row.grades) + row.ended, futures)
    assert.equal(sum(groupsOf({ row: row }).map(({ count }) => count)), futures)
    // One person in ten or more killed within ten years: levels 3 to 5 of the dead on the method page.
    assert.equal(catastrophesOf({ row: row }), sum(levels.rows[response].dead.slice(2)), response)
    assert.equal(sum(Object.values(row.causes)), catastrophesOf({ row: row }))
    assert.equal(row.by[row.by.length - 1], catastrophesOf({ row: row }))
  }
  // The same futures with the year of AI drawn: as many of them, and another count.
  assert.equal(sum(later.grades) + later.ended, futures)
  assert.notDeepEqual(later, rows.severe)
  assert.equal(rows.severe.ended, futuresFile.living.filter((living) => living === 0).length)
})

test('a grade is told by countries that live so today, and the maps start from the same day', () => {
  const { places, futures, ended, used, once } = partsFile as unknown as PartsFile, { rows, now } = endsFile as unknown as EndsFile
  for (const { name, like, places: examples, grades } of endGroups) for (const iso3 of examples) {
    assert.ok((grades as number[]).includes(gradeOf({ share: places[iso3].score })), `${iso3} is not ${name}`)
    assert.ok(like.includes(nations.find((nation) => nation.iso3 === iso3)!.name), `${iso3} is not in "${like}"`)
  }
  assert.equal(gradeOf({ share: now }), 3, 'the average life of today is hard')
  assert.deepEqual(Object.keys(places).sort(), nations.map(({ iso3 }) => iso3).sort())
  for (const { iso3 } of nations) assert.ok(Math.abs(places[iso3].score - ahead.countries[iso3].score[0][1]) < 0.006, `${iso3}: ${places[iso3].score} and ${ahead.countries[iso3].score[0][1]}`)
  // The other choice of weights moves lives between grades, and no future past its end.
  assert.deepEqual([futures, ended, used], [10000, rows.severe.ended, rows.severe.grades])
  assert.equal(sum(once) + ended, futures)
  const page = readFileSync('src/pages/method/index.astro', 'utf8')
  assert.match(page, /id="score"/)
  // The method page tells in words which tests failed: recovery after a deep fall (3), storms and famines (12), poorer countries (8a), farms without wells (19) and slow dangers that change nothing (21).
  const failed = ['tests', 'dangers-tests'].flatMap((name) => (JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as { lines: { id: string; good: boolean }[] }).lines).filter(({ good }) => !good).map(({ id }) => id)
  assert.deepEqual([...new Set(failed)].sort(), ['12', '19', '21', '3', '8a'])
  for (const words of ['deadly storms and famines grow rarer', 'too few countries grow poorer', 'recover slightly faster than on record', 'As wells run dry', 'slow dangers such as heat', 'AI can do most office work by the end of 2027']) assert.ok(page.includes(words), words)
})
