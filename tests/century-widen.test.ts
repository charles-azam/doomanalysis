import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { figure } from '../scripts/century/guide-figures.ts'
import { onRanges, ranges } from '../src/data/century/replay-verdict.ts'
import { holdsIn, type Replay, type Total } from '../src/model/century/replay.ts'
import { outside, parted, totalled, trusted } from '../src/model/century/replay-words.ts'
import { triedBefore } from '../src/model/century/soon.ts'
import { blind, groups, ready, scaleOf, stretches, widen } from '../src/model/century/widen.ts'

const past = ['replay', 'fresh'].flatMap((name) => Object.values((JSON.parse(readFileSync(`src/data/century/${name}.json`, 'utf8')) as Replay).starts)).sort((a, b) => a.from - b.from)

const near = (got: readonly number[], wanted: readonly number[], what: string): void => got.forEach((value, at) => assert.ok(Math.abs(value - wanted[at]) < 1e-9, `${what}: ${got} against ${wanted}`))

test('The ranges of the world, as wide as the past starts ask for: a made-up set worked out by hand, then the committed replays', () => {
  // Each number is how many times its own distance from the middle the truth lies away, in the years after a start. The first year of a start is known and counts for nothing.
  // The range of an amount goes from half to twice its middle, and that of life expectancy two years each way.
  const line = (id: string, needs: number[]): { id: string; name: string; low: number[]; middle: number[]; high: number[]; truth: number[] } => {
    const all = [99, ...needs], plain = scaleOf({ id: id }) === 'plain'
    return { id: id, name: id, low: all.map(() => (plain ? 70 : 50)), middle: all.map(() => (plain ? 72 : 100)), high: all.map(() => (plain ? 74 : 200)), truth: all.map((need) => (plain ? 72 + 2 * need : 100 * 2 ** need)) }
  }
  const small = [0.195, 0.195, 0.195, 0.195, 0.9]
  const starts = [
    { from: 1990, paths: [line('people', [0.5, 0.5, 0.5, 0.5, 1.195, 1.198, 1.2, 3, 3, 3]), line('conflict', Array.from({ length: 10 }, () => 1.995)), line('states', [9, 9])] },
    { from: 1995, paths: [line('people', [0.1, 0.1, 0.1, 0.1, 0.1])] },
    { from: 2000, paths: [line('people', [1.15, 1.3, 1.3, 0.2, -1.1]), line('life', [0.5, -1.495, 1, 0.3, 0.2]), line('oil', small), line('warming', small), line('conflict', [1.9, 1.9, 1.9, 1.9, 3])] },
  ]
  // People: 10 of 20 years lie inside. Holding 16 takes the factor to 1.3. Conflict: none of 15, and 12 of them ask for 2. Life: 4 of 5 already lie inside.
  // Oil: a fifth of its range holds 4 of 5, and it goes half of the way there, to the square root of a fifth. Warming, whose rule was read off these years, stays. The states of the first year are a part of all countries, and are left out.
  assert.deepEqual(stretches({ starts: starts }).map(({ id, years, inside, factor }) => [id, years, inside, factor]), [['people', 20, 10, 1.3], ['conflict', 15, 0, 2], ['life', 5, 4, 1], ['oil', 5, 5, 0.45], ['warming', 5, 5, 1]])
  // The first start is not tested. By 1995 it had 5 years of people, and half its range held four: 0.71, which holds all of the next five. By 2000 the two starts had 15, and 12 ask for 1.2, which holds three of the five years after, where one lay inside.
  // Nothing was known of life, oil and warming: they stay, with 14 of 15 inside. The years of conflict stand apart: none of five inside, and four with the factor of 2. One factor for all lines would be 2 each time, and would hold every year of the rest.
  assert.deepEqual(blind({ starts: starts }), { from: [1995, 2000], violence: { years: 5, before: 0, after: 4, alike: 4 }, rest: { years: 25, before: 20, after: 22, alike: 25 } })

  near(widen({ range: [50, 100, 200], factor: 2, scale: 'log' }), [25, 100, 400], 'an amount')
  near(widen({ range: [70, 72, 75], factor: 1.5, scale: 'plain' }), [69, 72, 76.5], 'years of life')
  near(widen({ range: [70, 72, 76], factor: 0.5, scale: 'plain' }), [71, 72, 74], 'a range that held too much')
  near(widen({ range: [-7, -1, 6], factor: 1.5, scale: 'plain' }), [-10, -1, 9.5], 'a change in per cent')
  near(widen({ range: [0, 2, 5], factor: 1.5, scale: 'log' }), [0, 2, 6.5], 'a count stops at zero')

  // The committed replays. Their numbers change with each rebuild; these hold whatever they are.
  assert.ok(past.length >= 7 && new Set(past.map((start) => start.from)).size === past.length, 'every start once')
  // The starts of 1980 and 1985 had learned no widths, so the page takes its factors from the later five alone.
  const taught = ready({ starts: past }), rows = stretches({ starts: taught })
  assert.deepEqual(taught.map((start) => start.from), [1990, 1995, 2000, 2005, 2010])
  assert.match(readFileSync('src/pages/century/method.astro', 'utf8'), /stretches\(\{ starts: ready\(/)
  assert.ok(['people', 'income', 'life', 'births', 'child', 'carbon', 'conflict', 'war'].every((id) => rows.some((row) => row.id === id)))
  for (const row of rows) {
    const cases = taught.flatMap((start) => start.paths.filter((path) => path.id === row.id).flatMap((path) => path.truth.slice(1).map((truth, k) => ({ truth: truth, range: [path.low[k + 1], path.middle[k + 1], path.high[k + 1]] as const }))))
    const holding = (factor: number): number => cases.filter(({ truth, range }) => { const [low, , high] = widen({ range: range, factor: factor, scale: scaleOf({ id: row.id }) }); return truth >= low && truth <= high }).length
    assert.deepEqual([row.years, row.inside], [cases.length, holding(1)], `${row.id}: every year but the first, once`)
    // Widened to the smallest factor that holds eight in ten. Narrowed, where the smallest lies under 1, by half of that as a ratio.
    const smallest = Array.from({ length: 996 }, (_, k) => (k + 5) / 100).find((factor) => holding(factor) >= 0.8 * cases.length)!
    near([row.factor], [smallest >= 1 ? smallest : row.id === 'warming' ? 1 : Math.round(100 * Math.sqrt(smallest)) / 100], `${row.id}: the factor`)
    assert.ok(row.factor < 4, `${row.id}: factor ${row.factor}`)
  }
  const { from } = blind({ starts: past })
  assert.deepEqual(from, [1995, 2000, 2005, 2010], 'a start is tested once an earlier one could teach it')
})

test('Wherever the share that the ranges held is told, violence is counted apart from the rest, and never the two together', () => {
  // Worked by hand: of two counts of violence one lies outside, of three others none.
  const total = (id: string, truth: number): Total => ({ id: id, name: id, unit: '', truth: truth, low: 1, middle: 2, high: 3 }) as Total
  const made = { ...past[0], totals: [total('war', 9), total('coups', 2), total('people', 2), total('oil', 1), total('clean', 3)] }
  assert.deepEqual(outside({ scores: [made] }), { violence: { out: 1, of: 2, due: 0 }, rest: { out: 0, of: 3, due: 1 }, kinds: [{ name: 'fights and wars between states', out: 0, of: 0, due: 0 }, { name: 'coups', out: 0, of: 1, due: 0 }, { name: 'conflicts inside countries', out: 1, of: 1, due: 0 }] })

  // Every total of the replays belongs to one side, and every count of violence to one kind.
  const { violence, rest, kinds } = outside({ scores: past }), all = past.flatMap((score) => score.totals), out = violence.out + rest.out
  assert.equal(violence.of + rest.of, all.length)
  assert.deepEqual([kinds.reduce((sum, kind) => sum + kind.of, 0), kinds.reduce((sum, kind) => sum + kind.out, 0)], [violence.of, violence.out])

  /** What a text would say if it counted them together. */
  const pooled = new RegExp(`\\b(?:${out}|${all.length - out}) (?:of|out of|times out of|times in) (?:the )?${all.length}\\b`), counts = (text: string): number[] => (text.match(/\d+/g) ?? []).map(Number)
  const told: Record<string, string> = { parted: parted({ scores: past }), totalled: totalled({ scores: past }), onRanges: onRanges({ scores: past }), 'past.totals': figure({ key: 'past.totals' })! }
  for (const [name, text] of Object.entries(told)) {
    assert.doesNotMatch(text, pooled, name)
    for (const side of [violence, rest]) assert.ok(counts(text).includes(side.of) && (counts(text).includes(side.out) || counts(text).includes(side.of - side.out)), `${name} leaves out one side: ${text}`)
  }
  for (const score of past) { const own = outside({ scores: [score] }), text = ranges({ score: score }); assert.ok(text.includes(`${own.violence.of - own.violence.out} of ${own.violence.of} did`) && text.includes(`${own.rest.of - own.rest.out} of ${own.rest.of}`), text) }

  // The first three years after each start.
  const soon = triedBefore({ past: past }), rows = past.flatMap((score) => score.soon), others = rows.filter((row) => ['famine', 'growth', 'carbon'].includes(row.id)), held = (list: typeof rows): number => list.filter(holdsIn).length
  assert.ok(soon.includes(`held ${held(rows) - held(others)} of ${rows.length - others.length} counts of conflicts, coups and wars, and ${held(others)} of ${others.length} of famines`), soon)
  assert.doesNotMatch(soon, new RegExp(`\\b${rows.length}\\b`))

  // Year by year: the two shares, before and after the widths that earlier starts ask for.
  const unseen = blind({ starts: past }), said = trusted({ scores: past }), percent = (share: number): string => `${Math.round(100 * share)}%`
  for (const group of groups) for (const held of ['before', 'after'] as const) assert.ok(said.includes(percent(unseen[group][held] / unseen[group].years)), `${group}, ${held}: ${said}`)

  // The files a reader opens.
  const guide = readFileSync('research/century/engine.md', 'utf8')
  assert.ok(guide.includes(`fell outside their 80% range, where ${violence.due} would be right`) && guide.includes(`Of the other totals ${rest.out} of ${rest.of} did`), 'the first page of the guide gives both counts')
  for (const file of ['research/century/engine.md', 'research/century/next.md', 'research/century/replay.md', 'research/century/fresh.md', 'src/pages/century/method.astro', 'src/pages/century/2000.astro']) assert.doesNotMatch(readFileSync(file, 'utf8'), pooled, `${file} counts violence and the rest together`)
})
