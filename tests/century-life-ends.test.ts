import assert from 'node:assert/strict'
import test from 'node:test'
import { century } from '../src/model/century/engine.ts'
import { questionOf } from '../src/model/century/life-ask.ts'
import { keptBy, keptHome, lostAt, tookCapital, wonAt } from '../src/model/century/life-news.ts'
import { lifeOf, type Life } from '../src/model/century/life.ts'
import { loadOdds } from '../src/model/century/load-odds.ts'
import { loadSetup, loadWords } from '../src/model/century/load.ts'
import type { Century, Happening } from '../src/model/century/setup.ts'

/** How a war between two states ended, as it is told on either side of it, next door and in Taiwan. Real wars of three futures are given each of the ends that the engine knows. */
const setup = loadSetup({ from: 2025 }), words = loadWords()
type End = { detail: string; winner: 0 | 1 | null; /** The organisation of the loser that the defeat broke. */ broken?: string[] }
const ends: End[] = [{ detail: 'end', winner: null }, { detail: 'ceasefire line', winner: null }, { detail: 'something new', winner: 0 }, { detail: 'won', winner: 0 }, { detail: 'won', winner: 1 }, { detail: 'won', winner: 0, broken: ['mock-army'] }, { detail: 'won', winner: 1, broken: ['mock-army'] }, { detail: 'ousted', winner: 0 }, { detail: 'ousted', winner: 1 }]
const ended = ({ run, event, end }: { run: Century; event: Happening; end: End }): Century => ({ ...run, events: run.events.map((other) => (other === event ? { ...event, detail: end.detail, about: end.winner === null ? undefined : event.places[end.winner], actors: end.broken } : other)) })
/** The same war, fought over Taiwan. */
const strait = ({ run, event }: { run: Century; event: Happening }): Century => {
  const pair = [...event.places].sort().join()
  return { ...run, events: run.events.map((other) => (other.places.length === 2 && [...other.places].sort().join() === pair ? { ...other, places: ['CHN', 'TWN'], ...(other === event ? { detail: 'taken', about: 'CHN' } : {}) } : other)) }
}
const read = ({ run, event, iso3 }: { run: Century; event: Happening; iso3: string }): { life: Life; text: string; label: string } => {
  const life = lifeOf({ person: { born: event.year - 34, iso3: iso3 }, century: run, setup: setup, words: words, odds: loadOdds({ iso3: iso3 }) }), moment = life.moments.find((entry) => entry.n === event.n)
  return { life: life, text: moment ? `${moment.text} ${moment.how}` : '', label: moment?.label ?? '' }
}

test('the end of a war is told truthfully on either side of it', () => {
  let told = 0
  for (const seed of [7, 64, 190]) {
    const run = century({ setup: setup, seed: seed, to: 2100 })
    const began = (event: Happening): boolean => run.events.some((other) => other.type === 'interstate-war' && other.detail === undefined && other.year >= 2027 && other.n < event.n && other.places.join() === event.places.join())
    const wars = run.events.filter((event) => event.type === 'interstate-end' && event.places.length === 2 && !event.places.includes('TWN') && event.year < 2090 && began(event)).slice(0, 5)
    assert.ok(wars.length > 0)
    for (const event of wars) for (const end of ends) {
      const other = ended({ run: run, event: event, end: end }), known = ['won', 'ousted'].includes(end.detail)
      for (const [side, iso3] of event.places.entries()) {
        const { text, label } = read({ run: other, event: event, iso3: iso3 }), what = `${seed} ${event.key} ${end.detail} by ${end.winner} in ${iso3}: ${text}`
        if (text === '') continue
        told++
        const won = known && end.winner === side, lost = known && end.winner !== side
        // The ways to tell each end are listed in one place (life-news.ts). What is told is one of the right list, and none of the others.
        const place = words.names[iso3], foe = words.names[event.places[1 - side]], Foe = foe[0].toUpperCase() + foe.slice(1), ousted = end.detail === 'ousted'
        const lists = { won: wonAt({ place: place, foe: foe }), lost: lostAt({ place: place, foe: foe }), took: tookCapital({ place: place, foe: foe }), fell: [`${Foe} took the capital of ${place}`, `The government of ${place} fell to ${foe}`, `${Foe} had chosen it`] }
        const right = !known ? [] : won ? [ousted ? 'took' : 'won'] : [ousted ? 'fell' : 'lost']
        assert.deepEqual(Object.entries(lists).filter(([, list]) => list.some((way) => text.includes(way))).map(([name]) => name), right, what)
        // A border never moves, and only a capital that fell gets a new government.
        assert.doesNotMatch(text, /border moved|gained|annexed|new border/, what)
        assert.equal(/no vote|No election/.test(text), ousted && lost, what)
        const border = (words.borders[iso3] ?? []).includes(event.places[1 - side])
        const kept = [...keptBy({ foe: foe, Foe: Foe, border: true }), ...keptHome({ border: true })].some((way) => text.includes(way))
        assert.equal(kept, end.detail === 'won' && end.broken === undefined, what)
        if (!border) assert.doesNotMatch(text, /[Bb]order/, what)
        if (won || lost) assert.doesNotMatch(label, /Peace|Ceasefire/, what)
        if (!known) assert.match(label, /Peace|Ceasefire/, what)
      }
    }
    // Taiwan, from the island, from the mainland and from anywhere else.
    const event = wars[0], taken = strait({ run: run, event: event })
    const island = read({ run: taken, event: event, iso3: 'TWN' }), mainland = read({ run: taken, event: event, iso3: 'CHN' })
    assert.match(island.text, /Beijing/)
    assert.match(island.text, /election/)
    assert.match(mainland.text, /Taiwan|the island/)
    for (const text of [island.text, mainland.text]) assert.doesNotMatch(text, /stopped fighting|called a halt|kept its|border stayed/)
  }
  assert.ok(told > 60, `${told} ends told`)
})

test('a question about an end fits the end', () => {
  const event: Happening = { n: 0, key: 'x', year: 2047, type: 'interstate-end', places: ['CHN', 'TWN'], because: [] }
  const ask = (more: Partial<Happening>): string => questionOf({ event: { ...event, ...more }, words: words })
  assert.equal(ask({ detail: 'taken', about: 'CHN' }), 'What if Taipei had not fallen in 2047?')
  assert.equal(ask({ detail: 'ousted', about: 'IRN', places: ['IRN', 'IRQ'] }), 'What if the government of Iraq had not fallen in 2047?')
  assert.equal(ask({ detail: 'won', about: 'IRQ', places: ['IRN', 'IRQ'] }), 'What if Iraq had not won the war with Iran in 2047?')
  assert.equal(ask({ detail: 'something new', about: 'IRQ', places: ['IRN', 'IRQ'] }), 'What if Iran and Iraq had fought on after 2047?')
})

test('a war between two states that share no border is never told by one', () => {
  for (const line of [...keptBy({ foe: 'Iran', Foe: 'Iran', border: false }), ...keptHome({ border: false })]) assert.doesNotMatch(line, /border/i)
  assert.ok(keptBy({ foe: 'Iran', Foe: 'Iran', border: true }).length > keptBy({ foe: 'Iran', Foe: 'Iran', border: false }).length)
})
