/**
 * How a life ends: first in plain words when it does, or how old the reader is where the record stops, and then one sentence more. Where something great happened
 * in this very life, that sentence is about what stayed of it. Beside a catastrophe never with a smile.
 */

import { cremated } from './life-places.ts'
import { aged, inWords, yearsOf, type Line, type Reader } from './life-lines.ts'
import { turnsOf, type Ways } from './life-share.ts'
import { disasterNamed } from './life-ask.ts'
import { moreEchoes } from './life-more.ts'
import { endingOf } from './notes.ts'
import type { Happening } from './setup.ts'
import type { Words } from './words.ts'

/**
 * A sentence, and when it can be said: `calm` where nothing speaks against a smile at the end, `grown` to somebody who was fourteen or more at the time, `aged` to somebody who is sixty or more now,
 * `dead` where the life ends before the record does, `long` where at least ten years lie between, `old` of a war of more than eighteen years, and `able` where people have a little more than bread.
 */
type Echo = readonly [text: string, ...when: ('calm' | 'grown' | 'aged' | 'dead' | 'able' | 'snow' | 'long' | 'grave' | 'old')[]]

const first: Record<string, Echo[]> = {
  warOver: [
    ['You never again heard a car stop at night without counting the doors.'], ['There was always flour in your house after the war, more than anybody could eat.'], ['You never sat with your back to a door again.', 'grown'], ['The children used to ask you about the war, and you told them about the cook.', 'grown', 'long'],
    ['You kept a packed bag by the door to the end, and aired what was in it every year.', 'grown', 'long'], ['In the war you had sworn never to complain about small things again. It lasted until the first cold soup.', 'grown', 'calm'], ['There was a name that you said aloud on one day of every year, in an empty room.', 'grown', 'long'],
    ['You could still find the cellar in the dark.', 'grown'], ['You had come through a war, and nobody who had not could tell.'], ['You had never told them all of it. They knew that there was more, and did not ask.', 'grown', 'long'],
  ],
  warOpen: [
    ['You had asked to be told when the war was over.'], ['The war was not over, and you had stopped asking when.'], ['It was quiet that morning, and people came out to look at the sky.'], ['The war went on. The bread came at six, as always.'],
  ],
  stateWar: [
    ['After the war with {foe} you never threw a blanket away.'], ['Since the war you had carried a map of {foe} in your head that you had never asked for.', 'grown'], ['Somebody of your age in {foe} has the same photographs, taken from the other side.'], ['You never did get to {foe}, and knew the names of all its railway stations.', 'grown', 'calm'],
    ['The list that had hung inside your door during the war with {foe} was still there, under the paint.', 'grown'], ['When a siren was tested, you still looked in the direction of {foe}.', 'grown'],
  ],
  taken: [
    ['You could still draw the old map from memory, with the names of the streets.', 'grown'], ['You kept the old coins in a jar. They were good for nothing, and you counted them.'], ['The street had had another name since {year}. You went on giving the old address.', 'grown'],
  ],
  coup: [
    ['You never trusted a radio that played marches.'], ['Since {year}, when the music on the radio changed, you had looked out of the window first.', 'grown'], ['You had been asked in {year} what you thought of it, and had said that you were late.', 'grown'], ['What you remembered of {year} was the empty road, and a dog walking down the middle of it.', 'grown'],
    ['You never liked the sound of a whistle again.'], ['You had been stopped in {year} by a soldier who was younger than your shoes, and had wished him a good night.', 'grown'],
  ],
  uprising: [
    ['You still had the shoes in which you had stood in the square in {year}.', 'grown'], ['You had not sung that song since {year}, and knew all of it.', 'grown'], ['You had once stood in a square with half the country, and had known nobody, and had been handed soup.', 'grown'], ['The people of {year} grew old, and nodded to each other in the street.', 'long'],
  ],
  takeover: [
    ['Since {year} you had said nothing important near a machine. It had become a habit, like taking off your shoes.', 'grown', 'long'], ['There was one page that you had written by hand after {year}. Somebody found it, read it and put it back.', 'grown'], ['You never got used to being greeted by name by a door.', 'long'],
  ],
  falls: [
    ['You had lowered your voice in {year}, and the young ones thought that it had always been like that.', 'grown', 'long'], ['There was a newspaper from before {year} under the good plates, and you knew what was in it.', 'grown'], ['You had learned to say things about the weather that were not about the weather.', 'grown', 'long'], ['There was a joke that you had not told since {year}. You told it to your daughter in the garden.', 'grown'],
    ['You had looked round before you spoke for so many years that people took it for politeness.', 'grown', 'long'],
  ],
  rises: [
    ['You had said what you liked since {year}, and mostly about the buses.', 'grown', 'calm'], ['You remembered the first morning on which two newspapers disagreed.', 'grown'], ['You had not missed an election since {year}, not even the silly one.', 'grown', 'calm', 'long'], ['You had stopped lowering your voice in {year}, and it took the others a while to get used to it.', 'grown', 'calm'],
  ],
  famine: [
    ['You never left a grain on the plate.'], ['There was always something put by in your house, and nobody was to ask how much.'], ['You had once been given half of somebody’s bread, and looked for that face for the rest of your life.'], ['You never again said that you were hungry. You said that it was time to eat.'],
  ],
  plagueGrave: [
    ['You still had the telephone numbers from before {year}, all of them.', 'grown', 'able'], ['On one day of every year you read out names, so that somebody had.', 'long'], ['You never again put off a visit.'],
  ],
  plague: [
    ['You had kept a mask from {year} in the pocket of the good coat, and found it again every other winter.', 'grown', 'snow', 'long'], ['You still opened a window when people came, and they had stopped asking why.', 'grown'], ['You had learned in {year} to wave to people from a window, and did it all your life.', 'grown', 'long'], ['You never quite gave up knocking with your elbow.', 'grown', 'calm'],
    ['In {year} you had promised yourself to see more of people, and mostly you had.', 'grown'], ['Everybody of your age had a story about {year}, and yours was about a neighbour.', 'grown', 'long'],
  ],
  bomb: [
    ['On one evening in {year} you had thought that it was over, and you had had all of this since.', 'grown', 'long'], ['Since {year} you had not liked a bright light behind a curtain.', 'grown'], ['The tablets from {year} were still in your kitchen drawer. You had never dared to throw them away.', 'grown', 'able', 'long'], ['Since {year} you had said good night to people as if it mattered.', 'grown'], ['You had gone on planting things after {year}, a little late each time, and had eaten nearly all of them.', 'grown', 'long'],
  ],
  escape: [
    ['Since {year} you had switched things off by hand, and gone back to look.', 'grown'], ['After {year} you wrote things down on paper, and kept the paper.', 'grown'], ['You had known a time when one said please to a machine, and a time when one stopped.', 'grown'],
  ],
  desks: [
    ['A machine offers to go on answering your telephone in your voice. They say no.', 'dead', 'able'], ['A machine writes the letter to your friends. Your daughter reads it, and tears it up, and begins again.', 'dead', 'aged'], ['You had kept one letter that a person had written, with the mistakes in it.'], ['The machines could do nearly everything by then. They could not find your glasses either.', 'aged', 'calm', 'able'],
    ['The machine knows the date of every letter you ever sent. It has to be told that this is over.', 'dead', 'able'], ['You had once been good at something that a machine then did. You went on doing it at home, for nobody.', 'grown'], ['To the last you did your sums on the edge of the newspaper, and the machine let you.', 'grown', 'calm'],
  ],
  robots: [
    ['The robot goes on setting out your cup in the morning, until somebody tells it.', 'dead', 'able'], ['A robot carries the chairs in, and asks how many. Nobody knows.', 'dead'], ['A robot digs the grave, and a neighbour does the corners by hand.', 'dead', 'grave'], ['There was a robot in your street that knew your name, and you had once given it an umbrella.', 'calm', 'able'],
    ['The robots did the carrying by then. You had kept the complaining.', 'calm', 'aged'], ['A robot offers its arm to the oldest at the grave, and she takes it.', 'dead', 'aged', 'grave'],
  ],
  careRobot: [
    ['The robot that turned you at night had warm hands, and you had told it so.', 'aged'], ['A machine held one of your hands, and your son the other.', 'aged', 'dead'], ['You had asked the robot whether it minded. It had said that nobody had asked before.', 'aged'],
  ],
  medicine: [
    ['Some of those years had come out of a small box, since {year}.', 'aged', 'long'], ['Your grandmother had died of something that you only read about.', 'aged'], ['There was one illness fewer to be afraid of since {year}, and you had been afraid of that one.', 'grown'],
  ],
  space: [
    ['In {year} you had seen somebody stand on Mars, and had stood up yourself.', 'grown'], ['There were footprints on Mars by then, and nobody to sweep them.'],
  ],
  comet: [
    ['The comet is due again in 2134. A child in the family has promised to look.'], ['You had held a child up to see the comet, and it had looked at your nose.', 'grown', 'calm'], ['You had seen the comet, and had waved, to be on the safe side.', 'calm'],
  ],
  degrees: [
    ['It is a hot week, and they bury you at six in the morning, in the shade.', 'dead', 'grave'], ['You had planted a tree for the shade, and it was just high enough.', 'grown', 'long'], ['You used to tell them about snow in that street, and they looked at each other.', 'grown', 'calm', 'snow'], ['You used to tell them about summers in which one took a blanket out at night, and they were polite about it.', 'grown', 'calm', 'snow'],
    ['You had known which side of every street was in the shade, and at what time.', 'grown'],
  ],
  slump: [
    ['They find money under the mattress, put there in {year}. The notes are no longer good.', 'dead', 'grown', 'long'], ['Since {year} you had mended things that could not be mended, and most of them held.', 'grown'], ['You had lent somebody money in {year}, and had never mentioned it, and neither had he.', 'grown', 'calm', 'long'],
  ],
  disaster: [
    ['Since the {name} of {year} you had slept with your shoes beside the bed.', 'grown'], ['In {year} you had gone back into the house for one thing, and it had been the photographs.', 'grown', 'able'], ['You never again hung anything heavy over a bed.', 'grown'], ['Everybody in {place} knew where they had been in {year}, and you had been fetching water.', 'grown'],
  ],
  story: [
    ['When they asked what you had seen, you had a story for them. You called it “{title}”.', 'grown'], ['There was one story that you told better every year. You called it “{title}”.', 'grown', 'calm', 'long'], ['If anybody asks what was in those years, one chapter would be “{title}”.'], ['Of all of it you had kept one page of a newspaper. “{title}”, you had written across the top.', 'grown', 'able'],
  ],
  near: [
    ['You had once given a blanket to somebody from {foe}, and there was a letter every year.', 'grown', 'long'], ['Since {year} you had left a light on at night, in case somebody came over the border.', 'grown'], ['You had a friend from {foe}, who never spoke of it, and you never asked.', 'grown'],
  ],
}
const echoes: Record<string, Echo[]> = Object.fromEntries([...new Set([...Object.keys(first), ...Object.keys(moreEchoes)])].map((kind) => [kind, [...(first[kind] ?? []), ...(moreEchoes[kind] ?? [])]]))
/** What comes after a life that ends in its bed, for anybody. Nothing in it needs explaining, and somebody is always there. */
export const ends: readonly Line[] = [
  [40, 130, 'They find the list you had made for that day. Two things on it are done.'], [40, 130, 'For a month somebody lays one plate too many.'], [55, 130, 'Four people each believe that they were your favourite. You had seen to that.'], [40, 130, 'Your telephone rings twice that week, and the second time somebody answers it.', 'able'],
  [40, 130, 'Afterwards they tell the one about the bicycle, and get it wrong, and you are not there to say so.'], [40, 130, 'Nobody can find the key to the small cupboard. When they open it with a knife there is string in it, sorted by length.', 'calm', 'able'], [40, 130, 'It rains on the day, and everybody agrees that you would have said so.', 'calm'], [40, 130, 'The neighbour takes the plants, which she had been watering for years.', 'able'],
  [65, 130, 'Your youngest grandchild asks who is going to do the voices now.'], [55, 130, 'A pair of your glasses turns up in the spring, in the garden.', 'rich', 'winter'], [40, 130, 'Somebody goes on wearing your jumper, and says that it was the nearest one.', 'winter'], [40, 130, 'At the grave somebody laughs, and is forgiven, because you would have laughed.', 'calm', 'grave'],
  [50, 130, 'Your handwriting is on the jam for two more winters.', 'rich', 'winter'], [40, 130, 'They keep a message with your voice, in which you say that you are running late.', 'able'], [40, 130, 'The dog from next door waits at your gate for a week.'], [40, 130, 'You had meant to say one more thing. They agree on what it was, and they are nearly right.'], [40, 130, 'Your shoes go to somebody with the same feet, who is told whose they were.', 'poor'],
  [40, 130, 'You are buried before the evening prayer. People come running from two streets away, and make it.', 'soon'], [40, 130, 'For three days nobody in the house has to cook, or to ask who the visitors are.', 'soon'], [40, 130, 'They wait until everybody has come home, and that takes three weeks, and then four hundred people eat.', 'guests'], [40, 130, 'The house feeds everybody who comes, for days. You had always said that it would.', 'guests'],
  [40, 130, 'Your photograph is put where you could see the door, and is told the news in the mornings.', 'portrait'], [50, 130, 'Every year on your day they set out what you liked, and then eat it.', 'portrait'], [40, 130, 'On the thirteenth day the house is full, and they tell it in the order in which you used to.', 'thirteen'], [40, 130, 'The river is high that week. Your eldest goes down to it at dawn, and comes back alone.', 'thirteen'],
  [40, 130, 'There are more people than chairs.'], [60, 130, 'Somebody whom you had not seen for forty years comes a long way, stands at the back, and leaves before the food.'], [50, 130, 'The clock that you used to wind stops on the Thursday, and they leave it.'], [40, 130, 'They divide your things in an afternoon, and quarrel over one pan.', 'calm'], [40, 130, 'The year after, a child is given your name, and is loud.'],
  [40, 130, 'The last thing you say is about the window, and they open it.'], [50, 130, 'Somebody finishes your crossword, in another hand.', 'rich'], [60, 130, 'In your pocket there are a button, a bus ticket and a sweet, for whichever child came by.', 'able'], [45, 130, 'It turns out that you had been paying for the school of the boy next door, and had told nobody.'], [50, 130, 'Your chair stays empty through one whole dinner, and then a child climbs into it.'],
  [40, 130, 'They follow your recipe to the letter, and it does not taste the same.'], [80, 130, 'They had thought that you would get to a hundred. So had you.', 'calm'], [50, 130, 'One of the children has your walk, and people in the street look twice.'], [50, 130, 'The radio in your kitchen is still on the station that only you liked.', 'able'], [50, 130, 'Nobody remembers how your story about the goat ended, and so they make up an end.', 'calm'],
  [40, 130, 'The week after, a letter comes that grants you what you had been asking for.', 'able', 'calm'], [50, 130, 'Your daughter catches herself saying what you always said.'], [40, 130, 'Every year on that day somebody telephones somebody, and neither of them says why.', 'able'], [40, 130, 'In the bakery they ask after you, and are told.', 'able'], [40, 130, 'Somebody reads out the good things, and the others remember the better ones.'],
  [40, 130, 'Your debts come to a loaf of bread and a borrowed ladder.', 'calm'], [40, 130, 'It is a Tuesday, and the rubbish is collected as usual.', 'rich', 'calm'], [40, 130, 'There is half a cup of tea on the table, and nobody wants to be the one to wash it up.'], [55, 130, 'A small child asks where you are, and gets four different answers.'], [78, 130, 'Hardly anybody is left who could say what you had been like at twenty, and they all say it at once.'],
  [40, 130, 'You had been going to mend the gate that week. Somebody mends it.'], [40, 130, 'They sing the song that you could not stand, because everybody knows the words.', 'calm'], [50, 130, 'The youngest is allowed to keep your hat.'], [40, 130, 'Somebody sits with you that night, and tells you what the neighbours are doing.'],
  [40, 130, 'When you were born, the average was {then}. The years after that were the ones you liked best.', 'given'], [40, 130, 'They had given you {then} years when you were born. The rest was a present.', 'given'], [40, 130, 'When you were born, people lived to {then}. You see what they had missed.', 'given'], [40, 130, 'It was {then} for those who were born with you. You were never good at stopping on time.', 'given', 'calm'],
  [40, 130, '{One} your age gets to a hundred, and says that it was the walking.', 'hundred', 'calm'], [40, 130, '{One} your age gets to a hundred, and is visited by a mayor.', 'hundred', 'calm'], [40, 130, '{One} your age gets to a hundred. You had put your money on the woman across the street.', 'hundred', 'calm'],
]
/** What the reader is doing when the record closes in 2100 and they do not. */
export const goesOn: readonly Line[] = [
  [0, 5, 'You see the last night of the century from somebody’s shoulders.'], [0, 5, 'You sleep through the last night of the century, and are carried home.'], [0, 4, 'You are not told that a century is over, and nobody could say what that means.'], [4, 12, 'You are allowed to stay up, and are asleep by ten.'], [6, 17, 'There is school again on Monday.'], [6, 14, 'You have a list of what you are going to be, and it is long.'],
  [12, 24, 'You have plans for the evening, and they do not include a history book.'], [14, 30, 'You write the wrong year on everything until March.'], [18, 34, 'You are in a kitchen at a party that night, talking to somebody whose name you have missed.'], [22, 45, 'You have a letter to answer, and it can wait until next year.'], [25, 50, 'Somebody small has climbed into your bed by the morning.'], [28, 60, 'You dance that night, and pay for it with your back.'],
  [18, 130, 'There is something on the stove, and you have to go.'], [18, 130, 'Somebody calls you from the next room, and you say that you are coming.'], [18, 130, 'What you do with them is not in here.'], [30, 130, 'Nobody has written the next page, and you know where there is a pen.'], [40, 130, 'You had not expected to see it, and wear the good shoes.'], [55, 130, 'Your knees can tell already what the weather will do in January.', 'calm', 'winter'],
  [60, 130, 'You go to bed at eleven, and let the century end by itself.', 'calm'], [65, 130, 'The young ones ask you which was the best year. You say that you will let them know.'], [70, 130, 'You are asked for a few words at midnight, and have fallen asleep.', 'calm'], [35, 130, 'You telephone the person you always telephone.', 'able'], [16, 130, 'The next morning is very quiet, and somebody has already swept the step.'],
]
/** What a life can come back to at its end, the weightiest first. */
type Told = { event: Happening; where: 'here' | 'near' | 'world'; /** Whether the fight it belongs to is over, when that was, and whether it was a war. */ over: boolean; ended: number | null; war: boolean; /** How many years the fight had gone on by the end of the life or its own. */ lasted: number; /** Whether it came to where the reader lived. */ close: boolean; grave: boolean; age: number }

/** A title that can stand in the middle of a sentence as a thing: "the last box from Bocas" and not "The smoke stops thundering". */
export function thingIn({ title }: { title: string }): string | null {
  const words = title.split(' ')
  if (!/^(A|An|The) /.test(title) || title.length > 42 || /[,:;“?]|\bagain\b|\bback\b/.test(title)) return null
  // Any word that could be a verb, and any word in the plural, which could have one after it.
  if (words.slice(1).some((word) => /^[a-z’-]+s$/.test(word) || /^(women|men|people|children|police|young|poor|army|state|sea|is|are|was|were|has|have|will|can|goes|comes|go|come|win|leave|return|open|close|closed|opened|closes|opens)$/.test(word))) return null
  return `${title[0].toLowerCase()}${title.slice(1)}`
}
const medicines = /vaccine|alzheimer|ageing|cholesterol|hiv|organs|antibiotic|cancer|cell-|diabetes|sickle|malaria|tuberculosis|obesity|depression/
function echoIn({ told, words, iso3 }: { told: Told; words: Words; iso3: string }): { lines: Echo[]; gaps: Record<string, string> } | null {
  const { event, where, over, ended, war, close, grave } = told, here = where === 'here', year = String(event.year), name = (id: string | undefined): string => words.names[id ?? ''] ?? 'a neighbour'
  const of = (key: string, gaps: Record<string, string> = {}): { lines: Echo[]; gaps: Record<string, string> } => ({ lines: echoes[key], gaps: { year: year, ...gaps } })
  switch (event.type) {
    case 'war-start': case 'conflict-rise': case 'conflict-cool': case 'conflict-end': case 'conflict-start':
      if (!here) return where === 'near' ? of('near', { foe: name(event.places[0]) }) : null
      return !war ? null : !close ? of('warPart') : over && ended !== null ? of('warOver', { year: String(ended) }) : of('warOpen')
    case 'interstate-war': case 'interstate-rise': case 'interstate-end': {
      if (!here) return where === 'near' && event.type !== 'interstate-end' ? of('near', { foe: name(event.places[0]) }) : null
      const foe = name(event.places.find((id) => id !== iso3)), ending = endingOf({ event: event })
      return ending?.how === 'taken' && ending.loser === iso3 ? of('taken', { foe: foe }) : !close ? of('farWar', { foe: foe }) : over ? of('stateWar', { foe: foe }) : of('warOpen')
    }
    case 'coup': return here ? of('coup') : null
    case 'uprising': return here ? of('uprising') : null
    case 'takeover': return here ? of('takeover') : null
    case 'democracy-falls': return here ? of('falls') : null
    case 'democracy-rises': return here ? of('rises') : null
    case 'famine': return here ? of('famine') : null
    case 'pandemic': return of(grave ? 'plagueGrave' : 'plague')
    case 'nuclear-use': return of('bomb')
    case 'warming': return of('degrees')
    case 'slump': return of('slump')
    case 'hazard': return here && (event.size ?? 0) >= 100 ? of('disaster', { name: disasterNamed(event.about ?? '') }) : null
    case 'ai': return event.about === 'remote-work' ? of('desks') : event.about === 'robots' ? of('robots') : event.about === 'escape' ? of('escape') : null
    case 'scheduled': return event.about === 'halley-returns' ? of('comet') : null
    case 'technology': return event.about === 'care-robot' ? of('careRobot') : event.about === 'mars-landing' ? of('space') : medicines.test(event.about ?? '') ? of('medicine') : null
    case 'thread': { const title = here ? thingIn({ title: words.threads[event.about ?? '']?.title ?? '' }) : null; return title === null ? null : of('story', { title: title }) }
    default: return null
  }
}
/** What leaves room for nothing else where it was not long ago: a life that goes on for another dozen years ends on its people as well. */
const longAgo = 25
const weighs = new Set(['warOver', 'warOpen', 'taken', 'coup', 'takeover', 'famine', 'plagueGrave', 'bomb', 'escape', 'uprising', 'stateWar'])
/** The last word of a life: about the weightiest things in it, and where those are spent about the others. After a catastrophe nothing lighter comes first. */
export function echoesOf({ told, words, birth, iso3, place, age, calm, dead, able, snow }: { told: Told[]; words: Words; /** Whose life it is: another birth of the country gets other lines. */ birth: Pick<Reader, 'iso3' | 'born' | 'seed'>; iso3: string; place: string; /** At the end. */ age: number; calm: boolean; /** Whether the life ends before the record does. */ dead: boolean; able: boolean; snow: boolean }): { ways: Ways; /** The event each of them speaks of, by its number. */ about: Map<string, number>; /** Whether the weightiest of them leaves no room for anything else. */ weighty: boolean } {
  const groups = new Map<string, string[]>(), about = new Map<string, number>()
  const heavy = told.some(({ grave, war, over, close }) => grave || (war && !over && close))
  for (const entry of told) {
    const echo = echoIn({ told: entry, words: words, iso3: iso3 })
    if (echo === null) continue
    const gaps: Record<string, string> = { ...echo.gaps, place: place }
    const turns = turnsOf({ lines: echo.lines, birth: birth }), fitting = echo.lines.map((line, k) => ({ line: line, turn: turns[k] })).filter(({ line: [, ...when] }) => when.every((need) => ({ calm: calm && !heavy, grown: entry.age >= 14, long: age - entry.age >= 10, aged: age >= 60, dead: dead, able: able, snow: snow, grave: !cremated.has(iso3), old: entry.lasted > 18 })[need]))
    const lines = (fitting.some(({ turn }) => turn === 0) ? fitting.filter(({ turn }) => turn === 0) : fitting.sort((a, b) => a.turn - b.turn).slice(0, 1)).map(({ line: [text] }) => text.replace(/\{(\w+)\}/g, (_, gap: string) => gaps[gap] ?? ''))
    const key = echo.lines === echoes.story ? entry.event.key : String(Object.keys(echoes).find((kind) => echoes[kind] === echo.lines))
    if (groups.has(key)) continue
    groups.set(key, lines)
    for (const line of lines) if (!about.has(line)) about.set(line, entry.event.n)
  }
  const [one = [], second = [], ...others] = [...groups.values()], [heaviest = ''] = groups.keys(), last = Math.max(0, ...told.filter(({ event }) => event.n === about.get(one[0] ?? '')).map((entry) => entry.age))
  const weighty = weighs.has(heaviest) && (age - last < longAgo || heaviest === 'warOpen')
  return { ways: { mine: weighty ? one : [...one, ...second], rest: weighty ? [...second, ...others.flat()] : others.flat() }, about: about, weighty: weighty }
}

/** The last page of a life that the record of the world does not outlast. */
export const brokenOff = ({ age }: { age: number }): string[] => [
  `The history breaks off here, when you were ${aged(age)}.`, `Here the history breaks off. You were ${aged(age)}.`, `This is the last page, and you were ${aged(age)}.`, `The writing stops in the middle of that year. You were ${aged(age)}.`, `After this page there are no others. You were ${aged(age)}.`, `Nothing was written down after that. You were ${aged(age)}.`,
]
/** Where the record ends before the life does: `left` years are still to come, for somebody who lives as long as most. */
export function printed({ age, left }: { age: number; left: number }): string[] {
  const years = yearsOf(left), old = aged(age)
  return [
    `This history was written in 2100. You were ${old} by then, with about ${years} still to come if you live as long as most.`, `This history ends in 2100, and you do not. You were ${old}, and people of your age had ${years} left.`, `In 2100 you were ${old}, and still here. Most people of your age had another ${left === 1 ? 'year' : years}.`,
    `The last page is 2100. You were ${old} on it, with ${years} ahead of you if you live as long as most.`, `The century ended on a Friday. You were ${old}, and most people of your age had ${years} to go.`, `Here the book closes, in 2100, with you aged ${age === 0 ? 'nought' : inWords(age)}. If you live as long as most, there are ${years} that nobody has written down.`,
    `You were ${old} in 2100, where this history stops. Most people of that age go on for ${years}.`,
  ]
}
/** For somebody who was past ninety when the record began. */
export const outlasted = [
  'Nobody was left who had known you as a child, and you had stopped being careful with the stories.', 'You had been expected to go for years, and had let them expect.', 'You had outlived your doctor, and his son had taken over the practice, and was retiring.', 'At your last birthday there had been more candles than guests, and you had blown them all out.', 'Everybody who had called you by your first name was gone, and in the end the nurse did.', 'You had promised three people to speak at their funerals, and had kept your word.',
]
