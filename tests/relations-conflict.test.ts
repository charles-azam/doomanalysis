import { test } from 'node:test'
import assert from 'node:assert/strict'
import { records } from '../src/model/relations/files.ts'
import {
  deathScale,
  deathValue,
  rangeLabel,
  pairRole,
  directAid,
  spans,
  groupYears,
  aidGroups,
  archiveHref,
  supportId,
  aidKinds,
  type Campaign,
  type History,
  type Total,
  type Events,
  type Support,
} from '../src/model/relations/conflict.ts'

test('No deaths, missing coverage and unavailable denominators are distinct observations', () => {
  const row: Total = [0, 0, 0, 0, 0, 0, 0, 0, null]
  assert.equal(deathValue({ key: 'deaths', row }), 0)
  assert.equal(deathValue({ key: 'deaths' }), undefined)
  assert.equal(deathValue({ key: 'rate', row }), undefined)
  row[8] = 1000
  assert.equal(deathValue({ key: 'rate', row }), 0)
  row[0] = 4
  assert.equal(deathValue({ key: 'rate', row }), 400)
  assert.equal(rangeLabel({ best: 10, low: 12, high: 11 }), 'Low 12 · high 11¹')
})

test('A place in dispute is distinct from a participant or an opponent', () => {
  const row: Campaign = {
    year: 1957,
    id: 10,
    conflict: 3,
    type: 1,
    first: 'A',
    second: 'X',
    aIds: [1],
    bIds: [2],
    a: ['AAA'],
    b: [],
    aTroops: ['CCC'],
    bTroops: ['DDD'],
    location: 'B',
    geo: ['BBB'],
    subject: 'B',
    intensity: 1,
  }
  const role = (partner: string) => pairRole({ row, id: 'AAA', partner })
  assert.equal(role('BBB'), 'Territory at issue')
  assert.equal(role('CCC'), 'Same side')
  assert.equal(role('DDD'), 'Opposite sides')
  assert.equal(role('EEE'), undefined)
  row.b = ['BBB']
  assert.equal(role('BBB'), 'Opposing primary parties')
  const aid = { source: 'AAA', targets: ['CCC'] } as Support
  assert.equal(directAid({ row: aid, id: 'CCC', partner: 'AAA' }), true)
  assert.equal(directAid({ row: aid, id: 'BBB', partner: 'AAA' }), false)
})

test('Campaign display preserves gaps, sorts by the last documented year and avoids interpolation', () => {
  assert.equal(spans([1992, 1990, 1990, 1989, 2005]), '1989–1990, 1992, 2005')
  const grouped = groupYears({
    rows: [
      { key: 'a', year: 1990 },
      { key: 'b', year: 2000 },
      { key: 'a', year: 2001 },
    ],
    key: (r) => r.key,
  })
  assert.equal(grouped[0].row.year, 2001)
  assert.equal(spans(grouped[0].years), '1990, 2001')
})

const totals = records<Record<number, Total>>('deaths')
const events = records<Events>('events')
const history = records<History>('history')

test('Annual source IDs stay with their own year across gaps, missing steps and reverse pair links', () => {
  let groups = 0,
    annual = 0
  for (const [id, file] of Object.entries(history)) {
    for (const row of aidGroups(file.support)) {
      if (row.records.length > 1) groups++
      let earlier = 0
      for (const record of row.records) {
        annual++
        assert.ok(record.year > earlier)
        earlier = record.year
        const url = new URL(archiveHref({ id, year: record.year, support: record.id }), 'https://doomanalysis.com')
        assert.equal(url.hash, '#records')
        assert.equal(url.searchParams.get('country'), id)
        assert.equal(Number(url.searchParams.get('records')), record.year)
        assert.equal(url.searchParams.get('year'), record.year >= 1989 ? String(record.year) : null)
        assert.equal(supportId(url.searchParams.get('find')!), record.id)
      }
      assert.equal(row.row.year, earlier)
    }
  }
  assert.deepEqual([annual, groups], [15581, 2824])
  assert.equal(supportId('ESD 1588 aircraft'), undefined)
  assert.equal(supportId('  esd 1588 '), 1588)
  assert.equal(supportId('1588'), undefined)
})

test('UCDP 26.1 — every displayed death total reconciles with the event pairs, regions and categories', () => {
  assert.equal(Object.keys(events).length, 221)
  const exceptions: string[] = []
  for (const [id, entry] of Object.entries(events)) {
    for (const [yr, total] of Object.entries(totals[id] ?? {})) {
      const y = Number(yr),
        detail = entry[y]
      const [best, low, high, state, nonstate, one, civil, unknown] = total
      assert.equal(state + nonstate + one, best)
      assert.ok(civil + unknown <= best)
      if (low > best || high < best) exceptions.push(id + ' ' + yr)
      assert.equal(detail?.regions.reduce((sum, [, n]) => sum + n, 0) ?? 0, best)
      for (const [i, target] of [
        [6, best],
        [7, low],
        [8, high],
        [9, civil],
        [10, unknown],
      ] as const) {
        assert.equal(detail?.actors.reduce((sum, row) => sum + row[i], 0) ?? 0, target)
      }
    }
  }
  assert.deepEqual(exceptions.sort(), ['ARM 2022', 'ERI 1998', 'RUS 2024', 'RUS 2025'])
  assert.deepEqual(totals.LBN[2025].slice(0, 8), [347, 347, 349, 347, 0, 0, 35, 147])
  assert.equal(totals.FRA[2025][0], 0)
  assert.equal(events.FRA[2015].actors.find((row) => row[0] === 3)?.[6], 130)
})

test('UCDP 26.1 — territory splits, predecessor states and world estimates', () => {
  assert.equal(Object.keys(totals.WLD).length, 37)
  assert.equal(Object.values(totals).filter((t) => t[2025]).length - 2, 197)
  assert.equal(totals.WLD[2025][0], 245464)
  assert.equal(totals.RUS[1991], undefined)
  assert.equal(totals.SRB[2006], undefined)
  assert.equal(totals.DEU[1990], undefined)
  assert.equal(totals.PSE[2024][0], 21543)
  assert.equal(totals.ISR[2024][0], 71)
  assert.equal(totals.GW666[2024][0] - totals.ISR[2024][0] - totals.PSE[2024][0], 8)
  for (const y of [2024, 2025]) {
    const all = Object.entries(totals).filter(([id]) => !['ISR', 'PSE', 'WLD'].includes(id))
    for (const key of [0, 1, 2, 3, 4, 5, 6, 7] as const)
      assert.equal(
        all.reduce((sum, [, v]) => sum + v[y][key], 0),
        totals.WLD[y][key],
      )
    assert.equal(totals.ISR[y][8], null)
    assert.equal(totals.PSE[y][8], null)
  }
})

test('Country archives retain the 1946–2025 dyad scope, the earlier support cutoff and dated agreements', () => {
  assert.equal(Object.keys(history).length, 221)
  const campaigns = new Set<string>(),
    support = new Set<number>(),
    treaties = new Set<number>()
  for (const archive of Object.values(history)) {
    for (const row of archive.campaigns) {
      assert.ok(row.year >= 1946 && row.year <= 2025)
      campaigns.add(row.year + '-' + row.id)
    }
    for (const row of archive.support) {
      assert.ok(row.year >= 1975 && row.year <= 2017)
      assert.ok([...row.kinds].every((k) => aidKinds[k]))
      support.add(row.id)
    }
    for (const row of archive.treaties) {
      assert.ok(row.date >= '1975-01-01' && row.date <= '2021-12-31')
      assert.ok(!row.text || row.text.startsWith('https://ucdp.uu.se/'))
      treaties.add(row.id)
    }
  }
  // Records indexed by at least one atlas place. Historical-only entries are never reassigned.
  assert.deepEqual([campaigns.size, support.size, treaties.size], [3480, 8187, 371])
  assert.equal(history.LBN.treaties[0].date, '1990-04-28')
  const fln = history.FRA.campaigns.filter((row) => row.id === 497)
  assert.equal(spans(fln.map((row) => row.year)), '1954–1962')
  assert.ok(fln.every((row) => pairRole({ id: 'FRA', partner: 'DZA', row }) === 'Territory at issue'))
  assert.ok(history.FRA.campaigns.some((row) => pairRole({ id: 'FRA', partner: 'DEU', row }) === 'Same side'))
})
test('Static routes deliver a map and a separately addressable archive for each atlas place', async () => {
  const { GET: map } = await import('../src/pages/atlas/relations/deaths.json.ts')
  const { GET: place, getStaticPaths } = await import('../src/pages/atlas/relations/conflict/[id].json.ts')
  const paths = getStaticPaths()
  assert.equal(new Set(paths.map((p) => p.params.id)).size, 221)
  const lebanon = paths.find((p) => p.params.id === 'LBN')
  assert.ok(lebanon)
  const local = await place(lebanon).json()
  const geo = await map().json()
  assert.equal(geo.LBN[2025][0], 347)
  assert.equal(local.events[2025].actors[0][5], 'Hezbollah')
  assert.equal(local.treaties[0].name, 'The Taif Agreement')
})
test('Fixed log map keys separate zero, missing, small and extreme counts for every year', () => {
  const counts = deathScale({ rate: false }),
    rates = deathScale({ rate: true })
  for (const scale of [counts, rates]) {
    assert.notEqual(scale.shade(0), scale.shade(undefined))
    assert.equal(scale.position(0), 0)
    assert.equal(scale.ticks.at(-1)?.at, 1)
    for (const [index, tick] of scale.ticks.entries()) {
      assert.equal(scale.position(tick.value), tick.at)
      if (index) assert.ok(tick.at - scale.ticks[index - 1].at > 0.12)
    }
  }
  assert.ok(counts.position(1000) > 0.49)
  assert.ok(counts.position(1000) - counts.position(10) > 0.3)
  assert.equal(counts.ticks.map((t) => t.label).join(','), '0,10,100,1K,10K,100K,1M')
  assert.equal(rates.ticks.map((t) => t.label).join(','), '0,0.1,1,10,100,500')
  for (const [id, byYear] of Object.entries(totals)) {
    if (id === 'WLD' || id === 'GW666') continue
    for (const row of Object.values(byYear)) {
      assert.ok(counts.position(row[0]) < 1)
      assert.ok(rates.position(deathValue({ row, key: 'rate' }) ?? 0) < 1)
    }
  }
})
