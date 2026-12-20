import assert from 'node:assert/strict'
import test from 'node:test'
import world from 'world-atlas/countries-110m.json' with { type: 'json' }
import { parts } from '../src/data/robot-atlas.ts'
import { supplyBranches, supplyPlaces, supplySources } from '../src/data/robot-supply.ts'
import { supplyStress } from '../src/model/robot-supply.ts'
import { GET as data } from '../src/pages/technologies/robotics/data.json.ts'
import { GET as notes } from '../src/pages/technologies/robotics/notes.md.ts'

test('supply map has navigable evidence in both directions and in both downloads', async () => {
  const md = await notes().text()
  const map = (await data().json()).supplyMap
  assert.deepEqual(map.places, supplyPlaces)
  const ids = new Set(supplyBranches.map(b => b.id))
  assert.equal(ids.size, supplyBranches.length)
  assert.equal(new Set(supplyPlaces.map(p=>p.iso)).size, supplyPlaces.length)
  const mapped = new Set<string>()
  for (const place of supplyPlaces) {
    assert.ok(world.objects.countries.geometries.some(f => f.id === place.iso))
    for (const [,activity,source,links] of place.records) {
      assert.ok(md.includes(activity) && md.includes(supplySources[source]))
      for (const id of links) {
        assert.ok(ids.has(id))
        mapped.add(id)
      }
    }
  }
  assert.deepEqual(mapped, ids)
  for (const b of supplyBranches) {
    assert.ok(parts.some(p => p.id===b.part))
    assert.ok(md.includes(b.path.join(' → ')) && md.includes(supplySources[b.source]))
    for (const [,fact,source] of b.evidence) {
      assert.ok(md.includes(fact) && md.includes(map.sources[source]))
      assert.equal(new URL(supplySources[source]).protocol,'https:')
    }
  }
})

test('annual production stress test retains units and capacity bound', () => {
  assert.deepEqual(supplyStress.motors,[2.3e9,4.3e9])
  assert.deepEqual(supplyStress.magnetTonnes,[23000,43000])
  assert.equal(supplyStress.cellGWh,230)
  assert.equal(supplyStress.capacityShareBelowPercent,5.75)
})
