import assert from 'node:assert/strict'
import { test } from 'node:test'
import { century } from '../src/model/century/engine.ts'
import { sinceFor, tableOf } from '../src/model/century/fate.ts'
import { isEarly } from '../src/model/century/life-death.ts'
import { freshLife, type Life } from '../src/model/century/life.ts'
import { loadOdds } from '../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import type { Century } from '../src/model/century/setup.ts'

const setup = loadSetup({ from: 2025 }), words = loadWords(), unread = { lives: 0, has: () => false }
/** Countries with long wars, short ones and none, in futures with bombs and epidemics and without. */
const countries = ['NGA', 'IND', 'COL', 'UKR', 'SDN', 'MMR', 'ETH', 'COD', 'MLI', 'SOM', 'YEM', 'PAK', 'MEX', 'PHL', 'IRQ', 'SYR', 'FRA', 'USA', 'DEU', 'BRA', 'JPN', 'TWN', 'RUS', 'CHN', 'IRN'], births = [1960, 1994, 2010], seeds = [13, 44, 486, 757, 1226, 3120, 5490]
const runs = seeds.map((seed) => century({ setup: setup, seed: seed, to: 2100 }))
const told = ({ run, iso3, born, twin = null }: { run: Century; iso3: string; born: number; twin?: string | null }): Life => freshLife({ person: { born: born, iso3: iso3 }, century: run, setup: setup, words: words, odds: loadOdds({ iso3: iso3 }), seen: unread, twin: twin })
const inside = new Set(['conflict-start', 'war-start', 'conflict-rise', 'conflict-cool', 'conflict-end'])

const harms = new Set(['war-start', 'conflict-rise', 'interstate-war', 'interstate-rise', 'nuclear-use', 'famine', 'coup', 'takeover'])
const soonIn = ({ life, run }: { life: Life; run: Century }): boolean => life.last.why === 'dies' && life.fate !== null && isEarly({ fate: life.fate, table: tableOf({ who: { born: life.born, iso3: life.iso3 }, century: run, setup: setup, since: sinceFor({ born: life.born, century: run }) }) })

test('a life tells one war in three entries at most, says who used the bomb, and ends on something that happened in it', () => {
  let wars = 0, bombs = 0, crises = 0, heavy = 0, tied = 0, spoken = 0
  for (const run of runs) for (const iso3 of countries) {
    const at = run.ids.indexOf(iso3), level = (year: number): number => run.series.civil[(year - run.from) * run.ids.length + at]
    for (const born of births) {
      const life = told({ run: run, iso3: iso3, born: born }), about = `${iso3} ${born}, future ${run.seed}`
      // One war is every year of fighting without a year of peace in between.
      const entries = new Map<string, number>(), quarrels = new Map<string, number>()
      for (const moment of life.moments) {
        const event = run.events[moment.n]
        if (!inside.has(event.type) || event.places[0] !== iso3) continue
        let first = event.type === 'conflict-end' ? event.year - 1 : event.year
        while (first > run.from && level(first - 1) > 0 && !run.events.some((other) => other.type === 'conflict-end' && other.places[0] === iso3 && other.year === first)) first--
        entries.set(String(first), (entries.get(String(first)) ?? 0) + 1)
        // A quarrel that never became a war is not taken up again and again either.
        if (event.about !== undefined && !run.events.some((other) => (other.type === 'war-start' || other.type === 'conflict-rise') && other.places[0] === iso3 && other.about === event.about)) quarrels.set(event.about, (quarrels.get(event.about) ?? 0) + 1)
      }
      for (const [since, count] of [...entries, ...quarrels]) { wars++; assert.ok(count <= 3, `${about}: ${count} entries for ${since}. ${life.moments.map((moment) => `${moment.year} ${moment.text}`).join(' | ')}`) }

      for (const moment of life.moments) {
        const event = run.events[moment.n]
        if (event.type !== 'nuclear-use' || event.places.length !== 2) continue
        bombs++
        const said = `${moment.text} ${moment.how}`, armed = event.places.filter((id) => setup.start.countries.find((country) => country.iso3 === id)?.nuclear === true)
        assert.match(said, /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d[\d,]*) (?:more )?nuclear weapons?\b/i, `${about}: ${said}`)
        assert.match(said, /\d[\d.,]*(?: (?:million|billion|thousand))?/, `${about}: ${said}`)
        assert.doesNotMatch(said, /(?:Ukraine|Taiwan) (?:used|fired|did what)|by (?:Ukraine|Taiwan)\b/, `${about}: ${said}`)
        // A use that came out of a crisis had no war before it, and its end is not told a second time.
        if (event.because.some((n) => run.events[n]?.detail === 'alarm')) { crises++; assert.doesNotMatch(said, /war between|(?:its|their) war\b|became a nuclear|ended the war/, `${about}: ${said}`) }
        assert.ok(!life.moments.some((other) => { const end = run.events[other.n]; return end.type === 'interstate-end' && end.year === event.year && !end.places.includes(end.about ?? '') && end.because.includes(event.n) }), `${about}: the war of ${event.year} ends twice`)
        if (armed.length === 1) assert.ok(said.includes(words.names[armed[0]].replace(/^the /, '')), `${about}: ${said}`)
      }

      // A life with a catastrophe in it ends on something it has told: the catastrophe itself, by its year, its place or a thing it left, or somebody of the reader's own. A lighter one may end like anybody's.
      // Beside a death that came too soon nothing else is said.
      if (life.stopped !== null || soonIn({ life: life, run: run }) || !life.moments.some((moment) => moment.size === 3 && harms.has(run.events[moment.n].type) && (run.events[moment.n].places.includes(iso3) || run.events[moment.n].type === 'nuclear-use'))) continue
      heavy++
      if (life.last.about.length > 0) tied++
      if (life.last.about.length > 0 || life.last.own) spoken++
      for (const n of life.last.about) assert.ok(life.moments.some((moment) => moment.n === n) || life.first.year >= run.events[n].year || run.events[n].year <= life.last.year, `${about}: ${life.last.text}`)
    }
  }
  console.log(`${wars} wars at home, ${bombs} bombs, ${crises} of them out of a crisis, ${spoken} of ${heavy} lives end on something that happened in them, ${tied} of them on an event of the century`)
  assert.ok(wars > 300 && bombs > 20 && crises > 5)
  assert.ok(spoken / heavy > 0.95 && tied / heavy > 0.5, `${spoken} of ${heavy}, ${tied} of them on an event`)
})

test('two people of one country live through the same public events in one future', () => {
  let both = 0, one = 0
  for (const run of runs) for (const iso3 of countries) {
    const first = told({ run: run, iso3: iso3, born: 1994 }), second = told({ run: run, iso3: iso3, born: 1991, twin: first.telling }), until = Math.min(first.last.year, second.last.year)
    // A shorter life has fewer entries: the two are held against each other where they last about as long.
    if (Math.abs(first.last.year - second.last.year) > 8) continue
    const stories = (life: Life): Set<number> => new Set(life.moments.filter((moment) => moment.year < until && run.events[moment.n].type !== 'power-changes').map((moment) => moment.n))
    const [a, b] = [stories(first), stories(second)]
    for (const n of new Set([...a, ...b])) if (a.has(n) && b.has(n)) both++; else one++
  }
  console.log(`${both} events in both lives, ${one} in one of them`)
  // What is in one life only is mostly a technology, a slump or a story of the country, where the longer life has room for one entry more.
  assert.ok(one / (both + one) < 0.075, `${one} of ${both + one} events are in one life and not in the other`)
})
