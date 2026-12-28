/**
 * The people of a life. Everybody here has a mother and a father, a sister or a brother and a friend from school, and later perhaps a wedding and a child, and now and then somebody else comes by (life-company.ts). They are given at the start,
 * they come back when something happens, and some of them are there at the end. Who they are is drawn once for a person and a future, whatever the telling, and each of them has a death of
 * their own, drawn like the reader's (fate.ts). Where the reader has read the life of one of them in the same future, that person is born and dies in the years of that other life.
 */

import { family } from './life-family.ts'
import type { Fate } from './fate.ts'
import * as company from './life-company.ts'
import { lossOf } from './life-death.ts'
import { aged, fits, inWords, type Reader, type Trait } from './life-lines.ts'
import { dealtOut, keepWays, none, turnsOf, type Ways } from './life-share.ts'
import { capital } from './measure.ts'
import type { EventType } from './setup.ts'
import type { Words } from './words.ts'

/** Who a birth is to whoever holds the page. */
export type Role = 'me' | 'mother' | 'father' | 'daughter' | 'son' | 'child' | 'friend' | 'grandmother' | 'grandfather'
export const roles: Role[] = ['me', 'mother', 'father', 'daughter', 'son', 'child', 'friend', 'grandmother', 'grandfather']
export const isRole = (text: string | null | undefined): text is Role => roles.includes(text as Role)
const young: Role[] = ['daughter', 'son', 'child'], old: Role[] = ['mother', 'father']
/** What one of two people is to the other, from what each is to whoever holds the page. Null where that does not say it: the father of a father may be either grandfather. */
export function kinOf({ of, to }: { of: Role; to: Role }): Role | 'parent' | 'grandchild' | null {
  if (to === 'me') return of === 'me' ? null : of
  if (of === 'me') return old.includes(to) ? 'child' : young.includes(to) ? 'parent' : to === 'friend' ? 'friend' : to === 'grandmother' || to === 'grandfather' ? 'grandchild' : null
  if (old.includes(of) && young.includes(to)) return of === 'mother' ? 'grandmother' : 'grandfather'
  if (young.includes(of) && old.includes(to)) return 'grandchild'
  return null
}

/** A birth, and who it is to whoever holds the page. Null where nobody has said. */
export type Named = { born: number; iso3: string; role: Role | null }
/** How many years can lie between somebody and their mother, their grandmother or a friend from school. */
const apart: Record<string, [number, number]> = { parent: [14, 70], grandparent: [30, 120], friend: [0, 4] }
/** Who the others on a page are to one of them, where their roles say it and their years allow it. */
export function relativesOf({ who, others }: { who: Named; others: Named[] }): { born: number; iso3: string; role: Kin['role'] }[] {
  return others.flatMap((other) => {
    const role = who.role === null || other.role === null ? null : kinOf({ of: other.role, to: who.role }), older = who.born - other.born
    if (role === null) return []
    const [least, most, years] = role === 'friend' ? [...apart.friend, Math.abs(older)] : role === 'grandmother' || role === 'grandfather' ? [...apart.grandparent, older] : role === 'grandchild' ? [...apart.grandparent, -older] : old.includes(role as Role) || role === 'parent' ? [...apart.parent, older] : [...apart.parent, -older]
    return years < least || years > most ? [] : [{ born: other.born, iso3: other.iso3, role: role }]
  })
}
/** How a sentence about somebody begins, and what stands over their column. */
export const called: Record<Role, string> = { me: 'I', mother: 'My mother', father: 'My father', daughter: 'My daughter', son: 'My son', child: 'My child', friend: 'A friend', grandmother: 'My grandmother', grandfather: 'My grandfather' }

/** Somebody whose own life has been read in this future: what they are to the one who is told of, and the years of that life. */
export type Kin = { role: Role | 'parent' | 'grandchild'; born: number; /** Null where the record ends before they do. */ dies: number | null; /** How that life ends. */ fate: Fate; /** The years of their wedding and of their first child, as their own life has them. */ wedding: number | null; heir: number | null }
type Known = { born: number; /** The year they die, where it falls within the record. */ dies: number | null; /** How they die, where the record says it. */ fate: Fate | null }
export type Cast = {
  mother: Known; father: Known
  /** The one of the two whose life has been read, where nobody has said which. */
  parent: Known | null
  sibling: Known & { word: 'sister' | 'brother' }
  friend: Known & { she: boolean; /** What this life calls them. Every line is written with the first of `friends`. */ called: string }
  /** The year of a wedding, or null where there is none or it was before these years. */
  wedding: number | null
  /** The years in which the sister or the brother, the friend and somebody else come by. */
  meets: { who: 'sibling' | 'friend' | 'others'; year: number }[]
  child: (Known & { word: 'daughter' | 'son' | 'child'; /** The years of the child’s wedding and of the first grandchild. */ wedding: number | null; heir: number | null }) | null
}
/** Where a friend is from. The first is the word that the lines are written with. */
export const friends = [
  'friend from school', 'friend from the back row', 'friend from the old street', 'friend from the first form', 'friend from the school choir', 'friend from the next desk', 'friend from the football team', 'friend from the last bench', 'friend from the school bus', 'friend from the house opposite',
  'friend from the drama class', 'friend from the way to school', 'friend from the swimming lessons', 'friend from the school kitchen', 'friend from the chess club', 'friend from the last year of school', 'friend from the first summer job', 'friend from the school band', 'friend from the corner shop',
] as const
type Luck = { uniform: (name: string, key: string, year: number) => number }
/** Nobody whose childhood is still to come is given to the reader and then taken away: these people have all grown up. */
const grown = 16
/** Who is in a life, drawn for this person in this future. `fateOf` draws how one of them dies, from the first year in which they can. */
export function castOf({ born, own, kin, luck, fateOf, today, from, ends, calm }: { born: number; /** Names the person in the draws. */ own: string; kin: Kin[]; luck: Luck; fateOf: (asked: { name: string; born: number; since: number }) => Fate; /** The last year that everybody who is given here has lived through, if they were born by then. */ today: number; from: number; /** The year in which this person dies. */ ends: number; /** Whether a year is without a war or a catastrophe at home. */ calm: (year: number) => boolean }): Cast {
  const one = (what: string): number => luck.uniform(`people ${what}`, own, born), known = (...names: Kin['role'][]): Kin | undefined => kin.find(({ role }) => names.includes(role))
  const read = (of: Kin): Known => ({ born: of.born, dies: of.dies, fate: of.dies === null ? null : of.fate })
  const drawn = ({ what, born: birth, since }: { what: string; born: number; since: number }): Known => { const fate = fateOf({ name: `${own} ${what}`, born: birth, since: since }); return { born: birth, dies: fate.within ? fate.year : null, fate: fate.within ? fate : null } }
  const either = known('parent'), mum = known('mother'), dad = known('father'), her = mum?.born ?? born - 20 - Math.floor(14 * one('mother')), his = dad?.born ?? her - Math.floor(7 * one('father'))
  // Both parents are there when the reader is born. Where the page does not know which of them it has read of, both are there as long as that one.
  const mother = mum ? read(mum) : either ? { ...read(either), born: her } : drawn({ what: 'mother', born: her, since: born + 1 }), father = dad ? read(dad) : either ? { ...read(either), born: his } : drawn({ what: 'father', born: his, since: born + 1 })
  const apart = [-6, -4, -3, -2, 2, 3, 4, 5][Math.floor(8 * one('sibling'))], heir = known('daughter', 'son', 'child'), grand = known('grandchild'), friend = known('friend')
  const adult = (birth: number): number => Math.max(today + 1, birth + grown)
  const sibling = { ...drawn({ what: 'sibling', born: born + apart, since: adult(born + apart) }), word: one('sibling word') < 0.5 ? 'sister' as const : 'brother' as const }, she = one('friend') < 0.5
  const school = friend ? read(friend) : drawn({ what: 'friend', born: born, since: adult(born) })
  /** The first year without a war from one on, or that one where the next few have it too. */
  const inPeace = (year: number): number => year + Math.max(0, [0, 1, 2, 3].findIndex((k) => calm(year + k)))
  const married = one('wedding') < 0.8 ? inPeace(born + 25 + Math.floor(9 * one('wedding year'))) : null
  const birthOf = (): number | null => { if (grand === undefined && one('child') >= 0.84) return null; const year = grand === undefined ? born + 27 + Math.floor(9 * one('child year')) : Math.round((born + grand.born) / 2); return year < ends ? year : null }
  const child = ((): Cast['child'] => {
    // Somebody who does not live to be sixteen has a line of their own, and no part in anybody else's story.
    if (heir) return heir.fate.age < grown || heir.born >= ends ? null : { ...read(heir), word: heir.role === 'daughter' || heir.role === 'son' ? heir.role : 'child', wedding: heir.wedding, heir: grand?.born ?? heir.heir }
    const year = birthOf()
    if (year === null) return null
    const life = drawn({ what: 'child', born: year, since: adult(year) }), theirs = one('their wedding') < 0.8 ? year + 24 + Math.floor(6 * one('their wedding year')) : null, next = grand?.born ?? (one('their child') < 0.8 ? year + 27 + Math.floor(8 * one('their child year')) : null)
    const lives = (when: number | null): number | null => (when !== null && (life.dies === null || when < life.dies) ? when : null)
    return { ...life, word: one('child word') < 0.5 ? 'daughter' : 'son', wedding: lives(theirs), heir: lives(next) }
  })()
  // Somebody who is old when the record begins sees both of them soon. Everybody else sees each of them once as a grown person, and once when both are old.
  // One of the two times is enough for most people, so that there is room for others.
  const old = from - born, meet = ({ who, times }: { who: 'sibling' | 'friend' | 'others'; times: [number, number][] }): Cast['meets'] => {
    const other = who === 'sibling' ? sibling : who === 'friend' ? school : { born: born, dies: null }, first = Math.max(from + 2, born + 18, other.born + 18), last = Math.min(ends, other.dies ?? ends) - 2, [soon, late] = times.map(([at, wide], k) => Math.round(at + wide * one(`meets ${who} ${k}`)))
    if (last < first) return []
    // Where one of the two does not get that far, or where the two years would nearly be one, they meet while both are there.
    const once = soon <= last ? Math.max(first, soon) : Math.round(first + 0.35 * (last - first)), again = late <= last && late - once >= 5 ? late : Math.round(once + 0.7 * (last - once))
    const both = again - once >= 5, luck = one(`meets ${who} often`)
    if (who === 'others' && one('meets nobody') < 0.3) return []
    // Whoever is named at the start comes back: by a visit, or by a death that is told. More than that from everybody is a list.
    const buried = who !== 'others' && other.dies !== null && other.dies < ends
    return ((who === 'others' || buried) && one(`meets ${who} at all`) < (buried ? 0.1 : 0.45) ? [] : !both ? [once] : luck < 0.25 ? [once, again] : luck < 0.6 ? [once] : [again]).map((year) => ({ who: who, year: year }))
  }
  const meets = (old >= 58 ? [...meet({ who: 'sibling', times: [[from + 3, 3], [from + 14, 5]] }), ...meet({ who: 'friend', times: [[from + 7, 3], [from + 20, 5]] }), ...meet({ who: 'others', times: [[from + 5, 6], [from + 12, 9]] })] : [...meet({ who: 'sibling', times: [[Math.max(from + 3, born + 21), 9], [born + 62, 8]] }), ...meet({ who: 'friend', times: [[Math.max(from + 8, born + 36), 12], [born + 73, 8]] }), ...meet({ who: 'others', times: [[Math.max(from + 5, born + 24), 28], [born + 60, 24]] })])
  return {
    mother: mother, father: father, parent: either === undefined ? null : read(either), sibling: sibling, friend: { ...school, she: she, called: friends[Math.max(0, Math.floor((2 * friends.length - 1) * one('friend called')) - friends.length + 1)] },
    // A wedding in the year of a birth, or after it, would need a word of its own.
    wedding: married === null || married <= from || married >= ends || (child !== null && married >= child.born) ? null : married, child: child, meets: meets,
  }
}
/** Puts the people of a life into a line: {Sister}, {Child}, {she} and {her} after either, and the same for the friend. */
export function named({ text, cast, about }: { text: string; cast: Cast; /** Whom “she” means, where the line does not name the child. */ about?: 'sibling' | 'friend' | 'child' }): string {
  const who = about ?? (/\{[Cc]hild\}/.test(text) ? 'child' : /\{[Ss]ister\}/.test(text) ? 'sibling' : 'friend')
  const word = who === 'child' ? (cast.child?.word ?? 'child') : who === 'sibling' ? cast.sibling.word : cast.friend.she ? 'sister' : 'brother'
  const [she, her, hers] = word === 'child' ? ['they', 'them', 'their'] : word === 'daughter' || word === 'sister' ? ['she', 'her', 'her'] : ['he', 'him', 'his']
  const child = `your ${cast.child?.word ?? 'child'}`, sister = `your ${cast.sibling.word}`, big = (part: string): string => part[0].toUpperCase() + part.slice(1)
  return text.replaceAll('{child}', child).replaceAll('{Child}', big(child)).replaceAll('{sister}', sister).replaceAll('{Sister}', big(sister)).replaceAll('{she}', she).replaceAll('{She}', big(she)).replaceAll('{her}', her).replaceAll('{hers}', hers).replaceAll('{Hers}', big(hers))
}

/** Whom a line needs. */
type Needs = 'child' | 'sibling' | 'friend' | 'mother' | 'father'
const needsOf = (text: string): Needs[] => [...(/\{[Cc]hild\}|\b[Yy]our grand(son|daughter|child)/.test(text) ? ['child' as const] : []), ...(/\b[Yy]our mother\b/.test(text) ? ['mother' as const] : []), ...(/\b[Yy]our father\b/.test(text) ? ['father' as const] : [])]
/** Whether a line speaks of nobody who is dead, not yet born or not in this life. The words “your son” in a line about any country fit a life with a son. */
export function speaksOf({ text, cast, year }: { text: string; cast: Cast; year: number }): boolean {
  const alive = ({ born, dies }: Pick<Known, 'born' | 'dies'>): boolean => year > born && (dies === null || year < dies), child = cast.child !== null && year >= cast.child.born && (cast.child.dies === null || year < cast.child.dies) ? cast.child : null
  if (/\b[Yy]our friend from school\b/.test(text) && !alive(cast.friend)) return false
  if (/\b[Yy]our grand(son|daughter|child)\b/.test(text) && !(child !== null && child.heir !== null && year >= child.heir)) return false
  if (needsOf(text).some((need) => (need === 'mother' ? !alive(cast.mother) : need === 'father' ? !alive(cast.father) : child === null))) return false
  if (/\b[Yy]our parents\b/.test(text) && !(alive(cast.mother) && alive(cast.father))) return false
  if (/\b[Yy]our (sister|brother)\b|\{[Ss]ister\}/.test(text) && !(alive({ ...cast.sibling, born: cast.sibling.born - 1 }) && (/\{[Ss]ister\}/.test(text) || new RegExp(`\\b[Yy]our ${cast.sibling.word}\\b`).test(text)))) return false
  if (/\b[Yy]our (daughter|son)\b/.test(text) && !(child !== null && new RegExp(`\\b[Yy]our ${child.word}\\b`).test(text))) return false
  return !/\b[Yy]our (child|children)\b/.test(text) || child !== null
}

/** A private line, when it can be said, and what is left of it at the end of the life. */
export type Private = readonly [text: string, after: string, ...where: Trait[]]
export type Occasion = 'withSibling' | 'withFriend' | 'withOthers' | 'father' | 'mother' | 'parent' | 'sibling' | 'friend' | 'child' | 'grandmother' | 'grandfather' | 'wedding' | 'birth' | 'grandchild'
/** The deaths among them. */
export const deaths = new Set<Occasion>(['father', 'mother', 'parent', 'sibling', 'friend', 'child', 'grandmother', 'grandfather'])
/** The years of a life that have an entry of their own, whatever the country is doing. */
export const occasions: Record<Exclude<Occasion, Visit | 'child'>, readonly Private[]> = {
  sibling: [
    ...family.sibling,
    ['For a while you still turned round to say something to {her}.', 'You had never quite stopped turning round to say something to {sister}.'], ['Nobody else had known what the old house smelled of.', 'You were the only one left who knew what the old house had smelled of.'],
    ['{She} had left you the good pan, with a note.', 'You still cooked in the pan that {sister} had left you, and had kept the note.', 'able'], ['That evening you sat on the stairs where you had both used to sit.', 'You had sat once a year on the stairs where you and {sister} used to sit.'],
    ['You had meant to ask {her} about one summer, and there was nobody else to ask.', 'You had made up the rest of that summer for yourself, since {sister} could not be asked.'], ['You were given {hers} coat, and wore it when it was cold enough.', 'You had worn out {sister}’s coat, and kept the buttons.', 'winter'],
    ['{Hers} half of the photographs came in a box, and now you had all of them.', 'You had all the photographs, yours and {sister}’s, and had put them back in order.', 'able'], ['You were the oldest one left who knew all the verses.', 'You had taught somebody all the verses, now that {sister} could not.'],
  ],
  friend: [
    ...family.friend,
    ['You wrote down that week everything you could remember of the two of you, and it was mostly bicycles.', 'You had written down everything you could remember of your friend, and read it once a year.'], ['Nobody else had known you with that haircut.', 'Since your friend’s death nobody had known you with that haircut.'],
    ['You were asked to speak, and told the one about the goat.', 'You had told the one about the goat for your friend, and never again.'], ['For a month you went on saving up things to say.', 'You had never quite stopped saving up things to say to your friend.'],
  ],
  grandmother: [
    ...family.grandmother,
    ['You were given her kettle.', 'You still had your grandmother’s kettle.'], ['She had known all your names, including the ones you had given up.', 'Nobody had called you by your first small name since your grandmother.'],
    ['You learned only then what she had been like at twenty.', 'You had told everybody what your grandmother had been like at twenty.'], ['She had kept your place at the table, and it was kept for her now.', 'There was always one place too many at your table. You had that from your grandmother.'],
  ],
  grandfather: [
    ...family.grandfather,
    ['You were given his knife, and told what it had cut.', 'You still had your grandfather’s knife, and knew what it had cut.'], ['He had promised to show you how it was done, and mostly he had.', 'You still did it the way your grandfather had shown you.'],
    ['You learned only then what he had been like at twenty.', 'You had told everybody what your grandfather had been like at twenty.'], ['His hat was too large for everybody.', 'Your grandfather’s hat had never fitted anybody.'],
  ],
  grandchild: [
    ...family.grandchild,
    ['Your first grandchild was born that week, and looked like somebody with whom you had quarrelled.', 'Your grandchild had your mouth, and used it.'], ['Your first grandchild was born that night. You were sent home to sleep, and walked about until it was light.', 'You had once walked about all night for a grandchild, and would have done it again.'],
    ['Your first grandchild was born that month, and {child} rang to ask you how one holds it.', '{Child} still said that you had been the one who knew how to hold it.'], ['Your first grandchild was born that week. You said that you would not give advice, and gave none until the Thursday.', 'You had given your grandchild one piece of advice in all those years, and it was about shoes.'],
  ],
  father: [
    ...family.father,
    ['Your father died that month. You had his watch, and wound it.', 'You wound your father’s watch every evening to the end, and it was always four minutes slow.'],
    ['Your father died that week. He had known how everything in the house was mended, and had told nobody.', 'You could mend everything in the house, like your father, and you had told everybody.'],
    ['That was the year your father died. For a while you went on keeping things to tell him.', 'You had never quite stopped keeping things to tell your father.'],
    ['Your father died that week. People came who had known him as a boy, and you asked them to go on.', 'You told people what your father had been like as a boy, as if you had been there.'],
    ['Your father died that month. He had kept every nail, sorted, in tins.', 'Your father’s tins of nails were still in the house, and you had added to them.'],
    ['Your father died that month. His coat hung by the door until the spring, and people greeted it.', 'You had worn out your father’s coat, and kept the buttons.', 'winter'],
    ['Your father died that week, in the afternoon, between two of his own sentences.', 'You never found out how your father’s last sentence was to have ended, and you had tried several.'],
    ['Your father died that month. You had his nose, and now you had his chair.', 'Your father’s chair had been given three new seats, and was still called his.'],
    ['Your father died that month. In a drawer you found every drawing you had ever given him.', 'The drawings that your father had kept were in your own drawer by then.', 'able'],
    ['Your father died that week. You were asked for a few words, and said that he would have wanted fewer.', 'You had asked for few words at the end, like your father.'],
    ['Your father died that week. He had telephoned the evening before, to ask what time it was where you were.', 'Your father’s number was still the first one in your telephone.', 'able'],
    ['Your father died before dawn, and was buried before the evening prayer. The whole street walked behind him.', 'You had walked behind everybody in the street, since the street had walked behind your father.', 'soon'],
    ['Your father died that month. People came for days, from places you had only heard named, and the house fed all of them.', 'In places you had only heard named, people greeted you by your father’s name.', 'guests'],
    ['Your father died that month. He had asked for something small, and four hundred people came to it.', 'You had asked for something small as well, and knew what would come of it.', 'guests'],
    ['Your father died that week. You carried his photograph in front of the others, and it was heavier than a photograph.', 'Your father’s photograph stood where you could say good morning to it.', 'portrait'],
    ['Your father died that week. On the thirteenth day the house was full of people, and on the fourteenth it was only the house.', 'You had kept the day of your father’s death every year, and the food was what he had liked.', 'thirteen'],
    ['Your father died that month. He had left a list of who was owed what, and it came out even.', 'You had made a list of who was owed what, like your father, and it came out nearly even.'],
    ['Your father died that year. He had been right about the roof.', 'The roof was still holding, as your father had said it would.'],
    ['Your father died that month. {Sister} had been with him, and told you all of it twice, because you asked.', 'You and {sister} had spoken of your father’s last evening so often that you both remembered being there.'],
    ['Your father died that week. He had taught you to whistle, and for some days you could not.', 'People in the house knew where you were by your father’s tune. You did not know that you were whistling it.'],
    ['Your father died that year. His stick stood by the door, and nobody moved it.', 'You had used your father’s stick in the end. It was the right length.'],
    ['Your father died that month. You learned at the funeral that he had once been a very good dancer.', 'You had asked everybody of his age, and nobody would say where your father had danced.'],
    ['Your father died that week. The bench where he used to sit stayed empty for a month, and then it was yours.', 'You sat on your father’s bench, and people asked you what they used to ask him.'],
    ['Your father died that month. For years he had said that he was only a little tired.', 'You said that you were only a little tired. You had that from your father.'],
  ],
  mother: [
    ...family.mother,
    ['Your mother died that month. There was a list in her bag, and you were on it.', 'The list from your mother’s bag was in your pocket, with your name on it.', 'able'],
    ['Your mother died that week. The neighbours brought forty dishes, and you gave back forty plates.', 'You had cooked for every house in mourning since your mother’s, and had lost count of the plates.', 'dishes'],
    ['That was the year your mother died. You went on knowing her telephone number.', 'You still knew your mother’s telephone number, and nobody else’s.', 'able'],
    ['Your mother died that month. Your first drawing was in her cupboard, under the good cloth.', 'Your mother’s good cloth was used every week by then, and had a stain that you defended.'],
    ['Your mother died that month. For a year you went on buying what she liked.', 'There was always something in your house that only your mother had liked.', 'able'],
    ['Your mother died that month, and there was nobody left who could tell you what you had been like.', 'You had made up for yourself what you had been like as a child, since your mother could not be asked.'],
    ['Your mother died that year. She had written the names on the backs of the photographs, all but one.', 'You never did find out who that was, in your mother’s photograph.', 'able'],
    ['Your mother died that week. She had asked you the day before whether you were warm enough.', 'You asked everybody whether they were warm enough. You had that from your mother.', 'winter'],
    ['Your mother died that month. You cooked what she used to cook, and it was not the same, and everybody ate it.', 'In the end it tasted as it had at your mother’s, and you could not say what you had done.'],
    ['Your mother died in the night, and was buried the next day at noon. The street was full of people whom she had fed.', 'You had fed people as your mother did, and lost count, as she had.', 'soon'],
    ['Your mother died that month. The women of her family came and took over the house, and for a week you were nobody’s host.', 'You had been one of those who take over a house in mourning, since your mother’s.', 'guests'],
    ['Your mother died that month. In the mornings you put rice before her photograph, and told her what was new.', 'You had told your mother’s photograph everything, and it had never once interrupted.', 'portrait'],
    ['Your mother died that week. For some days no fire was lit in the house, and the neighbours cooked.', 'You had never let a house in mourning cook for itself, since your mother’s.', 'thirteen'],
    ['Your mother died that month. {Sister} took the ring and you took the pan, and each of you thought it was the better half.', 'You and {sister} each still thought that you had the better half of your mother’s things.'],
    ['Your mother died that week. She had paid everything until the end of the month.', 'You had always paid until the end of the month, like your mother.'],
    ['Your mother died that month. By then she had called everybody in the house by your name, and nobody had minded.', 'Half the people in the house still answered to your name. That was your mother’s doing.'],
    ['Your mother died that week, in her own bed, with the window open. She had asked for the window.', 'You had slept with the window open since your mother’s death, in every weather.'],
    ['Your mother died that year. You heard from strangers how funny she had been.', 'You told your mother’s jokes by then, and got the ends right.'],
    ['Your mother died that week. You had talked to her on the last evening for an hour, about nothing.', 'You could still say what you and your mother had talked about on that last evening. It was soup.'],
    ['Your mother died that month. She had hidden money in four places, and you found three.', 'The fourth place in which your mother had hidden money was never found, and everybody had a theory.'],
    ['Your mother died that month. Her garden went on for a year as if she were in it.', 'Something of your mother’s still came up every year, beside your door.'],
    ['Your mother died that week. She had kept your first shoes, and they were smaller than anybody believed.', 'Your first shoes stood on the shelf again, where your mother had had them.', 'able'],
    ['Your mother died that month. {Sister} rang every evening for a while, and neither of you said why.', 'You and {sister} had gone on ringing each other in the evenings, since your mother.', 'able'],
    ['Your mother died that year. She had sung while she worked, and you noticed it when it was quiet.', 'You sang while you worked, and knew from whom you had it.'],
  ],
  parent: [
    ['The one who had taught you to walk died that month.', 'You had taught others to walk since, in the way in which you had been taught.'],
    ['You lost that month the one who had known you longest.', 'You had tried to remember what the one who had known you longest used to say about you. It was that you had been loud.'],
    ['For some weeks you picked up the telephone expecting that voice.', 'When the telephone rang early, you still expected one voice.'],
    ['You sat that week beside the bed in which you had once been allowed to sleep when there was thunder.', 'When there was thunder, you still thought of whose bed you had been allowed into.'],
    ['You cleared out that month the house in which you had been small.', 'You still knew which stair creaked in the house in which you had been small.'],
    ['There was one voice fewer that year that could say your name as a reproach.', 'Nobody had said your name as a reproach since then, not in that way, and you had missed it.'],
  ],
  wedding: [
    ['You got married that month. It rained, and in the photographs everybody is under one tree.', 'The tree from your wedding photographs was still there, and everybody had been shown it once.'],
    ['You got married that week, and your uncle spoke for most of an hour.', 'At every wedding since your own you had asked first who was going to speak.'],
    ['You got married that month, in borrowed shoes.', 'You had given back the shoes from your wedding, and had been sorry ever since.'],
    ['You got married that month. {Sister} wept from beginning to end, and said that it was the dust.', '{Sister} never admitted that it had not been the dust, at your wedding.'],
    ['You got married that month. Your friend from school was to bring the rings, and could not find them for a long minute.', 'Your friend from school was asked about the rings to the end of {hers} days.', 'rings'],
    ['You got married that month, and danced with a great-aunt who led.', 'Nobody had led you as well since the great-aunt at your wedding.'],
    ['You got married that month, and the music came on the back of a lorry.', 'You knew the songs from the lorry at your wedding, all nine of them, in order.', 'poor'],
    ['You got married that month. Your aunts had chosen one cloth, and two hundred people wore it.', 'Some of the cloth from your wedding was still in the house. It had become curtains, and then a shirt.', 'guests'],
    ['You got married that month. It took three days, and you sat through most of it.', 'You had sat through many weddings since your own, and could do it with your eyes open.', 'days'],
    ['You got married that month. You remember the shoes, and one sentence.', 'You had kept the one sentence from your wedding, and had said it twice more, when it was needed.'],
    ['You got married that week, in front of four people and a man who wanted his lunch.', 'The office where you got married had become a bakery, and you thought that right.', 'rich'],
    ['You got married that month, and two aunts spoke to each other for the first time since you were a child.', 'The two aunts from your wedding had never stopped talking since.'],
    ['You got married that month. {Sister} had cooked for two days, and your friend from school ate for three.', 'People still spoke of what {sister} had cooked for your wedding, and nobody else’s was compared to it.'],
    ['You got married that month. Your father danced, which nobody had seen before.', 'What people remembered of your wedding was your father, dancing.'],
    ['You got married that month. The lights went out in the middle, and nobody went home.', 'You had liked it when the lights went out, ever since your wedding.', 'poor'],
    ['You got married that month. Your friend from school told the story that you had asked {her} not to tell.', 'Your friend from school told that story again at the end, and this time you had asked for it.'],
    ['You got married that month. The cake leaned to one side all evening, and people went round the table to see it straight.', 'You had stood beside every cake since your own, in case it leaned.'],
    ['You got married that week, on a Tuesday, because it was cheaper.', 'Tuesday had stayed the best day of the week, since your wedding.'],
    ['You got married that month. You both said yes too early.', 'You had both said yes too early, at your wedding, and neither of you had taken it back.'],
    ['You got married that month, and a dog that nobody knew is in every photograph.', 'Nobody had ever found out whose dog it was, at your wedding.', 'able'],
    ['You got married that week. The music stopped at ten because of the neighbours, who were all there.', 'The neighbours still said of your wedding that the music should have gone on.'],
    ['You got married that month. The ring was too small, and you wore it on a string until the year was out.', 'You had the ring on a string again by then, and this time it was the finger.', 'rings'],
    ['You got married that month. Your mother had said that it would rain, and stood there under the only umbrella, content.', 'Your mother had been right about the rain at your wedding, and nobody had been allowed to forget it.'],
    ['You got married that week, and went on foot, because the car had fetched the wrong people.', 'You had met the people who got the car on your wedding day. They had had a very good time.', 'able'],
    ['You got married that month. The next morning there were nine people asleep in your kitchen.', 'You had never had as many people asleep in the kitchen as on the morning after your wedding.'],
    ['You got married that month. A child under the table tied your shoes together, and you walked in very small steps.', 'You had met the child who tied your shoes together at your wedding. It was a judge by then.'],
  ],
  birth: [
    ['{Child} was born that night. You counted {hers} fingers twice, and got ten both times.', 'You had never quite stopped counting, since the night {child} was born.'],
    ['{Child} was born that week, a month early.', '{Child} had come early once, and to nothing since.'],
    ['{Child} was born that morning. You had prepared something to say, and said “oh”.', 'What you had meant to say on the morning {child} was born, you had said in the end.'],
    ['{Child} was born that week. You carried {her} home as if the road were glass.', '{Child} walked beside you by then as you had once carried {her}, as if the road were glass.'],
    ['{Child} was born that month, and nobody in the house finished a sentence for weeks.', 'You and {child} still finished each other’s sentences.'],
    ['{Child} was born that month. {Sister} came to help, and slept through all of it.', '{Sister} had been reminded for the rest of your life that {she} slept through it.'],
    ['{Child} was born that night. Your mother said at once whom {she} looked like, and it was not you.', '{Child} looked like you by then, whatever your mother had said.'],
    ['{Child} was born that week. Your friend from school brought a coat that would have fitted a child of six.', '{Child} had worn the coat from your friend at six, for one winter, and it was still in the house.', 'winter'],
    ['{Child} was born that morning, and the whole street knew it before noon.', 'The street still asked you about {child} first, and about you afterwards.'],
    ['{Child} was born that month. On the eighth day {she} was given a name, and then the relatives added theirs.', '{Child} had been given five names, and came when you said any of them.', 'eighth'],
    ['{Child} was born that week, by the light of a telephone, and was loud.', 'The night {child} was born, by the light of a telephone, was the one you spoke of most.', 'bare'],
    ['{Child} was born that week. You learned to do everything with one hand.', 'You could still do everything with one hand. It dated from the year {child} was born.'],
    ['{Child} was born that month, in a week when nothing else went right.', 'You used to say that in the worst week of that year {child} was born, and that it had made up for the week.'],
    ['{Child} was born that night. You were told to sleep, and walked up and down until it was light.', 'You had walked up and down once until it was light, for {child}. {She} did it now for you.'],
    ['{Child} was born that week, and held your finger as if you were the one who might fall.', '{Child} held you by the arm by then, as if you were the one who might fall.'],
    ['{Child} was born that month. For three days {she} had no name, and answered to “well now”.', 'You still said “well now” to {child}, when nobody else was there.'],
    ['{Child} was born that week. You filled in the form and got your own name wrong.', 'The form with your own name spelled wrong, from the week {child} was born, was still in the file.', 'able'],
    ['{Child} was born that morning, and you went out for milk and told the man in the shop, and he told you about his.', 'The man in the shop had heard about {child} before anybody in the family.'],
    ['{Child} was born that month. You were shown how to hold {her}, and nobody has been able to take {her} from you since.', 'You had been shown once how to hold {child}, and had not needed to be told when to let go. You had been told, though.'],
    ['{Child} was born that night, in a hurry, and you had one shoe on.', 'You had met {child} for the first time with one shoe on, and {she} asked for the story on every birthday.'],
    ['{Child} was born that week. The house was so quiet that you went in to see whether {she} was breathing, and then {she} was not quiet.', 'You had never lost the habit of listening at the door, since {child} was born.'],
    ['{Child} was born that month. You had read a book about it, and it had been about somebody else’s.', 'You had lent out the book from the year {child} was born, with notes in the margin.', 'able'],
    ['{Child} was born that week. You learned eleven songs, and that ten of them did not work.', 'You still knew the one song that worked on {child}, and it worked on the next one too.'],
    ['{Child} was born that month, and you found out that you had been afraid of the wrong things.', 'You had got better at being afraid of the right things, since {child}.'],
  ],
}

/** The years in which nothing happens but that somebody comes by. */
type Visit = 'withSibling' | 'withFriend' | 'withOthers'
export const visits = new Set<Occasion | 'known'>(['withSibling', 'withFriend', 'withOthers'])
const isVisit = (kind: Occasion): kind is Visit => visits.has(kind)
const meetings: Record<Visit, readonly company.Meeting[]> = {
  withOthers: company.withOthers,
  withSibling: [
    ...company.withSibling,
    [18, 38, '{Sister} stayed with you that month, on the floor, and mended everything that rattled.', 'Nothing in your house had rattled since {sister} stayed.'], [18, 40, 'You lent {sister} money that month, and neither of you wrote it down.', 'You and {sister} had lent each other the same money, four or five times.'],
    [18, 44, '{Sister} rang that evening to ask how your mother made the rice. You did not know either, and then you both rang her.', 'You and {sister} had never found out how your mother made the rice.', 'able'], [20, 48, 'You and {sister} had not spoken for half a year, over a cupboard. That week {she} rang about something else.', 'The cupboard over which you and {sister} had once stopped speaking stood in {hers} kitchen, and you said that it looked well there.'],
    [18, 40, 'You taught {sister} to drive that month. You were both alive at the end of it, and {she} had a dent.', '{Sister} still said that the dent had been there before.', 'rich'], [20, 48, '{Sister} drove all night to bring you a chair. It was not about the chair.', 'You still had the chair that {sister} had driven all night to bring.', 'able'],
    [18, 40, '{Sister} cut your hair that week, and you went to work in a hat for a month.', 'You had let {sister} cut your hair once.'], [18, 44, 'You and {sister} raced to the bridge that evening, as grown people, and you let {her} win.', '{Sister} knew that you had let {her} win, that evening at the bridge. {She} had never said so.'],
    [20, 48, '{Sister} came that month to help you move, and carried everything, and gave {hers} opinion of all of it.', '{Sister} had been right about the curtains, all those years ago, and you had told {her}.'], [18, 48, 'You found a photograph that month of you and {sister} in one coat. You sent it, and had it back with a moustache.', 'The photograph of you and {sister} in one coat was on the wall, moustache and all.', 'able'],
    [22, 36, '{Sister} admitted that week who had broken the window. It had been nineteen years, and you had been punished for it.', 'You had been paid back for the window by {sister}, in cakes, over many years.'], [18, 44, 'You walked home nine kilometres that night with {sister}, because the last bus had gone, and it was too short.', 'You and {sister} had missed one bus, and never forgotten it.'],
    [18, 40, '{Sister} was given the bicycle that you had both been promised. You had it on Sundays.', 'The bicycle had been worn out on weekdays by {sister} and on Sundays by you.'], [18, 48, '{Sister} named a cat after you that month. It did not come when it was called.', '{Sister} had had three cats since the one with your name, and had called them all by it.'],
    [20, 57, 'You helped {sister} to paint a room that weekend, and you met in the middle of the wall in two different whites.', 'The wall where you and {sister} had met in two whites was never painted over.'], [20, 57, '{Sister} asked you for a recipe that month, and you left one thing out. {She} rang to say how good it was.', 'You had told {sister} in the end about the thing left out of the recipe. {She} had known.'],
    [18, 34, 'You sat up that night with {sister}, who had an examination in the morning, and learned more of it than {she} did.', 'You still knew what {sister} had been examined in, and {she} did not.'], [18, 57, '{Sister} sent you one glove that month, and you knew where the other one was.', 'You had one glove and {sister} had the other, and they had met twice.', 'winter'],
    [18, 57, 'You and {sister} shared one umbrella that evening for the length of a town, and each of you had one wet side.', 'You and {sister} had never agreed on which of you had held the umbrella.'], [20, 57, '{Sister} was angry with you that month on behalf of somebody else, and by the end of it you had both forgotten of whom.', 'You had been forgiven by {sister} for something, on behalf of somebody, and neither of you could say what.'],
    [18, 57, 'You lost to {sister} at draughts that evening, for the first time, and asked to see the rules.', 'You had beaten {sister} at draughts once more, on a birthday, and {she} had let you.'], [18, 57, '{Sister} rang that evening with a secret, and you had known it since the spring. You were astonished.', '{Sister} still believed that {she} had told you first.'],
    [58, 130, '{Sister} came for a week, and you quarrelled over how your mother had made the soup. You were both wrong.', 'You and {sister} each went on making the soup the right way.'], [58, 130, '{Sister} telephoned every Sunday at six. That was the year in which you began to sit down for it at half past five.', 'On Sundays at half past five you sat down and waited for {sister} to telephone.'],
    [58, 130, 'You and {sister} divided the last box from the old house. It was mostly string.', 'You had used most of your half of the string from the old house. {Sister} had not used any.'], [58, 130, 'At a wedding you were asked to say how it had been in your day. {Sister} corrected you twice.', '{Sister} had corrected your stories until they were true. They had been better before.'],
    [58, 130, '{Sister} came to look at the garden, and took home a cutting of everything.', 'Half of what grew in {hers} garden had come from yours. {Sister} said that it was the other way round.'], [58, 130, 'You and {sister} were the last two who knew the whole of one song. You sang it that evening, in the kitchen, twice.', 'You and {sister} had sung that song on every birthday since.'],
    [58, 130, '{Sister} had an operation that month. You sat in the corridor, and read one page of a newspaper for four hours.', 'You could still say what had been on the page that you read while {sister} was asleep.', 'able'], [58, 130, 'You asked {sister} that month what your first word had been. {She} said that it had been “no”.', '{Sister} was the last one who knew your first word.'],
    [58, 130, '{Sister} came by that afternoon with a list of things that you had borrowed. The first was from school.', 'You had given back everything on {sister}’s list but one thing, and you both knew which.'], [58, 130, 'You and {sister} went back to the old street that month, and argued with a stranger about which house it had been.', 'You and {sister} had agreed in the end that it had been the green house.'],
    [58, 130, '{Sister} fell asleep in your chair that evening in the middle of a sentence, and finished it when {she} woke.', '{Sister} had finished every sentence, in the end.'], [58, 130, 'You and {sister} compared your hands that evening, at the table, and they were the same hand.', 'You had only to look at {sister}’s hands to know how old you were.'],
    [58, 130, 'You found out that month that {sister} had paid your rent once, forty years before, and had never said so.', 'You had paid {sister} back the rent in the end, in a jar, and it was on your shelf again.', 'able'], [58, 130, 'You and {sister} were taken for an old couple at the station that day, and quarrelled so well that nobody doubted it.', 'You and {sister} had gone on quarrelling like an old couple, since it got you seats.'],
    [58, 130, '{Sister} could not find {hers} glasses that morning, and rang you from two hundred kilometres away. You told {her} where they were.', 'You had always known where {sister} had left {hers} glasses.', 'able'], [58, 130, 'You and {sister} planted potatoes that spring as your grandfather had, too deep, and had eleven.', 'You and {sister} had gone on planting potatoes too deep, out of loyalty.'],
    [58, 130, '{Sister} learned to swim that summer, at last, and you stood on the bank and held the towel.', 'You had held the towel for {sister} every summer since {she} learned to swim.'], [58, 130, '{Sister} brought you a jar that month with your mother’s writing on it. Neither of you opened it.', 'The jar that {sister} had brought, with your mother’s writing on it, had never been opened.'],
    [58, 130, 'You were asked that evening which of you had been the favourite. You and {sister} pointed at each other.', 'You and {sister} had never settled which of you had been the favourite.'], [58, 130, 'You counted {sister}’s pills that week and {she} counted yours, and each of you had something to say about it.', 'You and {sister} had counted each other’s pills every week since.', 'able'],
    [58, 130, 'You and {sister} listened that evening to a record that you had both claimed for fifty years. You both sang the scratch.', 'The record had gone to {sister} in the end, and you sang the scratch without it.', 'able'], [58, 130, '{Sister} gave you back a key that month. It was to the house you had both left at eighteen.', 'The key that {sister} had given back fitted nothing by then, and hung where you could see it.'],
  ],
  withFriend: [
    ...company.withFriend,
    [18, 50, 'Your friend from school slept on your floor for nine nights that month, and left a toothbrush.', 'The toothbrush that your friend from school had left was never thrown away.'], [18, 50, 'Your friend from school got married that month, and you held the coat.', 'You had once held a coat through a whole wedding, and your friend from school still thanked you for it.'],
    [18, 50, 'You carried a cupboard up four floors that month with your friend from school, and you were both too proud to put it down.', 'Neither you nor your friend from school had ever said how heavy that cupboard was.'], [18, 55, 'Your friend from school began to learn the accordion that year. You said that it was coming along.', 'Your friend from school could play the accordion in the end, and you had said so all along.'],
    [18, 55, 'Your friend from school lost {hers} work that month, and came to lunch every day until there was another. You said that you had cooked too much.', 'You had gone on cooking too much, in case your friend from school came by.'], [18, 55, 'Your friend from school rang at two in the morning that week, and you talked until it was light, about other people.', 'You and your friend from school had talked once until it was light, and it had settled most things.'],
    [20, 55, 'You ran into your friend from school at the station that day, and you both let the bus go.', 'You and your friend from school had missed one bus on purpose, and never been sorry.'], [32, 60, 'Your friend from school admitted that month that you had won the bet. It had taken twenty years.', 'You had won the bet, and your friend from school had said so, and you had it in writing.', 'able'],
    [25, 60, 'You and your friend from school walked past the school that evening, and each showed the other a different window.', 'You and your friend from school had never agreed on which window it had been.'], [20, 55, 'Your friend from school was ill for a month that year, and you went there after work and did the voices.', 'Your friend from school could do the voices by then, as you had done them.'],
    [20, 55, 'Your friend from school asked you that evening what you really thought. You said it, and the friendship took a year to mend.', 'You had told your friend from school the truth once, and {she} had thanked you for it very late.'], [18, 55, 'You and your friend from school painted a boat that week that belonged to neither of you.', 'The boat that you and your friend from school had painted was still blue.'],
    [18, 55, 'Your friend from school paid you back that month, with a cake, for something from the second year of school.', 'You had eaten the cake that your friend from school owed you, and said that you were even.'], [18, 55, 'You lent your friend from school a suitcase that month. It came back a year later with a stone in it.', 'The stone that had come back from your friend from school held the door open.', 'able'],
    [20, 55, 'You and your friend from school set out that Sunday to climb a hill, and found a place to eat at the foot of it.', 'You and your friend from school had never seen that hill from the top.'], [18, 55, 'Your friend from school cut a face out of the newspaper that week, of somebody who was not you, and wrote your name under it.', 'The face from the newspaper, with your name under it, still hung at your friend from school’s.', 'able'],
    [20, 55, 'Your friend from school needed a witness that week, for the sale of a car. You both stood up straight.', 'You had been a witness for your friend from school on three occasions. The first was for a car.', 'rich'], [18, 55, 'You forgot your friend from school’s birthday that month, and sent a card for the next one, to be early.', 'Your friend from school had kept the card that came a year early, and put it out every time.', 'able'],
    [22, 55, 'Your friend from school came for a ladder that week, and stayed until it was too dark to use it.', 'Your ladder had been at your friend from school’s for years, and you went there to use it.'], [20, 55, 'You and your friend from school tried that evening to remember the name of the teacher with the stick. It came to both of you at night, on different nights.', 'You and your friend from school were the last two who knew the name of the teacher with the stick.'],
    [18, 55, 'Your friend from school said your name on the radio that week, by mistake.', 'You had been on the radio once, for one word. Your friend from school had seen to it.', 'able'], [18, 55, 'Your friend from school turned up that evening with a chair, since yours were never comfortable, and has sat on it ever since.', 'The chair that your friend from school had brought was still nobody else’s.'],
    [56, 130, 'Your friend from school came on the bus that month, and stayed until the last one back. You went through the class, row by row.', 'You and your friend from school had got as far as the third row of the class.'], [56, 130, 'Your friend from school moved two streets away. You ate together on Tuesdays, and before long on the other days as well.', 'There had been two plates on your table since your friend from school moved two streets away.'],
    [56, 130, 'Your friend from school lent you a book, and you both knew that it would not go back.', 'The book that your friend from school had lent you was beside the bed.', 'able'], [56, 130, 'Your friend from school came with news of somebody you had both been in love with. It took you all afternoon to agree on the name.', 'You and your friend from school had agreed on a name in the end, and it was the wrong one.'],
    [56, 130, 'You and your friend from school sat on a bench that afternoon and said what everybody who passed had been like as a child.', 'The bench was known as yours, and your friend from school’s.'], [56, 130, 'Your friend from school beat you at cards that evening for the first time since you were twelve. You both looked at the cards.', 'Your friend from school had beaten you once at cards, and still had the card.'],
    [56, 130, 'Your friend from school asked you that month to go along to the doctor. You waited outside, and then you both went and had cake.', 'You and your friend from school had gone to every doctor together, and had cake afterwards.', 'able'], [56, 130, 'You counted that evening, with your friend from school, how long it had been. You both came to a number that could not be right.', 'You and your friend from school had stopped counting how long it had been.'],
    [56, 130, 'Your friend from school told the story of the roof again that evening, and this time you had been the one on it.', 'It was you who had been on the roof, by the end, when your friend from school told it.'], [56, 130, 'Your friend from school sent you a postcard that month from two streets away.', 'You had answered the postcard, and your friend from school had answered that, for years.', 'able'],
    [56, 130, 'You and your friend from school agreed that evening which of you was to speak at whose funeral, and wrote it down.', 'It was in writing which of you was to speak, you or your friend from school.'], [56, 130, 'Your friend from school had stopped hearing on the left that year. You changed sides on the pavement, and nothing else.', 'You had walked on the right of your friend from school for years.'],
    [60, 130, 'Your friend from school gave you back a pencil that month. You had asked for it in class.', 'The pencil that your friend from school had given back was too good to use.'], [56, 130, 'You and your friend from school read the deaths in the newspaper that morning, and neither of you was among them.', 'You and your friend from school had gone on checking the deaths in the newspaper, in case.', 'able'],
    [56, 130, 'Your friend from school took up painting that year. You were given one of a boat, or of a shoe.', 'The boat by your friend from school hung over the table, and visitors praised the shoe.', 'able'], [56, 130, 'You and your friend from school left a funeral that week in each other’s hats, and never changed back.', 'You had worn your friend from school’s hat for years, and had seen your own go by in the street.'],
    [60, 130, 'You had a race to the corner that afternoon with your friend from school. It took eleven minutes.', 'Your friend from school had won the race to the corner, by the length of a stick.'], [56, 130, 'Your friend from school rang that evening to say that the pear tree behind the school was still there. You put on your coat.', 'You and your friend from school had had one more year of pears from behind the school.', 'winter'],
    [56, 130, 'Your friend from school asked you that month to write down how it had really been. You wrote a page, and {she} corrected the weather.', 'The page on how it had really been was in a drawer at your friend from school’s, with the weather corrected.'], [56, 130, 'You slept in the chair at your friend from school’s that night, after the last bus, and woke under two blankets and a coat.', 'You had missed the last bus from your friend from school’s on purpose, ever since the two blankets.'],
    [56, 130, 'Your friend from school had a new knee that spring. You walked beside it to the shop, and it was introduced to everybody.', 'Your friend from school’s new knee had been to the shop with you some thousand times.', 'rich'], [56, 130, 'Your friend from school asked you that evening whether you would do it all again. You asked which part.', 'You had told your friend from school in the end which part you would do again.'],
  ],
}

/** What the people of a life did when the country was struck. `who` is whom the line is about; `ages` are those of the child. */
type Struck = { who: 'sibling' | 'friend' | 'child'; text: string; after: string; ages?: [number, number]; where?: Trait[] }
const war: Struck[] = [
  { who: 'sibling', text: '{Sister} came that night with what one can carry, and you gave {her} the bed.', after: '{Sister} always said that it had been a good bed.' },
  { who: 'sibling', text: '{Sister} was on the other side of the line, and you spoke when there was a connection.', after: 'You and {sister} never again ended a call without saying where you were.' },
  { who: 'sibling', text: 'You and {sister} agreed on a gate to meet at if the telephones went.', after: 'You and {sister} still met at that gate, on one day of every year.' },
  { who: 'sibling', text: '{Sister} rang to say that they were staying, and rang again to say that they were not.', after: '{Sister} kept the key to a house that somebody else lived in.' },
  { who: 'sibling', text: 'You had {sister}’s papers and {she} had yours, so that one set would get through.', after: 'You never did give {sister} {hers} papers back, and {she} kept yours.' },
  { who: 'sibling', text: 'You and {sister} counted the people you had to think of, and came to nineteen.', after: 'Every year you and {sister} counted those nineteen again, by name.' },
  { who: 'friend', text: 'Your friend from school left you {hers} keys that week, and said that it was only for the summer.', after: 'Your friend from school came back for the keys, years later, and you both pretended that it was about the keys.' },
  { who: 'friend', text: 'Your friend from school left the country that month. {She} wrote that the bread was different.', after: 'Your friend from school wrote to you every year from abroad, and every year about the bread.' },
  { who: 'friend', text: 'Your friend from school drove people out that week, night after night, in a van meant for bread.', after: 'Your friend from school was still greeted by people who had once sat in the van.', where: ['able'] },
  { who: 'friend', text: 'Your friend from school was needed at the hospital, and for a month you saw {hers} light and not {her}.', after: 'You and your friend from school had each looked for the other’s light at night, and learned it from each other very late.' },
  { who: 'child', text: '{Child} asked what the noise was, and you said that it was doors.', after: '{Child} had known all the time that it was not doors.', ages: [3, 9] },
  { who: 'child', text: '{Child} slept in your bed that month, and you did not sleep, and it was the best place in the house.', after: '{Child} remembered that month as the one in which {she} had slept in the big bed.', ages: [2, 9] },
  { who: 'child', text: '{Child} was old enough to be told, and you told {her} half.', after: 'You had told {child} the other half in the end, and {she} had known it.', ages: [9, 15] },
  { who: 'child', text: '{Child} was nearly of an age to be called up. Neither of you said so.', after: 'You had never told {child} what you had counted on your fingers in those years. {She} had counted too.', ages: [14, 18] },
  { who: 'sibling', text: '{Sister} brought you half a sack of potatoes on a pram, across the whole town.', after: 'The pram that {sister} had pushed across the town was still in the yard.' },
  { who: 'sibling', text: 'You and {sister} took turns to sleep, and each of you let the other sleep too long.', after: 'You and {sister} had never owned up to how long you had let each other sleep.' },
  { who: 'friend', text: 'Your friend from school knew somebody at the checkpoint, a goalkeeper, and that was how you got through.', after: 'You and your friend from school had found that goalkeeper again, and given him a dinner.' },
  { who: 'friend', text: 'You and your friend from school shared one good coat, and went out by turns.', after: 'The coat that you had shared with your friend from school still had two people’s gloves in its pockets.', where: ['winter'] },
  { who: 'child', text: '{Child} packed a bag of {hers} own: a torch, a biscuit and a stone.', after: '{Child} still had the stone from the bag that {she} had packed.', ages: [5, 11] },
  { who: 'child', text: '{Child} came to fetch you. You said that you were staying, and then you went.', after: 'You had always told {child} since that it had been your idea to go.', ages: [19, 60] },
  { who: 'child', text: '{Child} rang from another town that night, and you talked until the line went, about shoes.', after: 'You and {child} still said “shoes” when you meant that you were afraid.', ages: [19, 60] },
]
/** The same for a war that comes by air from a state without a common border: nobody flees over it on foot. */
const warByAir: Struck[] = [
  { who: 'sibling', text: 'You and {sister} agreed on which stairs to meet on if the telephones went.', after: 'You and {sister} still knew which stairs it was to be.' },
  { who: 'sibling', text: '{Sister} rang after every siren, and you rang {her} before {she} could.', after: 'You and {sister} had gone on ringing each other after every loud noise.' },
  { who: 'sibling', text: '{Sister} slept at yours that month, because your cellar was deeper.', after: 'Your cellar was still called {sister}’s room.' },
  { who: 'sibling', text: 'You and {sister} each said that the other one lived in the more dangerous half of the town.', after: 'You and {sister} had never agreed on who had lived in the more dangerous half of the town.' },
  { who: 'friend', text: 'Your friend from school read to nineteen children in a car park under the ground, and did all the voices.', after: 'Grown people still stopped your friend from school in the street, and asked for one of the voices.' },
  { who: 'friend', text: 'Your friend from school sent you one word after every alarm, and it was always “soup”.', after: 'Your friend from school still sent you the word “soup” when it thundered.' },
  { who: 'friend', text: 'Your friend from school was on the roof most nights with a bucket of sand, and said that the view was good.', after: 'Your friend from school had kept the bucket from the roof, and grew tomatoes in it.' },
  { who: 'child', text: '{Child} asked what the siren wanted. You said that it wanted everybody to come downstairs.', after: 'When a siren was tested, {child} still said that it wanted everybody to come downstairs.', ages: [3, 8] },
  { who: 'child', text: '{Child} knew the stairs in the dark better than you did, and led the way.', after: 'It was {child} who had led the way down the stairs in the dark, and {she} still walked in front.', ages: [8, 16] },
  { who: 'child', text: '{Child} rang after every one of them, and you both said “fine” at the same time.', after: 'You and {child} still said “fine” at the same time.', ages: [19, 60] },
]
/** For a war fought in some districts of the country, while the reader's street is quiet. */
const warElsewhere: Struck[] = [
  { who: 'sibling', text: '{Sister} stopped coming by the short road, which went past it.', after: '{Sister} had gone on coming by the long road for years, out of habit.' },
  { who: 'sibling', text: '{Sister} had been going to sell the van, and lent it to people who were moving out of there.', after: '{Sister}’s van had come back with somebody’s chair in it, and nobody had ever asked for the chair.' },
  { who: 'sibling', text: 'You and {sister} disagreed about it on a Sunday, and agreed about it on the Monday, the other way round.', after: 'You and {sister} had never found out which of you had been right about the war.' },
  { who: 'friend', text: 'Your friend from school had an uncle there who would not leave his bees.', after: 'The uncle of your friend from school had never left his bees, and people had come home to honey.' },
  { who: 'friend', text: 'Your friend from school was a nurse there for three months, and slept for a week afterwards on your floor.', after: 'Your friend from school had left a pair of boots with you after those three months, and had never wanted them back.' },
  { who: 'friend', text: 'Your friend from school mended radios, and that month every radio on the bench came from there.', after: 'Your friend from school had kept one radio from there, which nobody had come back for.' },
  { who: 'child', text: '{Child} asked at supper which side you were on, and you said on the side of supper.', after: '{Child} still said “on the side of supper”, about most things.', ages: [6, 15] },
  { who: 'child', text: '{Child} gave a coat away at school to somebody from there. It was the new one.', after: '{Child} had once given the new coat away, and you had never been as proud of a cold.', ages: [6, 15] },
  { who: 'sibling', text: '{Sister} worked for a while near the districts where it was, and rang every evening at seven.', after: 'You and {sister} had gone on ringing at seven.' },
  { who: 'sibling', text: '{Sister} took in two children from there, for the summer.', after: 'Two people from there came to {sister}’s every summer, with children of their own.' },
  { who: 'sibling', text: '{Sister} said that one could not live as if it were nothing. You were both peeling potatoes.', after: 'You and {sister} had asked each other once how one could peel potatoes in a war, and had finished the potatoes.' },
  { who: 'friend', text: 'Your friend from school was from a village there, and had stopped talking about it.', after: 'Your friend from school had taken you to the village in the end, and shown you where everything had been.' },
  { who: 'friend', text: 'Your friend from school drove a lorry there twice a month, and brought back honey.', after: 'There was still a jar of honey at the back of the cupboard. Your friend from school had brought it through three roadblocks.' },
  { who: 'friend', text: 'Your friend from school went there to teach for a term, and wrote to you about the children.', after: 'Your friend from school had never told you about that term, except for the names of the children.' },
  { who: 'child', text: '{Child} had a new friend from there who slept with the light on, and so that month {child} did too.', after: '{Child} and the friend from there had stayed friends, and both of them slept in the dark by then.', ages: [6, 12] },
  { who: 'child', text: '{Child} wanted to go there and help, and you hid the money for the bus.', after: 'You had told {child} very late who had hidden the money for the bus.', ages: [14, 19] },
]
/** For a war that the country fights a long way off. Nobody comes to the reader's door because of it. */
const warFarOff: Struck[] = [
  { who: 'sibling', text: 'You asked {sister} that evening where it was, and {she} had had to look as well.', after: 'You and {sister} had learned one country from a war, and both of you still spelled it wrong.' },
  { who: 'sibling', text: 'You and {sister} disagreed about it over one dinner, and before the end about the potatoes.', after: 'You and {sister} had quarrelled once over a war and over potatoes, and only the potatoes ever came up again.' },
  { who: 'sibling', text: '{Sister} knitted for the soldiers that winter, and gave you what had gone wrong.', after: 'You had worn out the jumper that {sister} had not dared to send to the soldiers.', where: ['winter'] },
  { who: 'sibling', text: '{Sister} had been there once on a holiday, and went through the photographs again, looking for the bridge.', after: '{Sister} had a photograph of a bridge that had gone in a war far away, with the two of you waving in front of it.', where: ['rich'] },
  { who: 'friend', text: 'Your friend from school had a nephew who was sent there. You both learned the name of the town.', after: 'The nephew of your friend from school had come back, and never said the name of the town.' },
  { who: 'friend', text: 'Your friend from school put a pin in a map for every day of it, and ran out of pins.', after: 'The map with all the pins was still on the wall at your friend from school’s.' },
  { who: 'friend', text: 'You and your friend from school had a bet on how long it would last, and were both ashamed of it.', after: 'You and your friend from school had never said who had won the bet about the war.' },
  { who: 'friend', text: 'Your friend from school sold {hers} motorcycle that month, and sent the money there, and walked.', after: 'Your friend from school had walked everywhere since the year in which {she} sold the motorcycle, and looked well on it.', where: ['able'] },
  { who: 'child', text: '{Child} asked at the table whose fault it was. Everybody looked at the salt.', after: '{Child} had never been told whose fault that war was, and had stopped asking.', ages: [6, 12] },
  { who: 'child', text: '{Child} had an opinion about it, and you had had the same one at that age, about another war.', after: 'You and {child} had agreed about that war in the end, when it no longer helped anybody.', ages: [14, 19] },
  { who: 'child', text: '{Child} rang to ask whether you had seen the news. You had, and you talked about the roof.', after: 'You and {child} still talked about the roof when there was bad news.', ages: [20, 60] },
]
const plague: Struck[] = [
  { who: 'sibling', text: '{Sister} moved in with you for the length of it, with one bag, and rearranged the kitchen.', after: 'The kitchen was still as {sister} had arranged it, in the year of the epidemic.' },
  { who: 'sibling', text: 'You and {sister} drew lots for who would go out for bread, and {she} cheated so as to go.', after: 'You had found out how {sister} had cheated at the lots, and had never forgiven {her} for being kind.' },
  { who: 'sibling', text: 'You left soup on {sister}’s step, as it was made at home, and {she} sent back corrections.', after: 'You made the soup with {sister}’s corrections by then, and it was better.' },
  { who: 'friend', text: 'Your friend from school read to you over the telephone, a chapter an evening, and did all the voices.', after: 'You had never read the end of that book yourself. It was in your friend’s voice.', where: ['able'] },
  { who: 'friend', text: 'You and your friend from school met at noon on the two ends of a bridge, and waved like people on ships.', after: 'You and your friend from school had always waved from the two ends of that bridge.' },
  { who: 'friend', text: 'Your friend from school left a loaf on your sill every Friday, and knocked, and was gone round the corner.', after: 'Your friend from school had brought you a loaf on Fridays ever since the epidemic, and by then came in with it.' },
  { who: 'friend', text: 'You and your friend from school told each other the same dream that spring, and in both of them somebody coughed.', after: 'You and your friend from school had once dreamed the same dream, and neither of you had ever had it again.' },
  { who: 'friend', text: 'Your friend from school cut {hers} own hair that year, and showed you the back of it from across the road.', after: 'Your friend from school had never gone back to a barber, and it still showed.' },
  { who: 'friend', text: 'Your friend from school was in bed for forty days, and wrote on the window from the inside, the wrong way round.', after: 'You could read what is written the wrong way round, thanks to your friend’s window.' },
  { who: 'child', text: '{Child} was sick in the night, and by morning you had both learned the names of all the birds on the wallpaper.', after: '{Child} still knew the birds from the wallpaper, in order.', ages: [2, 12] },
  { who: 'child', text: '{Child} had a year of school at the kitchen table, and called you “teacher” once, and was sorry.', after: '{Child} had called you “teacher” now and then, since the year at the kitchen table.', ages: [6, 13] },
  { who: 'child', text: '{Child} telephoned twice a day to ask what you had touched.', after: '{Child} still asked you what you had touched.', ages: [20, 60], where: ['able'] },
  { who: 'sibling', text: 'You and {sister} telephoned at eight every evening, to hear that the other one answered.', after: 'You and {sister} had gone on telephoning at eight.', where: ['able'] },
  { who: 'sibling', text: '{Sister} was ill for three weeks, and as nobody was allowed in, you stood under the window.', after: '{Sister} still waved from windows when {she} saw you, and people wondered why.' },
  { who: 'friend', text: 'Your friend from school lay ill that month, and you left soup at the door and knocked and ran.', after: 'Your friend from school had been paying you back for the soup ever since.' },
  { who: 'friend', text: 'Your friend from school nursed people that whole year, and slept in a tent behind the hospital.', after: 'Your friend from school could never see a tent again without looking for a chair.' },
  { who: 'child', text: '{Child} had a fever for four days, and you counted breaths. On the fifth {she} asked for food.', after: 'You had counted {child}’s breaths once, for four nights, and never told {her} the number.', ages: [1, 14] },
  { who: 'sibling', text: 'You and {sister} exchanged door keys, in case, and neither of you said in case of what.', after: 'You still had the key to {sister}’s door on your ring, from the year of the epidemic.' },
  { who: 'sibling', text: 'You and {sister} walked on two sides of one street every Sunday, and shouted across.', after: 'You and {sister} walked on one side of the street by then, and still shouted.' },
  { who: 'friend', text: 'Your friend from school lost the sense of smell that spring, and asked you to describe coffee.', after: 'Your friend from school could smell coffee again, and said that you had described it wrongly.' },
  { who: 'friend', text: 'Your friend from school drove medicines about for a year, and waved at your window without stopping.', after: 'Your friend from school still knew every doorbell in the district, from the year of the medicines.', where: ['able'] },
  { who: 'friend', text: 'You and your friend from school played one game of chess by post that year, a move a week.', after: 'You and your friend from school had never agreed on who had won that game by post.' },
  { who: 'child', text: '{Child} asked every evening how many, and you gave a smaller number.', after: '{Child} told you that {she} had known the real numbers all along.', ages: [6, 14] },
  { who: 'child', text: '{Child} had {hers} birthday on the balcony, and the whole street sang from the windows.', after: '{Child} still thought that any street would sing, if asked.', ages: [3, 12] },
  { who: 'child', text: '{Child} left food on your step that whole year, and went back ten paces, and you talked from there.', after: 'You and {child} had once talked at ten paces for a year. You had stood close ever since.', ages: [20, 60] },
]
const hunger: Struck[] = [
  { who: 'sibling', text: '{Sister} sent a sack of meal, and word that there was plenty. There was not.', after: '{Sister} never admitted that there had not been plenty.' },
  { who: 'friend', text: 'Your friend from school came by every week, and always happened to have eaten already.', after: 'You had fed your friend from school for the rest of your life, and neither of you had to ask why.' },
  { who: 'child', text: '{Child} ate first, and you said that you had eaten.', after: '{Child} had known that you had not eaten. {She} said so once, very late.', ages: [2, 17] },
]
const quake: Struck[] = [
  { who: 'sibling', text: '{Sister} walked nine hours to see whether your house was standing.', after: '{Sister} said that it had been six hours. It had been nine.' },
  { who: 'friend', text: 'Your friend from school dug beside you for two days, and then you both sat down.', after: 'You and your friend from school had never spoken of those two days, and had never missed a birthday since.' },
  { who: 'child', text: '{Child} was found at a neighbour’s, asleep.', after: 'You had never let {child} hear what the hour had been like before {she} was found, asleep.', ages: [1, 11] },
]
const street: Struck[] = [
  { who: 'friend', text: 'Your friend from school stood in the square for nine days, and you brought bread.', after: 'Your friend from school still said that it had been the bread.' },
  { who: 'sibling', text: 'You and {sister} were of two minds about it, and did not eat together for three months.', after: 'You and {sister} had eaten together every week since you made it up, and never spoke of the reason.' },
  { who: 'child', text: '{Child} had gone out without telling you, and came home with one shoe.', after: 'The one shoe that {child} had come home with was still in the cupboard.', ages: [16, 26] },
]
const struck: Partial<Record<EventType, Struck[]>> = { 'war-start': war, 'conflict-rise': war, 'interstate-war': war, 'interstate-rise': war, famine: hunger, hazard: quake, pandemic: plague, uprising: street }
const nobody: Struck[] = []
/** What an entry is to the people of a life: the lines that fit them now, less those about somebody who has already come back. */
export function peopleIn({ type, home, wide, cast, reader, year, met }: { type: EventType; /** How near a war with another state comes, and whether one inside the country reaches most people. */ home: 'here' | 'air' | 'away'; wide: boolean; cast: Cast; reader: Reader; year: number; met: Set<string> }): { text: string; after: string; who: string }[] {
  const all = struck[type] ?? nobody, lines = all !== war ? all : home === 'away' ? warFarOff : home === 'air' ? warByAir : wide ? war : warElsewhere, turns = turnsOf({ lines: lines, birth: reader })
  return lines.flatMap(({ who, text, after, ages, where = [] }, k) => {
    if (turns[k] !== 0 || met.has(who) || !fits({ line: [0, 130, text, ...where], reader: reader }) || !speaksOf({ text: text, cast: cast, year: year })) return []
    if (who === 'child') { const age = year - (cast.child?.born ?? Infinity); if (cast.child === null || !ages || age < ages[0] || age > ages[1]) return [] }
    if (who !== 'child' && reader.age < 15) return []
    return [{ text: named({ text: text, cast: cast, about: who }), after: named({ text: after, cast: cast, about: who }), who: who }]
  })
}
/** The same where the country is at war or worse: nothing beside the fact. */
const plainly: Partial<Record<Occasion, string[]>> = {
  withSibling: ['{Sister} telephoned most evenings that year, to hear that you were there.', 'You and {sister} knew that year where the other one slept, every night.', '{Sister} came through that month to see you, and stayed an hour.',
    '{Sister} sent you a list that month of who was where, and you sent it back with two names added.', 'You and {sister} ate together one Sunday that month, and did not talk about it.', '{Sister} had your spare key that year, and you had {hers}.', 'You heard from {sister} every week that year. It was always the same four words, and you waited for them.',
    '{Sister} lived with you for some weeks that year. There was one bed, and you took turns.', 'You and {sister} had agreed that year on where you would meet if the telephones stopped.', '{Sister} came with bread that month, and would not say what it had cost.', 'You saw {sister} for an hour that month, at a bus station halfway.', 'You wrote to {sister} that month, and the letter arrived, which was the news.',
    '{Sister} rang that night and said nothing for a while, and neither did you, and it helped.', 'You and {sister} slept in one room again that year, as you had as children, and lay awake as you had then.', '{Sister} had been counting that year who was left of your street, and began with you.',
  ], withFriend: ['Your friend from school came by when it was possible that year, and knocked in the way you had agreed.', 'Your friend from school sent word that month, by somebody who was going your way.', 'You and your friend from school shared what there was that year, and did not count it.',
    'Your friend from school left a bag of flour inside your door that month, and no note.', 'You went past your friend from school’s house every morning that year, to see that there was a light.', 'Your friend from school rang that month, said that it was nothing, and talked for an hour.', 'You met your friend from school in a queue that month, and lost your place, and did not mind.',
    'Your friend from school had a cellar and you had a lamp, and that year you put them together.', 'You and your friend from school had stopped saying goodbye that year. You said “tomorrow”.', 'Your friend from school came that month to see whether you were all right. You both said that you were.', 'You did not hear from your friend from school for nineteen days that year, and on the twentieth you did.',
    'You and your friend from school buried a box that month, and agreed not to write down where.', 'Your friend from school cut your hair that month, by a window, and neither of you stood in front of it.', 'Your friend from school carried your name on a piece of paper that year, and you carried {hers}.', 'You and your friend from school played cards that month for matches, and then used the matches.',
  ],
  withOthers: ['A neighbour whom you had only ever nodded to knocked that night, and asked whether you had matches.', 'Somebody you did not know carried your bag to the end of the road that month, and went back.', 'You shared a bench that month with a woman who cut her apple in two.', 'The people from the ground floor put a pot on the stairs that year, for whoever came by.',
    'A stranger told you that week which way not to go, and was right.', 'The man from the corner opened his shop for you that evening, and would not be paid.', 'You did not know your neighbour’s name until that year. After it you knew his whole family.', 'A child whom you did not know held your hand in a queue that month, and let go when it was her turn.',
    'An old colleague walked across the town that week to give you back an umbrella.', 'A nurse whom you had never seen told you that month to sit down, and you sat down.', 'Somebody had swept the snow or the glass from your step that morning. You never found out who.', 'You wrote down the telephone numbers of the whole staircase that year, and used all of them.'],
  wedding: ['You got married that year all the same.', 'You got married that year, with a few people, in a kitchen.', 'You got married in the middle of it. Some people said that it was no time for a wedding, and came.', 'You got married that month, in the clothes that there were.', 'You got married that week, at an hour when it was quiet.', 'You got married that year, and had eleven eggs for it, from eleven houses.', 'You got married that month. The one who was to do it came on foot, and stayed the night.', 'You got married that year, without music, and somebody hummed.', 'You got married that week, because neither of you wanted to wait and see.'],
  birth: ['{Child} was born that year all the same.', '{Child} was born that year, in the middle of all that.', '{Child} was born in the middle of it, and wanted what everybody wants.', '{Child} was born that month, and for one night nobody in the house spoke of anything else.', '{Child} was born that week, in a corridor, and was well.', '{Child} was born that month. You had two blankets, and {she} had both.', '{Child} was born that year, and slept through more of it than anybody.', '{Child} was born that night, by candlelight, and the midwife said that she had seen worse years.', '{Child} was born that month, and you began to think further ahead than the week.'], grandchild: ['Your first grandchild was born that year all the same.', 'Your first grandchild was born that year, in the middle of all that.'],
}
const deadOnes: Partial<Record<Occasion, string>> = { father: 'Your father', mother: 'Your mother', parent: 'One of your parents', friend: 'Your friend from school', grandmother: 'Your grandmother', grandfather: 'Your grandfather' }
/** From what age on a word is said beside a death: beside a parent's for the reader, and beside a sister's or a friend's for the one who dies. */
const forParents = 18, forOthers = 50
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** One way to tell an occasion, and what is left of it at the end. `turn` is 0 for the ways that belong to this birth and to no other near it (life-share.ts). */
export type Told = { text: string; after: string; turn: number }
/** The ways to tell an occasion in this country. A death is told with its age, and with its cause where the record has one. Nothing is said beside one that came early or in a bad year. */
export function occasionIn({ kind, cast, reader, year, calm, bare, dies, words }: { kind: Occasion; cast: Cast; reader: Reader; year: number; calm: boolean; /** Whether it stands beside grave news, where only the fact is said. */ bare: boolean; /** The one who dies: how, whether that life has been read, and the age of the reader. */ dies: { fate: Fate; read: boolean; mine: number } | null; words: Words }): Told[] {
  const alive = { ...cast, father: { ...cast.father, dies: null }, mother: { ...cast.mother, dies: null }, friend: { ...cast.friend, dies: null }, sibling: { ...cast.sibling, dies: null } }, about = kind === 'sibling' || kind === 'withSibling' ? 'sibling' as const : kind === 'friend' || kind === 'withFriend' ? 'friend' as const : kind === 'child' || kind === 'birth' ? 'child' as const : undefined
  const put = (text: string): string => named({ text: text, cast: cast, about: about }), plain = (): Told[] => { const lines = plainly[kind] ?? [], turns = turnsOf({ lines: lines, birth: reader }); return lines.map((text, k) => ({ text: put(text), after: '', turn: turns[k] })) }
  const met = isVisit(kind)
  if (bare && calm && (kind === 'wedding' || kind === 'birth')) return months.map((month, k) => ({ text: put(kind === 'wedding' ? `You got married that year, in ${month}.` : `{Child} was born that year, in ${month}.`), after: '', turn: (k + reader.born) % months.length }))
  if (!calm && (met || dies === null)) return plain()
  const lines: readonly { at: readonly [number, number]; text: string; after: string; where: Trait[] }[] = linesOf(kind), turns = turnsOf({ lines: met ? meetings[kind] : occasions[kind as keyof typeof occasions] ?? lines, birth: reader })
  const fitting = lines.flatMap((line, k) => (fits({ line: [...line.at, line.text, ...line.where], reader: reader }) && speaksOf({ text: line.text, cast: met ? cast : alive, year: year }) ? [{ ...line, turn: turns[k] }] : []))
  if (dies === null) return fitting.map(({ text, after, turn }) => ({ text: put(text), after: put(after), turn: turn }))
  const { fate, read, mine } = dies, who = kind === 'sibling' ? `Your ${cast.sibling.word}` : kind === 'child' ? `Your ${cast.child?.word ?? 'child'}` : (deadOnes[kind] ?? ''), she = kind === 'mother' || kind === 'grandmother' || (kind === 'sibling' && cast.sibling.word === 'sister') || (kind === 'friend' && cast.friend.she) || (kind === 'child' && cast.child?.word === 'daughter') ? 'She' : kind === 'parent' || (kind === 'child' && cast.child?.word === 'child') ? 'They' : 'He'
  const loss = lossOf({ who: who, she: she, fate: fate, words: words }), young = reader.age < forParents, others = kind === 'sibling' || kind === 'friend', fact = read || young ? `${loss} You were ${read && !young ? mine : aged(mine)}.` : loss
  if (!calm || bare || kind === 'child' || fate.cause !== 'illness' || (others ? fate.age < forOthers : young)) return [{ text: fact, after: '', turn: 0 }]
  // How old a parent was is said with the news of it. Where that life has been read, and for everybody else, the fact comes first, with the ages.
  if (!read && (kind === 'father' || kind === 'mother')) return fitting.map(({ text, after, turn }) => ({ text: put(text.replace(/^(Your (?:mother|father) died (?:that (?:week|month|year)|before dawn|in the night)|That was the year your (?:mother|father) died)\b/, `$1, at ${fate.age}`)), after: put(after), turn: turn }))
  const opened = /^(Your (mother|father) died that (week|month|year)\.) /
  const told = fitting.flatMap(({ text, after, turn }): Told[] => (kind !== 'mother' && kind !== 'father' ? [text] : opened.test(text) ? [text.replace(opened, '')] : []).map((rest) => ({ text: put(`${fact} ${rest}`), after: put(after), turn: turn })))
  // A parent is not told of without a word. For the others the fact can stand alone.
  return kind === 'mother' || kind === 'father' || kind === 'parent' || told.some(({ turn }) => turn === 0) ? told : [{ text: fact, after: '', turn: 0 }]
}
const linesOf = (kind: Occasion): { at: readonly [number, number]; text: string; after: string; where: Trait[] }[] => isVisit(kind) ? meetings[kind].map(([from, to, text, after, ...where]) => ({ at: [from, to], text: text, after: after, where: where })) : kind === 'child' ? [] : occasions[kind].map(([text, after, ...where]) => ({ at: [0, 130], text: text, after: after, where: where }))

/** Who was there when the record opens, or when the reader is born: said once, in one sentence. */
export function givenAt({ cast, year, age, born }: { cast: Cast; year: number; age: number; born: number }): string[] {
  const { sibling, mother, father } = cast, child = cast.child, apart = born - sibling.born, older = apart > 0, gap = Math.abs(apart), years = (count: number): string => (count === 1 ? 'one year' : `${inWords(count)} years`)
  if (age === 0) {
    const mum = year - mother.born, dad = year - father.born
    return [
      ...(cast.parent !== null ? [`The one of your parents of whom you have read was ${inWords(year - cast.parent.born)}.`] : [`Your mother was ${inWords(mum)}, and your father ${inWords(dad)}.`]),
      ...(older ? [`You had a ${sibling.word} of ${inWords(gap)}, who asked when you were going back.`, `There was already a ${sibling.word}, ${years(gap)} old, who had been told that you would be able to play.`, `Your ${sibling.word} was ${inWords(gap)}, and was allowed to hold you, sitting down.`, `Your ${sibling.word} was ${inWords(gap)} that year, and had asked for a dog.`] : []),
      `You were your mother’s ${older ? 'second' : 'first'}, and she was ${inWords(mum)}.`, `Your father was ${inWords(dad)}, and had painted a room.`, `Your mother was ${inWords(mum)} that year, and had been sure of your name for months.`,
    ]
  }
  const kid = child !== null && child.born <= year ? child : null, kidAge = kid === null ? 0 : year - kid.born, of = kidAge === 0 ? `a new ${kid?.word === 'child' ? 'baby' : (kid?.word ?? '')}` : kid?.word === 'child' ? `a child of ${inWords(kidAge)}` : `a ${kid?.word} of ${inWords(kidAge)}`
  const other = older ? `a ${sibling.word} ${years(gap)} older` : sibling.born <= year ? `a ${sibling.word} ${years(gap)} younger` : '', grown = kidAge >= 20
  if (age < 6) return other === '' ? [`Your mother was ${inWords(year - mother.born)}, and your father ${inWords(year - father.born)}.`, `You had your mother, who was ${inWords(year - mother.born)}, all to yourself.`] : [`You had ${other}.`, `There were two of you: you, and ${other}.`, `You had ${other}, and a bed of your own.`, `You had ${other}, and wanted whatever was being held.`]
  if (age < 18) return other === '' ? ['You had a friend from school who lived two doors away.', 'You had one friend from school, and that was enough.'] : [`You had ${other}, and a friend from school.`, `There were you, ${other}, and a friend from school who might as well have lived there.`, `You had ${other}, and one friend from school who counted.`, `You had ${other}. You had a friend from school, and walked home the long way together.`]
  const base = [`You had ${other}, and a friend from school whom you still saw.`, `There was ${other}, and there was a friend from school.`, `You had ${other}, and of the friends from school there was one left.`, `There was ${other}, who knew what you had been like, and a friend from school, who told people.`, `You had ${other}, and a friend from school with whom you could say nothing for an hour.`, `You had ${other}. There was also a friend from school, two streets away, which was as far as either of you had got.`, `${capital(other)} lived near enough to drop in, and a friend from school dropped in without living near.`, `You had ${other}, and a friend from school to whom you still told things first.`, `There was ${other}. There was a friend from school as well, and the three of you had one birthday party between you.`, `You had ${other}, and a friend from school who had never been on time.`, `There were two people who could make you laugh at a funeral: ${other}, and a friend from school.`, `You had ${other}, and a friend from school whom you had known since you were both short.`, `Those who knew you best were ${other} and a friend from school, and they did not agree.`, `You had ${other}. You had a friend from school as well, who came to eat on Thursdays.`, `You had ${other}, and one friend whom you had known since school.`, `The people you would have rung at night were ${other} and a friend from school.`, `You had ${other}, and a friend from school who knew too much about you.`]
  if (kid === null) return base
  return [
    `You had ${of}, ${other}, and a friend from school whom you still saw.`, `There were ${of} and ${other}, and there was a friend from school.`, `You had ${of}. You had ${other} as well, and a friend from school who knew too much about you.`, `You had ${of} by then, ${other}, and one friend left from school.`, `You had ${of}, ${other}, and a friend from school who had never been on time.`, `Your people were ${of}, ${other}, and a friend from school who might as well have been family.`, `You had ${of}. There was ${other} besides, and a friend from school who came to eat on Thursdays.`, `You had ${of} and ${other}, and a friend from school to whom you still told things first.`, `There was ${of}, there was ${other}, and on most Sundays there was a friend from school.`, `You had ${of}, ${other}, and a friend from school with whom you could say nothing for an hour.`, `You had ${of}, ${other}, and a friend from school whom you had known since you were both short.`,
    `The people you would have rung at night were ${of}, ${other} and a friend from school.`.replace('a new', 'the parents of a new'), ...(grown ? [`Your ${kid.word} was ${inWords(kidAge)}. You had ${other}, and a friend from school with whom you had never quite stopped arguing.`] : [`Your ${kid.word} was ${kidAge === 0 ? 'a few months old' : inWords(kidAge)}. You had ${other}, and a friend from school with whom you had never quite stopped arguing.`]),
  ].filter((text) => !text.includes('the parents of'))
}

/** The last word of a life that leaves these people behind, where nothing else that happened in it has one. `dead` where the life ends before the record does. */
const endings: readonly (readonly [text: string, dead: boolean, who: Needs])[] = [
  ['Your friend from school tells the one about the bicycle, and gets it wrong, and you are not there to say so.', true, 'friend'], ['{Sister} sits with you that night, and tells you what the neighbours are doing.', true, 'sibling'], ['{Child} says something that you always said, and stops in the middle of it.', true, 'child'],
  ['Your friend from school comes a long way, stands at the back, and leaves before the food.', true, 'friend'], ['{Sister} keeps ringing your number, to hear how you said your name.', true, 'sibling'], ['{Child} finds the list you had made for that day. Two things on it are done.', true, 'child'],
  ['{Child} has your walk, and people in the street look twice.', true, 'child'], ['{Sister} is the only one left who knew you with a bucket on your head.', true, 'sibling'], ['Your friend from school is asked to speak, and says that it would take too long.', true, 'friend'],
  ['{Child} follows your recipe to the letter, and it does not taste the same.', true, 'child'], ['Your friend from school wins the argument, now that you are not there, and is not pleased.', true, 'friend'], ['{Sister} takes the plant from your window, and it does better than it ever did.', true, 'sibling'],
  ['{Child} telephones that night, and you say that you were awake.', false, 'child'], ['Your friend from school telephones at midnight, as every year, and neither of you has anything to say.', false, 'friend'], ['{Sister} comes over that evening with too much food, and you are glad of it.', false, 'sibling'],
  ['You and {sister} go through the names of everybody you have known, and get stuck at one.', false, 'sibling'], ['Your friend from school says that the next century will be better, and you argue about it until one.', false, 'friend'], ['{Child} asks what you want for the new century, and you say a pair of socks.', false, 'child'],
]
export function leftBehind({ cast, dead, year, age, reader }: { cast: Cast; dead: boolean; year: number; age: number; reader: Reader }): Ways {
  if (age < 18) return none
  const about = (who: Needs): 'child' | 'friend' | 'sibling' => (who === 'child' || who === 'friend' ? who : 'sibling')
  return dealtOut({ lines: endings, birth: reader, fits: ([text, when, who]) => when === dead && (who !== 'child' || (cast.child !== null && year - cast.child.born >= 16)) && speaksOf({ text: text, cast: cast, year: year }), say: ([text, , who]) => named({ text: text, cast: cast, about: about(who) }) })
}
/** The lines that speak of nobody who is not there. */
export const amongThem = ({ ways, cast, year }: { ways: Ways; cast: Cast; year: number }): Ways => {
  return keepWays({ ways: ways, test: (text) => speaksOf({ text: text, cast: cast, year: year }) })
}
