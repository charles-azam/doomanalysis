import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { CatalogueFile, Proposals, Quote } from '../model/catalogue.ts'
import { chains } from './chains.ts'
import { struggles } from './deep/local.ts'
import { conflicts, countryRows, tables } from './place-questions.ts'
import { countryTables } from './world/country-tables.ts'

/**
 * Everything the site quotes from Wikipedia, counted at build time: the chains, the country tables, the holders'
 * tables, the catalogue of the deep futures (with the openings of its articles), the sentences picked for proposed
 * wars and technology leaders, and each country's struggles. A quote is one sentence or table row of one article.
 */
export type QuotedPart = { name: string; quotes: number; articles: number }
export type Quoted = { quotes: number; articles: number; parts: QuotedPart[] }

const read = <T>(path: string): T | null => {
  const full = join(process.cwd(), path)
  return existsSync(full) ? (JSON.parse(readFileSync(full, 'utf8')) as T) : null
}

export function quoted(): Quoted {
  const tableArticle = new Map(countryTables.map((spec) => [spec.id, spec.source.article]))
  const catalogue = read<CatalogueFile>('src/data/deep/catalogue.json')
  const proposals = read<Proposals>('src/data/deep/proposals.json')
  const fromQuotes = (quotes: Quote[]): [string, string][] => quotes.map((quote) => [quote.source.article, quote.text])
  const groups: { name: string; lines: [string, string][] }[] = [
    { name: 'chains', lines: chains.flatMap((chain) => chain.facts.map((fact): [string, string] => [fact.source.article, fact.quote])) },
    {
      name: 'country tables',
      lines: [
        ...countryRows.map((row): [string, string] => [tableArticle.get(row.table) ?? row.table, row.quote]),
        ...conflicts.map((row): [string, string] => [tableArticle.get(row.table) ?? row.table, row.quote]),
        ...tables.flatMap((table) => table.rows.flatMap((row) => row.quotes.map((quote): [string, string] => [table.spec.source.article, quote]))),
      ],
    },
    {
      name: 'deep futures',
      lines: [
        ...(catalogue?.items ?? []).flatMap((item) => [...fromQuotes(item.facts), ...(item.lead === null || item.article === null ? [] : [[item.article.article, item.lead] as [string, string]])]),
        ...(catalogue?.countries ?? []).flatMap((country) => fromQuotes(country.facts)),
        ...(catalogue?.locals ?? []).flatMap((local) => fromQuotes(local.facts)),
        ...(proposals?.wars ?? []).flatMap((war) => fromQuotes(war.quotes)),
        ...(proposals?.leaders ?? []).flatMap((leader) => fromQuotes(leader.quotes)),
      ],
    },
    { name: 'struggles', lines: struggles.countries.flatMap((country) => country.struggles.flatMap((struggle) => fromQuotes(struggle.quotes))) },
  ]
  const count = (lines: [string, string][]): { quotes: number; articles: number } => ({
    quotes: new Set(lines.map(([article, text]) => `${article}\n${text}`)).size,
    articles: new Set(lines.map(([article]) => article)).size,
  })
  const all = count(groups.flatMap((group) => group.lines))
  return { quotes: all.quotes, articles: all.articles, parts: groups.map((group) => ({ name: group.name, ...count(group.lines) })) }
}

/** Every question put to Jev, each counted once whatever its forms: the world, the places, the deep futures, and how far each event reaches in each future. */
export function askedOfJev(): { questions: number; last: string | null } {
  const files = ['jev', 'places', 'deep', 'reach'].map((name) => read<{ date: string | null; answers: Record<string, { key?: string }> }>(`src/data/answers/${name}.json`))
  const questions = files.reduce((sum, file) => {
    if (file === null) return sum
    const answers = Object.values(file.answers)
    // Reach answers are filed under every id that asks the same request: count the requests.
    return sum + (answers.every((answer) => answer.key !== undefined) ? new Set(answers.map((answer) => answer.key)).size : answers.length)
  }, 0)
  const dates = files.flatMap((file) => (file?.date == null ? [] : [file.date])).sort()
  return { questions: questions, last: dates.at(-1) ?? null }
}
