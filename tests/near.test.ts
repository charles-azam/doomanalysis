import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadEdition } from '../src/chronicle/edition.ts'
import { opening } from '../src/chronicle/deal.ts'
import { through2050, countryFilms, contextPlace, end, initialScene, leadStory, programme, sceneURL } from '../src/chronicle/near.ts'
import { count, first, threads, compile, arrival, permalink } from '../src/chronicle/story.ts'
import cohorts from '../research/astra/national/cohorts.json' with { type: 'json' }
import { population } from '../src/atlas/population.ts'

const original = loadEdition(),
  edition = through2050(original)

test('each of the 256 films plays 24 years and matches the archived edition scene for scene', () => {
  const covered = new Set<string>()
  for (let film = 1; film <= count; film++) {
    const { frames, news, byPlace } = programme({ edition, film })
    const archive = compile({ stories: original.stories, film })
    assert.equal(archive.frames.length, 74)
    assert.deepEqual(frames, archive.frames.slice(0, 24))
    assert.equal(news.at(-1)?.year, 2050)
    assert.equal(frames.length, 24)
    for (const iso of byPlace.keys()) covered.add(iso)
    const leads = frames.map((frame, i) => {
      const year = i + first
      const thread = leadStory({ film, year })
      const lead = frame.find((l) => l.thread === thread)!
      assert.ok(lead)
      assert.equal(lead.year, year)
      assert.equal(contextPlace({ line: lead, country: '' }), lead.origin)
      assert.ok(edition.locations[contextPlace({ line: lead, country: lead.other })])
      if (lead.other) assert.equal(contextPlace({ line: lead, country: lead.other }), lead.other)
      assert.equal(news[i].year, year)
      assert.ok(news[i].sources.every((s) => s.year <= year))
      return thread
    })
    assert.equal(leads[0], opening({ film }).thread)
    for (const t of threads) assert.equal(leads.filter((x) => x === t).length, 3)
  }
  assert.equal(covered.size, 198)
})
test('country links use a matching film when available and expose a gap otherwise', () => {
  let absent = 0
  for (const country of Object.keys(edition.locations)) {
    const choices = countryFilms({ edition, country })
    const mark = initialScene({ edition, search: '?country=' + country, random: 0.724 })
    const line = programme({ edition, film: mark.film }).byPlace.get(country)?.[0]
    if (choices.length) {
      assert.ok(choices.includes(mark.film))
      assert.equal(mark.year, line?.year)
      assert.equal(mark.thread, line?.thread)
    } else {
      absent++
      assert.equal(line, undefined)
      assert.equal(mark.year, first)
    }
    assert.equal(mark.country, country)
    assert.ok(mark.year <= end)
    assert.deepEqual(initialScene({ edition, search: sceneURL(mark).slice(1), random: 0 }), mark)
  }
  assert.equal(absent, 19)
})
test('shared 2050 headlines and extended 2061 scenes stay reproducible in their editions', () => {
  const mark = { film: 239, year: 2050, thread: 'world' as const, country: '' }
  assert.deepEqual(initialScene({ edition, search: sceneURL(mark).slice(1), random: 0 }), mark)
  const earlier = { ...mark, year: 2061 }
  const url = new URL(permalink(earlier), 'https://doomanalysis.com')
  assert.equal(url.pathname, '/century/')
  assert.deepEqual(arrival({ edition: original, search: url.search, draw: 22 }), earlier)
})
test('the UN lower bound uses whole five-year age bands and published world totals', () => {
  assert.equal(cohorts.rows.length, 24)
  for (const row of cohorts.rows) {
    assert.equal(row.minAge, Math.ceil((row.year - 2026) / 5) * 5)
    assert.equal(row.percent, (100 * row.people) / row.population)
    const world = population.countries.WLD.series.find((r) => r.year === row.year)
    if (world) assert.equal(row.population, world.population)
  }
  assert.equal(cohorts.rows.at(-1)?.percent.toFixed(1), '66.4')
})
