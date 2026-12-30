import type { Spot } from './BookGlobe.tsx'
import { countryPath } from '../../model/country-path.ts'
import { waySaid, type Ended } from '../../model/century/fights.ts'

/** What a war of today is about, where it is inside a country, and the year by which it is over in half of all the futures. */
export type OldWar = { about: string | null; half: number }
const counted = (dead: number): string => (dead < 1000 ? 'under 1,000' : Number(dead.toPrecision(2)).toLocaleString('en-US'))
const inText = (name: string): string => name.replace(/^(?=United States$|Democratic Republic)/, 'the ')
/** The country of a war, or the two states that fight it. */
export const sidesOf = ({ places, spots }: { places: string[]; spots: Record<string, Spot> }): string => places.map((iso3, at) => { const name = spots[iso3]?.name ?? iso3; return at === 0 ? name : inText(name) }).join(' and ')

/** The wars of today in one future: when and how each ends, whom it still kills, and whether it comes back, beside the year by which half of all the futures are done with it. */
export function OldWars({ ended, wars, spots }: { ended: Ended[]; wars: Record<string, OldWar>; spots: Record<string, Spot> }) {
  const winner = (iso3: string): string => inText(spots[iso3]?.name ?? iso3).replace(/^the /, 'The ')
  return (
    <section>
      <h2>How the wars of today end in this future</h2>
      <p className="grey">Those that killed 1,000 or more in battle from January to November 2026, by the count of <a href="https://ucdp.uu.se/downloads/">Uppsala</a> · a war is over once it kills under 1,000 a year</p>
      <table className="often old-wars">
        <thead><tr><th></th><th>over in</th><th className="how">how</th><th>killed from 2027 on</th><th>war again</th><th>in half of all futures, over by</th></tr></thead>
        <tbody>
          {ended.map(({ places, over, way, again, dead }) => {
            const id = places.join('-'), title = sidesOf({ places: places, spots: spots })
            return (
              <tr key={id}>
                <td>{places.length === 1 ? <a href={countryPath({ name: title })}>{title}</a> : title}{wars[id]?.about && <small>{wars[id].about}</small>}</td>
                <td>{over ?? 'never'}</td><td className="how">{waySaid({ way: way, places: places, name: winner })}</td>
                <td>{dead === null ? '–' : counted(dead)}</td><td>{again ?? '–'}</td><td>{wars[id]?.half}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="grey note">These are deaths in battle that Uppsala can document. The real toll is higher: <a href="https://en.zona.media/article/2026/12/18/russian_losses_2026">about 720,000 Russian soldiers alone</a> since 2022, by one estimate.</p>
    </section>
  )
}
