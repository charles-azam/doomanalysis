import levelsFile from './levels.json' with { type: 'json' }
import { ahead, inSentence, nationOf } from './nations.ts'
import { slugOf } from '../../model/century/divides.ts'
import type { Dossier } from '../../model/century/dossier.ts'
import { lifeParts, type Danger } from '../../model/century/ahead.ts'
import seen from './seen-2026.json' with { type: 'json' }
import type { LevelsFile } from '../../model/century/levels.ts'

/** What could happen to one country by 2100, and what divides it today, in the words of its page. Read only while the site is built. */
export type Risk = { name: string; gloss?: string; share: number; /** The lowest and the highest under the three assumptions. */ low: number; high: number; /** What strikes the whole world is the same for every country. */ all?: boolean }
const said: Record<Danger, { name: string; gloss?: string }> = {
  worse: { name: 'Its life score is lower in 2100 than today, or the world has ended' },
  poorer: { name: 'Its people are poorer in 2100 than today, or the world has ended' },
  fighting: { name: 'Fighting inside the country', gloss: '25 or more killed in battle in a year' },
  civil: { name: 'A civil war', gloss: '1,000 or more killed in battle in a year' },
  coup: { name: 'A coup' },
  bomb: { name: 'A nuclear weapon is used in one of its wars' },
  famine: { name: 'A famine' },
  war: { name: 'A war with another state', gloss: '1,000 or more killed in battle in a year' },
  toll: { name: 'One in a hundred of its people killed in a year', gloss: 'by war, disease, disaster, hunger or an AI that escapes' },
  takeover: { name: 'A small group seizes power with the help of AI' },
}
/** What the score is, for it can rise while incomes fall, and what takes it down where it falls: the part of its score that falls furthest, where one falls by more than a point of a hundred. */
const because: Record<(typeof lifeParts)[number], string> = { health: 'most of all, shorter lives', comfort: 'most of all, lower incomes', safety: 'most of all, less safety', surroundings: 'most of all, hotter or dirtier air', law: 'most of all, weaker law', liberty: 'most of all, fewer liberties' }
function reasonOf({ falls }: { falls: number[] }): string {
  const lowest = falls.indexOf(Math.min(...falls))
  return `from health, income, safety, air, law and liberties${falls[lowest] < -0.01 ? ` · ${because[lifeParts[lowest]]}` : ''}`
}
/** Rarer things are left out, but for the one that everybody asks about. */
const least = 0.01, always: Danger[] = ['civil']
/** Levels 4 and 5 under each assumption. */
const levels = levelsFile as unknown as LevelsFile, worst = Object.values(levels.rows).map((row) => (row.levels[3] + row.levels[4]) / levels.futures)
export function risksOf({ dossier }: { dossier: Dossier }): Risk[] {
  const { iso3 } = dossier
  const { dangers, across, wars, falls } = ahead.countries[iso3]
  /** The states it is fighting now. */
  const now = new Set(dossier.rivals.filter((rival) => rival.rung === 5).map((rival) => rival.iso3))
  const states = wars.filter(([, share]) => share >= least).slice(0, 4).map(([other, share, low, high]): Risk => ({ name: `War with ${inSentence({ name: nationOf({ iso3: other }).name })}${now.has(other) ? ' again' : ''}`, share: share, low: low, high: high }))
  const inside = (seen.inside as Record<string, { worst: number }>)[iso3]?.worst ?? 0
  /** What already goes on there in 2026 is said to go on. */
  const going: Partial<Record<Danger, boolean>> = { fighting: inside >= 25, civil: inside >= 1000 }
  const own = (Object.keys(said) as Danger[]).filter((danger) => dangers[danger] >= least || always.includes(danger)).map((danger): Risk => ({ ...said[danger], ...(danger === 'worse' ? { gloss: reasonOf({ falls: falls }) } : {}), ...(going[danger] ? { gloss: `as in 2026: ${said[danger].gloss}` } : {}), share: dangers[danger], low: across[danger][0], high: across[danger][1] }))
  return [...states, ...own, { name: 'Half of humanity is killed or loses decent living conditions, there and everywhere', share: levels.rows.severe.levels.slice(3).reduce((sum, count) => sum + count, 0) / levels.futures, low: Math.min(...worst), high: Math.max(...worst), all: true }].sort((a, b) => b.share - a.share)
}

export type Quarrel = { title: string; anchor: string; sides: string[]; /** The share of futures in which it turns into fighting; null where people are killed over it already. */ share: number | null }
/** The divides that matter most: those already fought over, then those likeliest to be. */
export function quarrelsOf({ dossier, most }: { dossier: Dossier; most: number }): { all: number; shown: Quarrel[] } {
  const { iso3, divides } = dossier, shares = ahead.countries[iso3].divides
  const ranked = [...divides].sort((a, b) => Number(b.rung >= 4) - Number(a.rung >= 4) || (shares[b.id] ?? 0) - (shares[a.id] ?? 0) || b.rung - a.rung)
  return { all: divides.length, shown: ranked.slice(0, most).map((divide) => ({ title: divide.title, anchor: slugOf({ id: divide.id }), sides: divide.sides.map((side) => side.name), share: divide.rung >= 4 ? null : (shares[divide.id] ?? 0) })) }
}
/** Two ends as one text: `9 to 17%`, or one figure where they round to the same. */
export const rangeOf = ({ low, high }: { low: number; high: number }): string => { const [from, to] = [low, high].map((share) => percentOf({ share: share })); return from === to ? to : from === 'under 1%' ? `up to ${to}` : `${from.slice(0, -1)} to ${to}` }
export const percentOf = ({ share }: { share: number }): string => (share < 0.005 ? 'under 1%' : `${Math.round(100 * share)}%`)
