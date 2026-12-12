import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { loadEdition } from '../src/chronicle/edition.ts'
import { count, compile, newspaper, first, last } from '../src/chronicle/story.ts'
import { GET } from '../src/pages/century.json.ts'

const edition = loadEdition()
const { reports, stories } = edition
const events = Object.values(stories).flat(2)
const issues = Object.values(reports).flat()
const words = new Set<string>()
function check(text: string, low: number, high: number) {
  const n = text.split(/\s+/).length
  assert.ok(n >= low && n <= high && !/[:;]/.test(text), text)
  assert.ok(!words.has(text.toLowerCase()), 'Duplicate text in ' + text)
  words.add(text.toLowerCase())
}
for (const event of events) {
  check(event.headline, 4, 9)
  check(event.dispatch, 15, 28)
  if (event.response) check(event.response, 8, 17)
}
for (const issue of issues) {
  check(issue.headline, 5, 11)
  check(issue.dispatch, 30, 55)
}
const range = (n: number[]) => [Math.min(...n), Math.max(...n)].join('–')
const coverage = Array.from({ length: count }, (_, idx) => {
  const film = idx + 1
  const { frames, byPlace, byArc } = compile({ stories, film })
  const front = newspaper({ frames, reports, film })
  const annual = frames.map((frame, i) => {
    assert.ok(front[i].sources.every((source) => source.year <= first + i))
    assert.equal(frame.filter((row) => row.response).length, 4)
    assert.equal(frame.length, 8)
    return frame.flatMap((l) => (l.other ? [l.origin, l.other] : [l.origin]))
  })
  return { annual, places: byPlace.size, once: [...byPlace.values()].filter((rows) => rows.length === 1).length, arcs: byArc.size }
})
console.log(count, 'films ·', events.length, 'local and international events ·', issues.length, 'linked world stories')
console.log(
  'Per film · places',
  range(coverage.map((r) => r.places)),
  '· appear once',
  range(coverage.map((r) => r.once)),
  '· arcs',
  range(coverage.map((r) => r.arcs)),
)
console.log('Years | local & international | responses | world | distinct places across films (range per film)')
for (let start = first; start <= last;) {
  const end = Math.min(last, Math.floor(start / 10) * 10 + 9)
  const length = end - start + 1
  const places = coverage.map((r) => new Set(r.annual.slice(start - first, end - first + 1).flat()).size)
  console.log([start + '–' + end, length * 8, length * 4, length, range(places)].join(' | '))
  start = end + 1
}
console.log(
  'Edition one SHA-256',
  createHash('sha256')
    .update(await GET().text())
    .digest('hex'),
)
