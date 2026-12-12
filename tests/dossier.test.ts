import test from 'node:test'
import assert from 'node:assert/strict'
import { contributions, countryConflicts } from '../src/atlas/dossier.ts'
import { places } from '../src/atlas/data.ts'
import { chainMenu } from '../src/atlas/chains.ts'
test('Dossiers select measured products only, keeping missing exports separate', () => {
  let present = 0,
    missing = 0
  for (const p of places) {
    const rows = contributions({ iso: p.iso })
    assert.deepEqual(rows.map((row) => row.title), chainMenu.map((chain) => chain.title))
    for (const { url, stage } of rows) {
      const params = new URL(url, 'https://doomanalysis.com').searchParams
      assert.equal(params.get('country'), p.iso)
      if (!stage) {
        missing++
        assert.equal(params.has('stage'), false)
        continue
      }
      present++
      assert.equal(params.get('stage'), stage.id)
      assert.ok(stage.share > 0 && stage.share <= 1)
      assert.equal(stage.share, stage.value / stage.total)
    }
  }
  assert.ok(present && missing)
})
test('Country rows deep-link to named parties and keep combined locations together', () => {
  const report = countryConflicts({ iso: 'NGA' })!
  assert.equal(report.year, 2025)
  assert.ok(report.rows.length > 1)
  for (const r of report.rows) assert.ok(r.a && r.b && r.url.includes('NGA'))
  assert.ok(countryConflicts({ iso: 'ISR' })?.scope)
  assert.deepEqual(countryConflicts({ iso: 'PSE' }), countryConflicts({ iso: 'ISR' }))
  assert.equal(countryConflicts({ iso: 'XXX' }), undefined)
})
