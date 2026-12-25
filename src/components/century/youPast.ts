import { reader, sameBirth } from './runtime.ts'
import { forgetSeen } from './youSeen.ts'
import { called, isRole, type Role } from '../../model/century/life-people.ts'
import type { Life, Relative } from '../../model/century/life.ts'

/** The lives a reader has had, the last one first, kept in this browser only: whose, in which future, without which events, and in which words. */
export type Past = {
  born: number; iso3: string; place: string; seed: number; telling: string; /** The events taken out. */ keys: string[]; /** The same in words: "the war with Mali in 2052". */ gone: string[]
  /** Who this is to the reader, where they have said it, and the lives that were known when it was told. */ role?: Role | null; kin?: Relative[]
}
const key = 'century-lives', most = 40
export const pastLives = (): Past[] => JSON.parse(localStorage.getItem(key) ?? '[]') as Past[]

type Birth = { born: number; iso3: string }
type Which = Birth & { seed: number; keys: string[] }
const alike = (a: Birth, b: Birth): boolean => a.born === b.born && a.iso3 === b.iso3
const same = (a: Which, b: Which): boolean => alike(a, b) && a.seed === b.seed && a.keys.join() === b.keys.join()
export function keepPast({ life, keys, gone, role, kin = [] }: { life: Life; keys: string[]; gone: string[]; /** Left out where nobody has said who it is, or where somebody else said it in a link. */ role?: Role | null; kin?: Relative[] }): void {
  const known = role ?? roleOf(life) ?? (sameBirth(reader(), life) ? 'me' : null), now: Past = { born: life.born, iso3: life.iso3, place: life.place, seed: life.seed, telling: life.telling, keys: keys, gone: gone, ...(known === null ? {} : { role: known }), ...(kin.length === 0 ? {} : { kin: kin }) }
  localStorage.setItem(key, JSON.stringify([now, ...pastLives().filter((past) => !same(past, now))].slice(0, most)))
}
/** Who a birth is to this reader, in whatever future they have read of it. */
export const roleOf = (birth: Birth): Role | null => pastLives().find((past) => alike(past, birth) && isRole(past.role))?.role ?? null
/** Keeps who somebody is, in every future. There is one “I”, one mother and one father. */
export function nameThem({ who, role }: { who: Birth; role: Role | null }): void {
  const only = role === 'me' || role === 'mother' || role === 'father'
  localStorage.setItem(key, JSON.stringify(pastLives().map((past): Past => (alike(past, who) ? { ...past, role: role } : only && past.role === role ? { ...past, role: null } : past))))
}
/** The other births that this reader has read of in the same century: their own first, then those nearest to them, then the last ones read. */
export function besideAll({ asked, own }: { asked: Which; /** The reader's own birth. */ own: Birth | null }): Past[] {
  const others = pastLives().filter((past) => past.seed === asked.seed && past.keys.join() === asked.keys.join() && !alike(past, asked)), near = (past: Past): number => (own !== null && alike(past, own) ? 0 : isRole(past.role) ? 1 : 2)
  return others.map((past, at) => ({ past: past, at: at })).sort((a, b) => near(a.past) - near(b.past) || a.at - b.at).map(({ past }) => past)
}
export const besideOf = (asked: Parameters<typeof besideAll>[0]): Past | null => besideAll(asked)[0] ?? null
/** Several lives in one address: the first as it is found alone, and each of the others after it, with who they are. */
export const pairOf = ({ address, other }: { address: string; other: Pick<Past, 'born' | 'iso3' | 'telling' | 'role'> }): string => `${address}&with=${other.born}.${other.iso3}.${other.telling === '' ? '0' : other.telling}${other.role ? `.${other.role}` : ''}`
/** Another life that an address names. */
export function pairIn({ text }: { text: string | null }): { born: number; iso3: string; telling: string; role?: Role } | null {
  const [, born, iso3, telling, role] = /^(\d{4})\.([A-Z]{3})\.([0-9a-z-]+)(?:\.([a-z]+))?$/.exec(text ?? '') ?? []
  return born === undefined ? null : { born: Number(born), iso3: iso3, telling: telling, ...(isRole(role) ? { role: role } : {}) }
}
/** The words in which this reader has had a life, if they have. */
export const pastOf = (asked: Which): Past | null => pastLives().find((past) => same(past, asked)) ?? null
export const tellingOf = (asked: Which): string | null => pastOf(asked)?.telling ?? null
/** The telling of somebody else's life that this reader has read in the same country and the same future. */
export const twinOf = (asked: Which): string | null => pastLives().find((past) => past.born !== asked.born && same({ ...past, born: asked.born }, asked))?.telling ?? null
/** Forgets the lives, and what was read in them. */
export function forgetPast(): void {
  localStorage.removeItem(key)
  forgetSeen()
}

/** Where a life is found, in the same words for everyone. The first telling is written 0: an address that names none is told in the reader’s own words. Somebody the life was told with is named, since it is told of them. */
export const addressOf = ({ life, keys, role = null, kin = [] }: { life: Pick<Past, 'born' | 'iso3' | 'seed' | 'telling'>; keys: string[]; role?: Role | null; kin?: Relative[] }): string =>
  `/century/you/?${role === null ? '' : `as=${role}&`}born=${life.born}&in=${life.iso3}&future=${life.seed}&telling=${life.telling === '' ? '0' : life.telling}${kin.map((other) => `&kin=${other.born}.${other.iso3}.${other.role}`).join('')}${without({ keys: keys })}`
/** The people that an address says a life was told with. */
export function kinIn({ texts }: { texts: string[] }): Relative[] {
  return texts.flatMap((text) => {
    const [, born, iso3, role] = /^(\d{4})\.([A-Z]{3})\.([a-z]+)$/.exec(text) ?? []
    return role !== undefined && (isRole(role) || role === 'parent' || role === 'grandchild') ? [{ born: Number(born), iso3: iso3, role: role }] : []
  })
}
export const without = ({ keys }: { keys: string[] }): string => keys.map((name) => `&without=${encodeURIComponent(name).replaceAll('%3A', ':')}`).join('')
/** France 1994, future 757, without the war with Mali in 2052. Somebody named goes by that name first. */
export const calledPast = ({ place, born, seed, gone, role = null }: Past): string => `${role === null || role === undefined ? '' : `${role === 'me' ? 'Me' : called[role]}: `}${place.replace(/^the /, '')} ${born}, future ${seed.toLocaleString('en-US')}${gone.length === 0 ? '' : `, without ${gone.join(' and without ')}`}`
