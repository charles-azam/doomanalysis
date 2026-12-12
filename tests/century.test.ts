import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { loadEdition, content } from '../src/chronicle/edition.ts'
import {
  chapter,
  locationStory,
  parseReports,
  first,
  last,
  count,
  threads,
  years,
  readBookmark,
  arrival,
  permalink,
  compile,
  alternate,
  newspaper,
  pairs,
  variantOf,
} from '../src/chronicle/story.ts'
import { GET } from '../src/pages/century.json.ts'
import { countries, indicatorMap } from '../src/atlas/data.ts'
import packet from '../research/astra/edition-one/packet.json' with { type: 'json' }

test('one unexpected gap, duplicate or forward reference blocks publication', () => {
  const background = packet.threads.fuel
  const inputs = Array.from({ length: years * 2 }, (_, i) =>
    [Math.floor(i / years), first + (i % years), 'episode', 'FRA', 'DZA', 'unique ' + i, 'Action', 'Local effect'].join('|'),
  ).join('\n')
  const parse = (raw: string) =>
    chapter({
      book: new Set(),
      thread: 'fuel',
      raw,
      background: { ...background, include: ['FRA', 'DZA'] },
      places: new Set(['FRA', 'DZA']),
    })
  assert.equal(parse(inputs)[1].at(-1)?.year, last)
  for (const bad of [
    inputs.split('\n').slice(1).join('\n'),
    inputs.replace('DZA', 'USA'),
    inputs.replace('|DZA|', '|FRA|'),
    inputs.replace('unique 0', 'unique 1'),
    inputs.replace('Local effect', ''),
    inputs.replace('2027', '2100'),
  ])
    assert.throws(() => parse(bad))
  const valid = content('industry.psv')
  const reports = (raw: string) => parseReports({ raw, book: new Set(), pair: 'industry' })
  assert.throws(() => reports(valid.replace('|2027|2027|', '|2027|2028|')))
  assert.throws(() => reports(valid.replace('00|', '01|')))
  assert.throws(() => reports(valid + '\n00|2100|2100|2100|late|more'))
})

test('all 256 combinations have concurrent international and domestic arcs, from first frame to last', () => {
  const { reports, stories, locations } = loadEdition()
  const all = new Set<string>()
  for (let film = 1; film <= count; film++) {
    const { frames, byPlace, byArc } = compile({ film, stories })
    const front = newspaper({ film, reports, frames })
    all.add(frames[0].map((l) => l.id).join('/'))
    assert.equal(front.length, years)
    assert.equal(byPlace.size, 217)
    assert.deepEqual([...byPlace.keys()].sort(), Object.keys(locations).sort())
    for (const arc of byArc.values()) {
      assert.ok(arc.length >= 3)
      for (let i = 1; i < arc.length; i++) assert.ok(arc[i - 1].year < arc[i].year)
    }
    for (const [i, frame] of frames.entries()) {
      assert.equal(frame.length, 8)
      assert.equal(frame.filter((l) => l.other && l.response).length, 4)
      assert.equal(frame.filter((l) => !l.other && !l.response).length, 4)
      assert.ok(frame.every((l) => l.year === first + i))
      const issue = front[i]
      assert.equal(issue.year, first + i)
      assert.deepEqual(
        issue.sources.map((l) => l.thread),
        pairs[issue.pair],
      )
      for (const line of issue.sources)
        assert.equal(
          line,
          frames[line.year - first].find((l) => l.thread === line.thread),
        )
    }
  }
  assert.equal(all.size, 256)
})

test('changing one choice replaces dependent reports and preserves other events, including 2099 and 2100', () => {
  const { reports, stories } = loadEdition()
  function cut(film: number) {
    const { frames } = compile({ film, stories })
    return { frames, front: newspaper({ film, reports, frames }) }
  }
  for (const film of [1, 11, 101, 256])
    for (const thread of threads) {
      const changed = alternate({ film, thread })
      assert.equal(alternate({ film: changed, thread }), film)
      const a = cut(film),
        b = cut(changed)
      for (let i = 0; i < years; i++) {
        const diff = b.frames[i].filter((l, j) => l !== a.frames[i][j])
        assert.equal(diff.length, 1)
        assert.equal(diff[0].thread, thread)
        const dependent = a.front[i].sources.some((l) => l.thread === thread)
        assert.equal(a.front[i].headline !== b.front[i].headline, dependent)
        assert.equal(
          a.front[i].sources.some((l) => l.id === b.front[i].sources[0].id) &&
            a.front[i].sources.some((l) => l.id === b.front[i].sources[1].id),
          !dependent,
        )
      }
    }
})
test('country, year, topic and history survive a shared link, including the end of the century', () => {
  const { locations, stories } = loadEdition()
  for (const film of [1, count])
    for (const year of [first, 2048, 2099, last])
      for (const thread of [...threads, 'world'] as const) {
        const mark = { film, year, country: 'SGP', thread }
        const restored = readBookmark({ search: new URL(permalink(mark), 'https://doomanalysis.com').search, locations })
        assert.deepEqual(restored, mark)
        if (thread !== 'world')
          assert.equal(
            compile({ film, stories }).frames[year - first].find((l) => l.thread === thread),
            stories[thread][variantOf({ film, thread })][year - first],
          )
      }
  assert.deepEqual(readBookmark({ search: '?film=257&story=constructor&year=2101&country=ZZZ', locations, draw: 22 }), {
    film: 22,
    year: first,
    country: '',
    thread: 'world',
  })
})
test('all statistical and Wikipedia context comes directly from the frozen source rows', async () => {
  for (const t of Object.values(packet.threads)) {
    const { stat, context } = t
    assert.deepEqual(
      countries[stat.iso].series[stat.metric].find((p) => p[0] === stat.year),
      [stat.year, stat.value],
    )
    assert.equal(indicatorMap[stat.metric].unit, stat.unit)
    assert.equal(indicatorMap[stat.metric].url, stat.url)
    const { facts } = JSON.parse(content('../../../src/data/chains/' + context.chain + '.json')) as {
      facts: { id: string; quote: string; source: typeof context.source }[]
    }
    const record = facts.find((f) => f.id === context.key)!
    assert.equal(context.quote, record.quote)
    assert.deepEqual(context.source, record.source)
  }
  assert.equal(createHash('sha256').update(await GET().text()).digest('hex'),'b6c9667f81778ae76615160f9cece33fc0334ea918d387111ddaea6f72e8b619')
  const audit = await GET().json()
  assert.equal(audit.files.length, 16)
  for (const file of audit.files) assert.equal(createHash('sha256').update(file.text).digest('hex'), file.sha256)
})

test('the globe and a source link revisit the displayed event, the country selector looks ahead', () => {
  const { stories, reports } = loadEdition()
  const { frames, byPlace } = compile({ film: 1, stories })
  const { sources } = newspaper({ film: 1, reports, frames })[2029 - first]
  const pin = { iso: 'UKR', year: 2029, appearances: byPlace.get('UKR')! }
  assert.equal(locationStory({ ...pin, displayed: sources })?.year, 2027)
  assert.equal(locationStory({ ...pin, displayed: [] })?.year, 2057)
})

test('country links drop the visitor into the first actual event and preserve explicit year choices', () => {
  const edition = loadEdition()
  for (const film of [1, 128, 256]) {
    const { byPlace } = compile({ film, stories: edition.stories })
    for (const [country, lines] of byPlace) {
      const search = '?country=' + country
      const mark = arrival({ edition, search, draw: film })
      assert.equal(mark.year, lines[0].year)
      assert.equal(mark.thread, lines[0].thread)
      assert.equal(arrival({ edition, search: search + '&year=2037', draw: film }).year, 2037)
    }
  }
})
