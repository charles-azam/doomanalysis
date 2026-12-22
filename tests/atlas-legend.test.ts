import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mapScale } from '../src/model/map-scale.ts'
import { rankingScale } from '../src/model/relations/ranking.ts'
import { deathScale } from '../src/model/relations/conflict.ts'
import { europeScale } from '../src/model/relations/europe.ts'
import { noSample, palette } from '../src/model/earth/field.ts'
import { noRatioColor } from '../src/model/earth/pressure.ts'
import { farmLayer } from '../src/model/resources/aquaculture.ts'

test('Ranking bars retain a fixed comparison across years and start at zero even if a map does not', () => {
  const scale = deathScale({ rate: false })
  const counts = rankingScale({ scale, logarithmic: true })
  assert.ok(counts.length(9056) > counts.length(5618))
  assert.equal(counts.length(9056), scale.position(9056))
  for (const tick of scale.ticks) assert.equal(counts.length(tick.value), tick.at)
  const support = europeScale('support')
  assert.equal(support.position(60), 0)
  assert.equal(rankingScale({ scale: support }).length(60), 0.6)
  const gaps = rankingScale({ scale: mapScale({ values: [-50, 50], unit: 'points' }) })
  assert.ok(gaps.signed)
  assert.equal(gaps.length(-30), 0.3)
  assert.equal(gaps.length(30), 0.3)
  assert.equal(gaps.length(0), 0)
})

test('Unobserved land and sea remain distinct from surveyed 0% farm cells', () => {
  const layers = [farmLayer('finfish'), farmLayer('bivalves'), farmLayer('distance')]
  const muted = [noSample.land, noSample.sea]
  assert.equal(noSample.land, noRatioColor)
  assert.notEqual(noSample.land, noSample.sea)
  for (const layer of layers) {
    assert.ok(layer.oceans)
    assert.ok(layer.unit)
    for (const [, color] of layer.stops) assert.ok(!muted.includes(color))
    const buffer = palette(layer)
    const hex = '#' + Buffer.from(buffer.subarray(0, 3)).toString('hex')
    assert.equal(hex, layer.stops[0][1])
  }
})
