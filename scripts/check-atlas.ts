/** Check static paths and fragments in the built atlas, including its generated country links. */
import { globSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { places, indicators, balances, trade } from '../src/atlas/data.ts'
import { indicatorURL } from '../src/atlas/format.ts'
import assert from 'node:assert/strict'

const pages = new Map<string, Set<string>>()
const links = new Map<string, string>()
const issues = new Set<string>()
let bytes = 0
for (const file of globSync('**/index.html', { cwd: 'dist' })) {
  const url = '/' + file.replace(/index\.html$/, '')
  const body = readFileSync(join('dist', file), 'utf8')
  if (body.includes('<title></title>')) issues.add('Empty title ' + url)
  const ids = new Set<string>()
  pages.set(url, ids)
  const atlas = body.includes('class="mast"')
  if (atlas) bytes += Buffer.byteLength(body)
  for (const [, id] of body.matchAll(/\sid="([^"]+)"/g)) {
    if (ids.has(id)) issues.add('Duplicate ID ' + url + '#' + id)
    ids.add(id)
  }
  for (const [, href] of body.matchAll(/<a\s[^>]*?href="([/#][^"]*)"/g)) {
    const target = new URL(href.replace(/&(?:amp|#38|#x26);/gi, '&'), 'https://doomanalysis.com' + url)
    if (target.origin === 'https://doomanalysis.com') links.set(target.pathname + target.hash, url)
  }
  const main = body.split('<main')[1]?.split('</main>')[0] ?? ''
  if (atlas && />[^<]*\b(NaN|Infinity|undefined)\b[^<]*</.test(main.replaceAll('The trade share is undefined.', '')))
    issues.add('Invalid text ' + url)
}
const entries = JSON.parse(readFileSync('dist/search.json', 'utf8')) as { url: string; name: string }[]
assert.ok(entries.length >= places.length + indicators.length + balances.systems.length)
for (const entry of entries) {
  assert.ok(entry.name && entry.url)
  const path = new URL(entry.url, 'https://doomanalysis.com')
  links.set(path.pathname + path.hash, '/search.json')
}
for (const [href, from] of links) {
  const [url, id] = href.split('#')
  if (/^\/[a-z-]+\.(csv|json|txt)$/.test(url) && !id && statSync(join('dist', url)).size > 0) continue
  if (!pages.has(url) || (id && !pages.get(url)?.has(id))) issues.add('Broken ' + href + ' from ' + from)
}
for (const place of places) {
  assert.ok(pages.has(place.url), place.url)
  const file = join('dist', 'women', place.iso + '.json')
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).iso, place.iso)
}
for (const i of indicators) assert.ok(pages.has(indicatorURL(i.id)), i.name)
for (const s of balances.systems) assert.ok(pages.has('/balance/' + s.id + '/'), s.name)
for (const iso of Object.keys(trade.countries)) assert.ok(statSync('dist/flows/' + iso + '.json').size > 0)
console.log(pages.size + ' pages, ' + links.size + ' distinct internal targets, ' + (bytes / 1e6).toFixed(1) + ' MB atlas HTML')
if (issues.size) {
  console.error([...issues].slice(0, 30).join('\n'))
  throw Error(issues.size + ' atlas issues')
}
