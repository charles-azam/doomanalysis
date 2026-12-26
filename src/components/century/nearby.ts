import { capital, inWords, people } from '../../model/century/measure.ts'
import type { Century } from '../../model/century/setup.ts'

/** What taking an event out changed for one country, in a sentence or two, and by how much: in points of the life score, with the share of its people who are killed taken off, as on the shelf. Below zero when it stands worse. */
export type Nearby = { iso3: string; name: string; says: string; worth: number }

/** From so many points on a country is named, and only one that lost or gained this large a share of the largest. Where the event itself happened, one line of news is enough. */
const least = 1, part = 0.12
/** An event that killed so many was felt everywhere, whatever its places. */
const everywhere = 1e7
const years = (count: number): string => `${inWords(count)} ${count === 1 ? 'year' : 'years'}`
/** Whether a country is at war in a row of the series: with itself, or with an attacker. */
const atWar = ({ run, row }: { run: Century; row: number }): boolean => run.series.civil[row] === 2 || run.series.interstate[row] === 2

/**
 * The countries that an event taken out changed the most, the largest change first. `was` holds the event, and `now` is the same history without it. Only countries that the event touches are named:
 * another one that moves does so by chance. What killed people everywhere touches all, and the countries where it killed most are named. Where one record stops there is nothing to compare: all is lost there.
 */
export function nearbyOf({ was, now, cut, places, own, names, tied, home }: {
  was: Century; now: Century; cut: { year: number }; /** Where the event happened, and the people it killed (tollOf). */ places: string[]; own: number
  names: Record<string, string>; /** The countries that the event touches (consequences.ts). */ tied: string[]; /** The country in which the book is written. */ home: string | null
}): Nearby[] {
  if (was.stopped !== now.stopped) return []
  const wide = places.length === 0 || own >= everywhere, asked = wide ? was.ids : tied
  const n = was.ids.length, last = Math.min(was.stopped ?? was.to, now.stopped ?? now.to), span = Array.from({ length: Math.max(0, last - cut.year + 1) }, (_, k) => cut.year + k)
  const all = asked.flatMap((iso3): (Nearby & { spared: number })[] => {
    const i = was.ids.indexOf(iso3)
    if (i < 0 || span.length === 0) return []
    const row = (year: number): number => (year - was.from) * n + i, sum = (of: (year: number) => number): number => span.reduce((total, year) => total + of(year), 0)
    const living = ({ run, year }: { run: Century; year: number }): number => { const { health, safety, comfort, surroundings } = run.series, at = row(year); return 25 * (health[at] + safety[at] + comfort[at] + surroundings[at]) }
    const gained = sum((year) => living({ run: now, year: year }) - living({ run: was, year: year })) / span.length
    const dead = ({ run, year }: { run: Century; year: number }): number => run.series.killed[row(year)] + run.series.slow[row(year)]
    const spared = sum((year) => dead({ run: was, year: year }) - dead({ run: now, year: year })), lost = (100 * spared) / Math.max(1, was.series.pop[row(cut.year - 1)])
    const wars = { was: sum((year) => Number(atWar({ run: was, row: row(year) }))), now: sum((year) => Number(atWar({ run: now, row: row(year) }))) }
    const pay = { was: was.series.gdp[row(last)] / 365, now: now.series.gdp[row(last)] / 365 }, life = { was: was.series.life[row(last)], now: now.series.life[row(last)] }
    const facts = [
      { weight: Math.abs(lost), says: Math.abs(spared) >= 1000 ? `${people(Math.abs(spared))} ${spared > 0 ? 'fewer' : 'more'} people are killed` : '' },
      { weight: Math.abs(wars.now - wars.was) * 0.6, says: Math.abs(wars.now - wars.was) >= 2 ? `${wars.now === 0 ? 'no war' : `${years(wars.now)} of war`}, not ${wars.was === 0 ? 'none' : wars.now === 0 ? years(wars.was) : inWords(wars.was)}` : '' },
      { weight: 25 * Math.abs(Math.log(pay.now / pay.was)), says: Math.abs(Math.log(pay.now / pay.was)) >= 0.08 ? `$${Math.round(pay.now).toLocaleString('en-US')} a day each in ${last}, not $${Math.round(pay.was).toLocaleString('en-US')}` : '' },
      { weight: 1.5 * Math.abs(life.now - life.was), says: Math.abs(life.now - life.was) >= 2 ? `a life of ${Math.round(life.now)} years in ${last}, not ${Math.round(life.was)}` : '' },
    ].filter((fact, k) => fact.says !== '' && (fact.weight >= least / 2 || (k === 0 && (wide || places.includes(iso3))))).sort((a, b) => b.weight - a.weight).slice(0, 2)
    const worth = gained + lost
    return facts.length === 0 || (!wide && !places.includes(iso3) && Math.abs(worth) < least) ? [] : [{ iso3: iso3, name: capital(names[iso3] ?? iso3), says: facts.map(({ says }) => `${capital(says)}.`).join(' '), worth: worth, spared: spared }]
  }).sort(wide ? (a, b) => Math.abs(b.spared) - Math.abs(a.spared) : (a, b) => Math.abs(b.worth) - Math.abs(a.worth))
  const here = wide ? all.find((entry) => entry.iso3 === home) : undefined
  const first = all.filter((entry) => places.includes(entry.iso3) || (wide ? Math.abs(entry.spared) >= part * Math.abs(all[0].spared) : Math.abs(entry.worth) >= part * Math.abs(all[0].worth))).slice(0, 3)
  return (here === undefined ? first : [here, ...first.filter((entry) => entry !== here).slice(0, 2)]).map(({ iso3, name, says, worth }) => ({ iso3: iso3, name: name, says: says, worth: worth }))
}
