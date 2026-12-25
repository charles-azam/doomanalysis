import assert from 'node:assert/strict'
import test from 'node:test'
import { century } from '../src/model/century/engine.ts'
import * as stock from '../src/model/century/life-lines.ts'
import { ownOf } from '../src/model/century/life-own.ts'
import { snow, winter } from '../src/model/century/life-places.ts'
import { sentencesOf } from '../src/model/century/life-words.ts'
import { sinceFor, tableOf } from '../src/model/century/fate.ts'
import { lifeOf, type Life } from '../src/model/century/life.ts'
import { loadOdds } from '../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { hungerOf } from '../src/model/century/measure.ts'
import { livesThen, type Odds } from '../src/model/century/odds.ts'
import type { Century } from '../src/model/century/setup.ts'

/**
 * Every sentence of a life that counts years, read against the years printed above it and against the yearly record: how long a fight lasted, how
 * long ago one ended, what has gone one way every year. Every country, at several ages, in futures as they were dealt and with one event taken out.
 * A counting sentence that no rule here can read is a fault as well, so that a new one comes with its rule. With LIVES=report the faults are printed.
 */
const setup = loadSetup({ from: 2025 }), words = loadWords()
const seeds = (process.env.SEEDS ?? '1093,887,1424,64,190,335,707,2476').split(',').map(Number)
const births = [1936, 1975, 1991, 2012, 2034]
const digits = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const number = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)'
const counted = (text: string): number => (/^\d+$/.test(text) ? Number(text) : digits.indexOf(text.toLowerCase()))
const order = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']

const faults = new Map<string, string[]>()
const fault = (rule: string, what: string): void => { faults.set(rule, [...(faults.get(rule) ?? []), what]) }
let read = 0

/** One line of the page, with the year it stands under. */
type Said = { year: number; sentence: string; part: 'text' | 'how' | 'you' | 'turn' | 'quiet' | 'last' | 'first'; k: number }
function check({ life, run, who }: { life: Life; run: Century; who: string }): void {
  const { iso3, born, place } = life, n = run.ids.length, i = run.ids.indexOf(iso3)
  const at = (year: number): number => (Math.min(run.to, year) - run.from) * n + i
  const civil = (year: number): number => run.series.civil[at(year)], abroad = (year: number): number => run.series.interstate[at(year)]
  const years = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => from + k)
  const page: Said[] = [
    ...sentencesOf({ text: life.first.text }).map((sentence): Said => ({ year: life.first.year, sentence: sentence, part: 'first', k: -1 })),
    ...life.moments.flatMap((moment, k) => [
      ...(['text', 'how', 'you', 'turn'] as const).flatMap((part) => sentencesOf({ text: moment[part] }).map((sentence): Said => ({ year: moment.year, sentence: sentence, part: part, k: k }))),
      ...(life.quiet?.after === moment.n ? sentencesOf({ text: life.quiet.text }).map((sentence): Said => ({ year: moment.year, sentence: sentence, part: 'quiet', k: k })) : []),
    ]),
    ...sentencesOf({ text: life.last.text }).map((sentence): Said => ({ year: life.last.year, sentence: sentence, part: 'last', k: life.moments.length })),
  ]
  /** The years in which the lines above report fighting at home: an entry of its own, or a year named beside one. */
  const reported = (before: Said): number[] => page.slice(0, page.indexOf(before)).flatMap((line) => {
    const event = line.k >= 0 && line.k < life.moments.length ? run.events[life.moments[line.k].n] : null, found: number[] = []
    const inside = event !== null && event.places[0] === iso3 && ['conflict-start', 'war-start', 'conflict-rise', 'conflict-cool'].includes(event.type), fought = event !== null && event.places.includes(iso3) && ['interstate-war', 'interstate-rise', 'clash'].includes(event.type)
    if (line.part === 'text' && (inside || fought)) found.push(line.year)
    if (inside && line.part === 'how') { const until = /\b(?:until|over, in|end of) (\d{4})/.exec(line.sentence), long = new RegExp(`(?:went on for|It took) (${number}) years?`).exec(line.sentence); if (until) found.push(Number(until[1]) - 1); if (long) found.push(line.year + counted(long[1]) - 1) }
    const passed = /(?:In (\d{4})|The year before|That year) (?:there (?:was|had been) |fighting (?:broke|had broken) ?)/.exec(line.sentence)
    if (passed) found.push(passed[1] ? Number(passed[1]) : line.year - Number(passed[0].startsWith('The year before')))
    return found
  })
  for (const line of page) {
    const { year, sentence, part, k } = line, what = `${who}, ${year}: ${sentence}`
    const found = (pattern: string | RegExp): RegExpExecArray | null => new RegExp(typeof pattern === 'string' ? pattern.replaceAll('#', `(${number})`).replaceAll('@', '(\\d{4})') : pattern, 'i').exec(sentence)
    let known = false
    const rule = (name: string, pattern: string | RegExp, holds: (found: RegExpExecArray) => boolean): void => { const match = found(pattern); if (!match) return; known = true; read++; if (!holds(match)) fault(name, what) }
    const event = k >= 0 && k < life.moments.length ? run.events[life.moments[k].n] : null
    /** No fighting at home after a year, by the record and by the page. In the year of a ceasefire there may still be shots along the line. */
    const still = (since: number): boolean => years(since, year).every((when) => civil(when) === 0 && abroad(when) <= (when === since ? 1 : 0)) && !reported(line).some((when) => when > since)

    // How long ago the last shots were.
    rule('1 no fighting for so many years', 'no fighting in .* for # years?|last of the fighting was # years? back', (match) => { const back = counted(match[1] ?? match[2]); return still(year - back) && (civil(year - back - 1) + abroad(year - back - 1) > 0 || run.events.some((event) => event.year === year - back && ['interstate-end', 'nuclear-use'].includes(event.type) && event.places.includes(iso3))) })
    rule('1 no shot since', 'fired a shot in .* since @', (match) => still(Number(match[1])))
    rule('1 the fighting was over', 'fighting in .* was over(?: and|, and|:)|Nobody was shooting in', () => civil(year) === 0 && abroad(year) < 2)
    // The end of small fighting, told beside the next entry: it had begun and it had stopped in the years it says.
    const stopped = (over: number): boolean => over <= year && civil(over) === 0 && civil(over - 1) > 0
    rule('1 small fighting ended when it says', 'The fighting that had broken out in .* in @ was over since @', (match) => civil(Number(match[1])) > 0 && stopped(Number(match[2])))
    rule('1 small fighting ended when it says', 'In @ the fighting in part of .* had stopped', (match) => stopped(Number(match[1])))
    rule('1 small fighting ended when it says', 'The fighting of @ in .* had ended in @(?:, with a signature)?, when you were (not yet one|#)', (match) => civil(Number(match[1])) > 0 && stopped(Number(match[2])) && Number(match[2]) - born === (match[3] === 'not yet one' ? 0 : counted(match[3])))
    rule('1 small fighting ended when it says', 'Part of .* had been at peace again since @', (match) => stopped(Number(match[1])))
    rule('1 small fighting ended when it says', 'It had gone on for # years?', () => true)
    rule('1 the war was over', 'There was no war in .* any more', () => civil(year) < 2 && abroad(year) < 2)
    rule('1 the war was over', 'The war in .* was over(?: and|, and|:)', () => civil(year) < 2)
    rule('1 the war was over', 'was out of the war by then|had drawn back to one part', () => civil(year) === 1)
    rule('1 the war was over', 'Since @ the war had held only a part', (match) => years(Number(match[1]), year).every((when) => civil(when) === 1) && civil(Number(match[1]) - 1) === 2)
    rule('1 a settlement lasts until the first shot', 'settlement of @ had lasted # years?', (match) => Number(match[1]) + counted(match[2]) === year && years(Number(match[1]) + 1, year - 1).every((when) => civil(when) === 0))
    rule('1 a settlement lasts until the next', 'The first had lasted # years?', (match) => life.moments.slice(0, k).some((moment) => moment.year === year - counted(match[1]) && ['move', 'conflict-end'].includes(run.events[moment.n].type)))
    if (part === 'text' && event?.places[0] === iso3) {
      rule('1 a ceasefire that held', 'this one held|there was no more of it|and then another', () => years(year + 1, Math.min(run.to, year + 2)).every((when) => civil(when) === 0))
      rule('1 the quieter years', 'quieter years|seasons in which it had stood still', () => civil(year - 1) === 1 && civil(year - 2) === 1)
    }
    // How long a fight went on, and how old the reader was at either end of it.
    if (part === 'how') {
      const lasted = (over: number): boolean => years(year, over - 1).every((when) => civil(when) > 0) && civil(over) === 0
      rule('2 a fight lasts as long as it says', 'It went on for # years?|It took # years? to stop', (match) => lasted(year + counted(match[1] ?? match[2])))
      rule('2 a fight lasts as long as it says', 'It lasted until @|in every year until @|it was over, in @', (match) => lasted(Number(match[1] ?? match[2] ?? match[3])))
      rule('2 a war with an ally goes on', 'came? in on the other side, went on until @', (match) => years(year, Number(match[1]) - 1).every((when) => abroad(when) === 2) && run.events.some((other) => other.type === 'interstate-end' && other.year === Number(match[1]) && other.places.includes(iso3)))
      rule('2 a fight lasts as long as it says', 'It was over within the year|By the end of @ it was over|It was over the next year', (match) => (match[1] ? civil(Number(match[1])) === 0 : civil(year + 1) === 0))
    }
    rule('2 a year and an age agree', '\\b(?:in|dated from|year was|since|until) @,? (?:and you were|when you were|You were|and you had been) (not yet one|#)', (match) => Number(match[1]) - born === (match[2] === 'not yet one' ? 0 : counted(match[2])))
    rule('2 a year and an age agree', 'You (?:were|had been) (not yet one|#)(?: when it was over,)? in @', (match) => Number(match[3]) - born === (match[1] === 'not yet one' ? 0 : counted(match[1])))
    // Years since something that is named with its year.
    rule('3 years since', '# years? (?:since|after) (?:(?:the|an?)\\b.*?)?@', (match) => Number(match[2]) + counted(match[1]) === year)
    rule('3 years since', '(?:epidemic|bombs|escape|earthquake|flood|eruption|storm|tsunami|disaster|famine|war)\\b.*?@.*? (?:was|were) # years? behind you', (match) => Number(match[1]) + counted(match[2]) === year)
    // What went one way every year.
    rule('4 a little every year', 'gone up a little every year|come down a little every year', () => {
      const up = /gone up/.test(sentence), since = [life.first.year, ...life.moments.slice(0, k).map((moment) => moment.year)].at(-1) ?? run.from
      const series = /feel safe|felt safe/.test(sentence) ? run.series.safety : /heavy dust/.test(sentence) ? run.series.surroundings : /newborn/.test(sentence) ? run.series.life : run.series.gdp
      return years(since, year - 1).every((when) => (series[at(when + 1)] - series[at(when)]) * (up ? 1 : -1) > 0)
    })
    rule('4 a slump not made good', 'slump of @ had not been made good|not got over the slump of @', (match) => { const then = Number(match[1] ?? match[2]); return then <= year && run.series.gdp[at(year)] < run.series.gdp[at(then - 1)] })
    if (part === 'turn') rule('4 the most people', /In (\d{4}) there were .* people|had .* people in (\d{4})\. It was the most|stopped growing in (\d{4})|people lived in .* in (\d{4})|In (\d{4}) .* as full as|After (\d{4}) there was a little more|counted .* people in (\d{4})|^(\d{4}) was the year of the longest|at their most in (\d{4})|From (\d{4}) on more names|people in (\d{4}), and went no further|ordered about (\d{4})|In (\d{4}) the number of people|people in (\d{4}): /, (match) => { const top = Number(match.slice(1).find((part) => part !== undefined)); return top <= year && years(top + 1, run.to).every((when) => run.series.pop[at(when)] <= run.series.pop[at(top)]) })
    // Which of its kind it is.
    rule('5 the nth time', `for the (${order.slice(1).join('|')}) time (?:in your life|since 2025)|^The (${order.slice(1).join('|')}) (?:civil war|great epidemic|war)`, (match) => {
      const nth = order.indexOf((match[1] ?? match[2]).toLowerCase()), begin = Math.max(run.from, born)
      if (event === null) return true
      if (event.type === 'pandemic') return run.events.filter((other) => other.type === 'pandemic' && other.year >= begin && other.n <= event.n).length === nth
      if (['war-start', 'conflict-rise'].includes(event.type)) {
        // The spells of fighting that held a war, the one under way at the beginning among them.
        let spells = 0, warred = false
        for (const when of years(begin, year)) { if (civil(when) === 0) warred = false; else if (civil(when) === 2 && !warred) { warred = true; spells++ } }
        return spells <= nth && !(/went to war|civil war .* began/.test(sentence) && civil(begin) === 2 && !run.events.some((other) => other.year === begin && other.places[0] === iso3 && ['war-start', 'conflict-rise'].includes(other.type)))
      }
      return true
    })
    // The stretch in which nothing is told.
    if (part === 'quiet') {
      const next = life.moments[k + 1].year, between = years(year + 1, next - 1)
      rule('6 the quiet stretch', `^(?:Then )?#(?:,| | of)[^.]*years?|^(?:Then )?# years?`, (match) => match[0] !== '' && counted((/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) years?/i.exec(sentence) ?? ['', 'no'])[1]) === next - year)
      rule('6 the quiet stretch', '# of them (?:at war|with fighting)|war in # of them|In # of them there was fighting|(?:fought over|somewhere in the country) in # of them', (match) => { const told = counted(match[1] ?? match[2] ?? match[3] ?? match[4]), wars = between.filter((when) => civil(when) === 2 || abroad(when) === 2).length; return /war/.test(sentence) ? told <= wars && told >= between.filter((when) => civil(when) === 2).length : told === between.filter((when) => civil(when) === 1).length })
      rule('6 the quiet stretch', 'years?\\b', () => true)
    }
    if (/famine|hungry|want of food|enough to eat|Food ran/i.test(sentence) && /@|until|last/.test(sentence) && event?.type === 'famine' && part === 'text') {
      const { from, to } = hungerOf({ century: run, event: event })
      rule('7 a famine and its years', 'until @|to last # years?', (match) => (match[1] ? Number(match[1]) === to : counted(match[2]) === to - from + 1))
    }
    // Several short spells of fighting in one sentence, and what the last line says of the life it closes.
    const spells = (from: number, to: number): number => years(from, to).filter((when) => civil(when) > 0 && civil(when - 1) === 0).length
    rule('1 short fights are counted', 'Fighting had broken out in part of .* # times since @|Since @ there had been fighting in part of .* # times', (match) => { const since = Number(match[2] ?? match[3]), times = counted(match[1] ?? match[4]); return civil(since) > 0 && spells(since, year) >= times })
    if (part === 'last') {
      const table = tableOf({ who: { born: born, iso3: iso3 }, century: run, setup: setup, since: sinceFor({ born: born, century: run }) })
      rule('8 the record counts the reader’s years', 'This record has # years of you', (match) => counted(match[1]) === year - Math.max(born, run.from))
      rule('8 the years still to come are those that most people have', '(?:with about|of your age had(?: another)?|on it, with|there are|of that age go on for) # years?', (match) => counted(match[1]) === Math.max(1, Math.round(table.left(year - born))))
      rule('8 the years given at birth are those of the year of birth', 'They had given you # years when you were born', (match) => counted(match[1]) === Math.round(livesThen({ odds: loadOdds({ iso3: iso3 }), born: born }) ?? 0))
      if (!known) rule('8 the last line speaks of what was told', '(?:since|until) @', (match) => Number(match[1]) < run.from || Number(match[1]) === year || life.moments.some((moment) => moment.year === Number(match[1])) || civil(Number(match[1])) > 0 && civil(Number(match[1]) - 1) === 0)
    }
    // Any other counting sentence that the code writes has to be readable here. Lines out of the lists count nothing that the page holds.
    if (['turn', 'last', 'quiet'].includes(part) && !known && new RegExp(`\\b${number} years?\\b(?! to (?:come|look)| in which| more|, which makes| ahead)|\\b(?:since|until) \\d{4}`, 'i').test(sentence) && !own.has(sentence) && !/tables of|table|comet comes|newborn|Newborns|Those born with you|you live to|For your own year/.test(sentence)) fault('0 a counting sentence without a rule', what)

    // What cannot be in this country.
    if ((part === 'you' || part === 'turn' || part === 'quiet' || part === 'last') && !(['desks', 'robots', 'plague', 'degrees', 'slump'] as const).some((shared) => ownOf({ iso3: iso3, shared: shared }).some((line) => line[2].includes(sentence)))) {
      if (!snow.has(iso3) && !/a Cuban on snow/i.test(sentence) && /\b(snow|snowed|sledges?|mittens|icicles?|snowman|skis?|skated?|frozen (?:lake|river))\b/i.test(sentence)) fault('8 no snow here', what)
      if (!winter.has(iso3) && /\b(winter|frost|stove was lit|radiators?|heating)\b/i.test(sentence)) fault('8 no winter here', what)
    }
    if (event && ['interstate-war', 'interstate-rise', 'interstate-end', 'clash'].includes(event.type) && (part === 'text' || part === 'you') && /\b(on|over|across|at) the border\b|\bone valley\b/.test(sentence)) {
      const [a, b] = event.places
      const pair = event.places.includes(iso3) ? [a, b] : null
      if (pair && !(words.borders[a] ?? []).includes(b)) fault('8 no border here', what)
    }
  }
  if (/shooting at each other on the border/.test(life.first.text)) { const foe = run.ids.find((id) => id !== iso3 && life.first.text.includes(`those of ${words.names[id] ?? id} were`)); if (foe && !(words.borders[iso3] ?? []).includes(foe)) fault('8 no border here', `${who}: ${life.first.text}`) }
  if (!page.some(({ sentence }) => sentence.toLowerCase().includes(place.toLowerCase()))) fault('9 a life names its country', who)
}
/** Every stock line, a sentence at a time. */
const own = new Set(Object.values(stock).flatMap((value) => (typeof value === 'object' && value !== null ? Object.values(value).flatMap((entry): unknown[] => (Array.isArray(entry) && Array.isArray(entry[0]) ? entry : [entry])) : [])).flatMap((line) => (Array.isArray(line) && typeof line[2] === 'string' ? sentencesOf({ text: line[2] }) : [])))

test('every count of years agrees with the page and with the record', () => {
  const countries = setup.start.countries.map((country) => country.iso3), odds = new Map(countries.map((iso3): [string, Odds] => [iso3, loadOdds({ iso3: iso3 })]))
  let lives = 0
  for (const seed of seeds) {
    const whole = century({ setup: setup, seed: seed, to: 2100 })
    // The heaviest thing that can be taken out, and the first fight of the future.
    const heavy = whole.events.filter((event) => ['pandemic', 'nuclear-use', 'ruin', 'ai'].includes(event.type) && event.about !== 'robots').sort((a, b) => (b.size ?? 0) - (a.size ?? 0))[0]
    const first = whole.events.find((event) => event.year > 2027 && ['conflict-start', 'war-start', 'conflict-rise'].includes(event.type))
    const without = [heavy, first].flatMap((event) => (event ? [event.key] : [])).map((key) => ({ name: `without ${key}`, run: century({ setup: setup, seed: seed, to: 2100, removed: new Set([key]), scales: whole.scales }) }))
    for (const { name, run } of [{ name: '', run: whole }, ...without]) for (const [k, iso3] of countries.entries()) for (const born of name === '' ? births : [births[(k + seed) % births.length], 1991]) {
      check({ life: lifeOf({ person: { born: born, iso3: iso3 }, century: run, setup: setup, words: words, odds: odds.get(iso3) }), run: run, who: `${born}/${iso3}/${seed}${name ? ` ${name}` : ''}` })
      lives++
    }
  }
  if (process.env.LIVES === 'report') { console.log(`${lives} lives, ${read} sentences that count`); for (const [rule, found] of [...faults].sort()) console.log(`\n${rule}: ${found.length}\n  ${found.slice(0, Number(process.env.SHOW ?? 8)).join('\n  ')}`) }
  assert.ok(lives > 1000 * seeds.length)
  assert.ok(read > lives, `${read} sentences that count in ${lives} lives`)
  assert.deepEqual([...faults].map(([rule, found]) => `${rule}: ${found.length}, as in ${found[0]}`), [])
})
