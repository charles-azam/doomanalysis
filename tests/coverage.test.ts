import test from 'node:test'
import assert from 'node:assert/strict'
import { inventory, inventoryCSV, extent } from '../src/atlas/availability.ts'
import { physicalPair, accountSeries, accountMetrics, physicalCSV, exclusion, relatedGoods } from '../src/atlas/production.ts'
import { places, physicalPlaces, otherAreas, indicators, balances, countries, trade, load, type Sheet } from '../src/atlas/data.ts'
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
test('each resource layer uses observations in the chosen year and exposes source rows in the CSV', () => {
  const { history } = load<{ history: Record<string, Sheet[]> }>('electricity-history')
  let maps = 0
  const isos = ['WLD', ...physicalPlaces.map((p) => p.iso)]
  assert.equal(otherAreas.length, 13)
  assert.ok(Object.keys(balances.countries).every((iso) => isos.includes(iso)))
  assert.equal(new Set(isos).size, isos.length)
  for (const account of balances.systems) {
    const entries = Object.fromEntries(
      isos.flatMap((iso) => (balances.countries[iso]?.[account.id] ? [[iso, balances.countries[iso][account.id]]] : [])),
    ) as Record<string, Sheet>
    const annual = account.id === 'electricity' ? history : undefined
    const physical = { account, entries, annual }
    const catalog = accountMetrics(physical)
    assert.ok(catalog.length)
    maps += catalog.length
    let fields = 0
    for (const [iso, latest] of Object.entries(entries)) {
      const all = annual?.[iso] ?? [latest]
      assert.deepEqual(all.at(-1), latest)
      for (const row of all) {
        fields += account.terms.filter((t) => row.values[t.id] != null).length
        if (annual && row.values.netImports != null)
          assert.ok(Math.abs(row.values.generation + row.values.netImports - row.values.demand) <= 0.002)
      }
    }
    const csv = physicalCSV(physical)
    if (account.id === 'wheat') {
      assert.ok(csv.includes('TWN,wheat,"Wheat'))
      assert.match(csv, /TWN,wheat,.*?,production,.*?,27,.*?,"I","Imputed"/)
    }
    assert.equal(csv.trim().split('\r\n').length, 1 + fields)
    for (const term of catalog) {
      const layer = accountSeries({ ...physical, id: term.id })
      assert.ok(Object.entries(layer).some(([iso, points]) => iso !== 'WLD' && points.some(([y]) => y === term.year)))
      if (account.id === 'electricity' && term.id === 'solar') {
        assert.equal(term.year, 2024)
        assert.equal(Object.entries(layer).filter(([iso, p]) => iso !== 'WLD' && p.some(([y]) => y === 2024)).length, 194)
        assert.equal(Object.entries(layer).filter(([iso, p]) => iso !== 'WLD' && p.some(([y]) => y === 2025)).length, 95)
        assert.equal(layer.FRA.find((p) => p[0] === 2025)?.[1], 32.013)
        assert.equal(layer.FRA[0][1], 0)
      }
      if (account.id === 'water' && term.id === 'domesticShare') assert.ok(!layer.BRN)
      for (const [iso, points] of Object.entries(layer))
        for (const [year, value] of points) {
          const row = annual?.[iso]?.find((r) => r.year === year) ?? entries[iso]
          assert.equal(row.year, year)
          assert.equal(row.values[term.id], value)
          assert.equal(exclusion({ id: term.id, row, value }), '')
        }
    }
  }
  assert.equal(maps, 2096)
  for (const [id, goods] of Object.entries(relatedGoods)) {
    assert.ok(balances.systems.some((account) => account.id === id))
    assert.ok(goods.every((hs) => trade.essentials!.products[hs]))
  }
})
