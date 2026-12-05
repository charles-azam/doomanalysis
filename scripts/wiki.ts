import { existsSync, mkdirSync, readFileSync, readdirSync, rmdirSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { htmlToText } from '../src/model/wikitext.ts'

/**
 * Reads English Wikipedia for the research agents and the fact checks.
 *   node --experimental-strip-types scripts/wiki.ts search "copper production by country"
 *   node --experimental-strip-types scripts/wiki.ts read "Copper"            (the cached copy if there is one, else the latest revision)
 *   node --experimental-strip-types scripts/wiki.ts read "Copper" --fresh    (always the latest revision)
 *   node --experimental-strip-types scripts/wiki.ts read "Copper" --revision 1388231606
 * `read` writes the article as plain text (tables kept, one row per line) under research/v0.4/wikipedia/
 * and prints where. Every request waits its turn behind one lock, so many agents can call it at once
 * without Wikipedia refusing them.
 */

export type Article = { title: string; revision: number; date: string; path: string; text: string }

const root = resolve(import.meta.dirname, '..')
export const cacheDir = join(root, 'research', 'v0.4', 'wikipedia')
const lockDir = join(cacheDir, '.lock')
const stampFile = join(cacheDir, '.last-request')
const spacingMs = 1500
const userAgent = 'doom-analysis-build/0.4 (static site build)'

const wait = ({ ms }: { ms: number }): Promise<void> => new Promise((done) => setTimeout(done, ms))
const fileStem = ({ title }: { title: string }): string => title.replace(/ /g, '_').replace(/\//g, '%2F')

/** One request to the Wikipedia API, at most one every 1.5 seconds across every process on this machine. */
async function api({ params }: { params: Record<string, string> }): Promise<unknown> {
  mkdirSync(cacheDir, { recursive: true })
  for (;;) {
    try {
      mkdirSync(lockDir)
      break
    } catch {
      // Another process holds the lock. Take it over only if that process has clearly died.
      if (existsSync(lockDir) && Date.now() - statSync(lockDir).mtimeMs > 120_000) rmdirSync(lockDir)
      await wait({ ms: 200 + Math.random() * 300 })
    }
  }
  try {
    const last = existsSync(stampFile) ? Number(readFileSync(stampFile, 'utf8')) : 0
    const due = last + spacingMs - Date.now()
    if (due > 0) await wait({ ms: due })
    const url = `https://en.wikipedia.org/w/api.php?${new URLSearchParams({ ...params, format: 'json', formatversion: '2' })}`
    for (let attempt = 1; ; attempt++) {
      const response = await fetch(url, { headers: { 'User-Agent': userAgent } })
      writeFileSync(stampFile, String(Date.now()))
      if (response.ok) return await response.json()
      if ((response.status === 429 || response.status >= 500) && attempt < 6) {
        await wait({ ms: 20_000 * attempt })
        continue
      }
      throw new Error(`Wikipedia answered ${response.status}`)
    }
  } finally {
    rmdirSync(lockDir)
  }
}

function cached({ title, revision }: { title: string; revision?: number }): Article | undefined {
  if (!existsSync(cacheDir)) return undefined
  const prefix = `${fileStem({ title: title })}@`
  const names = readdirSync(cacheDir)
    .filter((name) => name.startsWith(prefix) && name.endsWith('.txt'))
    .filter((name) => revision === undefined || name.startsWith(`${prefix}${revision}@`))
    .sort()
  const name = names.at(-1)
  if (name === undefined) return undefined
  const [, rev, date] = name.slice(0, -4).split('@')
  const path = join(cacheDir, name)
  return { title: title, revision: Number(rev), date: date, path: path, text: readFileSync(path, 'utf8') }
}

type RevisionAnswer = { query?: { pages?: { title: string; missing?: boolean; revisions?: { revid: number; timestamp: string }[] }[] } }
type ParseAnswer = { parse?: { title: string; revid: number; text: string } }
type SearchAnswer = { query?: { search?: { title: string; snippet: string; size: number }[] } }

/** The article as plain text: a pinned revision, the cached copy, or (with `fresh`) the latest revision. */
export async function readArticle({ title, revision, fresh }: { title: string; revision?: number; fresh?: boolean }): Promise<Article> {
  if (!fresh) {
    const hit = cached({ title: title, revision: revision })
    if (hit !== undefined) return hit
  }
  const lookup: Record<string, string> = revision === undefined ? { titles: title, redirects: '1' } : { revids: String(revision) }
  const answer = (await api({ params: { action: 'query', prop: 'revisions', rvprop: 'ids|timestamp', ...lookup } })) as RevisionAnswer
  const page = answer.query?.pages?.[0]
  const latest = page?.revisions?.[0]
  if (page === undefined || page.missing || latest === undefined) throw new Error(`no Wikipedia article "${title}"${revision === undefined ? '' : ` at revision ${revision}`}`)
  const hit = cached({ title: page.title, revision: latest.revid })
  if (hit !== undefined) return hit
  const parsed = (await api({ params: { action: 'parse', oldid: String(latest.revid), prop: 'text', disableeditsection: '1', disabletoc: '1' } })) as ParseAnswer
  if (parsed.parse === undefined) throw new Error(`Wikipedia returned no text for "${page.title}"`)
  const text = htmlToText({ html: parsed.parse.text })
  const date = latest.timestamp.slice(0, 10)
  const path = join(cacheDir, `${fileStem({ title: page.title })}@${latest.revid}@${date}.txt`)
  writeFileSync(path, text)
  return { title: page.title, revision: latest.revid, date: date, path: path, text: text }
}

export async function searchArticles({ query }: { query: string }): Promise<{ title: string; snippet: string; size: number }[]> {
  const answer = (await api({ params: { action: 'query', list: 'search', srsearch: query, srlimit: '12', srprop: 'snippet|size' } })) as SearchAnswer
  return (answer.query?.search ?? []).map((hit) => ({ title: hit.title, snippet: hit.snippet.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&'), size: hit.size }))
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === import.meta.filename) {
  const [command, subject, ...flags] = process.argv.slice(2)
  if (command === 'search' && subject !== undefined) {
    for (const hit of await searchArticles({ query: subject })) console.log(`${hit.title}  (${Math.round(hit.size / 1000)} kB)\n    ${hit.snippet}`)
  } else if (command === 'read' && subject !== undefined) {
    const at = flags.indexOf('--revision')
    const article = await readArticle({ title: subject, revision: at >= 0 ? Number(flags[at + 1]) : undefined, fresh: flags.includes('--fresh') })
    console.log(`article: ${article.title}\nrevision: ${article.revision}\ndate: ${article.date}\nfile: ${article.path}\nlines: ${article.text.split('\n').length}`)
  } else {
    console.error('usage: wiki.ts search "<query>" | wiki.ts read "<article title>" [--fresh] [--revision <id>]')
    process.exit(1)
  }
}
