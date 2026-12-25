/**
 * The file of one country: who acts there, what divides them, and what could happen.
 * Written by a research agent, checked by a second one against the sources it cites, and by `npm run century:check`.
 */
export const actorKinds = ['party', 'movement', 'armed group', 'army', 'institution', 'religious body', 'union or business', 'regional government', 'criminal group', 'community organisation', 'foreign force'] as const
export type ActorKind = (typeof actorKinds)[number]
export const divideKinds = ['ethnic', 'religious', 'political', 'regional', 'class', 'military', 'criminal', 'generational'] as const
export type DivideKind = (typeof divideKinds)[number]
/** How far a divide has gone today. */
export const rungs = ['dormant', 'contested in politics', 'mass protest or boycott', 'sporadic violence', 'armed conflict', 'war'] as const
export const trends = ['easing', 'steady', 'rising'] as const
/** What a side can do in a year. */
export const moves = ['bargain', 'campaign', 'protest', 'repress', 'split', 'arm', 'fight', 'settle'] as const
export type Move = (typeof moves)[number]
/** Conditions of the simulated world a thread can wait for or be stopped by. The engine evaluates each one. */
export const conditions = ['peace', 'war', 'protest', 'boom', 'slump', 'rich', 'poor', 'democracy', 'autocracy', 'ageing', 'young', 'shrinking', 'warming2', 'warming3', 'cheapPower', 'oilDecline', 'strongAI', 'robots', 'neighbourWar', 'debt', 'livingWell', 'coup', 'settlement', 'truce'] as const
export type Condition = (typeof conditions)[number]
export const threadKinds = ['politics', 'conflict', 'economy', 'energy', 'infrastructure', 'science', 'health', 'climate', 'culture', 'sport', 'society', 'environment'] as const
export const tones = ['good', 'bad', 'neutral'] as const
/** What comes round on fixed years: a year in which it was or will be held, and the years between two of them. */
export const calendars = {
  'football World Cup': { held: 2026, every: 4 }, 'women’s football World Cup': { held: 2027, every: 4 }, 'football tournament': { held: 2028, every: 2 }, 'European football championship': { held: 2028, every: 4 },
  'Africa Cup of Nations': { held: 2028, every: 4 }, 'women’s Africa Cup of Nations': { held: 2028, every: 2 }, 'Asian Cup': { held: 2027, every: 4 }, 'Copa América': { held: 2028, every: 4 }, 'women’s Copa América': { held: 2029, every: 4 }, 'Oceania football championship': { held: 2028, every: 4 }, 'Gold Cup': { held: 2027, every: 2 }, 'Southeast Asian football championship': { held: 2028, every: 2 },
  'Summer Olympics': { held: 2028, every: 4 }, 'Winter Olympics': { held: 2030, every: 4 }, 'Asian Games': { held: 2030, every: 4 }, 'Mediterranean Games': { held: 2030, every: 4 }, 'Indian Ocean Island Games': { held: 2027, every: 4 },
  'Rugby World Cup': { held: 2027, every: 4 }, 'cricket World Cup': { held: 2027, every: 4 }, 'Netball World Cup': { held: 2027, every: 4 }, 'basketball World Cup': { held: 2027, every: 4 }, 'handball World Championship': { held: 2027, every: 2 }, 'basketball championships of Asia and Africa': { held: 2029, every: 4 },
  // No date is set after 2026: four years are taken.
  'World Baseball Classic': { held: 2030, every: 4 }, 'Chess Olympiad': { held: 2028, every: 2 },
  'census in years ending in 0': { held: 2030, every: 10 }, 'census in years ending in 1': { held: 2031, every: 10 }, 'census in years ending in 4': { held: 2034, every: 10 }, 'census in years ending in 7': { held: 2027, every: 10 }, 'census in years ending in 9': { held: 2029, every: 10 }, 'Irish census': { held: 2027, every: 5 }, 'Hong Kong census': { held: 2031, every: 5 },
} as const satisfies Record<string, { held: number; every: number }>
export type Calendar = keyof typeof calendars
/** What the simulated world counts in each country every year and a story can speak of. `elders`: people over 65 for each one under 15. `natural`: births less deaths, and `arrivals`: people who came less people who left, each per person. */
export const measures = ['people', 'children', 'elders', 'natural', 'arrivals', 'fertility', 'income'] as const
export type Measure = (typeof measures)[number]
/** A count that a story states. `against` compares it with the same count that many years before: 1 is no change. `running`: it has held for that many years in a row. */
export type Level = {
  of: Measure; over?: number; under?: number; against?: number; running?: number
  /** The story is that the count is passed for the first time. It is told in that very year, whatever its window and its chance. */
  first?: true
}
/** When a story can be told, beside its window and its conditions, and what it ends. */
export type Rules = {
  /** A name shared by entries that are one and the same thing, in this file or another. The first of them to happen rules out the rest. */
  once?: string
  /** Entries or shared names that must have happened before it. They are its cause. */
  after?: string[]
  /** Entries or shared names after which it can no longer happen. */
  before?: string[]
  /** What it is told of comes round on fixed years, and so does the story. */
  cycle?: Calendar
  /** What only one country can win or host in a year. */
  prize?: string
  levels?: Level[]
  /** Actors that lay down their arms, dissolve or go home in it, in this file or another. They act no more. */
  quits?: string[]
  /** Quarrels over which state a place belongs to that it answers: a divide of a country file, or two states joined into one. Nobody fights over them again. */
  settles?: string[]
  /**
   * What the story says of who governs. It is told in the year a vote makes it true, and its own chance is left aside:
   * `from` lost power, `to` won it, neither for any change by the ballot, `kept` for a ruler voted in again. `holds` only asks who governs that year.
   */
  power?: { from?: string[]; to?: string[]; kept?: true; holds?: string[] }
}

export type Source = { title: string; publisher: string; url: string; date: string | null }
export type Actor = {
  id: string
  name: string
  short: string
  kind: ActorKind
  /** Whom it claims to speak for, and where. Never "the" members of a group. */
  base: string
  aim: string
  status: string
  since: number | null
  /** Political weight in the country today, 0 to 10, and armed strength, 0 (none) to 5 (a national army). Judged. */
  weight: number
  arms: number
  /** A measured size: seats, votes, members, fighters. Null when no source gives one. */
  size: { value: number; unit: string; year: number; source: number } | null
  sources: number[]
}
export type Divide = {
  id: string
  title: string
  kind: DivideKind
  /** At least two sides, each a named organisation or a coalition of them. */
  sides: { name: string; actors: string[] }[]
  about: string
  regions: string[]
  /** The armed side fights for these regions, not for the capital, though the quarrel is not about a region or a people. */
  local?: true
  /** An armed side fights to govern the country, though the quarrel is about a region, a people or a trade: the file gives that as its aim, and UCDP counts the fight as one over government. */
  national?: true
  since: number | null
  rung: 0 | 1 | 2 | 3 | 4 | 5
  trend: (typeof trends)[number]
  backers: { who: string; iso3: string | null; side: number; how: string; source: number }[]
  precedents: { year: number; what: string; source: number }[]
  triggers: string[]
  restraints: string[]
  settlement: string
  rupture: string
  /** If large political violence comes to this country, how likely it starts here. Shares over the divides sum to 1. */
  share: number
  /** How each side tends to move when pressure is low and when it is high: shares over the moves, from what it did before. */
  playbook: { side: number; low: Partial<Record<Move, number>>; high: Partial<Record<Move, number>>; because: string }[]
  sources: number[]
}
export type Thread = {
  id: string
  title: string
  kind: (typeof threadKinds)[number]
  tone: (typeof tones)[number]
  /** The headline when it happens, in the past tense, without a year. */
  headline: string
  /** One dry sentence a historian in 2100 might add. */
  aside: string
  earliest: number
  latest: number
  /** The chance it happens by `latest` if its conditions are met in time. */
  chance: number
  needs: Condition[]
  stops: Condition[]
  /** Today's fact it grows from. */
  today: string
  sources: number[]
} & Rules
export type Dossier = {
  iso3: string
  name: string
  asOf: string
  summary: string
  /** `rules`: the actor that leads the executive in December 2026: the president’s party, the prime minister’s, or the crown, the army or the clergy that governs. Null where no listed actor does. A president without a party counts with the party that carries them.
   * `how`: `carried` where the actor carries a leader who belongs to no party, `coming` where it is about to take office from a caretaker.
   * `above`: no vote changes it, as with a crown, an appointed executive or a council shared by all the large parties. */
  government: { system: string; since: number | null; lastElection: number | null; nextElection: number | null; everyYears: number | null; rules: string | null; how?: 'carried' | 'coming'; above?: true }
  blocs: { actor: string; share: number; year: number; source: number }[]
  actors: Actor[]
  divides: Divide[]
  /** `through`: the state whose war the troops of the two meet in. `fighter`: the organisation of either country that the other state fights, where it is not the government. */
  rivals: { iso3: string; through?: string; fighter?: string; about: string; rung: 0 | 1 | 2 | 3 | 4 | 5; trend: (typeof trends)[number]; source: number }[]
  /** How this country compares with others of its income, regime and history: 0.5 (much safer) to 2 (much riskier). */
  tilt: { civilWar: number; coup: number; autocracy: number; growth: number; because: string }
  economy: { engines: string[]; weakSpots: string[] }
  threads: Thread[]
  sources: Source[]
  /** What the second agent changed or could not confirm. */
  review: { date: string; changed: string[]; unconfirmed: string[] } | null
}

const oneOf = <T extends string>(list: readonly T[], value: unknown): boolean => typeof value === 'string' && (list as readonly string[]).includes(value)
const text = (value: unknown, least = 2): boolean => typeof value === 'string' && value.trim().length >= least
const within = (value: unknown, low: number, high: number): boolean => typeof value === 'number' && Number.isFinite(value) && value >= low && value <= high

/** Whether a year is one of a calendar. */
export function comesRound({ calendar, year }: { calendar: Calendar; year: number }): boolean {
  const { held, every } = calendars[calendar]
  return (((year - held) % every) + every) % every === 0
}

/** Everything wrong with a country file, in plain words. An empty list means the engine can read it. */
export function problems({ dossier, iso3 }: { dossier: Dossier; iso3: string }): string[] {
  const found: string[] = []
  const say = (ok: boolean, message: string): void => void (ok || found.push(message))
  const list = <T>(value: T[] | undefined, name: string): T[] => (Array.isArray(value) ? value : (found.push(`${name} is not a list`), []))
  say(dossier.iso3 === iso3, `iso3 is ${dossier.iso3}, the file says ${iso3}`)
  say(text(dossier.summary, 60), 'summary is missing or too short')
  const sources = list(dossier.sources, 'sources')
  const cited = (indices: unknown, where: string): void => {
    const all = Array.isArray(indices) ? indices : [indices]
    say(all.length > 0, `${where} cites nothing`)
    for (const index of all) say(Number.isInteger(index) && sources[index as number] !== undefined, `${where} cites source ${String(index)}, which is not listed (sources count from 0)`)
  }
  sources.forEach((source, at) => say(text(source.title) && text(source.publisher) && /^https?:\/\/[^\s]+\.[^\s]+/.test(source.url ?? ''), `source ${at} needs a title, a publisher and a full address`))
  say(sources.length >= 8, `only ${sources.length} sources`)
  const actors = list(dossier.actors, 'actors')
  const ids = new Set(actors.map((actor) => actor.id))
  say(ids.size === actors.length, 'two actors share an id')
  say(actors.length >= 5, `only ${actors.length} actors`)
  for (const actor of actors) {
    const where = `actor ${actor.id}`
    say(new RegExp(`^${iso3}:[a-z0-9-]+$`).test(actor.id ?? ''), `${where}: the id must look like ${iso3}:short-name`)
    say(text(actor.name) && text(actor.short, 1) && (actor.short ?? '').length <= 28, `${where}: name, and short of at most 28 characters`)
    say(oneOf(actorKinds, actor.kind), `${where}: kind ${String(actor.kind)}`)
    say(text(actor.base, 8) && text(actor.aim, 8) && text(actor.status, 3), `${where}: base, aim and status`)
    say(within(actor.weight, 0, 10) && within(actor.arms, 0, 5), `${where}: weight 0 to 10, arms 0 to 5`)
    if (actor.size !== null) {
      say(within(actor.size?.value, 0, 1e10) && text(actor.size?.unit) && within(actor.size?.year, 1950, 2026), `${where}: size needs value, unit and year, or null`)
      cited(actor.size?.source, `${where} size`)
    }
    cited(actor.sources, where)
  }
  const divides = list(dossier.divides, 'divides')
  say(divides.length >= 2, `only ${divides.length} divides`)
  say(new Set(divides.map((divide) => divide.id)).size === divides.length, 'two divides share an id')
  const total = divides.reduce((sum, divide) => sum + (divide.share ?? 0), 0)
  say(Math.abs(total - 1) < 0.02, `shares of the divides sum to ${total.toFixed(2)}, not 1`)
  for (const divide of divides) {
    const where = `divide ${divide.id}`
    say(new RegExp(`^${iso3}:[a-z0-9-]+$`).test(divide.id ?? ''), `${where}: the id must look like ${iso3}:short-name`)
    say(text(divide.title, 4) && (divide.title ?? '').length <= 80 && text(divide.about, 40), `${where}: a title of at most 80 characters and what it is about`)
    say(oneOf(divideKinds, divide.kind), `${where}: kind ${String(divide.kind)}`)
    say(oneOf(trends, divide.trend), `${where}: trend ${String(divide.trend)}`)
    say(Number.isInteger(divide.rung) && within(divide.rung, 0, 5), `${where}: rung 0 to 5`)
    const sides = list(divide.sides, `${where} sides`)
    say(sides.length >= 2, `${where}: fewer than two sides`)
    for (const side of sides) {
      say(text(side.name) && (side.actors ?? []).length > 0, `${where}: a side needs a name and actors`)
      for (const id of side.actors ?? []) say(ids.has(id), `${where}: unknown actor ${id}`)
    }
    for (const backer of list(divide.backers, `${where} backers`)) {
      say(text(backer.who) && text(backer.how, 5) && sides[backer.side] !== undefined, `${where}: a backer needs who, how and the number of its side`)
      cited(backer.source, `${where} backer ${backer.who}`)
    }
    for (const precedent of list(divide.precedents, `${where} precedents`)) {
      say(within(precedent.year, 1000, 2026) && text(precedent.what, 10), `${where}: precedent needs a year and what happened`)
      cited(precedent.source, `${where} precedent ${precedent.year}`)
    }
    say((divide.triggers ?? []).length > 0 && (divide.restraints ?? []).length > 0, `${where}: triggers and restraints`)
    say(text(divide.settlement, 15) && text(divide.rupture, 15), `${where}: settlement and rupture`)
    for (const play of list(divide.playbook, `${where} playbook`)) {
      say(sides[play.side] !== undefined && text(play.because, 10), `${where}: a playbook needs its side and a reason`)
      for (const level of ['low', 'high'] as const) {
        const shares = play[level] ?? {}
        for (const move of Object.keys(shares)) say(oneOf(moves, move), `${where}: unknown move ${move}`)
        const sum = Object.values(shares).reduce((a, b) => a + (b ?? 0), 0)
        say(Math.abs(sum - 1) < 0.02, `${where}: ${level} moves of side ${play.side} sum to ${sum.toFixed(2)}`)
      }
    }
    say(sides.every((_, at) => (divide.playbook ?? []).some((play) => play.side === at)), `${where}: every side needs a playbook`)
    cited(divide.sources, where)
  }
  say(dossier.government.rules === null || ids.has(dossier.government.rules), `government: unknown actor ${dossier.government.rules}`)
  for (const bloc of list(dossier.blocs, 'blocs')) {
    say(ids.has(bloc.actor), `bloc: unknown actor ${bloc.actor}`)
    say(within(bloc.share, 0, 1), `bloc ${bloc.actor}: share between 0 and 1`)
    cited(bloc.source, `bloc ${bloc.actor}`)
  }
  for (const rival of list(dossier.rivals, 'rivals')) {
    say(/^[A-Z]{3}$/.test(rival.iso3 ?? '') && rival.iso3 !== iso3 && text(rival.about, 10) && (rival.through === undefined || /^[A-Z]{3}$/.test(rival.through)) && within(rival.rung, 0, 5) && oneOf(trends, rival.trend), `rival ${rival.iso3}: iso3, about, rung and trend`)
    say(rival.fighter === undefined || (rival.fighter.startsWith(iso3) ? ids.has(rival.fighter) : rival.fighter.startsWith(`${rival.iso3}:`)), `rival ${rival.iso3}: unknown fighter ${rival.fighter}`)
    cited(rival.source, `rival ${rival.iso3}`)
  }
  for (const key of ['civilWar', 'coup', 'autocracy', 'growth'] as const) say(within(dossier.tilt?.[key], 0.5, 2), `tilt ${key} between 0.5 and 2`)
  say(text(dossier.tilt?.because, 20), 'tilt: because')
  const threads = list(dossier.threads, 'threads')
  say(threads.length >= 12, `only ${threads.length} threads`)
  say(new Set(threads.map((thread) => thread.id)).size === threads.length, 'two threads share an id')
  for (const thread of threads) {
    const where = `thread ${thread.id}`
    say(new RegExp(`^${iso3}:[a-z0-9-]+$`).test(thread.id ?? ''), `${where}: the id must look like ${iso3}:short-name`)
    say(text(thread.title, 4) && text(thread.headline, 10) && text(thread.aside, 10) && text(thread.today, 15), `${where}: title, headline, aside and today`)
    say(!/\b(19|20)\d\d\b/.test(thread.headline ?? ''), `${where}: no year in the headline`)
    say(oneOf(threadKinds, thread.kind) && oneOf(tones, thread.tone), `${where}: kind or tone`)
    say(within(thread.earliest, 2027, 2100) && within(thread.latest, 2027, 2100) && thread.earliest <= thread.latest, `${where}: earliest and latest between 2027 and 2100`)
    say(within(thread.chance, 0.01, 0.97), `${where}: chance between 0.01 and 0.97`)
    for (const condition of [...(thread.needs ?? []), ...(thread.stops ?? [])]) say(oneOf(conditions, condition), `${where}: unknown condition ${condition}`)
    for (const actor of [...(thread.power?.from ?? []), ...(thread.power?.to ?? []), ...(thread.power?.holds ?? [])]) say(ids.has(actor), `${where}: unknown actor ${actor}`)
    for (const actor of thread.quits ?? []) say(!actor.startsWith(iso3) || ids.has(actor), `${where}: unknown actor ${actor}`)
    for (const id of thread.settles ?? []) say(!id.startsWith(`${iso3}:`) || dossier.divides.some((divide) => divide.id === id), `${where}: unknown divide ${id}`)
    if (thread.cycle !== undefined) {
      const calendar = calendars[thread.cycle]
      say(calendar !== undefined, `${where}: unknown calendar ${thread.cycle}`)
      if (calendar) say(Array.from({ length: thread.latest - thread.earliest + 1 }, (_, at) => thread.earliest + at).some((year) => comesRound({ calendar: thread.cycle!, year: year })), `${where}: no ${thread.cycle} between ${thread.earliest} and ${thread.latest}`)
    }
    for (const level of thread.levels ?? []) say(oneOf(measures, level.of) && (level.over !== undefined || level.under !== undefined), `${where}: a level needs one of ${measures.join(', ')} and a bound`)
    cited(thread.sources, where)
  }
  return found
}
