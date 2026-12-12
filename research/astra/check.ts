import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readArticle } from '../../scripts/wiki.ts'
import packet from './question.json' with { type: 'json' }
import pilot from './pilot.json' with { type: 'json' }

const bytes = readFileSync(new URL('./question.json', import.meta.url))

assert.equal(pilot.questionFile, 'question.json')
assert.equal(createHash('sha256').update(bytes).digest('hex'), pilot.questionSha256)
assert.equal(pilot.issuedOn, packet.asOf)
assert.equal(packet.startInclusive, packet.asOf + 'T00:00:00Z')
assert.equal(packet.endExclusive, '2101-01-01T00:00:00Z')
assert.ok(Number.isFinite(pilot.probability) && pilot.probability >= 0 && pilot.probability <= 1)

const ids = new Set(packet.evidence.map(entry => entry.id))
assert.equal(ids.size, packet.evidence.length)
for (const claim of pilot.rationale) {
  assert.ok(claim.evidence.length > 0 && claim.evidence.every(id => ids.has(id)))
}
for (const entry of packet.evidence) {
  assert.equal(new URL(entry.url).protocol, 'https:')
  const published = entry.date ?? entry.edition
  assert.ok(published && published <= packet.asOf)
  if (entry.source !== 'English Wikipedia contributors') continue
  const { title, revision, date, quote, url } = entry
  assert.ok(revision && date && quote)
  assert.equal(url, 'https://en.wikipedia.org/w/index.php?oldid=' + revision)
  const article = await readArticle({ title, revision })
  assert.equal(article.title, title)
  assert.equal(article.revision, revision)
  assert.equal(article.date, date)
  assert.ok(article.text.includes(quote), title)
  console.log('Verified quotation', title, revision)
}
console.log('Verified packet digest, dates, forecast bounds and evidence references.')
