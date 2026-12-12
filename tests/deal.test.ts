import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, deal, fresh, opening } from '../src/chronicle/deal.ts'
import { loadEdition } from '../src/chronicle/edition.ts'
import { arrival, compile, count, first, last, permalink, threads } from '../src/chronicle/story.ts'

test('only fresh visits deal a film, preserving shared scenes, anchors and legacy links', () => {
  for (const search of ['', '?utm_source=hn', '?ref=homepage']) assert.equal(fresh({ search, hash: '' }), true)
  for (const search of ['?film=239', '?year=2040', '?story=care', '?country=KEN', '?metric=population', '?place=FRA', '?future=17']) {
    assert.equal(fresh({ search, hash: '' }), false, search)
  }
  assert.equal(fresh({ search: '', hash: '#edition' }), false)
  const edition = loadEdition()
  for (const scene of [opening({ film: 239 }), { film: 4, thread: 'world' as const, year: 2031, country: 'FRA' }]) {
    const url = new URL(permalink(scene), 'https://doomanalysis.com')
    assert.equal(fresh(url), false)
    assert.deepEqual(arrival({ edition, search: url.search, draw: 45 }), scene)
  }
})

test('playback advances to world news after the opener, retaining local playback when pinned', () => {
  const scene = opening({ film: 1 })
  const news = advance(scene)
  assert.deepEqual(news, { ...scene, year: first + 1, thread: 'world' })
  assert.deepEqual(advance(news), { ...news, year: first + 2 })
  const pinned = { ...scene, country: 'ITA' }
  assert.deepEqual(advance(pinned), { ...pinned, year: first + 1 })
  assert.deepEqual(advance({ ...scene, year: 2040 }), { ...scene, year: 2041 })
  assert.deepEqual(advance({ ...pinned, year: last }), { ...pinned, year: last })
})

test('all 256 film numbers open on real dispatches, equally divided across sixteen headlines', () => {
  const { stories } = loadEdition()
  const headlines = new Map<string, number>()
  assert.equal(count, 256)
  for (let film = 1; film <= count; film++) {
    const scene = deal({ previous: 0, random: (film - 1) / count })
    assert.deepEqual(scene, opening({ film }))
    assert.equal(scene.film, film)
    assert.equal(scene.country, '')
    assert.equal(scene.year, first)
    const lead = compile({ film, stories }).frames[0].find((line) => line.thread === scene.thread)
    assert.ok(lead)
    assert.equal(lead.year, scene.year)
    headlines.set(lead.headline, (headlines.get(lead.headline) ?? 0) + 1)
  }
  assert.equal(headlines.size, 16)
  for (const hits of headlines.values()) assert.equal(hits, 16)
})

test('a new future excludes just the last opening topic and keeps every other film reachable', () => {
  const deck = Array.from({ length: count }, (_, i) => opening({ film: i + 1 }))
  for (const thread of threads) {
    const previous = deck.find((row) => row.thread === thread)!.film
    const eligible = deck.filter((row) => row.thread !== thread)
    assert.equal(eligible.length, 224)
    const draws = eligible.map((_, i) => deal({ previous, random: (i + 0.5) / eligible.length }))
    assert.deepEqual(draws, eligible)
  }
  for (const previous of [NaN, -1, 0, 1.5, count + 1]) {
    assert.deepEqual(deal({ previous, random: 0 }), deck[0])
    assert.deepEqual(deal({ previous, random: 1 - Number.EPSILON }), deck.at(-1))
  }
})
