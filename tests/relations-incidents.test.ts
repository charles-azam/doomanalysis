import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getStaticPaths, GET } from '../src/pages/atlas/relations/incidents/[batch].json.ts'
import { records } from '../src/model/relations/files.ts'
import { GET as getLebanon } from '../src/pages/atlas/relations/lebanon.json.ts'
import type { LebanonBook } from '../src/model/relations/lebanon.ts'
import { GET as getProtection } from '../src/pages/atlas/society/protection/[id].json.ts'
import type { ProtectionProfile } from '../src/model/society/protection.ts'
import type { Events, Total } from '../src/model/relations/conflict.ts'
import {
  timeWindow,
  dateQuality,
  datesAndDeaths,
  expandIncidents,
  incidentFile,
  withinRecord,
  eventHref,
  parseChoice,
  incidentSelection,
  type YearFile,
  type IncidentFile,
} from '../src/model/relations/incidents.ts'

test('A range over two months counts once with no midpoint or artificial allocation', () => {
  const file: YearFile = {
    actors: [[2, 1, 7, 9, 'A', 'B', 7, 5, 9, 4, 0]],
    regions: ['North'],
    rows: [
      [5, 131, 204, 2, 2, 1, 0, 1, 2, 1, 0, 2, 6],
      [6, 228, 228, 1, 1, 1, 0, 0, 0, 3, 0, 3, 3],
    ],
  }
  const rows = expandIncidents(file)
  const months = datesAndDeaths(rows)
  assert.equal(months[0].total, 7)
  assert.equal(months[1].records, 0)
  assert.equal(months[2].total, 3)
  assert.equal(months[13].total, 4)
  assert.equal(months[13].combined, 1)
  assert.equal(months[13].civil, 1)
  assert.equal(timeWindow(rows[0]), '31 Jan–4 Feb')
  assert.equal(timeWindow({ start: 202, end: 209 }), '2–9 Feb')
  assert.equal(timeWindow(rows[1]), '28 Feb')
  assert.equal(incidentSelection({ rows, filters: { eventMonth: 2 } }).matching[0].id, 6)
  assert.equal(
    incidentSelection({ rows, filters: { eventMonth: 13, eventPair: 1, eventArea: 'North' }, actor: 7 }).matching[0].id,
    5,
  )
  assert.equal(incidentSelection({ rows, filters: { event: 6 }, actor: 8 }).matching.length, 0)
  assert.equal(incidentSelection({ rows, filters: { event: 6, eventMonth: 13 } }).selected, undefined)
  assert.equal(withinRecord(1988), false)
  assert.equal(withinRecord(1989), true)
  assert.equal(withinRecord(2025), true)
  assert.equal(withinRecord(2026), false)
})
const files = getStaticPaths()
test('All mapped GED records reconcile by actor, region, classified deaths, annual bounds and dates', () => {
  const total = records<Record<number, Total>>('deaths')
  const summary = records<Events>('events')
  const places = new Set<string>()
  const ids = new Set<number>()
  let grouped = 0,
    imprecise = 0,
    cross = 0,
    exceptions = 0,
    years = 0
  for (const {
    params: { batch },
    props,
  } of files) {
    const id = batch.slice(0, 3)
    places.add(id)
    for (const [k, file] of Object.entries(props)) {
      years++
      const year = Number(k)
      assert.equal(incidentFile({ id, year }), '/atlas/relations/incidents/' + batch + '.json')
      assert.deepEqual(file.actors, summary[id][year].actors)
      const rows = expandIncidents(file)
      const areas = Array.from(file.regions, () => 0)
      const byPair = new Map(file.actors.map((p) => [p[1], [0, 0, 0, 0, 0]]))
      const month = datesAndDeaths(rows)
      let low = 0,
        high = 0
      for (const r of rows) {
        if (ids.has(r.id)) assert.fail('Duplicated GED record ' + r.id)
        ids.add(r.id)
        if (!r.region || !r.pair || !dateQuality[r.precision] || r.start > r.end)
          assert.fail('Unmatched GED record ' + r.id)
        areas[r.area] += r.best
        low += r.low
        high += r.high
        const accum = byPair.get(r.dyad)!
        accum[0] += r.best
        accum[1] += r.low
        accum[2] += r.high
        accum[3] += r.civil
        accum[4] += r.unknown
        if (r.start !== r.end) imprecise++
        if (r.low > r.best || r.high < r.best) exceptions++
      }
      grouped += month[0].combined
      cross += month[13].records
      assert.equal(
        month[0].total,
        month.slice(1).reduce((sum, m) => sum + m.total, 0),
      )
      const annual = total[id][year]
      assert.deepEqual(
        [month[0].total, low, high, month[0].civil, month[0].unknown],
        [annual[0], annual[1], annual[2], annual[6], annual[7]],
      )
      assert.deepEqual(
        areas,
        summary[id][year].regions.map((r) => r[1]),
      )
      for (const pair of file.actors) assert.deepEqual(byPair.get(pair[1]), pair.slice(6))
    }
  }
  assert.equal(
    years,
    Object.values(summary).reduce((n, c) => n + Object.keys(c).length, 0),
  )
  assert.deepEqual(
    [files.length, places.size, years, ids.size, grouped, imprecise, cross, exceptions],
    [701, 126, 2153, 416612, 30488, 59665, 7147, 5070],
  )
})
test('Qana is traceable from the UN record to the correct UCDP event, distinct from other attacks that day', async () => {
  const country = 'LBN',
    year = 1996
  const route = files.find((r) => r.params.batch === 'LBN-1995')!
  const response = GET(route)
  const entry: IncidentFile = await response.json()
  const rows = expandIncidents(entry[year])
  const query = eventHref({ study: true, id: country, year, actor: 'israel', event: 177503, eventMonth: 4 })
  const url = new URL(query, 'https://doomanalysis.com')
  assert.equal(url.pathname, '/societies/lebanon/')
  assert.equal(url.hash, '#incidents')
  assert.equal(url.searchParams.get('actor'), 'israel')
  const {
    matching,
    selected: r,
    months,
  } = incidentSelection({ rows, filters: parseChoice(url.searchParams), actor: 121 })
  assert.equal(r!.id, 177503)
  assert.equal(timeWindow(r!), '18 Apr')
  assert.equal(r!.dyad, 950)
  assert.equal(r!.pair[0], 3)
  assert.equal(r!.region, 'South Lebanon province')
  assert.deepEqual([r!.best, r!.civil, r!.low, r!.high], [102, 102, 102, 102])
  assert.ok(matching.some((x) => x.id === 178705 && x.region !== r!.region && x.start === 418))
  assert.equal(months[4].total, 144)
  assert.equal(
    incidentSelection({ rows, filters: { eventPair: 950, eventArea: r!.region }, actor: 366 }).matching.length,
    0,
  )
  const external = new URL(
    eventHref({ id: 'FRA', year, actor: 'israel', study: true, eventArea: 'A & B', measure: 'civil' }),
    'https://doomanalysis.com',
  )
  assert.equal(external.pathname, '/societies/conflict/')
  assert.equal(external.searchParams.get('actor'), null)
  assert.equal(external.searchParams.get('measure'), 'civil')
  assert.equal(parseChoice(external.searchParams).eventArea, 'A & B')
  assert.equal(parseChoice(new URLSearchParams('eventMonth=14&event=123x')).event, undefined)
  assert.equal(parseChoice(new URLSearchParams('eventMonth=14&event=123x')).eventMonth, undefined)
})

test('The Lebanese chronology links its named parties to the correct year, dyad and death figures', async () => {
  const data: LebanonBook = await getLebanon().json()
  const annual = Object.assign(
    {},
    ...files.filter((f) => f.params.batch.startsWith('LBN-')).map((f) => f.props),
  ) as IncidentFile
  assert.deepEqual(
    data.eventYears.map(Number).sort((a, b) => a - b),
    Object.keys(annual).map(Number),
  )
  const rows = Object.values(annual).flatMap(expandIncidents)
  const [summary] = datesAndDeaths(rows)
  assert.deepEqual(
    [summary.records, summary.total, summary.civil, summary.unknown, summary.combined],
    [2598, 11268, 2422, 4830, 54],
  )
  let n = 0
  for (const r of Object.values(data.ties).flat()) {
    if (r.event) {
      assert.equal(r.event, 177503)
      assert.equal(r.year, 1996)
      assert.equal(r.kind, 'Shelling')
      assert.equal(r.source.label, 'S/1996/337 · p. 1')
      assert.ok(annual[r.year].rows.some((x) => x[0] === r.event))
    }
    for (const detail of r.details ?? []) {
      n++
      const link = new URL(
        eventHref({ id: 'LBN', year: detail.year, actor: r.from, eventPair: r.eventPair, study: true }),
        'https://doomanalysis.com',
      )
      const hit = incidentSelection({
        rows: expandIncidents(annual[detail.year]),
        filters: parseChoice(link.searchParams),
        actor: data.actorIds[r.from],
      })
      assert.equal(hit.months[0].total, detail.best)
      assert.ok(hit.matching.length)
      for (const event of hit.matching) {
        assert.equal(event.pair[3], data.actorIds[r.to])
        assert.equal(event.dyad, r.eventPair)
      }
    }
  }
  assert.equal(n, 97)
})
test('Earlier positive UNHCR records match the migration chapter and missing years remain blank', async () => {
  const data: LebanonBook = await getLebanon().json()
  const protection: ProtectionProfile = await getProtection({ params: { id: 'LBN' } }).json()
  const observations = protection.origins.SYR.filter(([year]) => year >= 1975 && year <= 2025)
  assert.equal(observations.length, 29)
  assert.deepEqual(data.refugees, Object.fromEntries(observations.map(([year, n]) => [year, n])))
  assert.equal(data.refugees[1979], 500)
  assert.equal(data.refugees[1987], undefined)
  assert.equal(data.refugees[2011], 124)
})
