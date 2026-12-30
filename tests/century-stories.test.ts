import assert from 'node:assert/strict'
import { test } from 'node:test'
import { write } from '../src/model/century/book.ts'
import { calendars, comesRound, type Rules } from '../src/model/century/dossier.ts'
import { century } from '../src/model/century/engine.ts'
import { countryFiles, loadSetup, loadWords, worldFile } from '../src/model/century/load.ts'
import { hungerOf, people } from '../src/model/century/measure.ts'
import type { Happening } from '../src/model/century/setup.ts'
import { natural, spanOf, stands } from '../src/model/century/stories.ts'
import { sentencesOf } from '../src/model/century/teller.ts'
import { fitting, toldOf } from '../src/model/century/words.ts'
import type { Hazard, Scheduled, Technology } from '../src/model/century/world-files.ts'

const setup = loadSetup({ from: 2025 }), words = loadWords(), files = countryFiles()
const threads = new Map(files.flatMap((file) => file.threads.map((thread) => [thread.id, thread] as const)))
const dates = new Map(worldFile<Scheduled>({ kind: 'scheduled' }).map((date) => [date.id, date] as const))
const hazards = new Map(worldFile<Hazard>({ kind: 'hazards' }).map((hazard) => [hazard.id, hazard] as const))
const runs = Array.from({ length: 36 }, (_, k) => century({ setup: setup, seed: 700 + k * 29, to: 2100 }))
const rulesOf = (event: Happening): Rules => (event.type === 'thread' ? threads.get(event.about!)! : event.type === 'scheduled' || event.type === 'scheduled-off' ? dates.get(event.about!)! : {})
/** The events that a rule can name. */
const named = new Set<Happening['type']>(['thread', 'scheduled', 'technology', 'hazard', 'pandemic'])
const nameOf = (event: Happening): string => `${event.year} ${event.key}`

test('A story knows its calendar, and a count is judged on the years it speaks of', () => {
  // A country of 4, 3, 5, 3, 2 and 1 million people.
  const people = [4, 3, 5, 3, 2, 1], value = (year: number): number | undefined => people[year - 2030]
  const told = (level: Parameters<typeof stands>[0]['level']): number[] => people.flatMap((_, at) => (stands({ level: level, value: value, year: 2030 + at }) ? [2030 + at] : []))
  assert.deepEqual(told({ of: 'people', under: 4 }), [2031, 2033, 2034, 2035])
  assert.deepEqual(told({ of: 'people', under: 4, first: true }), [2031])
  assert.deepEqual(told({ of: 'people', under: 5, first: true }), [2030], 'true from the start is told at the start alone')
  assert.deepEqual(told({ of: 'people', under: 1, against: 2 }), [2034, 2035])
  assert.deepEqual(told({ of: 'people', under: 1, against: 1, running: 3, first: true }), [2035])
  assert.equal(comesRound({ calendar: 'football World Cup', year: 2050 }) && !comesRound({ calendar: 'football World Cup', year: 2036 }) && comesRound({ calendar: 'Summer Olympics', year: 2032 }) && comesRound({ calendar: 'Winter Olympics', year: 2034 }), true)
  assert.equal(spanOf({ earliest: 2030, latest: 2041, cycle: 'football World Cup' }), 3)
})

test('Every name a rule uses exists', () => {
  const actors = new Set(files.flatMap((file) => file.actors.map((actor) => actor.id)))
  const entries: Rules[] = [...threads.values(), ...dates.values()]
  const names = new Set([...threads.keys(), ...dates.keys(), ...hazards.keys(), ...worldFile<Technology>({ kind: 'technology' }).map((entry) => entry.id), ...entries.flatMap((entry) => entry.once ?? [])])
  for (const entry of [...entries, ...hazards.values()] as (Rules & { id: string })[]) {
    for (const name of [...(entry.after ?? []), ...(entry.before ?? [])]) assert.ok(names.has(name) && name !== entry.id, `${entry.id}: ${name}`)
    for (const actor of entry.quits ?? []) assert.ok(actors.has(actor), `${entry.id}: ${actor}`)
  }
  // A shared name joins two entries at least.
  for (const name of new Set(entries.flatMap((entry) => entry.once ?? []))) assert.ok(entries.filter((entry) => entry.once === name).length > 1, name)
})

test('What happens once happens once, and nothing comes before what it follows', () => {
  for (const run of runs) {
    const seen = new Map<string, Happening>(), hosts = new Map<string, Happening>()
    for (const event of run.events) {
      const rules = rulesOf(event)
      if (event.type === 'thread' || event.type === 'scheduled' || event.type === 'scheduled-off' || event.type === 'technology') {
        assert.ok(!seen.has(event.about!), `future ${run.seed}: ${nameOf(event)} again`)
        for (const name of rules.before ?? []) assert.ok(!seen.has(name), `future ${run.seed}: ${nameOf(event)} after ${name}`)
        if (event.type !== 'scheduled-off') for (const name of rules.after ?? []) assert.ok(seen.has(name), `future ${run.seed}: ${nameOf(event)} before ${name}`)
      }
      // A date that was only late can be made up for. One that a war took away cannot.
      if (rules.once && event.detail !== 'late') {
        assert.ok(!seen.has(rules.once), `future ${run.seed}: ${nameOf(event)} after ${seen.get(rules.once)?.key}`)
        seen.set(rules.once, event)
      }
      if (rules.prize && event.type === 'thread') {
        assert.ok(!hosts.has(`${rules.prize} ${event.year}`), `future ${run.seed}: two for ${rules.prize} in ${event.year}`)
        hosts.set(`${rules.prize} ${event.year}`, event)
      }
      if (rules.cycle && event.type === 'thread') assert.equal((event.year - calendars[rules.cycle].held) % calendars[rules.cycle].every, 0, `future ${run.seed}: ${nameOf(event)}`)
      if (named.has(event.type)) seen.set(event.about ?? event.key, event)
    }
    // A fault breaks once, and a volcano with a record keeps its shortest rest.
    for (const [id, hazard] of hazards) if (!hazard.general) {
      const years = run.events.filter((event) => event.about === id && (event.type === 'hazard' || event.type === 'pandemic')).map((event) => event.year)
      if (hazard.rest) assert.ok(years.every((year, at) => at === 0 || year - years[at - 1] >= hazard.rest!), `future ${run.seed}: ${id} in ${years}`)
      else if (['earthquake', 'volcano', 'landslide', 'tsunami'].includes(hazard.kind)) assert.ok(years.length < 2, `future ${run.seed}: ${id} in ${years}`)
    }
  }
})

test('A story that states a count agrees with the numbers of its future', () => {
  let checked = 0
  for (const run of runs) for (const event of run.events) {
    const levels = event.type === 'thread' ? (threads.get(event.about!)!.levels ?? []) : []
    const at = run.ids.indexOf(event.places[0]), of = (measure: 'people' | 'income' | 'fertility', year: number): number => run.series[measure === 'people' ? 'pop' : measure === 'income' ? 'gdp' : 'fertility'][(year - run.from) * run.ids.length + at]
    for (const { of: measure, over = -Infinity, under = Infinity, against, running = 1, first } of levels) {
      if (measure !== 'people' && measure !== 'income' && measure !== 'fertility') continue
      const so = (year: number): boolean => { const now = against ? of(measure, year) / of(measure, year - against) : of(measure, year); return now > over && now < under }
      for (let year = event.year; year > event.year - running; year--) assert.ok(so(year), `future ${run.seed}: ${nameOf(event)} with ${of(measure, year)}`)
      const cycle = threads.get(event.about!)!.cycle
      if (first && running === 1) for (let year = run.from + (against ?? 0); year < event.year; year++) assert.ok(!so(year) || (cycle && !comesRound({ calendar: cycle, year: year })), `future ${run.seed}: ${nameOf(event)}, true in ${year}`)
      checked++
    }
  }
  assert.ok(checked > 200, `${checked} stories checked`)
})

test('A cause is about its story, and every date called off has a reason', () => {
  for (const run of runs) for (const event of run.events) {
    if (event.type === 'scheduled-off') assert.ok(event.detail && (event.detail !== 'late' || dates.get(event.about!)!.slips), `future ${run.seed}: ${nameOf(event)} without a reason`)
    if (event.type !== 'thread') continue
    const thread = threads.get(event.about!)!
    for (const cause of event.because.map((n) => run.events[n])) {
      const voted = thread.power !== undefined && cause.type === 'power-changes' && cause.year === event.year && cause.places[0] === event.places[0]
      const followed = voted || (thread.after ?? []).some((name) => name === cause.about || rulesOf(cause).once === name)
      assert.ok(cause.year <= event.year && (followed || thread.needs.length > 0), `future ${run.seed}: ${nameOf(event)} because of ${nameOf(cause)}`)
      if (natural.has(thread.kind)) assert.ok(followed || ['warming', 'ai'].includes(cause.type), `future ${run.seed}: ${nameOf(event)} because of ${nameOf(cause)}`)
      if (cause.type === 'coup' || cause.type.startsWith('democracy-')) assert.ok(thread.needs.some((need) => ['coup', 'democracy', 'autocracy'].includes(need)), `future ${run.seed}: ${nameOf(event)} because of ${nameOf(cause)}`)
    }
  }
})

test('A story of who won or lost power is told only in the year the vote says so', () => {
  let told = 0
  for (const run of runs) for (const event of run.events) {
    const power = event.type === 'thread' ? threads.get(event.about!)!.power : undefined
    if (!power || power.holds) continue
    const vote = run.events.find((other) => other.type === 'power-changes' && other.year === event.year && other.places[0] === event.places[0])
    told++
    if (power.kept) { assert.ok(!vote, `future ${run.seed}: ${nameOf(event)} in the year power changed`); continue }
    assert.ok(vote && event.because.includes(vote.n), `future ${run.seed}: ${nameOf(event)} without its vote`)
    const [won, lost] = vote.actors!
    assert.ok((!power.to || power.to.includes(won)) && (!power.from || power.from.includes(lost)), `future ${run.seed}: ${nameOf(event)}, but ${won} beat ${lost}`)
  }
  assert.ok(told > 0)
})

test('Votes start from who governs in the country file, and leave alone a government no vote can change', () => {
  let first = 0
  for (const run of runs) {
    const seen = new Set<string>()
    for (const event of run.events) {
      const place = event.places[0]
      if (['coup', 'takeover', 'conflict-end'].includes(event.type)) seen.add(place)
      // A war can bring down a government too.
      if (event.type === 'interstate-end') for (const side of event.places) seen.add(side)
      if (event.type !== 'power-changes' || seen.has(place)) continue
      seen.add(place)
      assert.equal(event.actors![1], setup.casts[place].rules, `future ${run.seed}: ${nameOf(event)}`)
      assert.ok(!setup.casts[place].above, `future ${run.seed}: ${nameOf(event)}`)
      first++
    }
  }
  assert.ok(first > 0)
  assert.deepEqual(Object.values(setup.casts).filter((cast) => cast.above).map((cast) => cast.iso3).sort(), ['CHE', 'HKG', 'JOR'])
})

test('Those who laid down their arms or went home act no more', () => {
  const rebels = new Map(Object.values(setup.casts).flatMap((cast) => cast.divides.map((divide) => [divide.id, divide.rebel] as const)))
  let left = 0
  for (const run of runs) {
    const gone = new Map<string, Happening>()
    for (const event of run.events) {
      for (const actor of event.type === 'move' ? (event.actors ?? []) : []) assert.ok(!gone.has(actor) || gone.get(actor)!.year === event.year, `future ${run.seed}: ${nameOf(event)} by ${actor}, which left in ${gone.get(actor)?.year}`)
      const rebel = ['conflict-start', 'war-start'].includes(event.type) ? rebels.get(event.about ?? '') : undefined
      assert.ok(!rebel || !gone.has(rebel) || gone.get(rebel)!.year === event.year, `future ${run.seed}: ${nameOf(event)} by ${rebel}`)
      if (event.type === 'thread' || event.type === 'scheduled') for (const actor of rulesOf(event).quits ?? []) { gone.set(actor, event); left++ }
    }
  }
  assert.ok(left > 100, `${left} left`)
})

test('What comes back in one future is told in other words', () => {
  let again = 0
  for (const run of runs) {
    const told = new Set<string>()
    for (const event of run.events.filter((event) => (event.type === 'hazard' || event.type === 'pandemic') && hazards.has(event.about ?? ''))) {
      const text = toldOf({ words: words, event: event })!.headline
      assert.ok(!told.has(text), `future ${run.seed}: “${text}” twice`)
      told.add(text)
      again += Number(event.nth !== undefined)
    }
  }
  assert.ok(again > 20, `${again} came back`)
  // Every danger that can come back has words for it.
  for (const [id, hazard] of hazards) if (hazard.rest || hazard.general || !['earthquake', 'volcano', 'landslide', 'tsunami'].includes(hazard.kind)) assert.ok(fitting({ told: words.hazards[id], event: { ...runs[0].events[0], nth: 2 } })[0] !== words.hazards[id].headline, id)
})

test('A famine and a failed harvest are told as what they were: the dead, the years, and nothing light beside them', () => {
  const numbers = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], first = new Map<string, number>()
  let famines = 0, great = 0, missing = 0
  for (const run of runs) {
    const book = write({ century: run, words: words }), count = run.ids.length, told = new Set<number>()
    const paragraphs = book.chapters.flatMap((chapter) => chapter.paragraphs.map((text, k) => ({ text: text, chapter: chapter.from, ...chapter.set![k] })))
    paragraphs.forEach(({ text, id, kind, chapter, year }, k) => {
      const event = kind === 'event' ? run.events[Number(/\{(\d+)\}/.exec(text)?.[1] ?? -1)] : undefined, hungry = event?.type === 'famine'
      if (!event || !id.includes(event.key) || !(hungry || event.detail === 'harvest')) return
      const what = `future ${run.seed}, ${event.key}: ${text}`, plain = text.replace(/\{\d+\}/g, ''), place = words.names[event.places[0]], lead = sentencesOf({ text: plain }).slice(0, 3).join(' ')
      told.add(event.n)
      const light = (other: string): boolean => { const own = run.events[Number(/\{(\d+)\}/.exec(other)?.[1] ?? -1)]; return own !== undefined && ['technology', 'scheduled', 'scheduled-off', 'thread'].includes(own.type) }
      assert.ok(!paragraphs.slice(Math.max(0, k - 1), k + 2).some((other) => other.chapter === chapter && other.kind === 'small' && light(other.text)), `a small thing beside ${what}`)
      // The year of a passage stands in the margin.
      assert.ok(year === event.year || plain.includes(String(event.year)), what)
      if (!hungry) {
        assert.match(plain, /harvest|grain/, what)
        const rise = Math.round((event.size! - 1) * 100)
        if (rise < 100) assert.ok(lead.includes(`${rise} per cent`), what)
        return
      }
      famines++
      const shape = sentencesOf({ text: plain })[0].replaceAll(place, '@').replace(/\d[\d.,]*( million)?/g, '#')
      first.set(shape, (first.get(shape) ?? 0) + 1)
      // The dead and the years, counted here from the yearly record: each year of it has room for an equal share of them.
      const at = (year: number): number => (year - run.from) * count + run.ids.indexOf(event.places[0]), known = hungerOf({ century: run, event: event })
      const killed = Array.from({ length: known.to - known.from + 1 }, (_, n) => run.series.killed[at(event.year + n)]).reduce((sum, dead) => sum + dead, 0)
      // A sentence may open with “The”.
      assert.ok(plain.toLowerCase().includes(place.toLowerCase()) && lead.includes(people(known.dead)) && known.dead <= killed * 1.03, what)
      if (known.over && known.to > known.from) assert.ok(plain.includes(String(known.to)) || plain.includes(`${numbers[known.to - known.from + 1]} years`), what)
      // Who stopped the food is said of a country at war, and of no other.
      const years = Array.from({ length: known.to - known.from + 1 }, (_, n) => event.year + n), war = years.some((year) => run.series.civil[at(year)] > 0 || run.series.interstate[at(year)] > 0)
      if (!war) assert.doesNotMatch(plain, /soldiers|armies|the war|at war|fighting|checkpoints|both sides/i, what)
      // Fields, animals and the seed belong to a country where most people live on little.
      if (run.series.gdp[at(event.year)] > 6000) assert.doesNotMatch(plain, /sold their animals|the seed|sold their land|a cow/i, what)
    })
    // The famines that have no passage stand in the list, those of a country in one line.
    const listed = book.chapters.flatMap((chapter) => chapter.elsewhere).filter((line) => /famine/.test(line))
    for (const event of run.events) if (event.type === 'famine' && listed.some((line) => line.includes(words.names[event.places[0]]))) told.add(event.n)
    // In a century so full that its list is, one under three million can stand in the count at its end.
    const full = book.chapters.flatMap((chapter) => chapter.elsewhere).some((line) => /\bother (thing|wars)/.test(line)), from = full ? 3e6 : 1.2e6
    for (const event of run.events.filter((entry) => entry.type === 'famine' && entry.size! >= from && entry.year < (run.stopped ?? 2098) - 4)) { great++; missing += Number(!told.has(event.n)) }
  }
  // Every famine with a million dead is told or listed, or counted where the list is full.
  assert.ok(famines > 6, `${famines} famines told`)
  assert.ok(missing === 0, `${missing} of ${great} great famines are not told`)
  // Two futures rarely open a famine with the same sentence.
  assert.ok(first.size >= 6 && Math.max(...first.values()) <= Math.max(2, famines * 0.25), [...first].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([text, times]) => `${times} ${text}`).join('\n'))
})
