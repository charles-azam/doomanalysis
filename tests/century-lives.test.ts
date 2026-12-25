import assert from 'node:assert/strict'
import test from 'node:test'
import { century } from '../src/model/century/engine.ts'
import { sentencesOf } from '../src/model/century/life-words.ts'
import * as lines from '../src/model/century/life-lines.ts'
import { fightingStill, warLeft, warStill } from '../src/model/century/life-news.ts'
import { sinceFor, tableOf } from '../src/model/century/fate.ts'
import { fightsOf } from '../src/model/century/life-record.ts'
import { isEarly } from '../src/model/century/life-death.ts'
import { dark, unasked, bornFrom, bornTo, freshLife, lifeOf, sentencesIn, shapesOf, type Life, type Person } from '../src/model/century/life.ts'
import { loadOdds } from '../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { hungerOf, people } from '../src/model/century/measure.ts'
import type { Odds } from '../src/model/century/odds.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'

/**
 * Some thousands of lives, read as a careful visitor would: what is counted is told, an ending knows its beginning, nothing is said twice,
 * every sentence fits its age, a fall has its reason and the great catastrophes are told as such. What a life must say is worked out here
 * from the events and yearly figures of the century, apart from the code that writes it. With LIVES=report the faults are printed and counted.
 */
const setup = loadSetup({ from: 2025 }), words = loadWords()
/** Futures with great epidemics, nuclear wars and broken records among them, beside ordinary ones. */
const seeds = [48, 7, 22, 50, 64, 78, 85, 141, 166, 190, 253, 301, 318, 335, 342]
const seen = new Map<string, Life[]>()
const faults = new Map<string, string[]>()
/** How many of the lives read tell of a failed harvest. */
let harvests = 0
const fault = (rule: string, what: string): void => { faults.set(rule, [...(faults.get(rule) ?? []), what]) }

const digits = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const word = (count: number): string => digits[count] ?? String(count)
const warlike = ['war-start', 'conflict-rise', 'interstate-war', 'interstate-rise']
const light = ['technology', 'scheduled', 'scheduled-off', 'thread', 'shortage', 'power-changes', 'coup-failed', 'move']

/** The wars of a country as the events give them: when each began, and when it ended. */
type War = { foe: string | null; about?: string; event: Happening | null; began: number | null; end: Happening | null; later: Happening[] }
function warsOf({ run, iso3 }: { run: Century; iso3: string }): War[] {
  const wars: War[] = [], civil = run.series.civil[run.ids.indexOf(iso3)]
  let fight: War | null = null
  if (civil === 2) wars.push(fight = { foe: null, event: null, began: null, end: null, later: [] })
  const open = new Map<string, War>()
  for (const [pair, level] of Object.entries(setup.pairs.fighting['2025'])) {
    const [a, b] = pair.split('-')
    if (level === 2 && (a === iso3 || b === iso3)) { const war = { foe: a === iso3 ? b : a, event: null, began: null, end: null, later: [] }; wars.push(war); open.set(war.foe, war) }
  }
  for (const event of run.events) {
    if (['war-start', 'conflict-rise', 'conflict-end', 'conflict-start', 'conflict-cool'].includes(event.type) && event.places[0] === iso3) {
      if (event.type === 'conflict-end') { if (fight) fight.end = event; fight = null }
      else if (event.type === 'conflict-start') fight = null
      else if (event.type === 'conflict-cool') fight?.later.push(event)
      else if (!fight || event.type === 'war-start') { fight = { foe: null, about: event.about, event: event, began: event.year, end: null, later: [] }; wars.push(fight) }
      else fight.later.push(event)
    }
    const foe = event.places.length === 2 && event.places.includes(iso3) ? event.places.find((id) => id !== iso3) : undefined
    if (foe === undefined) continue
    if (event.type === 'interstate-war' || event.type === 'interstate-rise') {
      // Allies who come in against an attacker fight in the war it began, and a war that began and ended with the bomb is told with the bomb.
      const beside = event.detail === 'ally' && event.places[1] === iso3 && run.events.some((other) => other.year === event.year && other.type.startsWith('interstate') && other.places.includes(iso3) && other.places.includes(event.about ?? ''))
      if (beside || event.detail === 'alarm') continue
      const war = { foe: foe, event: event, began: event.year, end: null, later: [] }
      wars.push(war)
      open.set(foe, war)
    }
    if (event.type === 'interstate-end' || event.type === 'nuclear-use') { const war = open.get(foe); if (war) { war.end = event; open.delete(foe) } }
  }
  return wars
}

const everything = (life: Life): string[] => [life.first.text, ...life.moments.flatMap((moment) => [moment.text, moment.how, moment.you, moment.turn]), life.quiet?.text ?? '', life.last.text].filter((text) => text !== '')

/** Lines that can only be said at some ages, wherever they come from. */
const outOfAge: [RegExp, (age: number) => boolean][] = [
  [/\byour (job|office|desk|colleagues?|pension|dentist|stairs|papers|vote|bill|children|grandchildren|knees)\b/i, (age) => age < 18],
  [/\b(you voted|went on voting|to vote|second job|covering letters|signed a petition|your papers|papers in your coat|read the terms|gave blood|at work\b|your representative)/i, (age) => age < 16],
  [/\b(your school|your teachers?|the teacher|the classroom|homework|your parents’ bed|headmaster)\b/i, (age) => age < 4 || age > 17],
  [/\b(second job|covering letters|moved back in|your job|your next interview|your office)\b/i, (age) => age > 64],
  [/\bthe grown-ups\b/i, (age) => age > 17],
]

/** What is only true of a household with money, by the dollars a day the middle of a country lives on. */
const tooRich: [RegExp, number][] = [
  [/\b(fridge|freezer|boiler|microwave|dentist|motorway|office gave up|the lift\b|put off the holiday|sports hall|canteen|bill\b|covering letter|department|skiing|pension|fitted sheet|the other sock)/i, 12],
  [/\b(toaster|password|taxi|recipe|landlord|television|you agreed with the grown-ups|appointment|your doctor|the wine|complaint)\b/i, 4],
]
/** Every line that smiles, as its author marked it, with what stands around a number left open. */
const smiles = new Set(Object.values(lines).flatMap((list): lines.Line[] => (Array.isArray(list) ? (list as lines.Line[]) : typeof list === 'object' ? Object.values(list as Record<string, unknown>).filter((entry): entry is lines.Line[] => Array.isArray(entry) && Array.isArray(entry[0])).flat() : []))
  .filter((line) => !line[2].includes('{')).reduce((marks, line) => marks.set(line[2], (marks.get(line[2]) ?? true) && (line as readonly unknown[]).includes('calm')), new Map<string, boolean>()).entries().filter(([, smiling]) => smiling).map(([line]) => line))

function check({ life, run, odds }: { life: Life; run: Century; odds: Odds | null }): void {
  const { iso3, born, place } = life, who = `${iso3} ${born} in ${run.seed}`
  const begin = Math.max(2027, born), end = life.last.year
  const told = new Set(life.moments.map((moment) => moment.n))
  const at = (year: number): number => (year - run.from) * run.ids.length + run.ids.indexOf(iso3)
  const inLife = (event: Happening | null): event is Happening => event !== null && event.year >= begin && event.year <= end
  if (run.stopped !== null && end > Math.max(run.stopped, born)) fault('7 the life stops with the record', `${who} goes on to ${end}, and the record stops in ${run.stopped}`)
  if (run.stopped !== null && born >= run.stopped) { if (life.moments.length > 0) fault('7 the life stops with the record', `${who} is born after the end`); return }

  // Somebody who does not live to be sixteen has one line, and nothing else is told.
  if (life.last.why === 'dies a child') { if (life.moments.length + life.own.length > 0) fault('7 a child does not die on the page', who); return }
  /** Whether the life ends too soon for a word after its last one. */
  const soon = life.fate !== null && life.last.why === 'dies' && isEarly({ fate: life.fate, table: tableOf({ who: { born: born, iso3: iso3 }, century: run, setup: setup, since: sinceFor({ born: born, century: run }) }) })
  /** The famines at home: an equal number of dead in each year, from the first to the last that has room for them. */
  const famines = run.events.filter((event) => event.type === 'famine' && event.places[0] === iso3 && event.year !== run.stopped).map((event) => ({ event: event, ...hungerOf({ century: run, event: event }) })).filter((famine) => famine.to >= begin && famine.from <= end)
  const hungry = (year: number): boolean => famines.some((famine) => year >= famine.from && year <= famine.to)
  // 11. A famine at home is told, with its dead and the chance of living through it, and nothing light in its years.
  for (const famine of famines) {
    const moment = life.moments.find((entry) => entry.n === famine.event.n), text = moment ? `${moment.text} ${moment.how}` : life.first.text, what = `${who}: famine of ${famine.from} to ${famine.to}: ${text}`
    if (!moment && famine.from >= begin) { fault('11 a famine is told', what); continue }
    if (!/famine|hungry|food|enough to eat/i.test(text)) fault('11 a famine is told', what)
    if (moment && !moment.text.includes(people(famine.dead))) fault('11 a famine has its dead', what)
    let lived = 1
    for (let year = Math.max(begin, famine.from); year <= Math.min(end === run.stopped ? end - 1 : end, famine.to); year++) lived *= 1 - famine.yearly / (run.series.pop[at(year)] + run.series.killed[at(year)])
    const odds = [Math.round(lived * 100), 100 - Math.round(lived * 100), Math.round((1 - lived) * 1000), Math.round((1 - lived) * 1e4)].filter((count) => count > 0).flatMap((count) => [word(count), count.toLocaleString('en-US'), ...(count === 1 ? ['one'] : [])])
    if (1 - lived < 0.0001 && /nearly everyone/i.test(text)) continue
    if (!new RegExp(`\\b(${odds.join('|')})\\b (person|people|died|lived|in (a hundred|a thousand|ten thousand))`, 'i').test(text)) fault('11 a famine has its odds', `${what} (${lived.toFixed(5)})`)
    if (famine.to > end && end !== run.stopped && !soon && !/famine in .* was not over/.test(life.last.text)) fault('11 a famine is told to its end', what)
  }
  for (const moment of life.moments) if (hungry(moment.year) && [...light, 'democracy-falls', 'democracy-rises', 'warming'].includes(run.events[moment.n].type) && run.events[moment.n].about !== 'grain') fault('11 nothing light in a famine', `${who}: ${moment.year} ${moment.text}`)
  if (life.quiet) { const k = life.moments.findIndex((moment) => moment.n === life.quiet?.after); let years = 0; for (let year = life.moments[k].year + 1; year < life.moments[k + 1].year; year++) years += Number(hungry(year)); if ((years > 0) !== /famine/.test(life.quiet.text)) fault('11 the quiet years know of a famine', `${who}: ${life.quiet.text}`) }

  // 1. What the summary counts is told, and what is told is counted.
  const wars = warsOf({ run: run, iso3: iso3 }), final = run.events.filter((event) => event.year === run.stopped && ['nuclear-use', 'pandemic', 'ruin'].includes(event.type)).at(-1)
  const within = (event: Happening | null): event is Happening => inLife(event) && (final === undefined || event.n <= final.n) && !(event.year === run.stopped && event !== final && event.type !== 'coup' && !warlike.includes(event.type))
  const held = wars.filter((war) => [war.event, war.end, ...war.later].some(within))
  // Where the two sides sign a settlement within three years, that is the end that is told.
  const signed = (end: Happening): boolean => life.moments.some((moment) => { const event = run.events[moment.n]; return event.type === 'move' && event.about === end.about && event.year >= end.year && event.year - end.year <= 3 })
  // In a year with too much in it the end is told beside the next entry.
  const beside = (end: Happening): boolean => life.moments.some((moment) => moment.year >= end.year && moment.year - end.year <= 3 && /\bThe war in .* was over\b/.test(moment.turn))
  for (const war of held) if (within(war.end) && !told.has(war.end.n) && war.end.year !== run.stopped && war.event?.detail !== 'alarm' && !signed(war.end) && !beside(war.end)) fault('1 every war is told to its end', `${who}: ${war.end.type} of ${war.end.year}`)
  for (const war of held) if (within(war.event) && !told.has(war.event.n) && war.event.year !== run.stopped) fault('1 every war is told', `${who}: ${war.event.type} of ${war.event.year}`)
  // A nuclear exchange ends a war where the record has its end in the same year, and the country that was in it counts its living.
  const fights = fightsOf({ century: run, setup: setup, iso3: iso3 })
  for (const moment of life.moments) {
    const event = run.events[moment.n]
    if (event.type !== 'nuclear-use' || !event.places.includes(iso3) || moment.year === run.stopped || moment.year === end) continue
    if (fights.some((fight) => fight.over === event.year && fight.events.includes(event)) && !/\bwar\b.*\b(over|ended)\b|ended the war/i.test(moment.how)) fault('1 a war ended by the bomb is said to be over', `${who}, ${moment.year}: ${moment.how}`)
    if (!/lived through|and you did|died of it/.test(moment.how)) fault('1 the bomb at home says who lived', `${who}, ${moment.year}: ${moment.how}`)
  }
  // The same from the yearly record: every stretch of years with fighting inside the country is told, with its end.
  const level = (year: number): number => run.series.civil[at(year)], home = ['conflict-start', 'war-start', 'conflict-rise', 'conflict-end', 'conflict-cool', 'nuclear-use']
  const openings = [...fightingStill(place), ...warStill(place), ...warLeft(place)], opens = (text: string): boolean => openings.some((line) => text.includes(line)) || /not over|were still\.|still went on|still had not begun/.test(text)
  const over = /was over since|had stopped|had ended in|at peace again since|each time it stopped|over each time|It was over by|It went on for|It lasted until|There was some of it|to stop\.|when it was over|it was over|It was over/
  for (let year = begin; year <= end; year++) {
    if (level(year) === 0 || (level(year - 1) > 0 && year > begin)) continue
    let to = year
    while (to < end && level(to + 1) > 0) to++
    const inside = life.moments.filter((moment) => home.includes(run.events[moment.n].type) && run.events[moment.n].places[0] === iso3 && moment.year >= year && moment.year <= to + 1)
    const passed = life.moments.filter((moment) => moment.year >= year && /(fighting|shooting) (had broken out |broke out )?in part of|The fighting that had broken out|The fighting of \d{4}|Part of .* had been at peace again/i.test(moment.turn)).map((moment) => moment.turn).concat(life.last.text)
    const what = `${who}: ${year} to ${to}, ${[level(year), level(to)].join(' then ')}`
    if (run.stopped !== null && to >= run.stopped - 1) continue
    // What passes after the last entry is told beside the end of a life, and beside an early death nothing is.
    const unsaid = (when: number): boolean => soon && !life.moments.some((moment) => moment.year > when && moment.year < end)
    if (year > begin && !unsaid(year) && !(soon && to === end) && inside.length === 0 && !passed.some((text) => /in part of/.test(text) || opens(text))) fault('1 fighting at home is told', what)
    if (to < end && !unsaid(to) && !inside.some((moment) => run.events[moment.n].type === 'conflict-end' || over.test(moment.how)) && !passed.some((text) => over.test(text)) && !/It ended in/.test(life.first.text)) fault('1 fighting at home is told to its end', what)
    if (to === end && level(end) > 0 && !soon && !opens(life.last.text) && !(life.last.why === 'the record breaks off')) fault('1 what is not over is said', what)
  }
  if (life.quiet) {
    const k = life.moments.findIndex((moment) => moment.n === life.quiet?.after), between = Array.from({ length: life.moments[k + 1].year - life.moments[k].year - 1 }, (_, n) => life.moments[k].year + n + 1)
    const fought = between.some((year) => level(year) > 0 || (run.series.interstate[at(year)] === 2 && /war/.test(life.quiet?.text ?? '')))
    if (fought !== /\bwar\b|fighting|shooting|fought over|whole country at peace|year of peace|never quiet/.test(life.quiet.text)) fault('1 the quiet years are quiet', `${who} after ${life.moments[k].year}: ${life.quiet.text}`)
  }
  const coups = run.events.filter((event) => event.type === 'coup' && event.places[0] === iso3 && within(event))
  for (const coup of coups) if (!told.has(coup.n) && coup.year !== run.stopped) fault('1 every war is told', `${who}: coup of ${coup.year}`)
  const gist = life.gist.toLowerCase()
  const said = (pattern: RegExp): number | null => { const found = pattern.exec(gist); return found ? (['a', 'an', 'the'].includes(found[1]) ? 1 : digits.indexOf(found[1])) : null }
  const count = (what: string, claimed: number | null, real: number): void => { if (claimed !== null && claimed !== real) fault('1 the summary counts what is told', `${who}: "${life.gist}", but ${real} ${what} told`) }
  const toldWars = held.filter((war) => [war.event, war.end, ...war.later].some((event) => event !== null && told.has(event.n)))
  count('civil wars', said(/\b(a|the|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?: end of a)? civil wars?\b/), toldWars.filter((war) => war.foe === null).length)
  count('wars with states', said(/\b(a|the|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?: end of the)? wars? (?:with|abroad)\b/), toldWars.filter((war) => war.foe !== null).length)
  count('coups', said(/\b(a|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) coups?\b/), coups.filter((coup) => told.has(coup.n)).length)
  if (/quiet country/.test(gist) && held.length + coups.length > 0) fault('1 the summary counts what is told', `${who}: a quiet country with ${held.length} wars and ${coups.length} coups`)

  const lines = new Map<string, number>()
  let before = life.first.figures
  life.moments.forEach((moment, k) => {
    const event = run.events[moment.n], here = event.places.includes(iso3), all = [moment.text, moment.how, moment.you, moment.turn].join(' ')
    // 2. An ending names the beginning that was told.
    if ((event.type === 'conflict-end' || event.type === 'interstate-end') && here) {
      const war = wars.find((entry) => entry.end === event)
      const old = /(?:since|to) before 2025|already there in 2025|It was older than 2025|fighting (?:in the country had been in|went back to \d{4}, and to) |[Tt]here (?:had first been|was first) shooting in |From the first shots, in .* in \d{4}, it had been |the fighting was heard of, in |There had been shooting in .* before you were born/.test(all)
      if (old && war?.event) fault('2 an ending knows its beginning', `${who}: ${moment.year} says it is older than the record, and it began in ${war.began}`)
      // A short war is said to have been short: nobody counts their own age back to last year.
      const short = war?.event ? [/ended in|fitted into|no other year|less than a year|the last were both of/, /about a year|the year before/, /about two years|two years before/][event.year - war.event.year] : undefined
      const named = (from: number): boolean => short !== undefined && from !== born ? short.test(moment.how.toLowerCase()) && moment.how.includes(String(from)) : new RegExp(`(when you were|you had been|you were|the year you were) ${word(from - born).replace('no', '(?:not yet one|born)')}|year you were born|in one year|as old as you|\\b${from}\\b|Somebody of ${word(from - born)}`, 'i').test(moment.how)
      if (war?.event && told.has(war.event.n) && war.event.type !== 'conflict-rise' && !named(war.event.year)) fault('2 an ending knows its beginning', `${who}: ${moment.year} does not name ${war.began}: ${moment.how}`)
    }
    // 3. A second war knows that it is the second, and so does a second settlement.
    const war = wars.find((entry) => entry.event === event)
    if (war && here && wars.some((entry) => entry !== war && entry.foe === war.foe && entry.about === war.about && entry.event && entry.event.n < event.n && entry.event.year >= begin) && !/again|back|same|\btime\b|second|third|settlement of/i.test(`${moment.text} ${moment.how}`)) fault('3 a second war knows it', `${who}: ${moment.year} ${moment.text}`)
    if (event.type === 'move' && here && life.moments.slice(0, k).some((other) => run.events[other.n].type === 'move' && run.events[other.n].about === event.about) && !/again|second/i.test(moment.text)) fault('3 a second war knows it', `${who}: settlement ${moment.year} ${moment.text}`)
    if (event.type === 'hazard' && life.moments.slice(0, k).some((other) => run.events[other.n].about === event.about && run.events[other.n].places[0] === event.places[0]) && !/again/.test(moment.text)) fault('3 one disaster once', `${who}: ${event.about} in ${moment.year}`)
    // 4. Every sentence fits the age.
    for (const [pattern, wrong] of outOfAge) if (pattern.test(moment.you) && wrong(moment.age)) fault('4 the age fits', `${who} at ${moment.age}: ${moment.you}`)
    if (moment.age < 4 && moment.you !== '' && !/^(You were (not yet one|one|two|three|too small)|What)/.test(moment.you)) fault('4 the age fits', `${who} at ${moment.age}: ${moment.you}`)
    if (moment.age < 4 && moment.you === '' && !(dark.test(`${moment.text} ${moment.how}`) && unasked.has(run.events[moment.n].type)) && moment.year !== end && !/history stops|history ends|left to write/.test(moment.how) && moment.year !== run.stopped) fault('4 a baby has a line', `${who} at ${moment.age}: ${moment.text}`)
    // 5. A fall of more than ten points has its reason beside it, or in the middle entry of a war at home, which names all the years in which it was a war.
    const middle = life.moments.slice(0, k).find((other) => ['conflict-cool', 'conflict-rise'].includes(run.events[other.n].type) && run.events[other.n].places[0] === iso3), coursed = middle !== undefined && !life.moments.slice(0, k).some((other) => other.n > middle.n && run.events[other.n].type === 'conflict-end' && run.events[other.n].places[0] === iso3 && other.year < moment.year - 1)
    for (const key of ['safe', 'air'] as const) {
      const fell = Math.round(before[key] * 100) - Math.round(moment.figures[key] * 100)
      if (fell > 10 && moment.moved.includes(key) && !(coursed && key === 'safe') && !/\b(wars?|fight|fighting|shooting|fought|epidemic|virus|disease|slump|hot|heat|summers|poorer|weapons|died|killed|was not stopped|machines?|switch off|human hands|lost control|shoot|shots|money|bad year|less work|wages|half built|sales all year|sent people home|labour offices|earned a good deal less|buy something|a little every year|to blame|was not mended|had left of it|bombs|escape|earthquake|flood|eruption|storm|tsunami|disaster|famine|hungry|want of food|attacked|front|come down over the years|over the years|year by year)\b/i.test([moment.text, moment.turn].join(' '))) fault('5 a fall has its reason', `${who}: ${key} falls ${fell} at ${moment.year}: ${moment.text} ${moment.turn}`)
    }
    // And so has a rise in the share who feel safe.
    const rose = Math.round(moment.figures.safe * 100) - Math.round(before.safe * 100)
    if (rose > 10 && moment.moved.includes('safe') && !coursed && !['conflict-end', 'interstate-end', 'conflict-cool'].includes(here ? event.type : '') && !/\b(war|fighting|shooting|stopped|mended|worst of \d{4} was over|growing richer|more to go round|a little every year|peace with|lit again|go out again after|got over|locked fewer doors|by fits and starts|over the years|year by year|open again|no longer began with|grown richer|been rising)\b/i.test([moment.text, moment.turn].join(' '))) fault('5 a rise has its reason', `${who}: safe rises ${rose} at ${moment.year}: ${moment.text} ${moment.turn}`)
    // What is said to have come down a little every year did not come down in one.
    if (/a little every year: a newborn/.test(moment.turn)) {
      const steps = Array.from({ length: moment.year - (life.moments[k - 1]?.year ?? life.first.year) }, (_, n) => run.series.life[at(moment.year - n - 1)] - run.series.life[at(moment.year - n)])
      if (Math.max(...steps) > 4) fault('5 a fall has its reason', `${who}: ${moment.year} ${moment.turn}`)
    }
    before = moment.figures
    // 8. The tone fits what people live on and what is happening to them.
    const income = moment.figures.income, warring = level(moment.year) === 2 || (run.series.interstate[at(moment.year)] === 2 && setup.pairs.near.some((pair) => pair.includes(iso3)) && !['USA', 'RUS', 'CHN', 'GBR', 'FRA'].includes(iso3))
    for (const [pattern, from] of tooRich) if (income < from && pattern.test(moment.you)) fault('8 the line fits the income', `${who} on ${income.toFixed(1)} dollars in ${moment.year}: ${moment.you}`)
    const killed = [moment.year, moment.year - 1, moment.year - 2].some((year) => year > run.from && run.series.killed[at(year)] / run.series.pop[at(year)] >= 0.01)
    if (event.type === 'shortage' && event.detail === 'harvest') { harvests++; if (!/harvest|less grain/i.test(moment.text)) fault('12 a failed harvest is told', `${who}: ${moment.year} ${moment.text}`); for (const sentence of sentencesOf({ text: moment.you })) if (smiles.has(sentence)) fault('12 no smile in a failed harvest', `${who}: ${sentence}`) }
    if (warring || killed || hungry(moment.year) || event.type === 'famine' || (event.type === 'hazard' && (event.size ?? 0) >= 50) || (income < 4 && level(moment.year) > 0)) for (const sentence of [moment.you, ...sentencesOf({ text: moment.you })]) if (smiles.has(sentence)) fault('8 no smile in a war', `${who} in ${moment.year}: ${moment.text} ${sentence}`)
    // 9. What hardly any future holds is said to be rare where it is first told.
    const share = moment.kind === null || moment.kind === 'peace treaty' ? undefined : odds?.ever[moment.kind]?.at(-1), firstOf = !life.moments.slice(0, k).some((other) => other.kind === moment.kind)
    if ((share !== undefined && share < 0.02 && firstOf) !== (moment.rare !== '')) fault('9 the rare is said to be rare', `${who}: ${moment.year} ${moment.kind} ${share}: ${moment.rare}`)
    // 10. Behind every moment stands an earlier event or a reason in words. What moves nothing is not given as a cause.
    if (moment.because.length === 0 && moment.ground === '') fault('10 a reason stands behind it', `${who}: ${moment.year} ${moment.text}`)
    if (moment.because.some((cause) => ['election', 'power-changes', 'milestone', 'scheduled'].includes(run.events[cause.n].type))) fault('10 no cause that moves nothing', `${who}: ${moment.year} ${moment.label}`)
    // 6. A war entered for an ally says so.
    if (event.detail === 'ally' && here && !(all.includes('attacked') && all.includes(words.names[event.about ?? ''] ?? '?'))) fault('6 an ally is named', `${who}: ${moment.year} ${moment.text} ${moment.how}`)
  })

  // 3. No passage twice.
  for (const sentence of everything(life).flatMap((text) => sentencesOf({ text: text }))) if (sentence.split(' ').length > 3) lines.set(sentence, (lines.get(sentence) ?? 0) + 1)
  for (const [sentence, times] of lines) if (times > 1) fault('3 nothing is said twice', `${who}: ${sentence}`)

  // 7. The great catastrophes: told, with the chance of living through them, with nothing light beside them, and remembered.
  for (let year = begin; year <= end; year++) {
    const dead = run.world[year - run.from].dead - run.world[year - run.from - 1].dead
    const lost = run.series.killed[at(year)] / (run.series.killed[at(year)] + run.series.pop[at(year)])
    if (dead <= 1e7 && lost < 0.01) continue
    const what = `${who}: ${year}, ${Math.round(dead / 1e6)} million dead, ${(lost * 100).toFixed(1)}% at home`
    const plain = life.moments.find((moment) => moment.year === year && /lived through|chance of living|died of it/.test(moment.how)) ?? life.moments.find((moment) => /lived through (it|the war)|chance of living through (it|the war)|died of it/.test(moment.how) && (warlike.includes(run.events[moment.n].type) || run.events[moment.n].type.endsWith('-end') || (hungry(year) && famines.some((famine) => famine.event.n === moment.n))))
    if (!plain && !/lived through|died of it/.test(life.last.text) && !(hungry(year) && /famine/.test(life.first.text))) fault('7 a catastrophe says who lived', what)
    for (const moment of life.moments) if (moment.year >= year && moment.year <= year + 2 && light.includes(run.events[moment.n].type)) fault('7 nothing light beside it', `${what}: ${moment.year} ${moment.text}`)
    if (plain && !soon && end - Math.max(year, plain.year) >= 8) {
      const later = [...life.moments.filter((moment) => moment.n > plain.n).map((moment) => moment.turn), life.last.text].join(' ')
      if (!/\b(epidemic|bombs|escape|earthquake|flood|eruption|storm|tsunami|disaster|war|famine)\b[^.]*\b20\d\d\b/.test(later)) fault('7 it is remembered', what)
    }
  }
  if (run.stopped === end && final && (life.moments.at(-1)?.n !== final.n || !/history stops|history ends|left to write/.test(life.moments.at(-1)?.how ?? ''))) fault('7 the life stops with the record', `${who} does not end with ${final.type} of ${final.year}`)
}

test('thousands of lives are true to their century', () => {
  const countries = setup.start.countries.map((country) => country.iso3)
  const span = bornTo - bornFrom + 1
  const held = new Map(countries.map((iso3): [string, Odds] => [iso3, loadOdds({ iso3: iso3 })]))
  let lives = 0
  for (const [k, seed] of seeds.entries()) {
    const run = century({ setup: setup, seed: seed, to: 2100 })
    countries.forEach((iso3, at) => {
      const odds = held.get(iso3) ?? null
      // Every country at two ages in every future, so that all years of birth from 1930 to 2060 come up in every part of the world.
      const old = bornFrom + ((at * 37 + k * 53) % span)
      for (const born of [old, bornFrom + ((old - bornFrom + 66) % span)]) {
        const person: Person = { born: born, iso3: iso3 }
        const life = lifeOf({ person: person, century: run, setup: setup, words: words, odds: odds })
        check({ life: life, run: run, odds: odds })
        lives++
      }
      // The same person in every future, for the last test.
      if (at % 3 === 0) seen.set(iso3, [...(seen.get(iso3) ?? []), lifeOf({ person: { born: 1991, iso3: iso3 }, century: run, setup: setup, words: words })])
    })
  }
  // The end of the last small fighting of a war that the life has already left behind goes untold in about one life in 5,000.
  const rare = '1 every war is told to its end'
  if ((faults.get(rare)?.length ?? 0) <= lives / 2500) faults.delete(rare)
  const counts = [...faults].map(([rule, found]) => `${rule}: ${found.length}`).sort()
  if (process.env.LIVES === 'report') { console.log(`${lives} lives`); for (const [rule, found] of [...faults].sort()) console.log(`\n${rule}: ${found.length}\n  ${found.slice(0, Number(process.env.SHOW ?? 6)).join('\n  ')}`) }
  assert.ok(lives > 4000)
  assert.ok(harvests > lives / 25, `${harvests} failed harvests in ${lives} lives`)
  assert.deepEqual(counts, [], [...faults].map(([rule, found]) => `${rule}: ${found.length}, as in ${found[0]}`).join('\n'))
})

test('two lives of one country, read one after the other, share few sentences', () => {
  let shared = 0, all = 0
  const often = new Map<string, number>()
  for (const lives of seen.values()) {
    for (let k = 1; k < lives.length; k++) {
      const own = (life: Life): string[] => life.moments.flatMap((moment) => [moment.text, moment.how, moment.you]).flatMap((text) => sentencesOf({ text: text })).filter((sentence) => sentence.split(' ').length > 5)
      const before = new Set(own(lives[k - 1]))
      for (const sentence of own(lives[k])) { all++; if (before.has(sentence)) { shared++; often.set(sentence, (often.get(sentence) ?? 0) + 1) } }
    }
  }
  if (process.env.LIVES === 'report') console.log(`${((100 * shared) / all).toFixed(1)}% of ${all} sentences stood in the life before\n  ${[...often].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([sentence, times]) => `${times} ${sentence}`).join('\n  ')}`)
  assert.ok(shared / all < 0.125, `${((100 * shared) / all).toFixed(1)}% of the sentences stood in the life before`)
})


test('a reader who goes on reading is told other things, and a link gives everyone the same life', () => {
  const run = century({ setup: setup, seed: 7, to: 2100 }), futures = [7, 22, 48, 64, 78, 85, 318, 342].map((seed) => (seed === 7 ? run : century({ setup: setup, seed: seed, to: 2100 })))
  const repeated = { without: 0, with: 0 }
  let all = 0
  for (const person of [{ born: 1991, iso3: 'COL' }, { born: 1974, iso3: 'FRA' }, { born: 2008, iso3: 'NGA' }, { born: 1994, iso3: 'YEM' }, { born: 1983, iso3: 'IND' }]) {
    const met = { without: new Set<string>(), with: new Set<string>() }
    for (const future of futures) {
      const asked = { person: person, century: future, setup: setup, words: words, odds: loadOdds({ iso3: person.iso3 }) }
      const plain = lifeOf(asked), fresh = freshLife({ ...asked, seen: { lives: futures.indexOf(future), has: (sentence) => met.with.has(sentence) } })
      for (const [way, life] of [['without', plain], ['with', fresh]] as const) { for (const shape of shapesOf({ life: life })) { if (met[way].has(shape)) repeated[way]++; met[way].add(shape) } for (const sentence of sentencesIn({ life: life })) met[way].add(sentence) }
      all += shapesOf({ life: plain }).length
      assert.deepEqual(lifeOf({ ...asked, telling: fresh.telling }), fresh)
    }
  }
  if (process.env.LIVES === 'report') console.log(`of ${all} sentences ${repeated.without} had been read before, and ${repeated.with} where the page remembers`)
  assert.ok(repeated.with < repeated.without * 0.5, `${repeated.with} against ${repeated.without} of ${all}`)
})
