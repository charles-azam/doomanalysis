import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Chain } from '../src/model/chain.ts'
import { squash } from '../src/model/wikitext.ts'
import { readArticle } from './wiki.ts'

/**
 * Has Wikipedia changed under the site? Reads the latest revision of every article a chain quotes and lists
 * the quotes that are no longer there word for word. A listed quote is a fact to read again: the figure may
 * have been updated, corrected or removed.
 *   node --experimental-strip-types scripts/check-facts.ts
 * Exit code 1 if any quote changed.
 */
const chainDir = resolve(import.meta.dirname, '..', 'src', 'data', 'chains')
const chains = readdirSync(chainDir)
  .filter((name) => name.endsWith('.json'))
  .map((name) => JSON.parse(readFileSync(join(chainDir, name), 'utf8')) as Chain)

const titles = [...new Set(chains.flatMap((chain) => chain.facts.map((fact) => fact.source.article)))].sort()
const latest = new Map<string, { revision: number; date: string; text: string }>()
for (const title of titles) {
  const article = await readArticle({ title: title, fresh: true })
  latest.set(title, { revision: article.revision, date: article.date, text: squash({ text: article.text }) })
}

let changed = 0
let moved = 0
for (const chain of chains) {
  for (const fact of chain.facts) {
    const now = latest.get(fact.source.article)
    if (now === undefined || now.revision === fact.source.revision) continue
    moved += 1
    if (now.text.includes(squash({ text: fact.quote }))) continue
    changed += 1
    console.log(`${chain.id}/${fact.id}  "${fact.source.article}"  revision ${fact.source.revision} (${fact.source.date}) -> ${now.revision} (${now.date})\n    ${fact.quote}`)
  }
}
const total = chains.reduce((sum, chain) => sum + chain.facts.length, 0)
console.log(`${total} quotes from ${titles.length} articles: ${moved} sit in an article edited since, ${changed} are no longer there word for word`)
process.exit(changed > 0 ? 1 : 0)
