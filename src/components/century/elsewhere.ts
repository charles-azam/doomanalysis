import { heldBy, type Held } from './changed.ts'
import { figuresOf, type Person } from '../../model/century/life.ts'
import { dollars } from '../../model/century/life-words.ts'
import { inWords } from '../../model/century/measure.ts'
import type { Century, Setup } from '../../model/century/setup.ts'
import type { Words } from '../../model/century/words.ts'

/** The same day of birth in another country, in the same century: what somebody has there that they do not have here. */
export type Elsewhere = { iso3: string; question: string; /** Over the answer: who this is about. */ label: string; first: string; rest: string }
/** The countries a reader may be asked about: known to most people, on every continent, rich and poor. */
const known = ['USA', 'CAN', 'MEX', 'BRA', 'ARG', 'COL', 'CHL', 'PER', 'GBR', 'FRA', 'DEU', 'ITA', 'ESP', 'POL', 'SWE', 'UKR', 'RUS', 'TUR', 'EGY', 'MAR', 'NGA', 'GHA', 'ETH', 'KEN', 'ZAF', 'COD', 'MLI', 'SAU', 'IRN', 'AFG', 'PAK', 'IND', 'BGD', 'CHN', 'JPN', 'KOR', 'PRK', 'VNM', 'THA', 'IDN', 'PHL', 'AUS', 'NZL']
const scatter = (text: string): number => { let hash = 2166136261; for (let k = 0; k < text.length; k++) hash = Math.imul(hash ^ text.charCodeAt(k), 16777619); return (hash ^ (hash >>> 15)) >>> 0 }
const count = (years: number): string => `${inWords(years)} ${years === 1 ? 'year' : 'years'}`

/** The countries where a life born on the same day goes most differently, one far better or far worse at a time. Who asks from another country or another year gets others. */
export function elsewhereOf({ who, run, setup, words }: { who: Person; run: Century; setup: Setup; words: Words }): Elsewhere[] {
  const { born, iso3 } = who, here = heldBy({ who: who, run: run, setup: setup }), year = Math.min(2099, Math.max(born + 30, run.from + 10), (run.stopped ?? run.to) - 1)
  if (here.why === 'never born') return []
  const incomeIn = (place: string): number => figuresOf({ century: run, setup: setup, iso3: place, year: year }).income, mine = incomeIn(iso3)
  const scored = known.filter((place) => place !== iso3 && words.names[place] !== undefined).map((place) => {
    const there = heldBy({ who: { born: born, iso3: place }, run: run, setup: setup }), income = incomeIn(place)
    return { place: place, there: there, income: income, gap: 4 * Math.abs(there.age - here.age) + 3 * Math.min(12, Math.abs(there.war.size - here.war.size)) + 6 * Math.abs(there.hungry.size - here.hungry.size) + 0.5 * Math.abs(there.free.size - here.free.size) + 12 * Math.abs(Math.log(income / mine)) }
  }).sort((a, b) => b.gap - a.gap || a.place.localeCompare(b.place)).slice(0, 14)
  // One of the five that differ most comes first. The order of the others is this reader's own.
  const order = (place: string): number => scatter(`${iso3} ${born} ${run.seed} ${place}`), [first, ...others] = [...scored.slice(0, 5).sort((a, b) => order(a.place) - order(b.place)).slice(0, 1), ...scored]
  const home = words.names[iso3] ?? iso3
  return [first, ...others.filter(({ place }) => place !== first.place).sort((a, b) => order(a.place) - order(b.place))].map(({ place, there, income }) => {
    const name = words.names[place], much = Math.log(income / mine), war = there.war.size - here.war.size, hunger = there.hungry.size, free = there.free.size - here.free.size, age = there.age - here.age
    const said: [number, string][] = [
      [8 * Math.abs(age) + (there.why === here.why ? 0 : 20), ageSaid({ there: there, here: here })],
      [Math.abs(war) < 2 ? 0 : 20 + 4 * Math.abs(war), there.war.size === 0 ? `You are spared ${count(here.war.size)} of war.` : `You live through ${count(there.war.size)} of war at home${here.war.size === 0 ? '' : `, not ${inWords(here.war.size)}`}.`],
      [hunger > here.hungry.size ? 30 + 6 * hunger : 0, `You go hungry for ${count(hunger)}.`],
      [free === 0 ? 0 : 6 + 0.3 * Math.abs(free), there.free.size === 0 ? 'You never live in a democracy.' : here.free.size === 0 ? `You live ${count(there.free.size)} in a democracy. In ${home} it is none.` : ''],
      [Math.abs(much) < 0.22 ? 0 : 14 * Math.abs(much), `In ${year} half the people there live on less than ${dollars(income)} a day. In ${home} it is ${dollars(mine)}.`],
    ]
    const [top = '', ...rest] = said.filter(([weight, text]) => weight > 0 && text !== '').sort((a, b) => b[0] - a[0]).map(([, text]) => text)
    return { iso3: place, question: `What if you had been born in ${name}?`, label: `Born in ${name} in ${born}, in this same century.`, first: top, rest: rest.slice(0, 3).join(' ') }
  }).filter(({ first: top }) => top !== '')
}
/** How far the two lives go. */
function ageSaid({ there, here }: { there: Held; here: Held }): string {
  if (there.age === here.age && there.why === here.why) return ''
  if (there.why === 'dies' && there.age < 16) return 'You do not live to be sixteen.'
  if (there.why === 'end of the record') return `You are still here in 2100, at ${there.age}.`
  if (here.why === 'end of the record') return `You live to ${there.age}, and do not see 2100.`
  return here.age < 16 ? `You live to ${there.age}.` : `You live to ${there.age}, not ${here.age}.`
}
