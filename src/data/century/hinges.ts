import file from './hinges.json' with { type: 'json' }
import { digitsOf, pairOf, spared, sure, visible, type Case, type Pair } from '../../components/century/hinges-case.ts'
import { century } from '../../model/century/engine.ts'
import { outcomeOf } from '../../model/century/hinge.ts'
import type { Hinges, Line, Moment, Part } from '../../model/century/hinges-file.ts'
import { canCut } from '../../model/century/notes.ts'
import type { Judgement } from '../../model/century/setup.ts'
import { loadSetup, loadWords } from '../../model/century/load.ts'
import { comesOf, costsOf, deadlyOf, surpriseOf } from './hinges-costs.ts'
import { caseOf } from './hinges-told.ts'
import { placeOf } from '../places.ts'

/** What /century/hinges/ shows, read from hinges.json. The histories of its cases are run here, so that every sentence and figure of a case comes from the same two runs the reader's browser makes. */
export const hinges = file as Hinges
const setup = loadSetup({ from: 2025 })
const run = ({ seed }: { seed: number }) => century({ setup: setup, seed: seed, to: 2100 })

const checked = outcomeOf({ run: run({ seed: hinges.check.seed }) })
const fresh = Math.abs(checked.living - hinges.check.living) < 1e-9 && Math.abs(checked.people - hinges.check.people) < 1
if (!fresh) console.warn('hinges.json is older than the engine or its data. Run: node --experimental-strip-types scripts/century/hinges.ts')
export const from = setup.start.year
export const spots = setup.start.countries.map((country) => placeOf({ iso3: country.iso3 }) ?? { iso3: country.iso3, numeric: '', name: country.name, point: [0, 0] as [number, number] })
const words = loadWords()
/** Everyone alive in 2100 with the event against without it, in its own history. */
const gap = ({ alive }: Case): number => Math.abs(spared({ here: alive.here, there: alive.there, digits: digitsOf(alive) }))
/** Whether scripts/century/hinges-average.ts has run on this file. If not, the page tells single histories and ranks them by their own end. */
export const averaged = hinges.strongest.some((moment) => moment.average !== undefined)
const size = ({ average }: Moment): number => Math.abs(average?.people.mean ?? 0)
/** The events worth a place: those whose average effect on the people of 2100 is a million or more and surely not zero, the largest first. */
const clear = averaged ? hinges.strongest.filter((moment) => moment.average !== undefined && sure(moment.average.people) && size(moment) >= 1).sort((a, b) => size(b) - size(a)) : hinges.strongest.slice(0, 16)
/** Events left out because their average effect may be nothing. */
export const unsure = averaged ? hinges.strongest.filter((moment) => moment.average !== undefined && !sure(moment.average.people)).length : 0
/** The strongest event of each kind. After a change of the engine, those that no longer happen are left out until the scripts have run again. */
const told = clear.slice(0, 16).flatMap((moment): { entry: Case; pair: Pair }[] => {
  const here = run({ seed: moment.seed })
  if (!here.events.some((event) => event.key === moment.removed[0] && canCut({ event: event }))) return []
  const without = century({ setup: setup, seed: moment.seed, to: 2100, removed: new Set(moment.removed), scales: here.scales }), pair = pairOf({ run: here, without: without })
  return [{ entry: caseOf({ moment: moment, run: here, without: without, pair: pair, words: words }), pair: pair }]
})
/** Those whose two histories a reader can tell apart. */
const seen = told.filter(({ entry }) => visible(entry.shown))
const all = (averaged ? seen : [...seen].sort((a, b) => gap(b.entry) - gap(a.entry))).slice(0, 11)
export const cases: Case[] = all.map(({ entry }) => entry)
export const first: Pair = all[0].pair

/** Titles in the middle of a sentence. */
export const listedLow = (titles: string[]): string => { const plain = titles.map((title) => title.charAt(0).toLowerCase() + title.slice(1)); return plain.length < 2 ? plain.join('') : `${plain.slice(0, -1).join(', ')}${plain.length > 2 ? ',' : ''} and ${plain[plain.length - 1]}` }
const name = (code: string): string => code.split('-').map((iso3) => spots.find((spot) => spot.iso3 === iso3)?.name ?? iso3).join(' and ')
/** A place or decade is named only when several replays say so. */
const plainly = (part: Part | null): part is Part => part !== null && part.replays >= 3 && part.share >= 0.15
const worst = hinges.lines.filter((line) => line.family === 'country' && line.change !== null).sort((a, b) => Math.abs(b.often * b.change!.living.mean) - Math.abs(a.often * a.change!.living.mean))[0]?.id.split(':')[1]
/** One row of the chart. `most` is the place and decade that most of the change comes from. `total` is what the kind adds to an average century: how often times how much. `often` is how many a century holds, `comes` the same in words. */
export type Row = { id: string; title: string; kills: boolean; often: string; comes: string; one: number | null; total: number; error: number; pull: number; dead: number; deadError: number; most: string }
/** How many a century holds on average. */
const each = ({ line }: { line: Line }): string => (line.each >= 10 ? Math.round(line.each).toLocaleString('en-US') : line.each >= 1 ? line.each.toFixed(1) : line.each.toFixed(2))
/** The titles as this page writes them: in plain words, and spelled as the rest of the century is. */
const clearer: Record<string, string> = { ruin: 'An AI that kills almost everyone', escape: 'An AI stopped too late', nuclear: 'The use of nuclear weapons', fighting: 'Fighting inside countries', slump: 'Slumps in large countries', 'world slump': 'World slumps' }
const plain = ({ line }: { line: Line }): string => (clearer[line.id] ?? line.title.replace(/\bfertilizer/g, 'fertiliser').replace(/\ba ton of\b/g, 'a tonne of'))
const rowOf = ({ line }: { line: Line }): Row[] => {
  const all = line.all ?? line.change
  if (all === null || line.change === null) return []
  // The countries whose fighting was taken out on its own say best where fighting counts.
  const place = line.id === 'fighting' ? (worst === undefined ? '' : name(worst)) : plainly(line.place) ? name(line.place.name) : ''
  return [{
    // A cure or a whole field of life takes nobody's life: only an event has its killed counted.
    kills: line.family === 'event' && line.often * all.dead.mean >= 0.5,
    id: line.id, title: plain({ line: line }), often: each({ line: line }), comes: comesOf({ each: line.each, share: line.often }), one: line.all === null ? null : line.change.living.mean, total: line.often * all.living.mean, error: line.often * all.living.error, pull: line.often * all.pull.mean, dead: line.often * all.dead.mean, deadError: line.often * all.dead.error,
    most: [place, plainly(line.decade) ? line.decade.name : ''].filter(Boolean).join(', '),
  }]
}
/** By the bar that is drawn: what all of a kind add to an average century. */
const bySize = (a: Row, b: Row): number => Math.abs(b.total) - Math.abs(a.total)
/** Below this many points, in total and for one event, a row that kills fewer than a million people is only named. */
export const small = 0.1
const rows = hinges.lines.filter((line) => ['event', 'good', 'area'].includes(line.family) && line.id !== 'long war').flatMap((line) => rowOf({ line: line })).sort(bySize)
export const events = rows.filter((row) => Math.abs(row.total) >= small || Math.abs(row.one ?? 0) >= small || row.dead >= 1)
/** The kinds of event of which a single one moves the end most, in points and in lives together. */
export const heaviest = hinges.lines.filter((line) => line.family === 'event' && line.change !== null && Math.abs(line.change.pull.mean) >= 1).sort((a, b) => Math.abs(b.change!.pull.mean) - Math.abs(a.change!.pull.mean)).slice(0, 4).map((line) => plain({ line: line }))
export const quiet = rows.filter((row) => !events.includes(row))
/** The kinds that kill, the deadliest first, and what stands over them. */
export const deadly = deadlyOf({ rows: events.filter((row) => row.kills && row.dead >= 1), rare: (row) => (hinges.lines.find((line) => line.id === row.id)?.often ?? 1) <= 0.1 })
export const surprise = surpriseOf({ rows: deadly.rows })
/** Only an event has its killed counted, so only events are compared. */
export const costs = costsOf({ rows: events.filter((row) => row.kills || row.total < 0) })

/** What each reading of the uncertain future holds more or less of than the four others. A reading is named by the one of these that sets it furthest apart. */
const marks: { more: string; less: string; of: (reading: Judgement) => number }[] = [
  { more: 'Most nuclear use', less: 'Least nuclear use', of: (reading) => reading.nuclearUse },
  { more: 'Most made pandemics', less: 'Fewest made pandemics', of: (reading) => reading.engineeredPandemic.now },
  { more: 'Most AI escapes', less: 'Fewest AI escapes', of: (reading) => reading.lossOfControl.fast },
  { more: 'Most growth from AI', less: 'Least growth from AI', of: (reading) => reading.growthBoost.fast },
  { more: 'Most explosive AI', less: 'Least explosive AI', of: (reading) => reading.paths.explosive },
  { more: 'War over Taiwan likeliest', less: 'War over Taiwan least likely', of: (reading) => reading.taiwan },
]
const readingNames = ((): string[] => {
  const readings = (setup.readings ?? []).filter((voice) => voice.panel === undefined)
  const all = marks.flatMap((mark) => {
    const sizes = readings.map((reading) => Math.log(mark.of(reading))), mean = sizes.reduce((sum, size) => sum + size, 0) / sizes.length
    const spread = Math.sqrt(sizes.reduce((sum, size) => sum + (size - mean) ** 2, 0) / sizes.length)
    const alone = (size: number): boolean => sizes.filter((other) => Math.abs(other - size) < 1e-9).length === 1
    return sizes.flatMap((size, k) => (spread > 0 && alone(size) && (size === Math.max(...sizes) || size === Math.min(...sizes)) ? [{ k: k, name: size > mean ? mark.more : mark.less, far: Math.abs(size - mean) / spread }] : []))
  }).sort((a, b) => b.far - a.far)
  return readings.map((_, k) => all.find((entry) => entry.k === k)?.name ?? 'Between the others')
})()
export const readings = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][readingNames.length] ?? String(readingNames.length)
/** A panel of forecasters keeps its own name; scripts/century/hinges.ts numbers the readings. */
const heldIn = (line: Line): string => (line.held?.startsWith('Reading ') ? readingNames[Number(line.held.slice(8)) - 1] ?? '' : line.held ?? '')

export type Range = { title: string; low: { name: string; value: number }; high: { name: string; value: number } }
const rangesOf = ({ families }: { families: Line['family'][] }): Range[] => {
  const lines = hinges.lines.filter((line) => families.includes(line.family) && line.change !== null)
  return [...new Set(lines.map((line) => plain({ line: line })))].map((title) => {
    const ends = lines.filter((line) => plain({ line: line }) === title).map((line) => ({ name: heldIn(line), value: line.change!.living.mean })).sort((a, b) => a.value - b.value)
    return { title: title, low: ends[0], high: ends[ends.length - 1] }
  }).sort((a, b) => b.high.value - b.low.value - (a.high.value - a.low.value))
}
const slowAll = rangesOf({ families: ['path', 'slow'] })
export const slow = slowAll.filter((range) => range.high.value - range.low.value >= 5 * small)
export const still = slowAll.filter((range) => !slow.includes(range))
export const spread = hinges.spread
