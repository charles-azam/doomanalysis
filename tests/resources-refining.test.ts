import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { type Chapter, type MineralMarkets } from '../src/model/resources/minerals.ts'
import {
  productionLeader,
  processing,
  processingLabels,
  copperRefinery,
  refiningSource,
  stageLink,
  type ProcessKey,
} from '../src/model/resources/refining.ts'

function find(key: ProcessKey) {
  const row = processing.find((item) => item.key === key)
  assert.ok(row)
  return row
}

test('Mine rankings exclude residual groups and never fill withheld or unmatched tonnages', () => {
  const chapter: Chapter = {
    page: 0,
    rows: {
      WLD: { mine: 100, mine24: 100 },
      OTH: { mine: 62 },
      AUS: { mine: 21 },
      BRA: { mine: 17, mine24: 70 },
      CHN: { mine: 'withheld' },
      ARG: { mine: 0 },
      USA: { mine: 28 },
    },
  }
  assert.deepEqual(productionLeader({ chapter, mineral: 'cobalt' }), { id: 'USA', share: 28, tonnes: 28, world: 100 })
  assert.deepEqual(productionLeader({ chapter, mineral: 'lithium' }), { id: 'AUS', share: 21, tonnes: 21, world: 100 })
  chapter.rows.WLD.mine = 'unknown'
  assert.equal(productionLeader({ chapter, mineral: 'cobalt' }), undefined)
})

test('All 7 mines use the 2025 USGS world estimate, with the original 2023 and 2025 refining shares', () => {
  assert.deepEqual(processing.map((r) => r.key).sort(), Object.keys(processingLabels).sort())
  const records: Record<ProcessKey, [string, number, number, string, number, number]> = {
    copper: ['CHL', 5300000, 23000000, 'CHN', 44, 47],
    nickel: ['IDN', 2600000, 3900000, 'IDN', 41, 45],
    lithium: ['AUS', 92000, 290000, 'CHN', 66, 74],
    cobalt: ['COD', 230000, 310000, 'CHN', 80, 76],
    manganese: ['ZAF', 7600000, 20000000, 'CHN', 92, 96],
    graphite: ['CHN', 1400000, 1800000, 'CHN', 95, 94],
    'rare-earths': ['CHN', 270000, 390000, 'CHN', 91, 85],
  }
  for (const row of processing) {
    const [id, tonnes, world, processor, prior, now] = records[row.key]
    assert.deepEqual(row.mine, { id, tonnes, world, share: (100 * tonnes) / world })
    assert.deepEqual(row.refiner, { id: processor, share: now })
    assert.equal(row.prior, prior)
    assert.equal(row.change, now - prior)
    assert.match(row.source, /mcs2026.pdf#page=\d+$/)
  }
})

test('Published shares stay at 97–101% with European, residual and undisclosed entries unallocated', () => {
  const totals = Object.fromEntries(processing.map((row) => [row.key, row.coverage]))
  assert.deepEqual(totals, {
    copper: 101,
    nickel: 97,
    lithium: 100,
    cobalt: 99,
    graphite: 100,
    manganese: 100,
    'rare-earths': 100,
  })
  assert.ok(!find('cobalt').shares.some((row) => row.id === 'COD'))
  assert.deepEqual(find('manganese').shares, [
    { id: 'CHN', share: 96 },
    { id: 'Europe', share: 3 },
    { id: 'Others', share: 1 },
  ])
  assert.equal(find('copper').shares.find((row) => row.id === 'CHL')?.share, 6)
  assert.equal(find('lithium').shares.find((row) => row.id === 'CHL')?.share, 16)
  assert.match(find('lithium').ore, /excluding US/)
  assert.match(find('graphite').ore, /natural/)
  assert.match(find('graphite').product, /Battery-grade/)
  assert.match(find('rare-earths').product, /Magnet/)
})

test('Only five products have a separately checked global market size and IEA copper remains distinct from USGS', () => {
  const market = Object.fromEntries(processing.filter((row) => row.market != null).map((row) => [row.key, row.market]))
  assert.deepEqual(market, { copper: 345.5, cobalt: 13.93, nickel: 60.22, lithium: 28.85, 'rare-earths': 6.4 })
  assert.equal(copperRefinery.metric, 14e6)
  assert.equal(copperRefinery.world, 29e6)
  assert.equal(copperRefinery.share?.toFixed(1), '48.3')
  assert.equal(find('copper').refiner.share, 47)
  assert.equal(find('copper').source, refiningSource.copper)
  assert.notEqual(refiningSource.shares, refiningSource.market)
})

test('Mine links preserve product and date. Each processing leader has product trade data', () => {
  const ledgers = JSON.parse(
    gunzipSync(readFileSync('src/data/atlas/resources/mineral-trade.json.gz')).toString(),
  ) as Record<string, MineralMarkets>
  const goods = JSON.parse(readFileSync('src/data/atlas/resources/mineral-goods.json', 'utf8')) as Record<
    string,
    Record<string, string>
  >
  for (const { key, mine, refiner } of processing) {
    const map = new URL(stageLink({ id: mine.id, key, view: 'mine' }), 'https://doomanalysis.com')
    assert.deepEqual(Object.fromEntries(map.searchParams), {
      country: mine.id,
      mineral: key,
      period: '2025',
      measure: 'mine',
    })
    assert.equal(map.hash, '#mineral-map')
    const trade = new URL(stageLink({ id: refiner.id, key, view: 'trade' }), map)
    assert.equal(trade.searchParams.get('country'), refiner.id)
    assert.equal(trade.searchParams.get('mineral'), key)
    assert.equal(trade.hash, '#mineral-trade')
    assert.ok(Object.keys(goods[key]).some((hs) => ledgers[refiner.id][hs]))
  }
})
