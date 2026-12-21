import test from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync, readdirSync } from 'node:fs'
import { bounded, zoomAt, overview } from '../src/model/atlas-view.ts'
import { flows, industryFor, type Purchases } from '../src/model/trade-products.ts'
import names from '../src/data/atlas/product-names.json' with { type: 'json' }

test('product share uses all suppliers of this product, including origins outside the atlas', () => {
  const purchases: Purchases = {
    '0001': [
      ['A', 30],
      ['S19', 20],
    ],
    '0002': [
      ['B', 50],
      ['A', 50],
    ],
    '0003': [['C', 100]],
  }
  assert.deepEqual(
    flows({ purchases, seller: 'A' }).map(({ code, value, share }) => [code, value, share]),
    [
      ['0002', 50, 50],
      ['0001', 30, 60],
    ],
  )
  assert.deepEqual(flows({ purchases, seller: 'D' }), [])
})

test('zoom preserves the point under the pointer and panning stays on the map', () => {
  const start = zoomAt({ view: overview, ratio: 2, x: 341, y: 100 })
  assert.equal(start.x + 341 * start.k, 341)
  assert.equal(start.y + 100 * start.k, 100)
  assert.deepEqual(bounded({ x: 10, y: -1000, k: 2 }), { x: 0, y: -380, k: 2 })
  assert.deepEqual(zoomAt({ view: start, ratio: 0.1, x: 42, y: 120 }), overview)
  assert.equal(zoomAt({ view: start, ratio: 70, x: 42, y: 120 }).k, 16)
})

const dir = 'src/data/atlas/products/'
function read(file: string): Purchases {
  return JSON.parse(gunzipSync(readFileSync(dir + file)).toString())
}
test('CEPII HS22 headings keep leading zeros, direction, current dollars and supplier totals', () => {
  const french = read('FRA.json.gz')
  assert.ok(french['0101'])
  const cars = flows({ purchases: french, seller: 'DEU' })[0]
  assert.equal(cars.code, '8703')
  assert.equal(cars.value, 10809829695)
  assert.equal(cars.share.toFixed(2), '24.44')
  const germany = flows({ purchases: read('DEU.json.gz'), seller: 'CHN' })
  const batteries = germany.find((r) => r.code === '8507')!
  assert.equal(batteries.value, 12868961875)
  assert.equal(batteries.total, 25142361760)
  assert.equal(germany.filter((r) => r.share > 50).length, 35)
  assert.equal(industryFor(batteries.code), 'batteries')
})

test('every compressed country file is readable, classified and sorted by supplier value', () => {
  const files = readdirSync(dir).filter((file) => file.endsWith('.json.gz'))
  assert.equal(files.length, 211)
  for (const file of files)
    for (const [code, rows] of Object.entries(read(file))) {
      assert.ok(code in names)
      assert.ok(
        rows.every(
          ([id, value], i) =>
            id.length === 3 && Number.isSafeInteger(value) && value >= 0 && (!i || rows[i - 1][1] >= value),
        ),
      )
    }
})
