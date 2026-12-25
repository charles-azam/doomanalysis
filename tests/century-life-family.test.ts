import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rowsOf } from '../src/components/century/youTwo.ts'
import { partingsOf } from '../src/components/century/youCard.ts'
import { openIn, sinceDealt, versionsFrom, type Version } from '../src/components/century/versions.ts'
import { century } from '../src/model/century/engine.ts'
import { knownFight, namedAt, reachesMost } from '../src/model/century/life-fights.ts'
import { baseOf } from '../src/model/century/life-figures.ts'
import { relativesOf, type Named } from '../src/model/century/life-people.ts'
import { figuresOf, freshLife, lifeOf, sentencesIn, type Life, type Relative } from '../src/model/century/life.ts'
import { loadOdds } from '../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import { canCut } from '../src/model/century/notes.ts'
import type { Century } from '../src/model/century/setup.ts'
import { centuryWithout, eventOf } from '../src/model/century/without.ts'
import { lifeTitle } from '../worker/index.ts'

/** Families looked up in one future: lives that know each other, a past that stays as it was, and sentences that fit where people live. */
const setup = loadSetup({ from: 2025 }), words = loadWords(), seeds = [887, 1424, 335]
const runs = new Map(seeds.map((seed): [number, Century] => [seed, century({ setup: setup, seed: seed, to: 2100 })]))
const unread = { lives: 0, has: () => false }
type Family = { seed: number; page: Named[] }
const families: Family[] = seeds.flatMap((seed) => [
  { seed: seed, page: [{ born: 1981, iso3: 'NGA', role: 'me' }, { born: 1955, iso3: 'NGA', role: 'mother' }, { born: 2010, iso3: 'NGA', role: 'daughter' }] },
  { seed: seed, page: [{ born: 1994, iso3: 'FRA', role: 'me' }, { born: 1962, iso3: 'FRA', role: 'father' }] },
  { seed: seed, page: [{ born: 1990, iso3: 'IND', role: 'me' }, { born: 1991, iso3: 'IND', role: 'friend' }] },
  { seed: seed, page: [{ born: 1970, iso3: 'COL', role: 'me' }, { born: 1999, iso3: 'COL', role: 'son' }] },
])
type Read = { who: Named; kin: Relative[]; alone: Life; life: Life }
const read = ({ seed, page }: Family): Read[] => page.map((who) => {
  const run = runs.get(seed)!, kin = relativesOf({ who: who, others: page.filter((other) => other !== who) })
  const asked = { person: { born: who.born, iso3: who.iso3 }, century: run, setup: setup, words: words, odds: loadOdds({ iso3: who.iso3 }) }, alone = lifeOf(asked)
  const life = freshLife({ ...asked, kin: kin, seen: unread, like: { life: alone, century: run } })
  assert.deepEqual(lifeOf({ ...asked, kin: kin, telling: life.telling }), life, `${who.iso3} ${who.born}: the link tells the same life`)
  return { who: who, kin: kin, alone: alone, life: life }
})
const told = families.map((family) => ({ ...family, lives: read(family) }))
const plain = (life: Life): string => sentencesIn({ life: life }).join(' ')

test('lives read in one future know each other: they bury each other in the right year, and nobody twice', () => {
  let deaths = 0, births = 0
  for (const { seed, lives } of told) for (const { who, kin, life } of lives) {
    const at = `${who.iso3} ${who.born} in ${seed}`
    for (const relative of kin) {
      const other = lives.find(({ who }) => who.born === relative.born && who.iso3 === relative.iso3)!.life, gone = other.last.why === 'dies' && other.last.year < life.last.year && other.last.year > life.first.year
      const said = life.own.filter((own) => /^(?:Your|One of your) .* died that year, at \d+\./.test(own.text) && own.text.includes(`at ${other.last.age}.`) && own.year === other.last.year)
      if (gone) { deaths++; assert.equal(said.length, 1, `${at}: the death of the ${relative.role} in ${other.last.year}`) }
      if (relative.role === 'mother' || relative.role === 'father') assert.equal(life.own.filter((own) => own.kind === relative.role).length, gone ? 1 : 0, `${at}: one ${relative.role}`)
      if (['daughter', 'son', 'child'].includes(relative.role) && relative.born > life.first.year) { births++; assert.ok(life.own.some((own) => own.kind === 'birth' && own.year === relative.born), `${at}: the birth in ${relative.born}`) }
      if (['daughter', 'son', 'child'].includes(relative.role)) assert.equal(life.cast?.child?.born, relative.born, at)
    }
    // Most of what was told before somebody was named stands as it was.
    const { alone } = lives.find((entry) => entry.who === who)!, now = new Set(sentencesIn({ life: life })), before = sentencesIn({ life: alone })
    assert.ok(before.filter((sentence) => now.has(sentence)).length > before.length * 0.7, `${at}: the life is still the one that was read`)
  }
  assert.ok(deaths >= 6, `${deaths} deaths among kin`)
})

test('side by side every shared event is told, each keeps a little of its own, and a death stands in every column', () => {
  for (const { seed, lives } of told) {
    const all = lives.map(({ life }) => life), rows = rowsOf({ lives: all }), at = `${lives.map(({ who }) => `${who.iso3} ${who.born}`).join(', ')} in ${seed}`
    const shared = new Set(all.flatMap((life, k) => life.moments.map((moment) => moment.n).filter((n) => all.some((other, j) => j !== k && other.moments.some((moment) => moment.n === n)))))
    assert.equal(rows.filter((row) => row.what !== '').length, shared.size, at)
    all.forEach((life, k) => all.forEach((other, side) => {
      if (k === side || life.last.why !== 'dies' || life.last.year <= other.first.year || life.last.year >= other.last.year) return
      assert.ok(rows.some((row) => row.year === life.last.year && (row.sides[side]?.text ?? '').includes(`at ${life.last.age}`)), `${at}: ${life.born} dies beside ${other.born}`)
    }))
    const parted = partingsOf({ lives: lives.map(({ life, who }) => ({ life: life, role: who.role })) })
    if (all.some((life) => life.last.why === 'dies' && all.some((other) => other.last.year > life.last.year))) assert.match(parted[0], /^\d{4}\. (I|My|The) .*(dies|die) at \d+\. (I am|My .* is) \d+\./, at)
  }
  assert.equal(lifeTitle({ url: new URL('https://example.org/century/you/?as=me&born=1981&in=NGA&future=887&telling=0&with=1955.NGA.0.mother'), names: { NGA: 'Nigeria' } }), 'Born in 1955 and 1981 in Nigeria, future 887')
  assert.equal(lifeTitle({ url: new URL('https://example.org/century/you/?born=1981&in=NGA&future=887'), names: { NGA: 'Nigeria' } }), 'Born in 1981 in Nigeria: a life in the 21st century')
})

test('taking something out changes nothing before it, and all that is new after it is marked', () => {
  let cuts = 0, news = 0
  for (const { seed, lives } of told) for (const { who, kin, life } of lives.slice(0, 2)) {
    const run = runs.get(seed)!, person = { born: who.born, iso3: who.iso3 }, able = life.moments.map((moment) => run.events[moment.n]).filter((event) => canCut({ event: event }))
    for (const event of [able[0], able[Math.floor(able.length / 2)], able.at(-1)].filter((entry) => entry !== undefined)) {
      const without = century({ setup: setup, seed: seed, to: 2100, removed: new Set([event.key]), scales: run.scales })
      const versions: Version[] = versionsFrom({ who: person, cuts: [{ key: event.key, label: '', year: event.year }], runs: [run, without], setup: setup, odds: loadOdds({ iso3: who.iso3 }), words: words, telling: life.telling, kin: kin })
      const [was, now] = versions.map((version) => version.life), at = `${who.iso3} ${who.born} in ${seed} without ${event.key}`, before = <T extends { year: number }>(entries: T[]): T[] => entries.filter(({ year }) => year < event.year)
      cuts++
      if (event.year > was.first.year) assert.equal(now.first.text, was.first.text, at)
      assert.deepEqual(before(now.moments).map(({ year, text, how, you, turn }) => [year, text, how, you, turn]), before(was.moments).map(({ year, text, how, you, turn }) => [year, text, how, you, turn]), at)
      assert.deepEqual(before(now.own), before(was.own), at)
      const { fresh, own } = sinceDealt({ versions: versions }), stood = new Set(was.moments.map((moment) => run.events[moment.n].key))
      for (const moment of now.moments) if (!stood.has(without.events[moment.n].key)) { news++; assert.ok(fresh.has(moment.n), `${at}: ${moment.year} ${moment.text} is new`) }
      for (const entry of now.own) if (!was.own.some((other) => other.year === entry.year && other.kind === entry.kind)) assert.ok(own.has(entry.year), at)
    }
  }
  assert.ok(cuts > 20 && news > 15, `${cuts} cuts, ${news} new entries`)
})

test('a life has people from its first lines, who come back, and it closes on something that happened in it', () => {
  let back = 0, lives = 0
  for (const { seed } of told) for (const [born, iso3] of [[1955, 'NGA'], [1988, 'MEX'], [1975, 'PAK'], [2003, 'SWE'], [1948, 'GBR']] as const) {
    const run = runs.get(seed)!, life = lifeOf({ person: { born: born, iso3: iso3 }, century: run, setup: setup, words: words, odds: loadOdds({ iso3: iso3 }) }), at = `${iso3} ${born} in ${seed}`, text = plain(life)
    assert.match(life.first.text, /\b(sister|brother|friend|daughter|son|child)\b/, `${at}: ${life.first.text}`)
    lives++
    if (process.env.SHOW && life.own.length === 0 && !life.moments.some((moment) => /\bYour (sister|brother|friend|daughter|son)\b/i.test(moment.you))) console.log(at, life.last.year, life.last.close)
    if (life.own.length > 0 || life.moments.some((moment) => /\bYour (sister|brother|friend|daughter|son)\b/i.test(moment.you))) back++
    assert.ok(life.own.filter((own) => own.kind === 'mother').length <= 1 && life.own.filter((own) => own.kind === 'father').length <= 1, at)
    assert.doesNotMatch(text, /this record|does not say how it began|signed with your thumb|still a house at the address|church door/i, at)
  }
  assert.ok(back > lives * 0.8, `${back} of ${lives} lives in which somebody comes back`)
})

test('the fighting of 2025 is called by its names, and a figure says where it comes from', () => {
  const run = runs.get(887)!
  for (const { iso3, civil } of setup.start.countries) {
    if (civil === 0) continue
    const known = knownFight(iso3)
    assert.ok(known !== null && known.said.length >= 2 && known.since <= 2025, `${iso3} has names for its fighting`)
    const life = lifeOf({ person: { born: 1985, iso3: iso3 }, century: run, setup: setup, words: words, odds: loadOdds({ iso3: iso3 }) })
    assert.ok([...namedAt(known).mine, ...namedAt(known).rest].some((text) => life.first.text.includes(text)), `${iso3}: ${life.first.text}`)
    if (!['SDN', 'YEM', 'MMR', 'SSD', 'SYR'].includes(iso3)) assert.doesNotMatch(life.first.text, /civil war/, iso3)
    // Curfews and lost houses are for the wars that reach most people.
    for (const moment of life.moments) if (run.events[moment.n].type === 'conflict-cool' && !reachesMost({ century: run, iso3: iso3, fight: null, year: moment.year }) && known.wide === undefined) assert.doesNotMatch(`${moment.text} ${moment.you}`, /curfew|everywhere|glass for the window/, `${iso3}: ${moment.text}`)
  }
  for (const iso3 of ['NGA', 'FRA', 'PRK', 'USA']) for (const figure of ['income', 'life', 'safe', 'air'] as const) {
    const now = figuresOf({ century: run, setup: setup, iso3: iso3, year: 2025 })[figure], base = baseOf({ figure: figure, iso3: iso3, setup: setup, now: now })
    assert.ok(base !== null && base.source.url.startsWith('https://') && base.text.includes('2025'), `${iso3} ${figure}`)
  }
  assert.match(baseOf({ figure: 'safe', iso3: 'NGA', setup: setup, now: figuresOf({ century: run, setup: setup, iso3: 'NGA', year: 2025 }).safe })!.text, /86 adults in 100 .* 83 for 2025, lower for the fighting/)
})

test('a war that began before the record can be taken out: the century starts without it, and says so', () => {
  let stopped = 0
  for (const [born, iso3, key] of [[1981, 'NGA', 'open:NGA'], [1990, 'UKR', 'open:RUS-UKR'], [2040, 'COL', 'open:COL'], [1975, 'SDN', 'open:SDN']] as const) for (const seed of seeds) {
    const run = runs.get(seed)!, who = { born: born, iso3: iso3 }, odds = loadOdds({ iso3: iso3 }), asked = { who: who, setup: setup, odds: odds, words: words, telling: '0' }, at = `${iso3} ${born} in ${seed}`
    const [dealt] = versionsFrom({ ...asked, cuts: [], runs: [run] }), cut = openIn({ version: dealt }).find((entry) => entry.key === key)
    if (cut === undefined) { assert.ok(dealt.life.first.year > 2025, at); continue }
    stopped++
    const now = centuryWithout({ setup: setup, seed: seed, removed: [key], scales: run.scales }), column = now.ids.indexOf(iso3), level = key.includes('-') ? now.series.interstate : now.series.civil
    assert.equal(level[column], 0, `${at}: nobody shoots in 2025`)
    assert.deepEqual(centuryWithout({ setup: setup, seed: seed, removed: [] }).events, run.events, 'nothing taken out is the same century')
    const versions = versionsFrom({ ...asked, cuts: [cut], runs: [run, now] }), life = versions[1].life
    assert.deepEqual(openIn({ version: versions[1] }).filter((entry) => entry.key === key), [], at)
    assert.match(sinceDealt({ versions: versions }).said[0].label, /^The (fighting in|war in|war between) .* ends in 2025$/, at)
    // What the two openings share is told in the same words, and the fight is in the first one only.
    if (born < 2025) { const known = knownFight(iso3); assert.ok(known === null || ![...namedAt(known).mine, ...namedAt(known).rest].some((text) => life.first.text.includes(text)), `${at}: ${life.first.text}`) }
  }
  assert.ok(stopped >= 9, `${stopped} wars taken out`)
  // A war that nobody was fighting cannot be taken out.
  assert.equal(eventOf({ run: runs.get(887)!, key: 'open:FRA' }), undefined)
  assert.equal(eventOf({ run: runs.get(887)!, key: 'open:FRA-DEU' }), undefined)
})
