import { test } from 'node:test'
import assert from 'node:assert/strict'
import { records } from '../src/model/relations/files.ts'
import {
  tally,
  decisions,
  sharedRolls,
  pairedSeries,
  stocks,
  twoWay,
  topics,
  tradePacts,
  tradeFilters,
  pairJourney,
  initialPartner,
  type Goods,
  type Votes,
  type Resolution,
  type Treaties,
} from '../src/model/relations/pairs.ts'
import { diplomacy, EU, NATO } from '../src/data/atlas/relations/diplomacy.ts'
import type { History } from '../src/model/relations/conflict.ts'
import type { StockProfile } from '../src/model/society/migration.ts'
import { GET as getMigration } from '../src/pages/atlas/society/migration/[id].json.ts'
import { GET as getVotes } from '../src/pages/atlas/relations/votes.json.ts'
import { GET as getAgreements } from '../src/pages/atlas/relations/treaties.json.ts'
import { GET as getRoll, getStaticPaths as voteFiles } from '../src/pages/atlas/relations/resolutions/[year].json.ts'
import { GET as getGoods, getStaticPaths as profiles } from '../src/pages/atlas/relations/goods/[id].json.ts'
import trade from '../src/data/atlas/trade.json' with { type: 'json' }

test('Direct stock and reverse-pair links keep the trade context and separate their observation dates', () => {
  const context = {
    id: 'FRA',
    partner: 'DZA',
    year: 2022,
    query: new URLSearchParams(
      'country=FRA&partner=DEU&year=2024&product=2709&flow=imports&stockScope=origins&stockUnit=share&popMetric=age&unlisted=bad',
    ),
  }
  const direct = pairJourney(context)
  assert.equal(direct.year, 2020)
  const stock = new URL(direct.href, 'https://doomanalysis.com')
  assert.equal(stock.hash, '#stocks')
  assert.deepEqual(Object.fromEntries(stock.searchParams), {
    country: 'FRA',
    partner: 'DZA',
    year: '2020',
    referenceYear: '2022',
    product: '2709',
    flow: 'imports',
    scope: 'origins',
    unit: 'share',
    popMetric: 'age',
  })
  const reverse = new URL(pairJourney({ ...context, reverse: true }).href, 'https://doomanalysis.com')
  assert.deepEqual(Object.fromEntries(reverse.searchParams), {
    country: 'DZA',
    partner: 'FRA',
    year: '2022',
    product: '2709',
    flow: 'imports',
    stockScope: 'origins',
    stockUnit: 'share',
    popMetric: 'age',
  })
  const future = pairJourney({ ...context, year: 2026 })
  assert.equal(future.year, 2024)
  assert.match(future.href, /referenceYear=2026/)
  assert.equal(pairJourney({ ...context, year: 1975 }).year, 1990)
})

test('Trade links preserve only a complete HS4 product and known flow', () => {
  assert.equal(tradeFilters({ product: '0101', flow: 'imports' }), '&product=0101&flow=imports')
  assert.equal(tradeFilters({ product: '', flow: 'exports' }), '&flow=exports')
  assert.equal(tradeFilters({ product: '12000', flow: 'total' }), '&flow=total')
  assert.equal(tradeFilters({ product: '12.3', flow: 'imports&country=DEU' }), '')
  assert.equal(tradeFilters({ product: '1234&X', flow: '' }), '')
})

test('A common vote excludes abstentions, non-votes and missing member records independently', () => {
  const counts = tally({ rolls: ['YY', 'YN', 'NY', 'NN', 'YA', 'AA', 'XA', 'XX', '-N', '--'], from: 0, to: 1 })
  assert.deepEqual(counts, { same: 2, opposed: 2, abstention: 2, nonvote: 2, records: 8, comparable: 4, agreement: 50 })
  assert.equal(tally({ rolls: ['AA', 'XA', '-Y'], from: 0, to: 1 }).agreement, null)
  assert.equal(tally({ rolls: ['YN'], from: 0, to: 1 }).agreement, 0)
  assert.equal(tally({ rolls: ['NN'], from: 0, to: -1 }).records, 0)
  assert.equal(tally({ rolls: ['NN'], from: 0, to: 0 }).records, 0)
})

test('Unreleased, omitted and zero observations remain distinguishable for trade and migration', () => {
  const goods: Goods = { flows: { XXX: [2018, 0, 500, null, null, 250, null] }, mirror: [2020] }
  const stock = {
    years: [2010, 2020],
    origins: { XXX: [null, 0] },
    destinations: { XXX: [42, 50] },
  } as unknown as StockProfile
  assert.deepEqual(twoWay({ goods, partner: 'XXX', year: 2017 }), { inbound: null, outbound: null, mirror: false })
  assert.deepEqual(twoWay({ goods, partner: 'XXX', year: 2018 }), { inbound: 500, outbound: 0, mirror: false })
  assert.deepEqual(twoWay({ goods, partner: 'XXX', year: 2019 }), { inbound: null, outbound: null, mirror: false })
  assert.deepEqual(twoWay({ goods, partner: 'XXX', year: 2020 }), { inbound: null, outbound: 250, mirror: true })
  assert.deepEqual(twoWay({ goods, partner: 'YYY', year: 2024 }), { inbound: null, outbound: null, mirror: false })
  assert.deepEqual(stocks({ book: stock, partner: 'XXX', year: 2020 }), { abroad: 50, residents: 0 })
  assert.deepEqual(stocks({ book: stock, partner: 'XXX', year: 2018 }), { abroad: null, residents: null })
  assert.equal(initialPartner({ id: 'FRA', requested: 'FRA', available: ['FRA', 'DEU'], goods }), 'DEU')
  assert.equal(initialPartner({ id: 'FRA', requested: 'DZA', available: ['FRA', 'DEU', 'DZA'], goods }), 'DZA')
})

const votes: Votes = await getVotes().json()
const treaties: Treaties = await getAgreements().json()
const files = profiles()
const archives = records<History>('history')

test('Static endpoints deliver all 221 IMF files and match the Economy atlas for every direction in 2025', () => {
  assert.equal(files.length, 221)
  const reporters = trade as Record<
    string,
    { basis: string; imports: Record<string, number>; exports: Record<string, number> }
  >
  let values = 0,
    observed = 0
  for (const {
    params: { id },
    props: { entry: goods },
  } of files) {
    for (const peer of files) {
      const partner = peer.params.id
      const { inbound, outbound, mirror } = twoWay({ goods, partner, year: 2025 })
      assert.equal(inbound, reporters[id]?.imports[partner] ?? null)
      assert.equal(outbound, reporters[id]?.exports[partner] ?? null)
      assert.equal(mirror, reporters[id]?.basis === 'mirror')
    }
    for (const line of Object.values(goods.flows)) {
      assert.equal(line.length % 2, 1)
      assert.ok(line[0] >= 1948 && line[0] + (line.length - 3) / 2 <= 2025)
      for (let i = 1; i < line.length; i++) {
        const n = line[i]
        if (n == null) continue
        assert.ok(Number.isSafeInteger(n) && n >= 0)
        values++
        if (!goods.mirror.includes(line[0] + Math.floor((i - 1) / 2))) observed++
      }
    }
  }
  assert.equal(observed, 2129295)
  assert.equal(values, 2198791)
})

test('All 5,730 UN decisions line up with the year-specific linked register', async () => {
  assert.equal(votes.members.length, 193)
  assert.equal(votes.years[1964], undefined)
  const full = voteFiles()
  let rows = 0
  for (const file of full) {
    const y = Number(file.params.year)
    const register: Resolution[] = await getRoll(file).json()
    assert.equal(register.length, votes.years[y].length)
    for (const [i, [id, date, symbol, title]] of register.entries()) {
      assert.equal(Number(date.slice(0, 4)), y)
      assert.ok(id && symbol && title)
      assert.match(votes.years[y][i], /^[YNAX-]{193}$/)
    }
    rows += register.length
  }
  assert.equal(rows, 5730)
  const year = full.find((f) => f.params.year === '2024')!
  const list = decisions({
    metadata: year.props.rows,
    rolls: votes.years[2024],
    from: votes.members.indexOf('FRA'),
    to: votes.members.indexOf('DEU'),
  })
  assert.equal(list.length, 95)
  assert.equal(list.filter((r) => r.category === 'opposed').length, 2)
  assert.equal(list.filter((r) => r.category === 'nonvote').length, 1)
  assert.ok(list.some((r) => r.id === 4068137 && r.symbol === 'A/RES/79/82'))
})

test('A common agenda uses original resolution indices and never treats a missing country as a no', () => {
  const rolls = ['-YY', 'YYY', 'AAA', 'NYN', 'YYN', 'YYX', 'NYY', 'NXN', 'YY-', 'YYA']
  const metadata = rolls.map((_, i): Resolution => [i, '2024-12-01', String(i), 'Placeholder', 0])
  const list = decisions({ metadata, rolls, from: 0, to: 1 })
  assert.equal(list.length, 9)
  const joint = sharedRolls({ list, rolls, third: 2 })
  assert.deepEqual(
    joint.aligned.map((r) => [r.id, r.alignment, r.c]),
    [
      [1, 'both', 'Y'],
      [3, 'other', 'N'],
      [4, 'partner', 'N'],
      [6, 'neither', 'Y'],
    ],
  )
  assert.deepEqual(joint.counts, { all: 4, both: 1, partner: 1, other: 1, neither: 1 })
  assert.equal(sharedRolls({ list, rolls, third: -1 }).counts.all, 0)
})

test('All three members decide the same 58 resolutions for France, Germany and Algeria in 2024', () => {
  const metadata = voteFiles().find((f) => f.params.year === '2024')!.props.rows
  const rolls = votes.years[2024]
  const [from, de, dz] = ['FRA', 'DEU', 'DZA'].map((k) => votes.members.indexOf(k))
  function compare({ to, third }: { to: number; third: number }) {
    const value = tally({ rolls, from, to })
    const list = decisions({ metadata, rolls, from, to })
    const joint = sharedRolls({ list, rolls, third })
    return {
      results: [value.same, value.comparable, joint.withPartner, joint.withOther, joint.counts.all],
      ids: joint.aligned.map((r) => r.id),
    }
  }
  const first = compare({ to: de, third: dz }),
    second = compare({ to: dz, third: de })
  assert.deepEqual(first.results, [68, 70, 56, 33, 58])
  assert.deepEqual(second.results, [36, 64, 33, 56, 58])
  assert.deepEqual(first.ids, second.ids)
  assert.equal(new Set(first.ids).size, 58)
})

test('France, Germany and Algeria retain the same units on independent annual timelines', async () => {
  const id = 'FRA'
  const goods: Goods = await getGoods(files.find((f) => f.params.id === id)!).json()
  const stock: StockProfile = await getMigration({ params: { id } }).json()
  const base = { goods, id, votes, history: archives.FRA, treaties, stock }
  const de = pairedSeries({ ...base, partner: 'DEU' })
  const germany = de.observations.find((r) => r.year === 2024)!
  assert.deepEqual([germany.outbound, germany.inbound], [83587652976, 115834859431])
  assert.deepEqual([germany.residents, germany.abroad], [189761, 155932])
  assert.deepEqual(
    [germany.decisions.same, germany.decisions.opposed, germany.decisions.abstention, germany.decisions.nonvote],
    [68, 2, 24, 1],
  )
  assert.equal(de.observations.find((r) => r.year === 1989)!.decisions.records, 0)
  assert.equal(de.observations.find((r) => r.year === 2025)!.residents, null)
  assert.ok(de.campaigns.some((c) => c.role === 'Same side'))
  assert.deepEqual(de.observations.find((r) => r.year === 2014)!.sides, { same: 3, opposite: 0, territory: 0 })
  assert.ok(de.observations.every((r) => r.sides.opposite === 0))
  const dz = pairedSeries({ ...base, partner: 'DZA' })
  const algeria = dz.observations.find((r) => r.year === 2024)!
  assert.deepEqual([algeria.outbound, algeria.inbound], [5175371941, 6716428281])
  assert.deepEqual([algeria.residents, algeria.abroad], [1405235, 563])
  assert.deepEqual([algeria.decisions.same, algeria.decisions.opposed, algeria.decisions.abstention], [36, 28, 31])
  const colony = dz.observations.find((r) => r.year === 1957)!
  assert.deepEqual(colony.sides, { same: 0, opposite: 0, territory: 2 })
  const ua = pairedSeries({ ...base, id: 'UKR', partner: 'RUS', history: archives.UKR })
  assert.ok(ua.observations.find((r) => r.year === 2022)!.sides.opposite > 0)
  assert.ok(colony.campaigns.some((r) => r.role === 'Territory at issue' && r.second === 'FLN'))
  assert.equal(colony.decisions.records, 0)
  assert.equal(dz.observations.at(-1)?.outbound, null)
})

test('Trade and security commitments retain their own coverage dates and source records', () => {
  assert.equal(topics.length, 52)
  assert.equal(Object.keys(treaties.pairs).length, 5767)
  assert.equal(Object.keys(treaties.agreements).length, 395)
  for (const spans of Object.values(treaties.pairs))
    for (const [id, first, last] of spans) {
      const row = treaties.agreements[id]
      assert.ok(first >= 1958 && last <= 2023 && last >= first)
      assert.ok(row.name && (!row.areas || row.areas.length === 52))
    }
  const pact = tradePacts({ book: treaties, id: 'DZA', partner: 'FRA' })[0]
  assert.deepEqual([pact.key, pact.first, pact.last, pact.goods], [114, 2005, 2023, '2005-09-01'])
  assert.equal(pact.areas.split('1').length - 1, 36)
  assert.equal(NATO.size, 32)
  assert.equal(EU.size, 28)
  const documents = diplomacy({ id: 'DEU', partner: 'FRA' })
  assert.deepEqual(documents, diplomacy({ id: 'FRA', partner: 'DEU' }))
  assert.ok(documents.some((n) => n.year === 1955 && n.label.includes('NATO')))
  assert.ok(documents.some((n) => n.year === 2020 && n.label.includes('Aachen')))
  assert.ok(diplomacy({ id: 'DZA', partner: 'FRA' }).some((n) => n.year === 2024 && n.extra))
  assert.deepEqual(diplomacy({ id: 'DZA', partner: 'GBR' }), [])
})
