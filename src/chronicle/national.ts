import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { byISO } from '../atlas/data.ts'
import type { Point } from '../atlas/format.ts'
import { baseline, baselineEnd, precedent, type History } from './threshold.ts'
import packet from '../../research/astra/national/packet.json' with { type: 'json' }
import history from '../../research/astra/national/history.json' with { type: 'json' }

function frozen({ file, sha256 }: { file: string; sha256: string }) {
  const value = readFileSync('research/astra/national/' + file, 'utf8')
  if (createHash('sha256').update(value).digest('hex') !== sha256) throw Error('Changed national experiment input ' + file)
  return value
}
const packetSHA256 = '3b184f1a3a54d70c85b6b641bb40ed037816c23c231ebf600f644464ee448a2b'
const assignment = frozen({ file: 'assignment.md', sha256: '4457f11dc9f27ae3cce56494f401f650beead5606e5814dc7cf7c41b5cb6a98b' })
frozen({ file: 'packet.json', sha256: packetSHA256 })
frozen({ file: 'history.json', sha256: packet.source.historySHA256 })
const digests = {
  A: '3265684a849ab6e2b4a9d36652276418dd0cb9879075cb03b0294a6c3fd8022f',
  B: '860827ef6af4e8477aa8846d803a297f4b915b8c9997b009a08643f0445b5ed9',
  C: 'bed09d10b304bb26900395223fda761a06d2ae516803a7942fca34afd104995a',
}

type Field = keyof typeof packet.measures
type Place = (typeof packet.places)[number]
const series: Record<string, History> = history
export const comparison = precedent({ history: series })
export function parseRun({ id, raw }: { id: string; raw: string }) {
  const [intro, ...rows] = raw.trimEnd().split(/\r?\n/)
  if (!intro.startsWith('CONTEXT|') || !intro.slice(8) || rows.length !== packet.places.length) throw Error('Incomplete run ' + id)
  const answers = rows.map((row, i) => {
    const [iso, value, key, assumption, ...extra] = row.split('|')
    const field = key as Field
    const p = packet.places[i]
    const percent = value === 'NA' ? null : Number(value)
    if (
      iso !== p.iso ||
      !assumption ||
      extra.length ||
      !Object.hasOwn(packet.measures, field) ||
      (field !== 'life_expectancy' && !p[field]) ||
      (percent !== null && (!/^\d+(?:\.\d+)?$/.test(value) || percent > 100 || Number(percent.toPrecision(2)) !== percent))
    )
      throw Error('Malformed answer in ' + id + ' for ' + p.iso)
    return { id, iso, percent, field, assumption }
  })
  return { id, raw, context: intro.slice(8), answers }
}
export const runs = Object.entries(digests).map(([id, sha256]) => ({
  ...parseRun({ id, raw: frozen({ file: id + '.psv', sha256 }) }),
  sha256,
}))
export function middle(values: (number | null)[]) {
  if (values.length !== 3 || values.some((n) => n === null)) return null
  return values.slice().sort((a, b) => a! - b!)[1]
}
export const nations = packet.places.map((p: Place, i) => {
  const location = byISO[p.iso]
  const source = series[p.iso]
  const ref = baseline({ series: source, end: baselineEnd })
  if (!location?.point || ref?.mean !== p.mean || ref.threshold !== p.threshold || p.life.some((v, j) => v !== source[2020 + j]))
    throw Error('Mismatched national baseline ' + p.iso)
  const answers = runs.map((run) => run.answers[i])
  const median = middle(answers.map((r) => r.percent))
  const points: Point[] = Object.entries(source).map(([year, v]) => [Number(year), v])
  return { ...location, ...p, points, median, answers, prior: comparison.byPlace[p.iso] }
})
export type Nation = (typeof nations)[number]
export const national = Object.fromEntries(nations.map((p) => [p.iso, p.median === null ? 'No estimate' : p.median + '%']))
export const record = {
  packet,
  packetSHA256,
  assignment,
  history,
  runs,
  results: nations.map(({ iso, median }) => ({ iso, medianPercent: median })),
  comparison,
}
