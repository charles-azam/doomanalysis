import { cases as listed } from '../../data/century/hinges.ts'
import { caseOf, greatDeath } from '../../data/century/hinges-told.ts'
import { century } from '../../model/century/engine.ts'
import { differenceOf } from '../../model/century/hinge.ts'
import { loadSetup, loadWords } from '../../model/century/load.ts'
import { canCut } from '../../model/century/notes.ts'
import { writtenBooks } from '../../model/century/published.ts'
import type { Century } from '../../model/century/setup.ts'
import { openingOf, pairOf, turned, type Case, type Pair } from './hinges-case.ts'

/** What the page of the hinges lists and opens on. Runs on the server. */
const setup = loadSetup({ from: 2025 }), words = loadWords()
const open = listed.filter((entry) => !turned(entry)), lead = open[openingOf({ cases: open })]
/** The one the page opens on comes first, then the events that were worse to be without. */
const great = [lead, ...open.filter((entry) => entry !== lead).sort((a, b) => Number(b.turns) - Number(a.turns))], at = 0
const played = (seed: number): Century => century({ setup: setup, seed: seed, to: 2100 })
const without = ({ run, key }: { run: Century; key: string }): Century => century({ setup: setup, seed: run.seed, to: 2100, removed: new Set([key]), scales: run.scales })
const first = played(great[at].seed)
export const opening: { at: number; pair: Pair } = { at: at, pair: pairOf({ run: first, without: without({ run: first, key: great[at].removed[0] }) }) }

/**
 * A civil war of the kind that a century holds by the dozen, from an ordinary century: eight to ten billion people at the end, and no event that kills a part of humanity. The written histories are tried first, so that the page can lead to one.
 * Of all the civil wars that begin while there is time left for them to matter, it is the one in the country with the middle number of people. Where it does move 2100, by a tenth of a point of life score or a million killed, the next one from the middle is taken.
 */
const plain = (run: Century): boolean => run.stopped === null && run.world.at(-1)!.pop >= 8e9 && run.world.at(-1)!.pop <= 1e10 && !run.events.some(greatDeath)
function ordinaryOf(): Case[] {
  let run: Century | undefined
  for (const seed of [...writtenBooks().map((book) => book.seed).sort((a, b) => a - b), ...Array.from({ length: 40 }, (_, seed) => seed)]) { run = played(seed); if (plain(run)) break }
  if (run === undefined || !plain(run)) return []
  const people = ({ iso3, year }: { iso3: string; year: number }): number => run.series.pop[(year - run.from) * run.ids.length + run.ids.indexOf(iso3)]
  const wars = run.events.filter((event) => ['war-start', 'conflict-rise'].includes(event.type) && canCut({ event: event }))
  const some = wars.filter((event) => event.year >= 2035 && event.year <= 2080).sort((a, b) => people({ iso3: a.places[0], year: a.year }) - people({ iso3: b.places[0], year: b.year }))
  const middle = Math.floor(some.length / 2), order = some.map((event, k) => ({ event: event, far: Math.abs(k - middle) })).sort((a, b) => a.far - b.far).slice(0, 6)
  for (const { event } of order) {
    const other = without({ run: run, key: event.key }), change = differenceOf({ run: run, without: other, places: event.places })
    if (100 * Math.abs(change.living) >= 0.1 || Math.abs(change.dead) >= 1e6) continue
    const place = words.names[event.places[0]] ?? event.places[0]
    const told = caseOf({
      moment: { seed: run.seed, removed: [event.key], kind: event.type, year: event.year, places: event.places, label: `An ordinary civil war, in ${place}`, living: 100 * change.living, dead: change.dead / 1e6, income: 100 * change.income, people: change.people / 1e6, regraded: change.regraded, pull: change.pull },
      run: run, without: other, pair: pairOf({ run: run, without: other }), words: words,
    })
    const [first] = told.steps.here, last = told.steps.there.at(-1)!
    return [{ ...told, why: 'Taken out, it changes almost nothing.', steps: { here: [{ ...first, text: first.text.replace(/\.$/, `, one of ${wars.length} in this century.`) }], there: [...told.steps.there.slice(0, -1), { ...last, text: `${last.text} Hardly anything else has changed.` }] } }]
  }
  return []
}
/** The great events, and one ordinary war to set beside them. */
export const cases: Case[] = [...great, ...ordinaryOf()]
