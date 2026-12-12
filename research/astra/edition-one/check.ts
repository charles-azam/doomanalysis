import { readArticle } from '../../../scripts/wiki.ts'
import assert from 'node:assert/strict'
import packet from './packet.json' with { type: 'json' }
for (const {
  context: { source, quote },
} of Object.values(packet.threads)) {
  const { article: title, revision, date } = source
  const record = await readArticle({ title, revision })
  assert.equal(record.title, title)
  assert.equal(record.revision, revision)
  assert.equal(record.date, date)
  assert.ok(record.text.includes(quote), title)
  console.log('Verified', title, revision)
}
