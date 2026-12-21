import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GET, getStaticPaths } from '../src/pages/atlas/relations/missions/[id].json.ts'
import {
  diplomaticPosts,
  missionHistory,
  networkCategory,
  networkScale,
  postColor,
  rankDetail,
  rankTitle,
  type Missions,
} from '../src/model/relations/missions.ts'
import { missingColor } from '../src/model/map-scale.ts'

test('Interrupted, one-sided and absent entries stay distinct across gaps', () => {
  const missions: Missions = {
    sent: {
      B: [
        [1970, 1971, 6, 1],
        [1973, 1975, 6, 1],
        [1976, 1976, 6, 3],
      ],
    },
    received: { B: [[1974, 1978, 4, 1]] },
  }
  const periods = missionHistory({ missions, partner: 'B' })
  assert.deepEqual(
    periods.map((p) => [p.first, p.last, networkCategory(p)]),
    [
      [1970, 1971, 1],
      [1973, 1973, 1],
      [1974, 1975, 0],
      [1976, 1976, 3],
      [1977, 1978, 2],
    ],
  )
  const absent = diplomaticPosts({ missions, partner: 'B', year: 1972 })
  assert.equal(networkScale.shade(networkCategory(absent)), missingColor)
  const colors = new Set(periods.map((p) => networkScale.shade(networkCategory(p))))
  assert.equal(colors.size, 4)
  assert.ok(!colors.has(missingColor))
  assert.notEqual(postColor(periods[0].sent!), postColor(periods[3].sent!))
  assert.equal(rankTitle(periods[3].sent), 'Interruption')
  assert.equal(rankTitle([1970, 1971, 1, 1]), 'Unknown rank')
  assert.match(rankDetail([1970, 1971, 5, 2]), /multiple accreditation/)
})

const files = getStaticPaths()
const posts = Object.fromEntries(files.map(({ params, props }) => [params.id, props.entry]))
test('All 441,589 country-directed listings agree with the recipient endpoint', () => {
  assert.equal(files.length, 221)
  assert.equal(Object.values(posts).filter((p) => Object.keys(p.sent).length).length, 197)
  let rows = 0,
    directions = 0,
    interruptions = 0,
    recent = 0
  for (const [sender, entries] of Object.entries(posts)) {
    for (const [dest, periods] of Object.entries(entries.sent)) {
      assert.notEqual(sender, dest)
      assert.deepEqual(posts[dest].received[sender], periods)
      directions++
      let previous = 1959
      for (const [first, last, rank, focus] of periods) {
        assert.ok(previous < first && first <= last && last <= 2025)
        assert.ok(rank >= 1 && rank <= 6 && focus >= 1 && focus <= 3)
        const n = last - first + 1
        rows += n
        if (focus === 3) interruptions += n
        if (last === 2025) recent++
        previous = last
      }
    }
    for (const from of Object.keys(entries.received)) assert.ok(posts[from].sent[sender])
  }
  assert.deepEqual(
    { rows, directions, interruptions, recent },
    { rows: 441589, directions: 12608, interruptions: 1189, recent: 10277 },
  )
})

test('France and Algeria report different ranks in each direction and a dated interruption', async () => {
  const missions: Missions = await GET(files.find((f) => f.params.id === 'FRA')!).json()
  const years = (year: number) => diplomaticPosts({ missions, partner: 'DZA', year })
  const titles = (y: number) => [rankTitle(years(y).sent), rankTitle(years(y).received)]
  assert.deepEqual(titles(1963), ['—', '—'])
  assert.deepEqual(titles(1964), ['—', 'Unknown rank'])
  assert.deepEqual(titles(2023), ['Ambassador', 'Ambassador'])
  assert.deepEqual(titles(2024), ['Ambassador', 'Interruption'])
  assert.deepEqual(titles(2025), ['Ambassador', 'Chargé'])
  assert.deepEqual(titles(2026), ['—', '—'])
  assert.equal(networkCategory(years(2024)), 3)
  assert.equal(networkCategory(years(2025)), 0)
  assert.deepEqual(missionHistory({ missions, partner: 'DEU' }).at(-1)?.first, 1975)
})

test('Predecessor and omitted records are never copied to present states', () => {
  for (const [iso, since] of Object.entries({ RUS: 1992, YEM: 1991, VNM: 1976, SRB: 2007, CZE: 1993 })) {
    const records = Object.values(posts[iso].sent).concat(Object.values(posts[iso].received))
    assert.ok(records.length > 0 && records.every((row) => row[0][0] >= since))
  }
  assert.deepEqual(posts.PSE, { sent: {}, received: {} })
  assert.deepEqual(missionHistory({ missions: posts.JPN, partner: 'PRK' }), [])
})
