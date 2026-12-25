import assert from 'node:assert/strict'
import test from 'node:test'
import observations from '../src/data/atlas/observations.json' with { type: 'json' }
import data from '../src/data/century/leaving.json' with { type: 'json' }
import { changePlace } from '../src/model/atlas-sections.ts'
import { leavingScale, leavingView, steps, type LeavingFile } from '../src/model/society/leaving.ts'

const file = data as LeavingFile
const hands = new Set(['state', 'group', 'relatives', 'others'])
const directions = new Set(['lighter', 'harsher', 'both'])

function sentence({ text }: { text: string }): boolean {
  return text.trim() === text && /^[\p{Lu}\d“]/u.test(text) && /[.?”]$/.test(text)
}

test('Every country has a known step, a penalty sentence and sources, and cites only the sources it lists', () => {
  const known = new Set(observations.rows.map(({ id }) => id))
  assert.deepEqual(file.steps.map(({ id }) => id), [...steps])
  assert.equal(new Set(file.countries.map(({ iso3 }) => iso3)).size, file.countries.length)

  for (const country of file.countries) {
    const { iso3, law, penalty, sources, cases, change, protection, survey, life } = country
    assert.ok(known.has(iso3), `${iso3} is not a country of the atlas`)
    assert.ok(steps.includes(law), `${iso3}: ${law}`)
    assert.ok(sentence({ text: penalty }), `${iso3} has no penalty sentence`)
    assert.ok(sources.length > 0, `${iso3} has no source`)
    for (const { name, url } of sources) assert.ok(name !== '' && new URL(url).protocol === 'https:', `${iso3}: ${url}`)

    const urls = new Set(sources.map(({ url }) => url))
    assert.equal(urls.size, sources.length, `${iso3} lists a source twice`)
    const told = [...cases, ...life, ...(change ? [change] : []), ...(protection ? [protection] : [])]
    for (const { text, source } of told) {
      assert.ok(sentence({ text: text }), `${iso3}: ${text}`)
      assert.ok(urls.has(source), `${iso3} does not list ${source}`)
    }
    for (const { year, by } of cases) assert.ok(year >= 2011 && year <= 2026 && hands.has(by), `${iso3}: ${year}, ${by}`)
    if (change) assert.ok(change.year <= 2026 && directions.has(change.direction), iso3)
    assert.ok(life.length <= 3, `${iso3} has ${life.length} sentences for a life`)

    if (survey) {
      assert.ok(survey.share >= 0 && survey.share <= 100 && urls.has(survey.source), iso3)
      // People who want both sharia and this penalty are some of all who favour the penalty.
      if (survey.wantSharia != null && survey.amongThem != null)
        assert.ok((survey.wantSharia * survey.amongThem) / 100 <= survey.share + 1, iso3)
    }
  }
  // These states punish having or taking up a religion, so they never stand among those that punish leaving one.
  const practising = file.countries.filter(({ law }) => law === 'practising').map(({ iso3 }) => iso3)
  assert.deepEqual(practising.sort(), ['CHN', 'ERI', 'LAO', 'PRK', 'VNM'])
  // An entry has more to say than that one review found no law.
  for (const { iso3, law, life, sources } of file.countries)
    if (law === 'none') assert.ok(life.length + sources.length > 1 && sources.some(({ url }) => url !== file.unlisted.source.url), iso3)
  const lives = file.countries.flatMap(({ life }) => life.map(({ text }) => text))
  assert.ok(lives.every((text) => !/\b(I|we)\b/.test(text)))
})

test('The note on texts and law has five sourced sentences', () => {
  assert.equal(file.text.length, 5)
  for (const { text, sources } of file.text) assert.ok(sentence({ text: text }) && sources.length > 0, text)
})

test('The section gets one colour a step and its count, without the sentences kept for lives', () => {
  const view = leavingView({ file: file })
  assert.equal(new Set(steps.map((_, at) => leavingScale.shade(at))).size, steps.length)
  assert.equal(view.steps.reduce((sum, { count }) => sum + count, 0), file.countries.length)
  assert.ok(!JSON.stringify(view).includes('"life"'))

  const url = new URL('https://doomanalysis.com/societies/communities/?country=FRA#leaving')
  assert.equal(changePlace({ url: url, id: 'IRN' }).hash, '#leaving')
})
