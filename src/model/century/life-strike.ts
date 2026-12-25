import { drawsOf } from './draws.ts'
import type { Century, Happening, Setup } from './setup.ts'
import { inWords } from './life-lines.ts'

/** Who used the nuclear weapons of a war, and how many went, in words that stand before "nuclear weapons". */
export type Strike = { by: string[]; /** How many they were, where the record gives it for certain. */ count: number | null; /** "three", "about 130", "more than a thousand". */ many: string }
/** Two states with more weapons than any war of the engine fires. */
const plenty = ['RUS', 'USA']
/** Two states with so few that a war with one of them can stop because there are none left. The smallest number at which it does is 120. */
const scarce = ['PRK', 'ISR'], least = 120
/**
 * The event says whether a few went, some hundreds or thousands, and keeps its dead. The number within that is drawn again as the engine drew it: the same seed, the same two states and the same year.
 * Where the stockpile of one side, or of those who defend it, may have set the limit, only what is certain is said.
 */
export function strikeIn({ century, setup, event }: { century: Century; setup: Setup; event: Happening }): Strike {
  const by = event.places.slice(0, 2).filter((iso3) => setup.start.countries.some((country) => country.iso3 === iso3 && country.nuclear))
  const v = drawsOf({ seed: century.seed }).uniform('nuclear dead', event.key.split(':')[1] ?? '', event.year)
  if (event.detail === 'few') { const count = 1 + Math.floor(3 * v); return { by: by, count: count, many: inWords(count) } }
  if (event.detail === 'general') { const count = 1000 + 3400 * v; return by.every((iso3) => plenty.includes(iso3)) ? { by: by, count: Math.round(count), many: `about ${(Math.round(count / 100) * 100).toLocaleString('en-US')}` } : { by: by, count: null, many: 'more than a thousand' } }
  const count = 60 + 190 * v
  return count <= least || !by.some((iso3) => scarce.includes(iso3)) ? { by: by, count: Math.round(count), many: `about ${Math.round(count / 10) * 10}` } : { by: by, count: null, many: 'more than a hundred' }
}
