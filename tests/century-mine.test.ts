import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { minutesOf } from '../src/components/century/shelf.ts'
import type { Cut } from '../src/components/century/taking.ts'
import { changeOf, felt, heldBy, nameOf, type Change } from '../src/components/century/changed.ts'
import { elsewhereOf } from '../src/components/century/elsewhere.ts'
import { agesOf, inTurn, killerOf, linesOf, nextCut, sinceDealt, takeable, unmoved, versionsFrom, type Line, type Version } from '../src/components/century/versions.ts'
import { addressOf, calledPast } from '../src/components/century/youPast.ts'
import { countryHere } from '../src/components/century/youWhere.ts'
import { century } from '../src/model/century/engine.ts'
import { missingOf, questionOf } from '../src/model/century/life-ask.ts'
import { bornFrom, bornTo, isTelling, type Person } from '../src/model/century/life.ts'
import { breaksOff, firstFuture } from '../src/model/century/lives-first.ts'
import { loadOdds } from '../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { inWords, weigh } from '../src/model/century/measure.ts'
import { canCut } from '../src/model/century/notes.ts'
import { writtenBooks } from '../src/model/century/published.ts'

/** Every line of a few lives, with one, two and three events taken out one after the other. */
function changed({ people, seeds, each }: { people: Person[]; seeds: number[]; each: (step: { versions: Version[]; lines: Line[]; cuts: Cut[]; earlier: Line[]; about: string }) => void }): number {
  const setup = loadSetup({ from: 2025 }), words = loadWords()
  let taken = 0
  for (const seed of seeds) {
    const first = century({ setup: setup, seed: seed, to: 2100 })
    for (const who of people) {
      const odds = loadOdds({ iso3: who.iso3 }), cuts: Cut[] = [], runs = [first]
      let earlier: Line[] = []
      for (let step = 0; step < 3; step++) {
        const versions = versionsFrom({ who: who, cuts: cuts, runs: runs, setup: setup, odds: odds, words: words }), now = versions[versions.length - 1], lines = linesOf({ versions: versions }), about = `${who.iso3} ${who.born}, future ${seed} without ${cuts.map((cut) => cut.key).join(', ') || 'nothing'}`
        each({ versions: versions, lines: lines, cuts: cuts, earlier: earlier, about: about })
        earlier = lines
        const heft = (cut: Cut): number => weigh({ event: now.run.events.find((event) => event.key === cut.key)!, century: now.run }), [next] = [...takeable({ lines: lines, version: now }).values()].sort((a, b) => heft(b) - heft(a))
        if (next === undefined) break
        cuts.push(next)
        taken++
        runs.push(century({ setup: setup, seed: seed, to: 2100, removed: new Set(cuts.map((cut) => cut.key)), scales: first.scales }))
      }
    }
  }
  return taken
}

test('a life on the front page is told in order, and each event taken out is struck, is gone from the century and leaves room for the next', () => {
  const people = [{ born: 1991, iso3: 'COL' }, { born: 1950, iso3: 'JPN' }, { born: 2030, iso3: 'NGA' }]
  // The history the front page opens on, and one that no hand has written.
  const [shortest] = writtenBooks().sort((a, b) => minutesOf({ book: a }) - minutesOf({ book: b }))
  const taken = changed({ people: people, seeds: [shortest.seed, 5], each: ({ versions, lines: all, cuts, about }) => {
    // Under an early end stands what became of the century.
    const lines = all.filter((line) => line.kind !== 'after')
    assert.ok(all.findIndex((line) => line.kind === 'after') === -1 || all.at(-1)!.kind === 'after', about)
    const now = versions[versions.length - 1], keys = new Set(now.run.events.map(nameOf)), middle = lines.slice(1, -1)
    assert.equal(lines[0].kind, 'first', about)
    assert.equal(lines[lines.length - 1].kind, 'last', about)
    assert.equal(lines[lines.length - 1].text, now.life.last.close, about)
    assert.deepEqual(middle.map((line) => line.year), middle.map((line) => line.year).sort((a, b) => a - b), about)
    assert.equal(new Set(lines.map((line) => line.id)).size, lines.length, about)
    assert.deepEqual(middle.filter((line) => line.kind === 'cut').map((line) => line.id).sort(), cuts.map((cut) => `cut-${cut.key}`).sort(), about)
    for (const line of middle) if (line.kind === 'moment') assert.equal(keys.has(line.id), line.fate !== 'struck', `${about}: ${line.text}`)
    for (const line of lines) assert.ok(line.text.length > 0, about)
    for (const cut of cuts) assert.ok(!now.run.events.some((event) => event.key === cut.key), `${about}: ${cut.key} still happens`)
    const outs = takeable({ lines: lines, version: now })
    for (const line of middle) if (line.fate === 'struck') assert.ok(!outs.has(line.id), about)
  } })
  assert.ok(taken >= 6, `only ${taken} events could be taken out`)
})

test('red stands beside what the future did not hold as it was dealt, and beside nothing else', () => {
  const people = [{ born: 1994, iso3: 'FRA' }, { born: 1980, iso3: 'IND' }, { born: 2000, iso3: 'SDN' }, { born: 1990, iso3: 'UKR' }, { born: 1988, iso3: 'IRN' }, { born: 1994, iso3: 'COL' }, { born: 1985, iso3: 'MMR' }]
  let red = 0, reasons = 0, kept = 0
  changed({ people: people, seeds: [757, 486, 812, 1093], each: ({ versions, lines, cuts, earlier, about }) => {
    const [first] = versions, now = versions[versions.length - 1], dealt = new Set(first.run.events.map(nameOf)), moments = lines.filter((line) => line.kind === 'moment')
    for (const line of moments) {
      const at = `${about}: ${line.year} ${line.text}`
      assert.equal(line.fate === 'fresh', !dealt.has(line.id) && now.run.events.some((event) => nameOf(event) === line.id), at)
      if (line.fate !== 'fresh') { assert.equal(line.why, '', at); continue }
      red++
      if (line.why !== '') reasons++
      assert.match(line.why, /^$|^(?:Because|In place of|The history goes on|[A-Z][a-z-]+ years? (?:later|earlier) than (?:before|the one you took out))[^.]*\.$/, at)
      assert.doesNotMatch(line.why, /undefined|null/, at)
      // No country by its letters. A union is called by its own.
      assert.ok((line.why.match(/\b[A-Z]{3}\b/g) ?? []).every((letters) => !now.run.ids.includes(letters)), at)
      // What is said to have been there in another year was there, and is there no more.
      const was = line.why.match(/^([A-Z][a-z-]+) years? (later|earlier) than/), event = now.run.events.find((other) => nameOf(other) === line.id)!
      if (was) assert.ok(first.run.events.some((other) => other.type === event.type && inWords(Math.abs(event.year - other.year)) === was[1].toLowerCase() && (event.year > other.year) === (was[2] === 'later')), at)
      // Nothing is put down to something that came after it.
      const cause = line.why.match(/because of .* in (\d{4})\.$/i)
      if (cause) assert.ok(Number(cause[1]) <= event.year, at)
    }
    // A reason is given once.
    const why = moments.map((line) => line.why.replace(/^[A-Z][a-z-]+ years? (?:later|earlier) than (?:before|the one you took out)(?:, |\.)/, '').toLowerCase()).filter((text) => text !== '')
    assert.equal(new Set(why).size, why.length, `${about}: ${why.join(' | ')}`)
    if (cuts.length === 0) return
    // The answer says what changed, and never that nothing did, unless the rest of the century is the same.
    const cut = cuts[cuts.length - 1], result = lines.find((line) => line.id === `cut-${cut.key}`)!, before = versions[versions.length - 2], said = `${result.text} ${result.more}`
    // Where the life stays as it was, it is as long as it was.
    if (result.text === unmoved) assert.equal(now.life.last.age, before.life.last.age, about)
    assert.doesNotMatch(said, /undefined|null|NaN|\b[A-Z]{3}\b|nothing|smaller events/, about)
    const ages = said.match(/You live to (\d+), not (\d+)\./)
    if (ages) assert.deepEqual(ages.slice(1).map(Number), [now.life.last.age, before.life.last.age], `${about}: ${said}`)
    else if (now.life.last.age !== before.life.last.age) assert.match(said, /You are .* in 2100|You are still here in 2100|record now stops|The record goes on|born after all|do not live to be sixteen|lasts [a-z]+ years? (?:longer|less)/, `${about}: ${said}`)
    // What happens in both is told in the same words. What was a war may be no more than fighting now.
    const level = (text: string): string => text.replace(/\b(war|fighting)\b/g, '#')
    // A war is the second of its kind only where the version holds the first.
    // The same news can be larger or smaller in the other century: a country that becomes free, and one that only becomes freer.
    const sizeIn = (run: Version['run'], id: string): number => run.events.find((event) => nameOf(event) === id)?.size ?? 0
    const again = (text: string): boolean => /\b(?:once more|again)\b/.test(text)
    for (const line of moments) { const same = earlier.find((other) => other.id === line.id && other.fate === line.fate && line.fate !== 'struck'); if (same) { if (level(same.text) === level(line.text)) kept++; else if (again(same.text) === again(line.text) && sizeIn(before.run, line.id) === sizeIn(now.run, line.id)) assert.fail(`${about}: ${same.text} | ${line.text}`) } }
  } })
  assert.ok(red > 20 && kept > 50, `${red} red lines, ${kept} lines kept`)
  assert.ok(reasons / red > 0.5, `${reasons} of ${red} red lines have a reason`)
})

test('the first page of a life has somebody in it, no long silence and one line on machines, and its button always has an answer', () => {
  const setup = loadSetup({ from: 2025 }), words = loadWords()
  const births: [number, string, number][] = [[1994, 'FRA', 887], [1988, 'UKR', 887], [1975, 'COL', 887], [1994, 'COL', 887], [1985, 'FRA', 6570], [1990, 'UKR', 1093], [1935, 'JPN', 292], [2040, 'NGA', 2222], [1968, 'USA', 5000]]
  let own = 0
  for (const [born, iso3, seed] of births) {
    const who = { born: born, iso3: iso3 }, run = century({ setup: setup, seed: seed, to: 2100 }), versions = versionsFrom({ who: who, cuts: [], runs: [run], setup: setup, odds: loadOdds({ iso3: iso3 }), words: words }), [version] = versions, { life } = version
    const lines = linesOf({ versions: versions }), moments = life.moments.filter((moment) => lines.some((line) => line.id === nameOf(run.events[moment.n]))), about = `${iso3} ${born} in ${seed}: ${lines.map((line) => `${line.year} ${line.text}`).join(' | ')}`
    // Fewer where the century did little to this person.
    assert.ok(moments.length <= (life.last.year - life.first.year > 60 ? 6 : 5) && moments.length >= Math.min(3, life.moments.length), about)
    assert.ok(moments.filter((moment) => /\byour?\b/i.test(moment.you)).length >= Math.min(3, life.moments.filter((moment) => /\byour?\b/i.test(moment.you)).length), about)
    assert.ok(moments.filter((moment) => ['ai', 'technology', 'warming'].includes(run.events[moment.n].type)).length <= 2, about)
    // A silence of more than fifteen years stands only where the whole life has nothing to say in it.
    for (const [k, line] of lines.entries()) if (k > 0 && line.year - lines[k - 1].year > 20) assert.ok(!life.moments.some((moment) => moment.year > lines[k - 1].year + 5 && moment.year < line.year - 5), `${about}: silent from ${lines[k - 1].year} to ${line.year}`)
    const cuts = [...takeable({ lines: lines, version: version }).values()]
    const changes = new Map(cuts.map((cut) => [cut.key, changeOf({ who: who, was: run, now: century({ setup: setup, seed: seed, to: 2100, removed: new Set([cut.key]), scales: run.scales }), key: cut.key, setup: setup, words: words })]))
    const next = nextCut({ cuts: cuts, changes: changes, version: version })
    // After an answer that the life stays the same, the same answer is not offered again.
    const flat: Change = { weight: 0, cost: 0, spared: 5e6, first: unmoved, rest: '', gone: new Set() }, once = nextCut({ cuts: cuts, changes: changes, version: { ...version, change: flat } })
    if (once !== null) assert.ok(changes.get(once.cut.key)!.weight >= felt || changes.get(once.cut.key)!.cost > 0, about)
    if (next !== null) {
      own++
      assert.match(next.question, /^What if .*\?$/, about)
      const { weight, cost, spared, first } = changes.get(next.cut.key)!
      assert.ok(cuts.includes(next.cut) && (weight >= felt || cost > 0 || spared >= 1e5) && first !== '', about)
      continue
    }
    const others = elsewhereOf({ who: who, run: run, setup: setup, words: words })
    assert.ok(others.length >= 5 && others.every((other) => other.iso3 !== iso3 && /^What if you had been born in .*\?$/.test(other.question) && other.first !== ''), about)
  }
  assert.ok(own >= 3, `${own} of ${births.length} lives hold an event whose absence they would feel`)
})

test('a whole life shows what it lost where it stood, and what is new in it', () => {
  changed({ people: [{ born: 1988, iso3: 'IRN' }], seeds: [2222], each: ({ versions, cuts, about }) => {
    const now = versions[versions.length - 1], { struck, fresh, said } = sinceDealt({ versions: versions }), happens = new Set(now.run.events.map((event) => event.key))
    assert.deepEqual(said.map(({ key }) => key), cuts.map((cut) => cut.key), about)
    for (const { label } of said) assert.match(label, /^Without .*, \d{4}$|^The .* ends in \d{4}$/, about)
    if (cuts.length === 0) { assert.deepEqual([struck.length, fresh.size], [0, 0], about); return }
    assert.ok(struck.every((moment) => moment.year <= now.life.last.year) && now.life.moments.every((moment) => happens.has(now.run.events[moment.n].key)), about)
    assert.ok(fresh.size === now.life.moments.filter((moment) => !versions[0].life.moments.some((was) => nameOf(versions[0].run.events[was.n]) === nameOf(now.run.events[moment.n]))).length, about)
  } })
})

test('the button takes out what cost the reader most, and the life then says what came instead', () => {
  const setup = loadSetup({ from: 2025 }), words = loadWords()
  // Killed by an epidemic, by a war and by nothing in particular; the first two in the same century.
  const lives: { who: Person; seed: number }[] = [{ who: { born: 1988, iso3: 'NGA' }, seed: 379 }, { who: { born: 1988, iso3: 'FRA' }, seed: 5176 }, { who: { born: 1995, iso3: 'COL' }, seed: 379 }, { who: { born: 2001, iso3: 'ESP' }, seed: 379 }, { who: { born: 2010, iso3: 'CHN' }, seed: 242 }]
  let killed = 0, rewritten = 0, replaced = 0
  for (const { who, seed } of lives) {
    const about = `${who.iso3} ${who.born}, future ${seed}`, run = century({ setup: setup, seed: seed, to: 2100 }), odds = loadOdds({ iso3: who.iso3 }), dealt = versionsFrom({ who: who, cuts: [], runs: [run], setup: setup, odds: odds, words: words }), [version] = dealt
    const lines = linesOf({ versions: dealt }), killer = killerOf({ version: version }), found = new Map([...takeable({ lines: lines, version: version }).values(), ...(killer === null ? [] : [killer])].map((cut) => [cut.key, cut])), cuts = inTurn({ cuts: found.values(), version: version })
    const runs = new Map(cuts.map((cut) => [cut.key, century({ setup: setup, seed: seed, to: 2100, removed: new Set([cut.key]), scales: run.scales })])), changes = new Map<string, Change>(cuts.map((cut) => [cut.key, changeOf({ who: who, was: run, now: runs.get(cut.key)!, key: cut.key, setup: setup, words: words })]))
    // Where something is offered before the others are computed, it is an event of this very life.
    const guess = nextCut({ cuts: cuts, changes: new Map(), version: version, done: false })
    if (guess !== null) assert.ok(found.has(guess.cut.key), about)
    const offer = nextCut({ cuts: cuts, changes: changes, version: version })
    if (killer !== null) {
      killed++
      assert.equal(cuts[0].key, killer.key, `${about}: what kills is computed first`)
      assert.equal(offer?.cut.key, killer.key, `${about}: what kills is offered`)
    }
    if (offer === null) continue
    const was = heldBy({ who: who, run: run, setup: setup }), then = heldBy({ who: who, run: runs.get(offer.cut.key)!, setup: setup }), change = changes.get(offer.cut.key)!
    // What cost this person most, or nearly as much and more of the page, or else everybody most.
    assert.ok(change.cost > 0 ? [...changes].every(([key, { cost }]) => cost <= change.cost + 40 || /-end$|-cool$/.test(run.events.find((event) => event.key === key)?.type ?? '')) : [...changes.values()].every(({ spared }) => spared <= change.spared), about)
    const only = was.end === then.end && was.free.size === then.free.size && was.hungry.size === then.hungry.size
    if (only && version.life.moments.filter((moment) => change.gone.has(nameOf(run.events[moment.n]))).length < 3) assert.notEqual(Math.abs(was.war.size - then.war.size), 1, `${about}: a year of war more or less is no offer`)
    const versions = versionsFrom({ who: who, cuts: [offer.cut], runs: [run, runs.get(offer.cut.key)!], setup: setup, odds: odds, words: words }), after = linesOf({ versions: versions }), last = after.find((line) => line.kind === 'last')!
    if (last.was !== undefined) {
      rewritten++
      assert.equal(last.was.text, version.life.last.close, about)
      assert.notEqual(last.text, last.was.text, about)
      assert.equal(last.was.ages, agesOf({ was: version.life, now: versions[1].life }), about)
      if (was.end !== then.end) assert.match(last.was.ages, /\d+, not \d+/, about)
    }
    const instead = after.filter((line) => line.instead)
    replaced += instead.length
    for (const line of instead) assert.ok(line.kind === 'cut' || line.fate === 'struck', `${about}: ${line.text}`)
    assert.ok(instead.length <= 3, about)
  }
  assert.ok(killed >= 1 && rewritten >= 1 && replaced >= 3, `${killed} killed, ${rewritten} endings and ${replaced} entries written again`)
})

test('the first life is told in a history written in full, and breaks off as rarely as the futures do', () => {
  const setup = loadSetup({ from: 2025 }), { ids } = century({ setup: setup, seed: 1, to: 2025 }), written = new Map(writtenBooks().map((book) => [book.seed, century({ setup: setup, seed: book.seed, to: 2100 }).stopped]))
  const futures = JSON.parse(readFileSync('src/data/century/futures.json', 'utf8')) as { futures: number; living: number[] }
  let stops = 0, all = 0
  for (const iso3 of ids) for (const born of [bornFrom, 1950, 1965, 1991, 2012, bornTo]) {
    const seed = firstFuture({ born: born, iso3: iso3 })
    assert.ok(written.has(seed), `${iso3} ${born} starts in future ${seed}`)
    all++
    if (written.get(seed) !== null) stops++
  }
  const real = futures.living.filter((living) => living === 0).length
  assert.ok(Math.abs(stops / all - real / futures.futures) < 0.015, `${stops} of ${all} first lives break off, and ${real} of ${futures.futures} futures`)
  assert.equal(breaksOff, `${real} of the ${futures.futures.toLocaleString('en-US')} futures break off before 2100.`)
})

test('every event that can be taken out has a question of its own, and a name for when it is gone', () => {
  const setup = loadSetup({ from: 2025 }), words = loadWords(), asked = new Set<string>()
  for (const seed of [5, 64, 887, 1093, 1256, 1968, 2476]) for (const event of century({ setup: setup, seed: seed, to: 2100 }).events) {
    if (!canCut({ event: event })) continue
    const question = questionOf({ event: event, words: words }), gone = missingOf({ event: event, words: words }), about = `${event.type} ${event.about ?? ''} ${event.detail ?? ''}: ${question} | ${gone}`
    assert.match(question, /^What if .*\?$/, about)
    // A thing may have a name in quotation marks. The label of an entry is not a question.
    assert.doesNotMatch(question, /^What if “[^”]*” had/, about)
    assert.doesNotMatch(`${question} ${gone}`, /undefined|null|gone another way|one invention|nothing had struck|move by/, about)
    // A country is called by its name, never by its code.
    for (const iso3 of event.places) assert.doesNotMatch(`${question} ${gone}`, new RegExp(`\\b${iso3}\\b`), about)
    asked.add(event.type)
  }
  assert.ok(asked.size >= 18, [...asked].join(', '))
})

test('the clock of a reader gives their country, and no country where there is none', () => {
  const told = Intl.DateTimeFormat
  const at = (timeZone: string): string | null => {
    Intl.DateTimeFormat = Object.assign(() => ({ resolvedOptions: () => ({ timeZone: timeZone }) }), told) as unknown as typeof Intl.DateTimeFormat
    const here = countryHere()
    Intl.DateTimeFormat = told
    return here
  }
  const zones = { 'Europe/Paris': 'FRA', 'America/Bogota': 'COL', 'Asia/Calcutta': 'IND', 'Asia/Kolkata': 'IND', 'Europe/Kiev': 'UKR', 'America/Argentina/Buenos_Aires': 'ARG', 'America/Indiana/Knox': 'USA', 'Africa/Asmera': 'ERI', 'Atlantic/Reykjavik': 'ISL', UTC: null, 'Etc/GMT+3': null, 'Europe/Monaco': null }
  for (const [zone, iso3] of Object.entries(zones)) assert.equal(at(zone), iso3, zone)
})

test('the address of a life opens that life, in the same words, and a past life is named by what was changed in it', () => {
  const setup = loadSetup({ from: 2025 }), words = loadWords(), who = { born: 1994, iso3: 'FRA' }, run = century({ setup: setup, seed: 757, to: 2100 }), event = run.events.find((event) => canCut({ event: event }))!, cuts: Cut[] = [{ key: event.key, label: '', year: event.year }]
  const asked = { who: who, cuts: cuts, runs: [run, century({ setup: setup, seed: 757, to: 2100, removed: new Set([event.key]), scales: run.scales })], setup: setup, words: words, odds: loadOdds({ iso3: 'FRA' }) }
  for (const lives of [0, 3]) {
    const versions = versionsFrom({ ...asked, seen: { lives: lives, has: () => false } }), query = new URL(addressOf({ life: versions[0].life, keys: [event.key] }), 'https://example.org').searchParams, telling = query.get('telling')!
    assert.deepEqual([query.get('born'), query.get('in'), query.get('future'), query.getAll('without')], ['1994', 'FRA', '757', [event.key]])
    assert.ok(isTelling(telling))
    // The address names how the life was told as it was dealt. What an event taken out changes in it follows for everyone, whatever they have read.
    const wordsOf = (all: Version[]): string[] => linesOf({ versions: all }).map((line) => `${line.text} ${line.more}`)
    assert.deepEqual(wordsOf(versionsFrom({ ...asked, telling: telling, seen: { lives: 9, has: (sentence) => sentence.length % 2 === 0 } })), wordsOf(versions))
  }
  assert.equal(calledPast({ ...who, place: 'France', seed: 757, telling: '', keys: [event.key], gone: ['the war with Mali in 2052'] }), 'France 1994, future 757, without the war with Mali in 2052')
})
