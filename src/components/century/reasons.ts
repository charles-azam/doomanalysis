import { pairOf, type Counted } from '../../model/century/behind-file.ts'
import { logistic } from '../../model/century/draws.ts'
import { inWords } from '../../model/century/measure.ts'
import type { Note } from '../../model/century/notes.ts'
import type { Setup } from '../../model/century/setup.ts'
import type { Fact } from '../../model/century/words.ts'
import { readAt } from '../../model/century/odds.ts'
import { capitalised, futuresOf, greatOf, greatSaid, rangeOf } from './ranges.ts'

/** What stands behind a red number: why it could happen, in a sentence anybody understands; what is known of it today; and the sums, for whoever wants them. */
export type Reason = {
  says: string | null; today: string | null; more: string | null; how: string | null
  /** For a war between two states: who gave it its chance, and who is likelier to win. */ set?: string | null; wins?: string | null
  /** For what kills: the range the number of dead was drawn from, and where this one falls. */ died?: string | null
}

/** Why each disaster has the chance it has, to go on from "because". The sums are in its file. */
const because: Record<string, string> = {
  'nankai-trough': 'the Japanese government gives two answers for the next thirty years, about 75 in 100 and about 35 in 100, and we took the middle',
  'tokyo-inland': 'eight such earthquakes came there in the 220 years from 1703 to 1923',
  'kuril-trench': 'it comes about every 350 years, and the last one was about 400 years ago',
  istanbul: 'published studies give it between 35 and 47 in 100 for thirty years',
  cascadia: 'the United States Geological Survey gives it between 10 and 15 in 100 for fifty years',
  'southern-san-andreas': 'the forecast for California gives it 17 in 100 for thirty years',
  'himalaya-nepal': 'two stretches of the fault are still to break, and each breaks about every 670 years',
  'hikurangi-wellington': 'the published forecast is 25 in 100 for fifty years',
  'alpine-fault': 'the published forecast is 75 in 100 for fifty years',
  tehran: 'an earthquake this strong comes there about every 150 to 300 years',
  lima: 'between two and five this large are on record there in 471 years',
  'valparaiso-santiago': 'one has come there about every eighty years for five centuries',
  'manila-west-valley': 'the fault breaks every 400 to 500 years',
  'campi-flegrei': 'one reading of its past gives an eruption about every 110 years, another about every 1,000, and nobody knows which is right',
  vesuvius: 'the head of the geologists of Naples gave it 27 in 100 for a century',
  'mount-fuji': 'it has erupted seventeen times since the year 781, but only four times since 1083',
  taupo: 'it erupts about once every 700 to 800 years',
  yellowstone: 'so few of its giant eruptions are known, and so much time lay between them',
  'vei-7-eruption': 'the ice of the poles keeps the trace of one about every 625 years',
  'laki-fissure': 'four have come in Iceland in 1,150 years',
  'nyiragongo-goma': 'the volcano has opened three times since 1977',
  'lake-kivu': 'the mud of the lake shows that it happens about every thousand years',
  'rainier-lahar': 'one this large comes every 500 to 1,000 years',
  'pandemic-covid-size': 'the record of four centuries holds one this large about every 129 years',
  'pandemic-1918-size': 'the record of four centuries gives one this large about every 877 years at the pace of today',
  'pandemic-ten-times-1918': 'none this large is on record, and the smaller ones show how fast the chance falls with the size',
  'carrington-storm': 'published studies give it between 0.5 and 10 in 100 for ten years',
  'great-earthquake': '21 have come in the sixty years to 2024, in one country or another',
  'great-flood': 'four have come in the sixty years to 2024, in one country or another',
  'great-storm': '13 have come in the sixty years to 2024, in one country or another',
  'miyake-event': 'the rings of old trees show one about every thousand years',
  'california-megaflood': 'in the climate of today such a flood comes every 50 to 100 years',
  'seine-paris': 'a flood like that of 1910 is taken to return once a century',
  'indus-monsoon-flood': 'such rains come about once a century, but three floods as deadly have come in 54 years',
  'himalaya-glacial-lake': 'two such floods have killed more than a thousand people since 1950',
  'libya-storm-dams': 'rain like that of 2023, which broke the dams above Derna, comes once in 300 to 600 years',
  'porto-alegre-flood': 'rain like that of 2024 comes once in 100 to 250 years',
  'yangtze-flood': 'the dam of the Three Gorges holds back every flood but the one that comes once a century',
  'miami-hurricane': 'the hurricane of 1926 was the costliest of 118 seasons',
  'bengal-cyclone': 'two such storms have come since 1900',
  'crete-tsunami': 'the faults there send such a wave about every 800 years',
  'asteroid-20-metres': 'one this large arrives about every sixty years',
  'asteroid-50-metres': 'one this large arrives about every 764 years',
}

/** A yearly chance as people say it: "2.6 in 100", or "1 in 330" for the small ones. */
export function chanceSaid({ share }: { share: number }): string {
  return share >= 0.01 ? `${Number((share * 100).toPrecision(2))} in 100` : `1 in ${Number((1 / share).toPrecision(2)).toLocaleString('en-US')}`
}
/** The working notes of a source, in words for a reader: who made the estimate, and nothing that points to a list they cannot see. */
export const cleaned = ({ text }: { text: string }): string => text
  .replace(/Taking away the larger ones below, /g, 'Less the larger ones, which are counted apart: ')
  .replace(/\bfertilizer/g, 'fertiliser').replace(/\bjudged (far lower|very low)\b/g, 'set $1 by us').replace(/\bjudged\b/g, 'estimated by us')
  .replace(/The average here is ours: /g, 'We took the average: ').replace(/\bThe model gives\b/g, 'We gave').replace(/\bThe model (draws|puts|tells)\b/g, (_, did: string) => `We ${{ draws: 'drew', puts: 'put', tells: 'tell' }[did]}`)

/**
 * A line of a country's file on another country, which was written under that country's name and may leave it out: "Struck Iran in June 2025" is told of Israel.
 * `rival` is the country it speaks of, `of` the one whose file it stands in.
 */
export function withSubject({ text, rival, of }: { text: string; rival: string; of: string }): string {
  const name = rival.charAt(0).toUpperCase() + rival.slice(1), own = `${of}${of.endsWith('s') ? '’' : '’s'}`
  if (/^(Struck|Claims|Occupied|Hosted|Fought|Shelters|Backs) /.test(text)) return `${name} ${text.charAt(0).toLowerCase()}${text.slice(1)}`
  if (/^Accused by /.test(text)) return `${name} is ${text.charAt(0).toLowerCase()}${text.slice(1)}`
  if (/^(Host|Ally)\b/.test(text)) return `${name}: ${text.charAt(0).toLowerCase()}${text.slice(1)}`
  return /^Its /.test(text) ? `${name}: ${own} ${text.slice(4)}` : text
}

/** "United States (14 per cent)" as a sentence says it: "the United States". Only where a country stands as in a table: at the start, in a list, or before its figure. */
export function withArticles({ text, names }: { text: string; names: Record<string, string> }): string {
  return Object.values(names).filter((name) => name.startsWith('the ')).reduce((all, name) => all
    .replace(new RegExp(`^${name.slice(4)}(?= scored )`), name.replace('the', 'The'))
    .replace(new RegExp(`(?<=(?:were|and|\\),) )${name.slice(4)}(?= \\()`, 'g'), name), text)
}

/** The first sentences of a longer text, and the rest of it. */
export function opened({ text, most = 230 }: { text: string; most?: number }): { first: string; rest: string | null } {
  const sentences = text.match(/[^]*?[\p{L}\d%°)”’]{2}[.!?][”’]?(?=\s+[\p{Lu}\d“‘]|\s*$)\s*/gu) ?? [text]
  let kept = sentences[0], k = 1
  while (k < sentences.length && (kept + sentences[k]).trim().length <= most) kept += sentences[k++]
  const rest = text.slice(kept.length).trim()
  return { first: kept.trim(), rest: rest === '' ? null : rest }
}

/** The two sides of a fight, in its own order, as a sentence names them. */
const sidesOf = ({ note, names }: { note: Note; names: Record<string, string> }): string => note.places.slice(0, 2).map((iso3) => names[iso3] ?? iso3).join(' and ')
/** How often these two fight, or go to war, by the year of the note and by 2100. */
function oftenBetween({ note, counted, names }: { note: Note; counted: Counted; names: Record<string, string> }): string {
  const war = note.type !== 'clash', row = (war ? counted.wars : counted.fights)[pairOf({ places: note.places })], does = `${capitalised(sidesOf({ note: note, names: names }))} ${war ? 'go to war' : 'fight'}`
  if (row === undefined) return `${does} in fewer than 1 of 100 futures.`
  const by = Math.round(readAt({ years: [2026, ...counted.years], values: [0, ...row], year: note.year })), all = row[row.length - 1], soon = futuresOf({ count: by, of: counted.futures }), late = futuresOf({ count: all, of: counted.futures })
  return soon === late ? `${does} by 2100 in ${late}.` : `${does} by ${note.year} in ${soon}, and by 2100 in ${late.replace(' of 100 futures', '')}.`
}
/** The readings of Claude, without the panels of forecasters, who were not asked about Taiwan and stand with the middle of these. */
const readings = (setup: Setup): NonNullable<Setup['judgement']>[] => { const own = (setup.readings ?? []).filter((entry) => entry.panel === undefined); return own.length > 0 ? own : setup.judgement ? [setup.judgement] : [] }
const spanOf = (values: number[]): string => { const [low, high] = [Math.min(...values), Math.max(...values)].map((value) => Math.round(100 * value)); return low === high ? `${low}` : `${low} to ${high}` }
const strait = 'CHN-TWN'
/** Who gave two states their chance of a fight: the record alone, the record and the country files, or a reading. */
function setBy({ note, setup, names }: { note: Note; setup: Setup; names: Record<string, string> }): string {
  if (pairOf({ places: note.places }) === strait) { const all = readings(setup); return `No record holds such a war, so nobody can count its chance. Claude judged it, ${inWords(all.length)} times over: ${spanOf(all.map((entry) => entry.taiwan))} in 100 by 2050.${note.before ? ' An earlier war does not move it.' : ''}` }
  const { started, years } = setup.pairs.sets[String(setup.start.year)] as { started?: number; years?: number }, [a, b] = note.places
  const rungs = [[a, b], [b, a]].flatMap(([of, other]) => setup.casts[of]?.rivals.filter((rival) => rival.iso3 === other).map((rival) => rival.rung) ?? [])
  const record = `The chance is counted from ${started === undefined ? 'the fights' : `the ${started} fights`} between states${years === undefined ? ' on record' : ` that began since ${setup.start.year - years}`}. It is higher between neighbours and for two who have fought, and lower between democracies.`
  if (rungs.length === 0) return `${record} It was lowered here, because the country files, which Claude wrote from sources, name no quarrel between the two.`
  // The factor of the engine for a pair: the average of what both files say, and little for a file that says nothing.
  const factor = [0, 1].reduce((sum, k) => sum + (rungs[k] === undefined ? 0.15 : Math.exp(0.75 * (rungs[k] - 1.6))) / 2, 0)
  return `${record} The country files, which Claude wrote from sources, put this quarrel at ${[...new Set(rungs)].sort().join(' and ')} on a scale from 0 to 5, where 5 is war, and that ${factor >= 1 ? 'raises' : 'lowers'} it.`
}
/** How long wars between states last on record. */
function ended({ setup }: { setup: Setup }): string {
  const [first, later] = setup.pairs.sets[String(setup.start.year)].over.map((share) => Math.round(100 * share))
  return `On record ${first} of 100 wars between states are over by the end of the next year, and ${later} of 100 of those left in each year after it.`
}
/** Who wins a war between two states, and how often. */
function winsOf({ note, setup, names }: { note: Note; setup: Setup; names: Record<string, string> }): string | null {
  const [a, b] = note.places, start = (iso3: string): Setup['start']['countries'][number] | undefined => setup.start.countries.find((country) => country.iso3 === iso3), year = String(setup.start.year)
  if (pairOf({ places: note.places }) === strait) { const all = readings(setup); return `Beijing takes the island in ${spanOf(all.map((entry) => entry.strait.alone))} of 100 such wars if Taiwan fights alone, and in ${spanOf(all.map((entry) => entry.strait.joined))} if the United States fights beside it. Claude judged this too.` }
  if (note.stronger === undefined) return null
  if (start(a)?.nuclear && start(b)?.nuclear) return 'Nobody. Both have nuclear weapons, and between two such states we drew no winner.'
  const { war, power } = setup.pairs.ends[year].between, { iso3: strong, times } = note.stronger, weak = strong === a ? b : a, name = (iso3: string): string => names[iso3] ?? iso3
  const bound = (x: string, y: string): boolean => (setup.pairs.pacts[year] ?? []).includes([x, y].sort().join('-'))
  const guard = start(weak)?.nuclear ? undefined : weak === 'UKR' ? 'others arm it' : setup.start.countries.filter((country) => country.nuclear && country.iso3 !== strong && ['USA', 'RUS', 'CHN', 'GBR', 'FRA'].includes(country.iso3) && bound(country.iso3, weak) && !bound(country.iso3, strong)).map((country) => `${name(country.iso3)} has promised to defend it`)[0]
  const odds = Math.round(100 * logistic(power * Math.log(times))), size = times > 1000 ? 'more than a thousand' : times >= 10 ? Math.round(times) : times
  return `${Math.round(100 * war)} of 100 wars between states end with a winner, by a record in which the last 35 years count most. ${guard !== undefined ? `${capitalised(name(weak))} is the weaker one, but ${guard}, so either is as likely to be the winner.` : `${capitalised(name(strong))} is ${size === 1 ? 'about as strong as the other' : `${size} times as strong as the other`}, by output times income per person, and is the winner ${odds > 98 ? 'nearly every time' : `${odds} times in 100`}.`}`
}

/** The reason behind a note. `fact` is what is known of it today, `names` the countries as a sentence says them, `counted` how often its like comes in all the futures, and `dead` whom it killed. */
export function reasonOf({ note, dead = 0, counted = null, ...rest }: { note: Note; dead?: number; counted?: Counted | null; fact: Fact | null; setup: Setup; names: Record<string, string> }): Reason {
  const { setup, names } = rest, reason = plainOf({ note: note, ...rest }), begins = ['clash', 'interstate-war', 'interstate-rise'].includes(note.type), already = note.year <= 2026 && !note.cut, alarm = /^Nuclear (alarm|crisis)/.test(note.label)
  const great = greatOf({ note: note }), here = counted === null ? null : great !== null ? greatSaid({ note: note, dead: dead, counted: counted, names: names })
    : note.type === 'famine' ? `A famine begins in ${names[note.places[0]] ?? note.places[0]} by ${note.year} in ${futuresOf({ count: Math.round(readAt({ years: [2026, ...counted.years], values: [0, ...(counted.famines[note.places[0]] ?? counted.years.map(() => 0))], year: note.year })), of: counted.futures })}. Famines come where people are poor, where there is war and where a government cannot be voted out.` : null
  return {
    ...reason, ...(here === null ? {} : { says: here }), died: rangeOf({ note: note, dead: dead, setup: setup }),
    // One of these begins for a reason of its own: a pact, or a weapon.
    ...(already || alarm || !(begins || note.type === 'interstate-end') || note.places.length !== 2 ? {} : {
      ...(!begins || counted === null || note.ally === true ? {} : { says: oftenBetween({ note: note, counted: counted, names: names }), set: setBy({ note: note, setup: setup, names: names }) }),
      ...(note.type === 'clash' || note.ally === true ? {} : { wins: winsOf({ note: note, setup: setup, names: names }) }),
    }),
  }
}
/** The same without the counts: what a source or a rule says of it. */
function plainOf({ note, fact, setup, names }: { note: Note; fact: Fact | null; setup: Setup; names: Record<string, string> }): Reason {
  const judged = setup.judgement, place = names[note.places[0]] ?? '', sums = fact === null ? null : withArticles({ text: cleaned({ text: fact.today }), names: names })
  /** The pace of AI drawn for this future, as the note names it. */
  const pace = note.because.map((cause) => /^(Steady|Fast|Explosive) progress of AI/.exec(cause.label)?.[1].toLowerCase()).find((found) => found !== undefined) as 'steady' | 'fast' | 'explosive' | undefined
  /** How often the record holds something for each year in which it could have happened: one in so many. Null where the file does not say. */
  const often = ({ name, what, does }: { name: 'rise' | 'fade' | 'cool'; what: string; does: string }): string | null => { const { yes, rows } = setup.rates.rates[name] as Setup['rates']['rates']['rise'] & { yes?: number; rows?: number }; return yes && rows ? `On the record one ${what} in ${inWords(Math.round(rows / yes))} ${does} within the year.` : null }
  const known = (says: string | null): Reason => {
    if (fact === null || sums === null) return { says: says, today: null, more: null, how: null }
    const { first, rest } = opened({ text: /[.!?”’]$/.test(sums) ? sums : `${sums}.` }), before = fact.precedent && `In ${fact.precedent.year}: ${fact.precedent.what}${/[.!?]$/.test(fact.precedent.what) ? '' : '.'}`
    return { says: says, today: first, more: [rest, before].filter(Boolean).join(' ') || null, how: null }
  }
  const counted = (says: string): Reason => ({ says: says, today: null, more: null, how: sums })
  if (note.year <= 2026 && !note.cut && ['conflict-start', 'war-start', 'conflict-rise', 'clash', 'interstate-war'].includes(note.type)) return known('This was already so in December 2026, where the simulation begins.')
  switch (note.type) {
    case 'hazard': case 'pandemic': {
      const id = note.fact?.id ?? '', hazard = setup.hazards.find((entry) => entry.id === id)
      if (hazard) return counted(`We gave this a chance of about ${chanceSaid({ share: hazard.yearly })} a year, because ${because[id] ?? 'that is what published studies give'}.${note.type === 'pandemic' ? ' It grows until 2050, as people and animals meet more.' : ''}`)
      return counted(judged ? `We gave this a chance of about ${chanceSaid({ share: judged.engineeredPandemic.now })} a year today and ${chanceSaid({ share: judged.engineeredPandemic.later })} from 2060, because the tools to make a germ grow easier to use.` : 'People can make a germ more dangerous than those of nature.')
    }
    case 'epidemic': return counted('We gave this a chance of about one in 105 a year, because HIV is the one epidemic of its kind in the 105 years to 2025. It kills for decades, and more where people are poor.')
    case 'nuclear-use': return counted(judged ? `We gave the use of a nuclear weapon a chance of about ${chanceSaid({ share: judged.nuclearUse })} a year in the whole world, because nine states hold such weapons and some of them are at war or close to it.` : 'Nine states hold nuclear weapons.')
    case 'famine': return counted(`We gave ${place} a chance of famine every year, because great famines come where people are poor, where there is war and where a government cannot be voted out.`)
    case 'shortage': return note.key.includes('harvest') ? counted('We gave this a chance every year, because now and then bad weather strikes several of the great growers of grain at once.')
      : known('The world runs short of something when a country that sells much of it is at war, in turmoil or struck by a disaster.')
    case 'slump': return note.places.length === 0 ? counted('We gave the world good years and bad ones, as far apart as in the last forty, because all countries share a part of their luck.') : known(`We gave ${place} good years and bad ones, as far apart as its own record has them.`)
    case 'warming': return counted('This is a sum and no chance: the carbon dioxide emitted so far sets how warm the planet is.')
    case 'ai': case 'ruin': case 'takeover': {
      const never = 'It has never happened, so no record gives the number.'
      if (note.type === 'ruin' || note.key.startsWith('ai:escape')) return counted(judged && pace ? `We gave this a chance of about ${chanceSaid({ share: judged.lossOfControl[pace] })} over a century of ${pace} progress. ${never}` : never)
      if (note.type === 'takeover') return counted(judged && pace ? `We gave this a chance of about ${chanceSaid({ share: judged.misuse[pace] })} over a century of ${pace} progress, for one country somewhere. ${never}` : never)
      return counted(judged && pace ? `This future was given ${pace} progress of AI. At that pace ${note.key.includes('robots') ? 'the billionth robot' : 'a machine that can do most desk work'} comes around ${(note.key.includes('robots') ? judged.robots : judged.remoteWork)[pace]}.` : 'Each future is given its own pace of AI.')
    }
    case 'coup': case 'coup-failed': return known(`We gave ${place} a chance of a coup every year. It is higher after an earlier coup, and lower where a government can be voted out.`)
    case 'democracy-falls': case 'democracy-rises': return known('We let every country grow freer or less free from year to year, as countries have since 1955. Most move little, and a few move far.')
    case 'uprising': return known('Where a government cannot be voted out, the protests of two years can end in an uprising.')
    case 'election': case 'power-changes': return known('We drew the vote. The last two years of growth count for or against those who rule, and power changes hands about as often as in the record.')
    case 'conflict-start': case 'war-start': return known(`We gave ${place} a chance of new fighting every year. It is higher after earlier fighting and beside a neighbour at war.`)
    case 'conflict-rise': return known(often({ name: 'rise', what: 'small conflict', does: 'becomes a war' }))
    case 'conflict-cool': return known(often({ name: 'cool', what: 'war', does: 'cools' }))
    case 'conflict-end': return known(often({ name: 'fade', what: 'small conflict', does: 'falls quiet' }))
    case 'clash': case 'interstate-war': case 'interstate-rise': case 'interstate-end': {
      const says = note.type === 'interstate-end' ? ended({ setup: setup }) : note.type === 'interstate-rise' ? 'We gave the fighting a chance to become a war every year. It is lower between two nuclear powers.' : /^Nuclear (alarm|crisis)/.test(note.label) ? `We gave the use of a nuclear weapon a chance of about ${chanceSaid({ share: judged?.nuclearUse ?? 0.007 })} a year in the whole world. A part of it lies between these two, even in peace.` : note.ally ? 'The side that is attacked calls on its pacts. About two in five were honoured on record, and this one was.' : 'We gave the two a chance of fighting every year. It is higher between rivals and neighbours, and lower between democracies.'
      return sums?.startsWith('Neither country’s file') ? { says: says, today: 'We know of no quarrel between the two in 2026.', more: null, how: null } : known(says)
    }
    case 'move': return known('Every year the sides of a quarrel may act. We drew what they do from what they have done before.')
    case 'thread': return known(`This was an open question${note.places.length > 0 ? ` in ${note.places.map((iso3) => names[iso3] ?? iso3).join(' and ')}` : ''} in 2026. We drew how it goes on.`)
    case 'technology': return known('We gave this a date from how far it is today, and each future brings it earlier or later.')
    case 'scheduled': return { says: 'This date stood in the calendar of 2026.', today: null, more: null, how: null }
    case 'scheduled-off': return { says: 'This date stood in the calendar of 2026, and was not kept.', today: null, more: null, how: null }
    default: return known(null)
  }
}
