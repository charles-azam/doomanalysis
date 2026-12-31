import observations from '../atlas/observations.json' with { type: 'json' }
import { placeOf } from '../places.ts'
import aheadFile from './ahead.json' with { type: 'json' }
import historyFile from './history.json' with { type: 'json' }
import { aheadYears, type AheadFile, type Range, type Track } from '../../model/century/ahead.ts'
import { today } from '../../model/century/clock.ts'
import { countryPath } from '../../model/country-path.ts'

/** The 177 countries as their pages show them, the largest first. Read only while the site is built. */
export const ahead = aheadFile as unknown as AheadFile
type Record66 = { from: number; countries: Record<string, { pop: number[]; gdp: number[]; life: number[] }> }
const history = historyFile as unknown as Record66
const commonNames = new Map(observations.rows.map((row) => [row.id, row.name]))
export type Nation = { iso3: string; name: string; path: string; numeric: string; point: [number, number]; people: number }
export const nations: Nation[] = Object.entries(ahead.countries).map(([iso3, own]): Nation => {
  const name = commonNames.get(iso3)?.replace("'", '’'), place = placeOf({ iso3: iso3 })
  if (name === undefined) throw new Error(`No name for ${iso3}`)
  return { iso3: iso3, name: name, path: countryPath({ name: name }), numeric: place?.numeric ?? '', point: place?.point ?? [0, 0], people: own.people[0][1] }
}).sort((a, b) => b.people - a.people)
const byCode = new Map(nations.map((nation) => [nation.iso3, nation]))
export function nationOf({ iso3 }: { iso3: string }): Nation {
  const nation = byCode.get(iso3)
  if (nation === undefined) throw new Error(`No country ${iso3}`)
  return nation
}
/** The name inside a sentence: "the United States". */
const articled = /^(United|Netherlands|Philippines|Maldives|Bahamas|Gambia|Comoros|Solomon|Central African|Democratic Republic|Dominican Republic|Republic of|Czech Republic)/
export const inSentence = ({ name }: { name: string }): string => (articled.test(name) ? `the ${name}` : name)

/** What is on record of a country since 1960, with today as its last point: 2026 is estimated from what is known of it. Then the range of its futures, from today on. */
export type Line = { past: [year: number, value: number][]; ahead: [year: number, ...Range][] }
export function lineOf({ iso3, track }: { iso3: string; track: Exclude<Track, 'score'> }): Line {
  const key = track === 'income' ? 'gdp' : track === 'people' ? 'pop' : 'life'
  return {
    past: [...history.countries[iso3][key].map((value, at): [number, number] => [history.from + at, value]), [today, ahead.countries[iso3][track][0][1]]],
    ahead: ahead.countries[iso3][track].map((range, at): [number, ...Range] => [aheadYears[at], ...range]),
  }
}
