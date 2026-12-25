import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { endsAlike, linesOf, versionsFrom, type Line, type Version } from '../src/components/century/versions.ts'
import { nameOf } from '../src/components/century/changed.ts'
import { century } from '../src/model/century/engine.ts'
import { grades, gradesAlong } from '../src/model/century/grades.ts'
import { goingOn, insteadOf, missingIn, questionOf, withoutSaid } from '../src/model/century/life-ask.ts'
import { friends, deaths } from '../src/model/century/life-people.ts'
import { comesOfIt, isLight, reaches } from '../src/model/century/life-reach.ts'
import { sentencesOf } from '../src/model/century/life-words.ts'
import { freshLife, sentencesIn, shapesOf, type Life, type Person } from '../src/model/century/life.ts'
import { loadOdds } from '../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'
import { eventOf } from '../src/model/century/without.ts'

/**
 * Lives of forty countries in some futures, as two people hold them side by side: what the short life of the front page keeps, how it ends, and what two of them have in common.
 * Nothing here is tied to one future. FROM=2000 reads others.
 */
const setup = loadSetup({ from: 2025 }), words = loadWords(), from = Number(process.env.FROM ?? 1), days = Number(process.env.DAYS ?? 4)
const countries = 'FRA USA GBR DEU COL BRA IND NGA JPN CHN RUS UKR SDN EGY ZAF KEN MEX ARG IDN PAK BGD TUR IRN ESP ITA POL SWE NOR AUS CAN VNM PHL ETH COD MAR SAU ISR KOR NLD SSD'.split(' ')
type Told = { who: Person; run: Century; version: Version; life: Life; lines: Line[]; at: string }
const tell = ({ who, run }: { who: Person; run: Century }): Told => {
  const versions = versionsFrom({ who: who, cuts: [], runs: [run], setup: setup, odds: loadOdds({ iso3: who.iso3 }), words: words })
  return { who: who, run: run, version: versions[0], life: versions[0].life, lines: linesOf({ versions: versions }), at: `${who.iso3} ${who.born} in ${run.seed}` }
}
const all: Told[] = Array.from({ length: days }, (_, day) => century({ setup: setup, seed: from + 911 * day, to: 2100 })).flatMap((run, day) => countries.map((iso3, k) => tell({ who: { born: 1950 + ((k * 7 + day * 13) % 60), iso3: iso3 }, run: run })))
const eventIn = ({ told, line }: { told: Told; line: Line }): Happening | undefined => told.run.events.find((event) => nameOf(event) === line.id)

test('the short life holds what reaches the person, somebody of the family, and lines that come out of the event they stand under', () => {
  let long = 0, two = 0, kin = 0, entries = 0
  for (const told of all) {
    const { life, lines, run, at } = told, middle = lines.filter((line) => line.kind === 'moment')
    let mine = 0
    for (const line of middle) {
      const event = eventIn({ told: told, line: line })!, moment = life.moments.find((entry) => entry.n === event.n)!
      entries++
      if (comesOfIt(moment)) mine++
      assert.ok(line.more !== '' || sentencesOf({ text: line.text }).length > 1, `${at} has a headline and nothing else: ${line.text}`)
      // Where a life has little that reaches it, the news of the country itself may stand in.
      assert.ok(reaches({ event: event, moment: moment, iso3: life.iso3, words: words }) || event.places.includes(life.iso3) || event.year === run.stopped, `${at}: ${line.text}`)
    }
    if (life.last.year - life.first.year < 30) continue
    long++
    two += Number(mine >= 2)
    kin += Number(lines.some((line) => line.kind === 'own'))
  }
  console.log(`${entries} entries in ${all.length} short lives; of ${long} long ones ${two} have two lines or more that come out of the event, and ${kin} somebody of the family`)
  assert.ok(two / long > 0.8 && kin / long > 0.85, `${two} and ${kin} of ${long}`)
})

test('a life holds little that is light, none of it before a death, and no smile stands beside one', () => {
  for (const { life, run, at } of all) {
    const light = life.moments.filter((moment) => isLight({ event: run.events[moment.n], iso3: life.iso3, words: words })), last = life.moments.at(-1)
    assert.ok(light.length <= 4, `${at}: ${light.map(({ text }) => text).join(' | ')}`)
    if (life.last.why !== 'the record breaks off' && life.last.year < 2100 && life.moments.length > 4) assert.ok(last === undefined || !light.includes(last), `${at} dies after: ${last?.text}`)
    // What somebody was doing that week, whatever the news, stands three entries away from a death in the family.
    const line = [...life.moments.map((moment) => ({ year: moment.year, sad: false, stage: moment.stage })), ...life.own.map((own) => ({ year: own.year, sad: deaths.has(own.kind as never), stage: false }))].sort((a, b) => a.year - b.year)
    for (const [k, entry] of line.entries()) if (entry.stage) assert.ok(!line.some((other, j) => other.sad && Math.abs(j - k) < 3), `${at}: ${life.moments.find((moment) => moment.stage && moment.year === entry.year)?.you}`)
  }
})

test('the end is told: what stopped the record stands before the last line, with the dead', () => {
  const { living } = JSON.parse(readFileSync('src/data/century/futures.json', 'utf8')) as { living: number[] }
  const stopped = living.flatMap((alive, k) => (alive === 0 ? [k + 1] : [])), kinds = new Map<string, number>()
  // STOPPED=all reads every one of them, in some minutes.
  for (const [k, seed] of stopped.filter((_, k) => process.env.STOPPED === 'all' || k % 12 === 0).entries()) {
    const run = century({ setup: setup, seed: seed, to: 2100 }), told = tell({ who: { born: 1960 + ((k * 7) % 50), iso3: countries[k % countries.length] }, run: run })
    if (told.life.last.why !== 'the record breaks off') continue
    const end = told.lines.filter((line) => line.kind !== 'after').at(-2)!, event = eventIn({ told: told, line: end })
    assert.ok(event !== undefined && event.year === run.stopped, `${told.at} breaks off in ${run.stopped} after: ${end.year} ${end.text}`)
    assert.match(`${end.text} ${end.more}`, /\b(people|died|dead|killed)\b/, told.at)
    // Several blows can fall in one year. The one that killed most is what ended the record.
    assert.equal(event.size ?? 0, Math.max(...run.events.filter((other) => other.year === run.stopped && (['nuclear-use', 'pandemic', 'ruin'].includes(other.type) || other.about === 'escape')).map((other) => other.size ?? 0)), `${told.at}: ${end.text}`)
    kinds.set(`${event.type} ${event.about ?? ''}`, (kinds.get(`${event.type} ${event.about ?? ''}`) ?? 0) + 1)
  }
  console.log(`of ${stopped.length} records that break off: ${[...kinds].map(([kind, times]) => `${times} ${kind}`).join(', ')}`)
  assert.ok(kinds.size >= 2)
})

test('a war that was going on in 2025 is asked about as one that ends, never as one that had not begun', () => {
  const run = all[0].run, { civil, interstate } = century({ setup: setup, seed: from, to: 2026 }).series
  const keys = [...run.ids.filter((_, k) => civil[k] > 0).map((iso3) => `open:${iso3}`), ...Object.keys(setup.pairs.fighting['2025'] ?? {}).map((pair) => `open:${pair}`)]
  assert.ok(keys.length > 20 && interstate.length > 0)
  let asked = 0
  for (const key of keys) {
    const event = eventOf({ run: run, key: key })
    if (event === undefined) continue
    asked++
    assert.ok(goingOn(event), key)
    assert.match(questionOf({ event: event, words: words }), /^What if the (war|fighting) (in|between) .+ had ended in 2025\?$/, key)
    for (const said of [missingIn({ event: event, words: words }), withoutSaid({ event: event, words: words }), insteadOf({ event: event, iso3: event.places[0], words: words })]) assert.doesNotMatch(said, /had not|never|gone to war|undefined/, `${key}: ${said}`)
  }
  assert.ok(asked >= 25, `${asked} wars`)
})

test('an event of a kind that nobody has written about is silent, and changes nothing else in the life', () => {
  const { run, who } = all.find((told) => told.who.iso3 === 'IND')!, told = tell({ who: who, run: run })
  const crisis = { n: run.events.length, year: 2050, type: 'crisis', key: 'crisis:IND-PAK:2050', places: ['IND', 'PAK'], because: [] } as unknown as Happening
  const beside = tell({ who: who, run: { ...run, events: [...run.events, crisis] } })
  assert.deepEqual(beside.life.moments.map(({ n, text }) => [n, text]), told.life.moments.map(({ n, text }) => [n, text]))
  assert.deepEqual(beside.lines, told.lines)
})

/** What two lives can share: a death, an age, an end, a figure and the words for how a life opens are facts, or forms for them. */
const fact = /^(You (were (not )?(\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)|live to|get to|die\b|fall ill|had (a|two|been in the world|lived|been) )|You are \d|In \d{4}|Your (last year|mother|father|brother|sister|friend|parents?|son|daughter|child|first grandchild|story)\b[^.]* (died|was born|were|was|dies|had been)\b|There (was|were) |It (is|was|begins|starts) |This |The (first|year|history|writing|record)|Here the|So far|Start in|Somebody of your age|What you had done|(Over the years|Year by year),? |Half |One person in|What half|With \$)/
/** The private sentences of a short life. The words of a country file belong to that country, and are left out with the news. */
const privately = ({ life, lines }: Told): string[] => {
  const shown = new Set(lines.flatMap((line) => sentencesOf({ text: `${line.text} ${line.more}` })))
  return [...new Set([...life.moments.map(({ you }) => you), ...life.own.map(({ text }) => text), life.first.text].flatMap((text) => sentencesOf({ text: text })).filter((text) => shown.has(text) && /\b(you|your|he|she)\b/i.test(text) && text.split(' ').length > 3 && !fact.test(text)))]
}

test('two people of two countries hardly ever read the same private line in one future, and nobody meets a prop in every eighth life', () => {
  const times = new Map<string, number>()
  let pairs = 0, shared = 0
  for (const run of new Set(all.map((told) => told.run))) {
    const lives = all.filter((told) => told.run === run).map(privately)
    for (const [k, lines] of lives.entries()) { for (const line of lines) times.set(line, (times.get(line) ?? 0) + 1); for (const others of lives.slice(k + 1)) { pairs++; shared += Number(lines.some((line) => others.includes(line))) } }
  }
  const most = [...times].sort((a, b) => b[1] - a[1]).slice(0, 5), names = new Map<string, number>()
  for (const { life } of all) names.set(life.cast?.friend.called ?? '', (names.get(life.cast?.friend.called ?? '') ?? 0) + 1)
  console.log(`${times.size} private lines in ${all.length} short lives; ${((100 * shared) / pairs).toFixed(1)} of 100 pairs of one future share one; most often ${most.map(([line, count]) => `${count} ${line}`).join(' | ')}`)
  assert.ok(shared / pairs < 0.05, `${shared} of ${pairs} pairs`)
  assert.ok(most.every(([, count]) => count <= Math.max(3, all.length / 24)), most.map(([line, count]) => `${count} ${line}`).join('\n'))
  const said = all.map(({ life }) => [life.first.text, ...life.moments.flatMap(({ text, how, you, turn }) => [text, how, you, turn]), ...life.own.map(({ text }) => text), life.last.close].join(' '))
  for (const prop of [/\bchoir\b/, /\bowed you\b/, /\bhoney\b/, /\bnails?\b/, /pane of glass/]) assert.ok(said.filter((text) => prop.test(text)).length <= all.length / 8, `${prop} in ${said.filter((text) => prop.test(text)).length} of ${all.length} lives`)
  for (const [name, count] of names) if (name !== friends[0] && name !== '') assert.ok(count <= all.length / 8, `${count} of ${all.length} lives have a ${name}`)
})

test('one visitor who asks for forty countries of one future reads no private line twice', () => {
  const run = all[0].run, known = new Set<string>(), met = new Set<string>(), twice: string[] = []
  for (const [k, iso3] of countries.entries()) {
    const life = freshLife({ person: { born: 1950 + ((k * 11) % 60), iso3: iso3 }, century: run, setup: setup, words: words, odds: loadOdds({ iso3: iso3 }), seen: { lives: k, has: (sentence) => known.has(sentence) } })
    for (const text of [...life.moments.map(({ you }) => you), ...life.own.map((own) => own.text)].flatMap((text) => sentencesOf({ text: text })).filter((text) => text.split(' ').length > 3 && !fact.test(text))) { if (met.has(text)) twice.push(`${iso3}: ${text}`); met.add(text) }
    for (const mark of [...sentencesIn({ life: life }), ...shapesOf({ life: life })]) known.add(mark)
  }
  assert.deepEqual(twice, [])
})

test('one story of a country is told in few of its futures, and what a quarrel is over once in a life', () => {
  const futures = 24, stories = new Map<string, number>()
  for (let k = 0; k < futures; k++) {
    const { life, run } = tell({ who: { born: 1993, iso3: 'FRA' }, run: century({ setup: setup, seed: from + 271 * k, to: 2100 }) })
    for (const about of new Set(life.moments.map((moment) => run.events[moment.n]).filter((event) => ['thread', 'move', 'scheduled'].includes(event.type) && event.places.includes('FRA')).map((event) => event.about ?? ''))) stories.set(about, (stories.get(about) ?? 0) + 1)
  }
  // One in six, and what chance adds to it in so few futures.
  for (const [about, count] of stories) assert.ok(count <= futures / 6 + 5, `${about} in ${count} of ${futures} futures`)
  const overs = Object.values((words as unknown as { local: Record<string, { divides?: Record<string, { over: string }> } | undefined> }).local).flatMap((local) => Object.values(local?.divides ?? {}).map(({ over }) => over))
  for (const { life, at } of all) { const text = [life.first.text, ...life.moments.flatMap((moment) => [moment.text, moment.how])].join(' '); for (const over of new Set(overs)) assert.ok(text.split(`over ${over}`).length <= 2, `${at} says twice: over ${over}`) }
})

test('a figure of the small lines is not said again in the prose, and nothing in it is empty', () => {
  for (const { life, at } of all) for (const { turn, you } of life.moments) {
    assert.doesNotMatch(turn, /\$\d|people in a hundred|could expect to live|had doubled/, `${at}: ${turn}`)
    assert.doesNotMatch(`${turn} ${you}`, /\bIt had come down\b|had a lake/, at)
  }
})

test('the word for a score changes only once the score is two points past the edge', () => {
  const name = (shares: number[]): string => gradesAlong({ shares: shares }).map((grade) => grades[grade].name[0]).join('')
  assert.equal(name([0.66, 0.64, 0.65, 0.64, 0.65, 0.64]), 'GGGGGG')
  assert.equal(name([0.64, 0.65, 0.66, 0.64, 0.68, 0.66, 0.64, 0.62, 0.64, 0.66]), 'FFFFGGGFFF')
  assert.equal(name([0.9, 0.2, 0.34, 0.36, 0.5]), 'GHHHF')
  // On any road the word is never two points wrong.
  const road = Array.from({ length: 400 }, (_, k) => 0.5 + 0.45 * Math.sin(k / 9) * Math.cos(k / 31))
  gradesAlong({ shares: road }).forEach((grade, k) => assert.ok(road[k] >= grades[grade].from - 0.0201 && (grade === 0 || road[k] < grades[grade - 1].from + 0.0201), `${road[k]} is ${grades[grade].name}`))
})

test('a last line is struck only where the life ends otherwise', () => {
  const [told] = all
  assert.equal(endsAlike({ was: told.life, now: told.life }), true)
  assert.equal(endsAlike({ was: told.life, now: { ...told.life, last: { ...told.life.last, year: told.life.last.year + 9, close: 'Another end.' } } }), false)
})
