import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { quotedLines } from '../src/model/ask.ts'
import type { Chain, WikiSource } from '../src/model/chain.ts'
import type { WorldTable } from '../src/model/tables.ts'
import { outsideFacts } from '../src/data/outside.ts'
import { placeQuestions } from '../src/data/place-questions.ts'
import { questions } from '../src/data/questions.ts'
import { countryTables } from '../src/data/world/country-tables.ts'
import { readArticle } from './wiki.ts'

/**
 * Checks what Jev is sent: every quoted line of every request, world and places, must be found character for
 * character in its article at the pinned revision. Lines from outside Wikipedia are listed apart.
 *   node --experimental-strip-types scripts/check-requests.ts
 * A line that differs only by spacing is reported apart: the chain checker allows it.
 */
const root = resolve(import.meta.dirname, '..')
const chainDir = join(root, 'src', 'data', 'chains')
const chains = readdirSync(chainDir)
  .filter((name) => name.endsWith('.json'))
  .map((name) => JSON.parse(readFileSync(join(chainDir, name), 'utf8')) as Chain)
const tables = (JSON.parse(readFileSync(join(root, 'src', 'data', 'world', 'tables.json'), 'utf8')) as { tables: WorldTable[] }).tables

const pins = new Map<string, number>()
const pin = ({ source }: { source: WikiSource }): void => {
  pins.set(`${source.article}|${source.date}`, source.revision)
}
for (const chain of chains) for (const fact of chain.facts) pin({ source: fact.source })
for (const spec of countryTables) pin({ source: spec.source })
for (const table of tables) pin({ source: table.spec.source })

const asked = [...questions, ...placeQuestions({ chains: chains })]
const outside = new Map<string, string[]>()
const lines = new Set<string>()
for (const question of asked) {
  const extra = outsideFacts.filter((fact) => fact.chains.some((chain) => question.chains.includes(chain))).map((fact) => fact.text)
  for (const line of quotedLines({ question: question, chains: chains, extra: extra })) {
    if (extra.includes(line)) outside.set(line, [...(outside.get(line) ?? []), question.id])
    else lines.add(line)
  }
}

const shape = /^Wikipedia, "(.+?)" \((\d{4}-\d{2}-\d{2})\)(?:, (?:table row|listed) under \[(.*?)\])?: ([\s\S]*)$/
const squeeze = (text: string): string => text.replace(/\s+/g, ' ')
const texts = new Map<string, string>()
let exact = 0
const spacing: string[] = []
const wrong: string[] = []
for (const line of lines) {
  const parts = line.match(shape)
  const revision = parts === null ? undefined : pins.get(`${parts[1]}|${parts[2]}`)
  if (parts === null || revision === undefined) {
    wrong.push(`no pinned Wikipedia source: ${line.slice(0, 160)}`)
    continue
  }
  const [, article, , , quote] = parts
  const key = `${article}@${revision}`
  if (!texts.has(key)) texts.set(key, (await readArticle({ title: article, revision: revision })).text)
  const text = texts.get(key) ?? ''
  if (text.includes(quote)) exact++
  else if (squeeze(text).includes(squeeze(quote))) spacing.push(`${key}: ${quote.slice(0, 120)}`)
  else wrong.push(`not in ${key}: ${quote.slice(0, 200)}`)
}

console.log(`${asked.length} questions, ${lines.size} quoted lines from ${texts.size} Wikipedia revisions`)
console.log(`${exact} found character for character, ${spacing.length} found but for spacing, ${wrong.length} not found`)
for (const line of spacing) console.log(`  spacing · ${line}`)
for (const line of wrong) console.log(`  NOT FOUND · ${line}`)
for (const [line, ids] of outside) console.log(`outside Wikipedia, sent with ${ids.length} questions (${ids.slice(0, 4).join(', ')}${ids.length > 4 ? ', …' : ''}): ${line}`)
process.exit(wrong.length > 0 ? 1 : 0)
