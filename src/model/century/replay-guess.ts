import { valueOf, type History, type Score } from './replay.ts'

/** The test of the first screen of /century/2000/: a visitor, the engine and the formula each name some countries, and all three are held against the same record. */

/** A country as a visitor sees it on the last day of the starting year. `fighting`: at war already, so nothing new to foresee. `unborn`: no state yet. Neither can be named, as neither is scored. */
export type Place = { iso3: string; name: string; numeric: string; point: [number, number]; state: 'peace' | 'fighting' | 'unborn'; /** The first year of a new conflict after the start. */ began: number | null; /** The last year of fighting before the start, null when the record holds none. */ last: number | null }
export type Guess = { from: number; to: number; /** The first year of the record. */ since: number; places: Place[]; engine: string[]; formula: string[] }

/** How many countries each side names. */
export const named = 5
type Spot = { name: string; numeric: string; point: [number, number] }
export function guessOf({ score, rule, history, spots, count = named }: { score: Score; /** The formula's chance for each country. */ rule: Readonly<Record<string, number>>; history: History; spots: ReadonlyMap<string, Spot>; count?: number }): Guess {
  const at = ({ iso3, name, year }: { iso3: string; name: string; year: number }): number => valueOf({ history: history, iso3: iso3, name: name, year: year }) ?? 0
  const years = Array.from({ length: score.from - history.from + 1 }, (_, back) => score.from - back)
  const place = ({ iso3, name, state, began }: { iso3: string; name: string; state: Place['state']; began: number | null }): Place => {
    const spot = spots.get(iso3)
    return { iso3: iso3, name: spot?.name ?? name, numeric: spot?.numeric ?? '', point: spot?.point ?? [0, 0], state: state, began: began, last: years.find((year) => at({ iso3: iso3, name: 'civil', year: year }) > 0) ?? null }
  }
  /** The likeliest countries, a tie going to the poorer one, as in the scores. */
  const first = (chance: (iso3: string) => number): string[] => score.risk.map(({ iso3 }) => ({ iso3: iso3, chance: chance(iso3), gdp: at({ iso3: iso3, name: 'gdp', year: score.from }) })).sort((a, b) => b.chance - a.chance || a.gdp - b.gdp).slice(0, count).map(({ iso3 }) => iso3)
  const chances = new Map(score.risk.map((risk) => [risk.iso3, risk.chance]))
  return {
    from: score.from, to: score.to, since: history.from,
    places: [
      ...score.risk.map((risk) => place({ iso3: risk.iso3, name: risk.name, state: 'peace', began: risk.began })),
      ...score.fighting.map((iso3) => place({ iso3: iso3, name: iso3, state: 'fighting', began: null })),
      ...score.unborn.map((risk) => place({ iso3: risk.iso3, name: risk.name, state: 'unborn', began: null })),
    ].sort((a, b) => a.name.localeCompare(b.name)),
    engine: first((iso3) => chances.get(iso3)!), formula: first((iso3) => rule[iso3]),
  }
}

/** How many of some countries saw a new conflict up to a year. */
export const cameBy = ({ places, names, year }: { places: readonly Place[]; names: readonly string[]; year: number }): number => places.filter((place) => names.includes(place.iso3) && place.began !== null && place.began <= year).length

/** Who did best, in one sentence, and why the visitor had the easier test. */
export function duel({ you, engine, formula, from }: { you: number; engine: number; formula: number; from: number }): string {
  const best = Math.max(engine, formula), machine = engine > formula ? 'the engine' : 'the formula'
  const result = you > best ? 'You beat them both.'
    : you === engine && you === formula ? 'A draw between all three.'
    : you === best ? `You draw with ${machine}.`
    : you < Math.min(engine, formula) ? 'They both beat you.'
    : engine === formula ? 'They both beat you.'
    : `${machine.charAt(0).toUpperCase()}${machine.slice(1)} beats you${you === Math.min(engine, formula) ? `, and you draw with ${engine > formula ? 'the formula' : 'the engine'}` : ''}.`
  return `${result} You know what came after ${from}. They were fitted on the years before, by people who know it too.`
}
