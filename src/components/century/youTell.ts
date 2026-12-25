import type { Cut } from './taking.ts'
import { versionsOf, type Version } from './versions.ts'
import { pastOf, twinOf, type Past } from './youPast.ts'
import { seenBefore } from './youSeen.ts'
import { relativesOf, type Named } from '../../model/century/life-people.ts'
import type { Life, Relative } from '../../model/century/life.ts'

const sameKin = (a: Relative[], b: Relative[]): boolean => a.map(({ born, iso3, role }) => `${born}${iso3}${role}`).sort().join() === b.map(({ born, iso3, role }) => `${born}${iso3}${role}`).sort().join()
/** Whom this reader has read of in a future, as far as they are kin to one of them. */
export const kinRead = ({ who, seed, keys, pasts }: { who: Named; seed: number; keys: string[]; pasts: Past[] }): Relative[] =>
  relativesOf({ who: who, others: pasts.filter((past) => past.seed === seed && past.keys.join() === keys.join() && (past.born !== who.born || past.iso3 !== who.iso3)).map((past): Named => ({ born: past.born, iso3: past.iso3, role: past.role ?? null })) }).slice(0, 4)
/** A life as a link tells it, or as this reader has had it, or in words they have not read. Where somebody has been named in it since, it keeps every sentence that still holds. */
export async function tellOne({ who, seed, cuts, telling, kin, now = null, twin = null }: { who: Named; seed: number; cuts: Cut[]; telling: string | null; kin: Relative[]; /** The life on the page, with the people it was told with. */ now?: { life: Life; kin: Relative[] } | null; twin?: string | null }): Promise<Version[]> {
  const person = { born: who.born, iso3: who.iso3 }, which = { ...person, seed: seed, keys: [] }
  if (telling !== null) return versionsOf({ who: person, seed: seed, cuts: cuts, telling: telling, kin: kin })
  const past = pastOf(which), had = now !== null ? now : past === null ? null : { telling: past.telling, kin: past.kin ?? [] }
  if (had === null) return versionsOf({ who: person, seed: seed, cuts: cuts, seen: seenBefore(), telling: null, twin: twin ?? twinOf(which), kin: kin })
  if (sameKin(had.kin, kin)) return versionsOf({ who: person, seed: seed, cuts: cuts, telling: ('life' in had ? had.life.telling : had.telling) || '0', kin: kin })
  const old = 'life' in had ? had.life : (await versionsOf({ who: person, seed: seed, cuts: [], telling: had.telling || '0', kin: had.kin }))[0].life
  return versionsOf({ who: person, seed: seed, cuts: cuts, kin: kin, retold: old })
}
