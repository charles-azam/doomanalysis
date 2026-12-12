import test from 'node:test'
import assert from 'node:assert/strict'
import { inventory, inventoryCSV, extent } from '../src/atlas/availability.ts'
import { physicalPair } from '../src/atlas/production.ts'
import { places, indicators, balances, countries } from '../src/atlas/data.ts'
test('coverage includes gaps without turning missing years into observations', () => {
  assert.equal(extent({}), null)
  assert.deepEqual(
    extent({
      points: [
        [1999, 0],
        [2001, 1],
      ],
    }),
    [1999, 2001, 2],
  )
  assert.equal(inventoryCSV().trim().split('\r\n').length, 1 + places.length * indicators.length)
  const cells = inventory.flat()
  assert.equal(cells.filter((x) => x === null).length, 5947)
  assert.equal(cells.filter((s) => s && s[1] < 2022).length, 5532)
  assert.equal(
    cells.reduce((n, r) => n + (r?.[2] ?? 0), 0),
    902433,
  )
  for (const p of places) assert.ok(p.point?.every(Number.isFinite), p.iso)
})
test('paired bars trace same-unit measures from the same country-year', () => {
  const pair = (id: string) => physicalPair({ s: balances.systems.find((s) => s.id === id)!, row: balances.countries.FRA[id] })
  assert.equal(pair('electricity')?.use?.value, 480.572)
  assert.equal(pair('wheat')?.use?.value, 16285)
  assert.equal(pair('wheat')?.production?.status, 'I')
  assert.equal(pair('oil')?.use, undefined)
  assert.equal(pair('water'), undefined)
  assert.equal(
    physicalPair({ s: balances.systems.find((s) => s.id === 'fbs-2516')!, row: balances.countries.AFG['fbs-2516'] })?.use?.flagged,
    true,
  )
  for (const iso of Object.keys(countries))
    for (const s of balances.systems) {
      const row = balances.countries[iso]?.[s.id]
      if (!row) continue
      const entry = physicalPair({ s, row })
      if (!entry) continue
      assert.equal(entry.year, row.year)
      assert.ok(Number.isFinite(entry.max))
      for (const v of [entry.production, entry.use])
        if (v) assert.equal(v.flagged, v.value < 0, iso + ' ' + s.id + ' ' + v.name + ' ' + v.value)
    }
})
