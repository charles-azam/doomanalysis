import { readFileSync } from 'node:fs'
import countries from 'i18n-iso-countries'
import { chainProblems, weakestFirst, type Chain, type WikiSource } from '../src/model/chain.ts'
import { readArticle } from './wiki.ts'

/**
 * Checks a chain file: every quote word for word in Wikipedia at its pinned revision, every formula,
 * every country code, the shape of the graph. Prints the problems, then the nodes from weakest to strongest.
 * Usage: node --experimental-strip-types scripts/check-chain.ts src/data/chains/compute.json [more files]
 * Exit code 1 if any file has a problem.
 */
const places = new Set(Object.keys(countries.getAlpha3Codes()))
const percent = (share: number): string => `${(share * 100).toFixed(share < 0.1 ? 1 : 0)}%`

let failed = false
for (const file of process.argv.slice(2)) {
  const chain = JSON.parse(readFileSync(file, 'utf8')) as Chain
  const texts = new Map<string, string | undefined>()
  const key = (source: WikiSource): string => `${source.article}@${source.revision}`
  for (const fact of chain.facts ?? []) {
    if (texts.has(key(fact.source))) continue
    const text = await readArticle({ title: fact.source.article, revision: fact.source.revision }).then(
      (article) => article.text,
      () => undefined,
    )
    texts.set(key(fact.source), text)
  }
  const problems = chainProblems({ chain: chain, textOf: (source) => texts.get(key(source)), places: places, minimumNodes: 8, minimumFacts: 20 })
  console.log(`${file}: ${chain.nodes.length} nodes, ${chain.facts.length} facts from ${new Set(chain.facts.map((fact) => fact.source.article)).size} articles, ${problems.length} problems`)
  for (const problem of problems) console.log(`  PROBLEM ${problem}`)
  if (problems.length > 0) {
    failed = true
    continue
  }
  console.log('  weakest first:')
  for (const { node, figures } of weakestFirst({ chain: chain })) {
    const holder = figures.topHolder === null ? '' : ` · top holder ${figures.topHolder.who ?? figures.topHolder.place}${figures.topShare === null ? '' : ` ${percent(figures.topShare)}`}`
    const measures = figures.measures.map(({ measure, value }) => ` · ${measure.kind} ${Number(value.toPrecision(3))}`).join('')
    console.log(`    ${node.name}${holder}${measures}`)
  }
}
process.exit(failed ? 1 : 0)
