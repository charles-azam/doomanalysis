import { domains } from '../src/data/domains.ts'
import type { Fact, WikipediaSource } from '../src/model/domain.ts'

/**
 * Re-reads every Wikipedia article a fact is quoted from and reports the quoted sentences that are no
 * longer there word for word. A changed sentence is the signal to update the fact, and with it every
 * calculation and experiment that uses it. Nothing is written: the report is read by a person.
 * Usage: node --experimental-strip-types scripts/check-facts.ts
 */
type ApiPage = { title: string; missing?: boolean; extract?: string; revisions?: { revid: number; timestamp: string }[] }
type ApiAnswer = { query?: { pages?: ApiPage[] } }
type Latest = { revision: number; date: string; text: string }
type WikipediaFact = Fact & { source: WikipediaSource }

const squash = ({ text }: { text: string }): string => text.replace(/\s+/g, ' ').trim()
const wait = ({ ms }: { ms: number }): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

async function latestOf({ article }: { article: string }): Promise<Latest> {
  const params = new URLSearchParams({ action: 'query', prop: 'extracts|revisions', explaintext: '1', exsectionformat: 'plain', rvprop: 'ids|timestamp', redirects: '1', format: 'json', formatversion: '2', titles: article })
  const response = await fetch(`https://en.wikipedia.org/w/api.php?${params}`, { headers: { 'User-Agent': 'doom-analysis-build/0.3 (static site build)' } })
  if (!response.ok) throw new Error(`Wikipedia answered ${response.status} for "${article}"`)
  const page = ((await response.json()) as ApiAnswer).query?.pages?.[0]
  if (page === undefined || page.missing || !page.extract || !page.revisions?.[0]) throw new Error(`no Wikipedia article for "${article}"`)
  return { revision: page.revisions[0].revid, date: page.revisions[0].timestamp.slice(0, 10), text: squash({ text: page.extract }) }
}

/** The sentence of the new text that shares the most words with the old one: what the fact probably became. */
function closest({ quote, text }: { quote: string; text: string }): string {
  const words = new Set(quote.toLowerCase().split(/\W+/).filter((word) => word.length > 3))
  let best = ''
  let bestScore = 0
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    const score = sentence.toLowerCase().split(/\W+/).filter((word) => words.has(word)).length
    if (score > bestScore) {
      best = sentence
      bestScore = score
    }
  }
  return best
}

const facts = domains.flatMap((domain) => domain.facts.filter((fact): fact is WikipediaFact => fact.source.kind === 'wikipedia').map((fact) => ({ domain: domain.id, fact: fact })))
const articles = [...new Set(facts.map(({ fact }) => fact.source.article))].sort()
let changed = 0
for (const article of articles) {
  const latest = await latestOf({ article: article })
  for (const { domain, fact } of facts.filter((entry) => entry.fact.source.article === article)) {
    const quote = squash({ text: fact.text })
    if (latest.text.includes(quote)) {
      console.log(`unchanged  ${domain}/${fact.id}  (${article}, revision ${latest.revision}, ${latest.date})`)
      continue
    }
    changed += 1
    console.log(`CHANGED    ${domain}/${fact.id}  (${article}, pinned ${fact.source.revision} of ${fact.source.date}, now ${latest.revision} of ${latest.date})`)
    console.log(`  was: ${quote}`)
    console.log(`  now: ${closest({ quote: quote, text: latest.text }) || 'no similar sentence left'}`)
  }
  await wait({ ms: 2000 })
}
console.log(`${facts.length - changed} of ${facts.length} quoted sentences unchanged, ${changed} changed`)
